// Bài đọc Reading khi dạy (SPEC §11.7): tô cả câu đang đọc và tự cuộn, bấm câu thì phát từ đó, từ ẩn che, từ mới
// mở khung ở góc phải, tô câu dẫn chứng, ảnh minh họa (bấm để phóng to), Nguồn ở cuối bài.
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PICTURE_WIDTH, sentenceAt } from '../core/readingKit';
import { DEFAULT_TYPE, roleSize, typeOf } from '../core/typeScale';
import type { Obj } from '../core/types';
import { useObjTrack, useTrack } from './AudioTrack';
import { BAR_Y, HALF_W } from './frame/audioFrame';
import type { ReadingDoc, ReadingWord } from './frame/readingFrame';
import { LectureIcon } from './icons';
import type { ViewCtx } from './ObjectView';
import { blockParts, type Group } from './readingPieces';

import { SCROLL_HOLD_MS } from './ScriptLines';
import { readingColors } from './themes/reading';
import { colorOf, fontFamily, unit } from './theme';

/** Cuộn trong khung bài để phần tử nằm khoảng một phần ba từ trên xuống. */
function reveal(body: HTMLElement, el: HTMLElement) {
  const top = el.offsetTop;
  const seen = top >= body.scrollTop && top + el.offsetHeight <= body.scrollTop + body.clientHeight;
  if (!seen) body.scrollTo({ top: Math.max(0, top - body.clientHeight / 3) });
}

