// Bài đọc Reading khi dạy (SPEC §11.7): tô cả câu đang đọc và tự cuộn, bấm câu thì phát từ đó, từ ẩn che, từ mới
// mở khung ở góc phải, tô câu dẫn chứng, ảnh minh họa (bấm để phóng to), Nguồn ở cuối bài.
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { sentenceAt } from '../core/readingKit';
import { DEFAULT_TYPE, roleSize, typeOf } from '../core/typeScale';
import type { Obj } from '../core/types';
import { useObjTrack, useTrack } from './AudioTrack';
import { FRAME_PAD, HALF_W } from './frame/audioFrame';
import type { ReadingDoc, ReadingWord } from './frame/readingFrame';
import { LectureIcon } from './icons';
import type { ViewCtx } from './ObjectView';
import { ReadingFigure } from './ReadingFigure';
import {
  blockParts,
  EDGE,
  placeCard,
  spokenWord,
  wordLens,
  type Anchor,
  type Group,
} from './readingPieces';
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
  const [open, setOpen] = useState<{ word: ReadingWord; host: Element; anchor: Anchor } | null>(
    null,
  );
  const mask = ctx.scriptMask;
  const [zoomed, setZoomed] = useState<{ src: string; caption?: string; host: Element } | null>(
    null,
  );
  /** Icon nhỏ "toàn màn hình" ở góc ảnh. */
  const fullStyle: CSSProperties = {
    top: 8 * u,
    right: 8 * u,
    width: 44 * u,
    height: 44 * u,
    padding: 10 * u,
    border: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
    background: colorOf(theme, 'card'),
    color: colorOf(theme, 'ink'),
    borderRadius: 999,
  };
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
            width: `${p.width}%`,
            margin: `0 auto ${theme.tokens.space.sm * u}px`,
          }}
        >
          <div className="lt-reading__pic">
            {/* Khung chừa sẵn chỗ đúng tỷ lệ để tự cuộn không giật. */}
            <ReadingFigure picture={p} src={p.src} alt={p.caption ?? ''} theme={theme} scale={u} />
            <button
              type="button"
              className="lt-btn lt-reading__full"
              aria-label={`Xem ảnh toàn màn hình${p.caption ? `: ${p.caption}` : ''}`}
              title="Xem toàn màn hình"
              data-testid="reading-figure-full"
              onClick={(e) => {
                const host = e.currentTarget.closest('.lt-frame');
                if (host) setZoomed({ src: p.src, caption: p.caption, host });
              }}
              style={fullStyle}
            >
              <LectureIcon name="expand" />
            </button>
          </div>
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
  // Phím cách: tạm dừng / phát tiếp audio bài đọc (không khi đang gõ, đang ở nút, hay có ảnh / khung từ mới mở).
  const space = useRef<() => boolean>(() => false);
  useEffect(() => {
    space.current = () => {
      if (!track) return false;
      // Đang xem ảnh / khung từ mới: phím cách không làm gì (cũng không chuyển slide).
      if (open || zoomed) return true;
      if (st && !st.paused) track.pause();
      else track.play();
      return true;
    };
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(t.tagName))
      )
        return;
      if (!space.current()) return;
      e.preventDefault();
      // Không chuyển slide.
      e.stopPropagation();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);

  /** Tô từng chữ đang đọc: `k` là chữ đang đọc, `n` đếm chữ đã đi qua, `in` đang ở giữa một chữ. */
  type Spoken = { k: number; n: number; in: boolean };
  const spoken = (wm: Spoken | null, text: string): ReactNode => {
    if (!wm) return text;
    return text.split(/(\s+)/).map((piece, i) => {
      if (!piece) return null;
      if (/^\s+$/.test(piece)) {
        wm.in = false;
        return piece;
      }
      if (!wm.in) {
        wm.n++;
        wm.in = true;
      }
      if (wm.n !== wm.k) return piece;
      return (
        <span
          key={i}
          className="lt-reading__spoken"
          data-testid="reading-spoken"
          style={{
            background: colorOf(theme, 'accent'),
            color: colorOf(theme, 'onAccent'),
            borderRadius: radius * 0.25,
          }}
        >
          {piece}
        </span>
      );
    });
  };
  const group = (g: Group, k: number, reading: boolean, wm: Spoken | null = null): ReactNode => {
    const nodes = g.runs.map((r, j) => {
      let node: ReactNode = spoken(wm, r.t);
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
      if (!host) return;
      // Vị trí của từ trong khung dạy (px của khung; khung có thể bị co dãn).
      const h = host.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const f = host instanceof HTMLElement && host.offsetWidth ? h.width / host.offsetWidth : 1;
      setOpen({
        word,
        host,
        anchor: {
          x: (r.left - h.left) / f,
          y: (r.top - h.top) / f,
          w: r.width / f,
          h: r.height / f,
          hostW: h.width / f,
          hostH: h.height / f,
        },
      });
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
        padding: `${FRAME_PAD * u}px 0`,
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
                  // Câu đang đọc có mốc từng từ thì tô từng chữ (như Audio tương tác), vẫn tô cả câu.
                  const wm: Spoken | null =
                    reading && times && st && doc.heard
                      ? {
                          k: spokenWord(
                            wordLens(
                              part.groups.map((g) => g.runs.map((r) => r.t).join('')).join(''),
                            ),
                            doc.heard,
                            times[s],
                            st.t,
                          ),
                          n: -1,
                          in: false,
                        }
                      : null;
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
                      {part.groups.map((g, k) => group(g, k, reading, wm))}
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
            anchor={open.anchor}
            ctx={ctx}
            playing={!!st && !st.paused}
            onSpeak={() => track?.pause()}
            onFull={() =>
              open.word.image &&
              setZoomed({ src: open.word.image, caption: open.word.word, host: open.host })
            }
            fullStyle={fullStyle}
            onClose={() => setOpen(null)}
          />,
          open.host,
        )}
      {zoomed &&
        createPortal(<Zoomed {...zoomed} ctx={ctx} onClose={() => setZoomed(null)} />, zoomed.host)}
    </div>
  );
}

