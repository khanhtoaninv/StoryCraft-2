// Danh sách dòng script chạy theo âm (SPEC §10.4, §12.4, §11.7): dùng chung cho khung Script nổi và khối script
// đặt cố định trên slide. Vị trí tô lấy từ đồng hồ của chính tệp âm (`t`), nên đổi tốc độ phát không lệch.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { hasMarks } from '../core/scriptMask';
import type { AudioScript, Theme } from '../core/types';
import { RichText, runNode } from './RichText';
import {
  activeLine,
  activeWord,
  isTimed,
  lineWords,
  maskPieces,
  wordPieces,
  wordStarts,
  type MaskPiece,
} from './script';
import { colorOf } from './theme';

/** Trạng thái che chữ trong ngoặc: mở tất cả, hoặc mở từng ô (khóa "dòng:ô"). */
export interface ScriptMask {
  all: boolean;
  opened: readonly string[];
  open: (key: string) => void;
}

/** Người dùng cuộn tay thì tạm ngừng tự cuộn trong khoảng này (ms). */
export const SCROLL_HOLD_MS = 4000;

export function ScriptLines({
  theme,
  u,
  script,
  t,
  fontSize,
  padding,
  lineHeight = 1.5,
  onJump,
  mask,
  testId = 'script-body',
}: {
  theme: Theme;
  u: number;
  script: AudioScript;
  /** Vị trí đang phát (giây); null khi tệp không phát. */
  t: number | null;
  fontSize: number;
  padding: string;
  lineHeight?: number;
  /** Bấm một dòng có thời gian; vắng mặt thì không bấm được. */
  onJump?: (t: number) => void;
  /** Vắng mặt: khối tự giữ (mở lên là đang che). */
  mask?: ScriptMask;
  testId?: string;
}) {
  const sp = theme.tokens.space;
  const lines = script.lines;
  const cur = t === null ? -1 : activeLine(lines, t);

  const [opened, setOpened] = useState<string[]>([]);
  const cover: ScriptMask = mask ?? {
    all: false,
    opened,
    open: (key) => setOpened((o) => [...o, key]),
  };

  // Dòng đang đọc luôn ở vị trí thứ 2 của khung (dòng vừa đọc nằm trên); dòng đầu nằm trên cùng. Người dùng
  // vừa cuộn tay thì tạm ngừng.
  const bodyRef = useRef<HTMLDivElement>(null);
  const tail = useRef<HTMLDivElement>(null);
  const hold = useRef(0);
  const timedScript = lines.some(isTimed);
  // Khoảng trống cuối bài để dòng cuối vẫn lên được vị trí thứ 2.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const fit = () => {
      if (tail.current) tail.current.style.height = `${body.clientHeight}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(body);
    return () => ro.disconnect();
  }, [timedScript]);
  useEffect(() => {
    const body = bodyRef.current;
    const el = body?.querySelector<HTMLElement>(`[data-line="${cur}"]`);
    if (!body || !el || Date.now() < hold.current) return;
    const pad = parseFloat(getComputedStyle(body).paddingTop) || 0;
    const prev = body.querySelector<HTMLElement>(`[data-line="${cur - 1}"]`);
    const second = prev ? prev.offsetTop - pad : 0;
    // Dòng trên quá dài thì cuộn thêm cho thấy trọn dòng đang đọc.
    const visible = el.offsetTop + el.offsetHeight - body.clientHeight + pad;
    body.scrollTo({ top: Math.max(0, Math.min(el.offsetTop - pad, Math.max(second, visible))) });
  }, [cur, fontSize, padding]);
  const pause = () => {
    hold.current = Date.now() + SCROLL_HOLD_MS;
  };

  const accent = colorOf(theme, 'accent');
  const lineStyle = (i: number, timed: boolean): CSSProperties => {
    const on = i === cur;
    // Có dòng đang đọc thì các dòng khác mỏng và mờ hơn (SPEC §10.4).
    const dim = cur >= 0 && !on;
    return {
      fontSize,
      lineHeight,
      margin: `0 0 ${sp.sm * u}px`,
      padding: `${sp.xs * u}px ${sp.sm * u}px`,
      borderRadius: (theme.tokens.radius.card ?? 0) * u * 0.4,
      background: on ? `color-mix(in srgb, ${accent} 22%, transparent)` : 'transparent',
      opacity: dim ? 0.55 : 1,
      fontWeight: dim ? 300 : undefined,
      cursor: timed && onJump ? 'pointer' : 'default',
      transition: 'opacity 0.2s',
    };
  };
  const wordOn: CSSProperties = {
    background: accent,
    color: colorOf(theme, 'onAccent'),
    borderRadius: (theme.tokens.radius.card ?? 0) * u * 0.25,
  };
  /**
   * Dòng đang đọc của script có thời gian từng từ thì tô từng từ (giữ định dạng của chữ). Phần trong ngoặc bị
   * che: ô rộng đúng bằng chữ, đọc tới thì tô ô, không lộ chữ.
   */
  const lineBody = (i: number) => {
    const l = lines[i];
    const timing = i === cur && t !== null && !!script.words?.length;
    if (!timing && !hasMarks(l.html)) return <RichText content={l.html} theme={theme} />;
    const { pieces, lens } = wordPieces(l.html);
    const k =
      timing && lens.length ? activeWord(wordStarts(l, lineWords(script.words, l), lens), t!) : -1;
    const groups: MaskPiece[][] = [];
    for (const p of maskPieces(pieces)) {
      const last = groups.at(-1);
      if (last && last[0].mask === p.mask) last.push(p);
      else groups.push([p]);
    }
    let n = 0;
    return groups.map((g) => {
      const key = `${i}:${g[0].mask}`;
      const hidden = g[0].mask !== null && !cover.all && !cover.opened.includes(key);
      const nodes: ReactNode[] = g.map((p) => {
        const j = n++;
        if (p.word < 0 || !timing || hidden) return runNode(p.run, theme, j, p.text);
        return runNode(p.run, theme, j, p.text, p.word === k ? wordOn : undefined, {
          'data-word': String(p.word),
          'data-on': p.word === k ? '1' : undefined,
        });
      });
      if (!hidden) return nodes;
      const on = k >= 0 && g.some((p) => p.word === k);
      const open = () => cover.open(key);
      return (
        <span
          key={key}
          className="lt-mask"
          data-testid="script-mask-box"
          data-on={on ? '1' : undefined}
          role="button"
          tabIndex={0}
          aria-label="Chữ bị che, bấm để hiện"
          style={{
            background: on
              ? accent
              : `color-mix(in srgb, ${colorOf(theme, 'ink')} 30%, transparent)`,
          }}
          // Bấm ô che chỉ mở ô, không nhảy âm theo dòng.
          onClick={(e) => {
            e.stopPropagation();
            open();
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            e.stopPropagation();
            open();
          }}
        >
          <span className="lt-mask__text" aria-hidden="true">
            {nodes}
          </span>
        </span>
      );
    });
  };

  return (
    <div
      className="lt-script__body"
      ref={bodyRef}
      data-testid={testId}
      style={{ padding }}
      onWheel={pause}
      onTouchMove={pause}
      // Nắm thanh cuộn (bấm đúng vào khung, không phải vào dòng).
      onPointerDown={(e) => e.target === e.currentTarget && pause()}
    >
      {lines.map((l, i) => {
        const timed = isTimed(l) && !!onJump;
        const jump = () => {
          hold.current = 0;
          onJump?.(l.t0);
        };
        return (
          <p
            key={i}
            className="lt-script__line"
            data-line={i}
            data-on={i === cur ? '1' : undefined}
            data-dim={cur >= 0 && i !== cur ? '1' : undefined}
            role={timed ? 'button' : undefined}
            tabIndex={timed ? 0 : undefined}
            title={timed ? 'Nghe từ dòng này' : undefined}
            style={lineStyle(i, timed)}
            onClick={timed ? jump : undefined}
            onKeyDown={
              timed
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      jump();
                    }
                  }
                : undefined
            }
          >
            {lineBody(i)}
          </p>
        );
      })}
      {timedScript && <div ref={tail} aria-hidden="true" />}
    </div>
  );
}