export function ReadingView({ obj, ctx }: { obj: Obj; ctx: ViewCtx }) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const doc = obj.config!.reading as ReadingDoc;
  const track = useObjTrack(obj, ctx);
  const { st } = useTrack(track);
  const colors = readingColors(theme);
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  const size = (role: 'h2' | 'h3' | 'body' | 'aux') =>
    roleSize(type, role, ctx.density ?? 1) * u * (ctx.textZoom ?? 1);
  const pad = theme.tokens.space.md * u;
  const radius = (theme.tokens.radius.card ?? 0) * u;
  const times = doc.times;
  const now = st && times ? sentenceAt(times, st.t) : -1;
  const body = useRef<HTMLDivElement>(null);
  const hold = useRef(0);
  const [open, setOpen] = useState<{ word: ReadingWord; host: Element } | null>(null);
  const mask = ctx.scriptMask;
  const [zoomed, setZoomed] = useState<{ src: string; caption?: string; host: Element } | null>(
    null,
  );
  /** Ảnh đứng sau `n` đoạn. */
  const pictures = (n: number) =>
    doc.images
      .filter((p) => p.after === n)
      .map((p) => (
        <figure
          key={p.id}
          className="lt-reading__figure"
          data-testid="reading-figure"
          style={{
            width: `${PICTURE_WIDTH[p.size]}%`,
            margin: `0 auto ${theme.tokens.space.sm * u}px`,
          }}
        >
          <button
            type="button"
            className="lt-reading__zoom"
            aria-label={`Phóng to ảnh${p.caption ? `: ${p.caption}` : ''}`}
            // Chừa sẵn chỗ theo tỉ lệ ảnh để tự cuộn không giật.
            style={{ aspectRatio: `${p.w} / ${p.h}` }}
            onClick={(e) => {
              const host = e.currentTarget.closest('.lt-frame');
              if (host) setZoomed({ src: p.src, caption: p.caption, host });
            }}
            // Phím cách không chuyển trang.
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && e.stopPropagation()}
          >
            <img
              src={p.src}
              alt={p.caption ?? ''}
              style={{ borderRadius: radius * 0.5 }}
              draggable={false}
            />
          </button>
          {p.caption && (
            <figcaption style={{ fontSize: size('aux'), color: colorOf(theme, 'muted') }}>
              {p.caption}
            </figcaption>
          )}
        </figure>
      ));

  const line = (i: number) => body.current?.querySelector<HTMLElement>(`[data-s="${i}"]`) ?? null;
  // Tự cuộn theo câu đang đọc; người dùng vừa cuộn tay thì tạm ngừng.
  useEffect(() => {
    const el = line(now);
    if (el && body.current && Date.now() >= hold.current) reveal(body.current, el);
  }, [now]);
  // Dẫn chứng vừa mở: cuộn tới câu mới đầu tiên.
  const seen = useRef<number[]>([]);
  const shown = doc.evidence.join(',');
  useEffect(() => {
    const fresh = doc.evidence.find((i) => !seen.current.includes(i));
    seen.current = doc.evidence;
    const el = fresh === undefined ? null : line(fresh);
    if (el && body.current) reveal(body.current, el);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);
  // "Xem trong bài".
  const focusAt = doc.focus?.at;
  const focusN = doc.focus?.n;
  useEffect(() => {
    const el = focusAt === undefined ? null : line(focusAt);
    if (el && body.current) reveal(body.current, el);
  }, [focusAt, focusN]);
  const pause = () => {
    hold.current = Date.now() + SCROLL_HOLD_MS;
  };

  const group = (g: Group, k: number, reading: boolean): ReactNode => {
    const nodes = g.runs.map((r, j) => {
      let node: ReactNode = r.t;
      if (r.u) node = <u>{node}</u>;
      if (r.i) node = <i>{node}</i>;
      if (r.b) node = <b>{node}</b>;
      return (
        <span key={j} style={r.c ? { color: colorOf(theme, r.c) } : undefined}>
          {node}
        </span>
      );
    });
    if (!g.mark) return <span key={k}>{nodes}</span>;
    if (g.mark.kind === 'hidden') {
      const key = g.mark.key;
      if (mask?.all || mask?.opened.includes(key)) return <span key={k}>{nodes}</span>;
      const show = () => mask?.open(key);
      return (
        <span
          key={k}
          className="lt-mask"
          data-testid="reading-mask"
          role="button"
          tabIndex={0}
          aria-label="Chữ bị che, bấm để hiện"
          style={{
            background: reading
              ? colorOf(theme, 'accent')
              : `color-mix(in srgb, ${colorOf(theme, 'ink')} 30%, transparent)`,
          }}
          // Bấm ô che chỉ mở ô, không nhảy âm.
          onClick={(e) => {
            e.stopPropagation();
            show();
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            e.stopPropagation();
            show();
          }}
        >
          <span className="lt-mask__text" aria-hidden="true">
            {nodes}
          </span>
        </span>
      );
    }
    const word = doc.words.find((w) => w.mark === g.mark!.word);
    // Từ chưa có nội dung hiện như chữ thường.
    if (!word) return <span key={k}>{nodes}</span>;
    const show = (el: Element) => {
      const host = el.closest('.lt-frame');
      if (host) setOpen({ word, host });
    };
    return (
      <span
        key={k}
        className="lt-reading__word"
        data-testid="reading-word"
        role="button"
        tabIndex={0}
        style={{ color: colors.word }}
        // Bấm từ mới không nhảy âm.
        onClick={(e) => {
          e.stopPropagation();
          show(e.currentTarget);
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          e.stopPropagation();
          show(e.currentTarget);
        }}
      >
        {nodes}
      </span>
    );
  };

  return (
    <div
      className="lt-scriptbox"
      data-testid="reading-box"
      style={{
        background: colorOf(theme, 'card'),
        color: colorOf(theme, 'ink'),
        fontFamily: fontFamily(theme.tokens.font.body),
        borderRadius: radius,
        boxShadow: `0 0 0 ${2 * u}px ${colorOf(theme, 'line')}`,
      }}
    >
      <div
        ref={body}
        className="lt-script__body"
        data-testid="reading-body"
        style={{
          // Khung rộng hơn một nửa thì chữ nằm ở cột giữa.
          padding: `${pad}px max(${pad}px, calc((100% - ${HALF_W * u}px) / 2 + ${pad}px))`,
          fontSize: size('body'),
          lineHeight: type.roles.body.line,
        }}
        onWheel={pause}
        onTouchMove={pause}
        onPointerDown={(e) => e.target === e.currentTarget && pause()}
      >
        {pictures(0)}
        {doc.blocks.map((b, i) => {
          const Tag = b.h ? (`h${b.h + 1}` as 'h2' | 'h3' | 'h4') : 'p';
          const role = b.h === 1 ? 'h2' : b.h === 2 ? 'h3' : 'body';
          return (
            <Fragment key={i}>
              <Tag
                style={{
                  margin: `0 0 ${theme.tokens.space.sm * u}px`,
                  fontSize: size(role),
                  fontWeight: b.h ? type.roles.h3.w : undefined,
                }}
              >
                {blockParts(b, i, doc.sentences).map((part, n) => {
                  const s = part.sentence;
                  if (s === null)
                    return <span key={n}>{part.groups.map((g, k) => group(g, k, false))}</span>;
                  const reading = s === now;
                  const proof = doc.evidence.includes(s);
                  const jump = times && track ? () => track.jump(times[s].t0) : null;
                  return (
                    <span
                      key={n}
                      className="lt-reading__sentence"
                      data-s={s}
                      data-on={reading ? '1' : undefined}
                      data-proof={proof ? '1' : undefined}
                      role={jump ? 'button' : undefined}
                      tabIndex={jump ? 0 : undefined}
                      title={jump ? 'Nghe từ câu này' : undefined}
                      style={{
                        background: reading ? colors.now : proof ? colors.evidence : undefined,
                        outline:
                          reading && proof ? `${3 * u}px solid ${colors.evidence}` : undefined,
                      }}
                      onClick={
                        jump
                          ? () => {
                              hold.current = 0;
                              jump();
                            }
                          : undefined
                      }
                      onKeyDown={
                        jump
                          ? (e) => {
                              if (e.key !== 'Enter' && e.key !== ' ') return;
                              e.preventDefault();
                              // Phím cách không chuyển trang.
                              e.stopPropagation();
                              jump();
                            }
                          : undefined
                      }
                    >
                      {part.groups.map((g, k) => group(g, k, reading))}
                    </span>
                  );
                })}
              </Tag>
              {pictures(i + 1)}
            </Fragment>
          );
        })}
        {doc.source && (
          <p
            data-testid="reading-source-line"
            style={{ fontSize: size('aux'), color: colorOf(theme, 'muted') }}
          >
            {doc.source}
          </p>
        )}
      </div>
      {open &&
        createPortal(
          <WordCard
            key={open.word.mark}
            word={open.word}
            ctx={ctx}
            playing={!!st && !st.paused}
            onSpeak={() => track?.pause()}
            onClose={() => setOpen(null)}
          />,
          open.host,
        )}
      {zoomed &&
        createPortal(<Zoomed {...zoomed} ctx={ctx} onClose={() => setZoomed(null)} />, zoomed.host)}
    </div>
  );
}