/** Cỡ phóng tối đa của ảnh toàn màn hình. */
const VIEW_MAX = 8;

/**
 * Ảnh xem toàn màn hình: thu phóng bằng con lăn hoặc nút +/−, kéo để dời tâm khi đã phóng; đóng bằng ✕, Esc hoặc
 * bấm nền; âm không dừng.
 */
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
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const zoomBy = (f: number) =>
    setView((v) => {
      const k = Math.min(VIEW_MAX, Math.max(1, v.k * f));
      // Về 1 thì ảnh về giữa khung.
      return k === 1 ? { k, x: 0, y: 0 } : { ...v, k };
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
  // Con lăn phóng / thu (không cuộn bài bên dưới).
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);
  const drag = (e: PointerEvent<HTMLImageElement>) => {
    if (view.k <= 1) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const start = { x: e.clientX, y: e.clientY, v: view };
    // Toạ độ chuột là px màn hình; khung dạy có thể co dãn.
    const host = box.current;
    const f = host && host.offsetWidth ? host.getBoundingClientRect().width / host.offsetWidth : 1;
    const move = (ev: globalThis.PointerEvent) =>
      setView({
        ...start.v,
        x: start.v.x + (ev.clientX - start.x) / f,
        y: start.v.y + (ev.clientY - start.y) / f,
      });
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
  };
  const pill = {
    border: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
    background: colorOf(theme, 'card'),
    color: colorOf(theme, 'ink'),
    borderRadius: 999,
  };
  const round = { ...pill, width: 64 * u, height: 64 * u, padding: 16 * u };
  return (
    <div
      ref={box}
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
      <img
        src={src}
        alt={caption ?? ''}
        data-testid="reading-zoomed-img"
        data-k={view.k.toFixed(2)}
        draggable={false}
        onPointerDown={drag}
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
          cursor: view.k > 1 ? 'grab' : 'default',
          touchAction: 'none',
        }}
      />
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
      <div className="lt-reading__zoombar" style={{ gap: 12 * u, bottom: 24 * u }}>
        <button
          type="button"
          className="lt-btn"
          aria-label="Thu nhỏ"
          title="Thu nhỏ"
          data-testid="reading-zoomed-out"
          disabled={view.k <= 1}
          onClick={() => zoomBy(1 / 1.5)}
          style={round}
        >
          <LectureIcon name="zoomOut" />
        </button>
        <button
          type="button"
          className="lt-btn"
          aria-label="Vừa khung"
          title="Về cỡ vừa khung"
          data-testid="reading-zoomed-reset"
          onClick={() => setView({ k: 1, x: 0, y: 0 })}
          style={{
            ...pill,
            height: 64 * u,
            padding: `0 ${22 * u}px`,
            fontSize: roleSize(type, 'aux', 1) * u,
          }}
        >
          {Math.round(view.k * 100)} %
        </button>
        <button
          type="button"
          className="lt-btn"
          aria-label="Phóng to"
          title="Phóng to"
          data-testid="reading-zoomed-in"
          disabled={view.k >= VIEW_MAX}
          onClick={() => zoomBy(1.5)}
          style={round}
        >
          <LectureIcon name="zoomIn" />
        </button>
      </div>
      <button
        type="button"
        className="lt-btn lt-reading__close"
        aria-label="Đóng ảnh"
        title="Đóng"
        autoFocus
        data-testid="reading-zoomed-close"
        onClick={onClose}
        style={{ ...round, top: 24 * u, right: 24 * u }}
      >
        <LectureIcon name="close" />
      </button>
    </div>
  );
}

