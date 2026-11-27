// Danh sách dòng script chạy theo âm (SPEC §10.4, §12.4, §11.7): dùng chung cho khung Script nổi và khối script
// đặt cố định trên slide. Vị trí tô lấy từ đồng hồ của chính tệp âm (`t`), nên đổi tốc độ phát không lệch.
import { useEffect, useRef, type CSSProperties } from 'react';
import type { AudioScript, Theme } from '../core/types';
import { RichText, runNode } from './RichText';
import { activeLine, activeWord, isTimed, lineWords, wordPieces, wordStarts } from './script';
import { colorOf } from './theme';

/** Người dùng cuộn tay thì tạm ngừng tự cuộn trong khoảng này (ms). */
export const SCROLL_HOLD_MS = 4000;

export function ScriptLines({
  theme,
  u,
  script,
  t,
  fontSize,
  padding,
  onJump,
  testId = 'script-body',
}: {
  theme: Theme;
  u: number;
  script: AudioScript;
  /** Vị trí đang phát (giây); null khi tệp không phát. */
  t: number | null;
  fontSize: number;
  padding: string;
  /** Bấm một dòng có thời gian; vắng mặt thì không bấm được. */
  onJump?: (t: number) => void;
  testId?: string;
}) {
  const sp = theme.tokens.space;
  const lines = script.lines;
  const cur = t === null ? -1 : activeLine(lines, t);

  // Dòng đang đọc luôn nằm trong vùng nhìn thấy của khối script, trừ lúc người dùng vừa cuộn tay.
  const bodyRef = useRef<HTMLDivElement>(null);
  const hold = useRef(0);
  useEffect(() => {
    const body = bodyRef.current;
    const el = body?.querySelector<HTMLElement>(`[data-line="${cur}"]`);
    if (!body || !el || Date.now() < hold.current) return;
    const top = el.offsetTop;
    if (top < body.scrollTop || top + el.offsetHeight > body.scrollTop + body.clientHeight)
      body.scrollTo({ top: Math.max(0, top - body.clientHeight / 3) });
  }, [cur]);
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
      lineHeight: 1.5,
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
  /** Dòng đang đọc của script có thời gian từng từ thì tô từng từ (giữ định dạng của chữ). */
  const lineBody = (i: number) => {
    const l = lines[i];
    if (i === cur && t !== null && script.words?.length) {
      const { pieces, lens } = wordPieces(l.html);
      if (lens.length) {
        const k = activeWord(wordStarts(l, lineWords(script.words, l), lens), t);
        return pieces.map((p, j) =>
          p.word < 0
            ? runNode(p.run, theme, j, p.text)
            : runNode(p.run, theme, j, p.text, p.word === k ? wordOn : undefined, {
                'data-word': String(p.word),
                'data-on': p.word === k ? '1' : undefined,
              }),
        );
      }
    }
    return <RichText content={l.html} theme={theme} />;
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
    </div>
  );
}