/** Ảnh minh họa phóng to: đóng bằng ✕, Esc hoặc bấm nền; âm không dừng. */
function Zoomed({
  src,
  caption,
  ctx,
  onClose,
}: {
  src: string;
  caption?: string;
  ctx: ViewCtx;
  onClose: () => void;
}) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close.current();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);
  return (
    <div
      className="lt-reading__zoomed"
      role="dialog"
      aria-label={caption ?? 'Ảnh minh họa'}
      data-testid="reading-zoomed"
      style={{
        background: `color-mix(in srgb, ${colorOf(theme, 'overlay')} 80%, transparent)`,
        padding: 40 * u,
        gap: 16 * u,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <img src={src} alt={caption ?? ''} />
      {caption && (
        <p
          style={{
            margin: 0,
            padding: `${8 * u}px ${20 * u}px`,
            borderRadius: 999,
            background: colorOf(theme, 'card'),
            color: colorOf(theme, 'ink'),
            fontFamily: fontFamily(theme.tokens.font.body),
            fontSize: roleSize(type, 'body', 1) * u,
          }}
        >
          {caption}
        </p>
      )}
      <button
        type="button"
        className="lt-btn lt-reading__close"
        aria-label="Đóng ảnh"
        title="Đóng"
        autoFocus
        data-testid="reading-zoomed-close"
        onClick={onClose}
        style={{
          border: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
          background: colorOf(theme, 'card'),
          color: colorOf(theme, 'ink'),
          borderRadius: 999,
          top: 24 * u,
          right: 24 * u,
          width: 64 * u,
          height: 64 * u,
          padding: 16 * u,
        }}
      >
        <LectureIcon name="close" />
      </button>
    </div>
  );
}

/** Khung từ mới ở góc phải: ảnh, từ, phiên âm, giải thích, nghe từ và nghe giải thích. */
function WordCard({
  word,
  ctx,
  playing,
  onSpeak,
  onClose,
}: {
  word: ReadingWord;
  ctx: ViewCtx;
  /** Bài đang phát: âm của khung dừng. */
  playing: boolean;
  onSpeak: () => void;
  onClose: () => void;
}) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  const size = (role: 'h2' | 'body' | 'label') => roleSize(type, role, 1) * u;
  const box = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLAudioElement | null>(null);
  const hush = () => {
    clip.current?.pause();
    clip.current = null;
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  };
  useEffect(() => hush, []);
  useEffect(() => {
    if (playing) hush();
  }, [playing]);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Esc đóng khung này trước, không lùi tiếp.
      e.stopPropagation();
      close.current();
    };
    const out = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!box.current?.contains(t) && !t.closest('.lt-reading__word')) close.current();
    };
    window.addEventListener('keydown', key, true);
    document.addEventListener('pointerdown', out, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      document.removeEventListener('pointerdown', out, true);
    };
  }, []);
  /** Tệp âm nếu có; chưa có thì giọng máy của trình duyệt đọc. */
  const say = (url: string | null, text: string) => {
    onSpeak();
    hush();
    if (url) {
      clip.current = new Audio(url);
      void clip.current.play().catch(() => undefined);
    } else if (typeof speechSynthesis !== 'undefined') {
      const line = new SpeechSynthesisUtterance(text);
      line.lang = 'en-US';
      speechSynthesis.speak(line);
    }
  };
  const pill = {
    border: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
    background: colorOf(theme, 'card'),
    color: colorOf(theme, 'ink'),
    borderRadius: 999,
  };
  const listen = (id: string, label: string, url: string | null, text: string) => (
    <button
      type="button"
      className="lt-btn lt-reading__listen"
      data-testid={id}
      disabled={!url && !text}
      onClick={() => say(url, text)}
      style={{
        ...pill,
        height: 56 * u,
        gap: 10 * u,
        padding: `0 ${20 * u}px`,
        fontSize: size('label'),
      }}
    >
      <span style={{ width: 28 * u, height: 28 * u }}>
        <LectureIcon name="volume" />
      </span>
      {label}
    </button>
  );
  return (
    <div
      ref={box}
      className="lt-reading__card"
      role="dialog"
      aria-label={`Từ mới: ${word.word}`}
      data-testid="reading-card"
      style={{
        right: 40 * u,
        bottom: (1080 - BAR_Y + 24) * u,
        width: 520 * u,
        maxHeight: (BAR_Y - 160) * u,
        gap: 14 * u,
        padding: 28 * u,
        borderRadius: (theme.tokens.radius.card ?? 0) * u,
        background: colorOf(theme, 'card'),
        color: colorOf(theme, 'ink'),
        boxShadow: `0 0 0 ${2 * u}px ${colorOf(theme, 'line')}, 0 ${12 * u}px ${40 * u}px color-mix(in srgb, ${colorOf(theme, 'overlay')} 25%, transparent)`,
        fontFamily: fontFamily(theme.tokens.font.body),
      }}
    >
      <button
        type="button"
        className="lt-btn lt-reading__close"
        aria-label="Đóng"
        title="Đóng"
        data-testid="reading-card-close"
        onClick={onClose}
        style={{
          ...pill,
          top: 12 * u,
          right: 12 * u,
          width: 56 * u,
          height: 56 * u,
          padding: 14 * u,
        }}
      >
        <LectureIcon name="close" />
      </button>
      {word.image && (
        <img
          src={word.image}
          alt=""
          style={{ maxHeight: 300 * u, borderRadius: (theme.tokens.radius.card ?? 0) * u * 0.5 }}
        />
      )}
      <strong style={{ fontSize: size('h2'), paddingRight: 64 * u }}>{word.word}</strong>
      {word.ipa && (
        <span style={{ fontSize: size('body'), color: colorOf(theme, 'muted') }}>{word.ipa}</span>
      )}
      {word.explain && <p style={{ margin: 0, fontSize: size('body') }}>{word.explain}</p>}
      <div className="lt-reading__actions" style={{ gap: 14 * u }}>
        {listen('reading-say-word', 'Nghe từ', word.wordAudio, word.word)}
        {word.explain &&
          listen('reading-say-explain', 'Nghe giải thích', word.explainAudio, word.explain)}
      </div>
    </div>
  );
}