/** Khung từ mới nổi gần từ, nền tối phủ khung: ảnh 4:3 sát mép trên, từ, phiên âm, giải thích; loa trước chữ. */
function WordCard({
  word,
  anchor,
  ctx,
  playing,
  onSpeak,
  onFull,
  fullStyle,
  onClose,
}: {
  word: ReadingWord;
  anchor: Anchor;
  ctx: ViewCtx;
  /** Bài đang phát: âm của khung dừng. */
  playing: boolean;
  onSpeak: () => void;
  /** Mở ảnh từ mới toàn màn hình. */
  onFull: () => void;
  fullStyle: CSSProperties;
  onClose: () => void;
}) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  // Cùng thang cỡ chữ với bài đọc: từ như tiêu đề nhỏ, phiên âm chữ phụ, giải thích như chữ thường.
  const size = (role: 'h3' | 'body' | 'aux') =>
    roleSize(type, role, ctx.density ?? 1) * u * (ctx.textZoom ?? 1);
  const box = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLAudioElement | null>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const width = 520 * u;
  // Đo khung rồi đặt gần từ; hiện sau khi có chỗ để không nhảy.
  useLayoutEffect(() => {
    const h = box.current?.offsetHeight ?? 0;
    setAt(placeCard(anchor, width, h));
  }, [anchor, width]);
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
      // Đang xem ảnh toàn màn hình thì Esc đóng ảnh trước.
      if (box.current?.closest('.lt-frame')?.querySelector('[data-testid="reading-zoomed"]'))
        return;
      // Esc đóng khung này trước, không lùi tiếp.
      e.stopPropagation();
      close.current();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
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
  /** Nút loa tròn đứng trước chữ của nó. */
  const speaker = (id: string, label: string, url: string | null, text: string) => (
    <button
      type="button"
      className="lt-btn lt-reading__listen"
      data-testid={id}
      aria-label={label}
      title={label}
      disabled={!url && !text}
      onClick={() => say(url, text)}
      style={{ ...pill, width: 52 * u, height: 52 * u, padding: 13 * u, flex: 'none' }}
    >
      <LectureIcon name="volume" />
    </button>
  );
  const radius = (theme.tokens.radius.card ?? 0) * u;
  return (
    <div
      className="lt-reading__backdrop"
      data-testid="reading-backdrop"
      style={{ background: `color-mix(in srgb, ${colorOf(theme, 'overlay')} 60%, transparent)` }}
      // Bấm nền tối thì đóng; không chạm được nội dung bên dưới.
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        ref={box}
        className="lt-reading__card"
        role="dialog"
        aria-modal="true"
        aria-label={`Từ mới: ${word.word}`}
        data-testid="reading-card"
        style={{
          left: at?.left ?? 0,
          top: at?.top ?? 0,
          visibility: at ? 'visible' : 'hidden',
          width,
          maxHeight: anchor.hostH - 2 * EDGE,
          borderRadius: radius,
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
            width: 52 * u,
            height: 52 * u,
            padding: 13 * u,
          }}
        >
          <LectureIcon name="close" />
        </button>
        {word.image && (
          // Ảnh 4:3 sát mép trên, trái, phải của khung (khung cắt góc theo bo).
          <div className="lt-reading__pic">
            <img
              src={word.image}
              alt=""
              data-testid="reading-card-image"
              style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }}
            />
            <button
              type="button"
              className="lt-btn lt-reading__full"
              aria-label="Xem ảnh toàn màn hình"
              title="Xem toàn màn hình"
              data-testid="reading-card-full"
              onClick={onFull}
              style={fullStyle}
            >
              <LectureIcon name="expand" />
            </button>
          </div>
        )}
        <div className="lt-reading__text" style={{ gap: 14 * u, padding: 28 * u }}>
          <div className="lt-reading__row" style={{ gap: 14 * u }}>
            {speaker('reading-say-word', 'Nghe từ', word.wordAudio, word.word)}
            <div className="lt-reading__col" style={{ gap: 4 * u }}>
              <strong style={{ fontSize: size('h3'), fontWeight: type.roles.h3.w }}>
                {word.word}
              </strong>
              {word.ipa && (
                <span style={{ fontSize: size('aux'), color: colorOf(theme, 'muted') }}>
                  {word.ipa}
                </span>
              )}
            </div>
          </div>
          {word.explain && (
            <div className="lt-reading__row" style={{ gap: 14 * u }}>
              {speaker('reading-say-explain', 'Nghe giải thích', word.explainAudio, word.explain)}
              <p style={{ margin: 0, fontSize: size('body') }}>{word.explain}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
