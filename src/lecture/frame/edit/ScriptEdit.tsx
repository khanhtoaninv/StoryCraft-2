// Các dòng script trên khung sửa (SPEC §11.8 "chữ theo dòng"): bấm là chọn; chữ che hiện cho người soạn kèm dấu
// cho biết khi dạy sẽ ẩn ("Hiện chữ" ở menu khung tắt thì xem như khi dạy).
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { DEFAULT_TYPE, densityK, roleSize, typeOf } from '../../../core/typeScale';
import type { AudioScript, Theme } from '../../../core/types';
import { runNode } from '../../RichText';
import { activeLine, maskPieces, wordPieces, type MaskPiece } from '../../script';
import { colorOf, fontFamily } from '../../theme';
import { useTrack } from '../../AudioTrack';
import type { TrackAudio } from '../../track';
import { AUDIO_DENSITY } from '../audioFrame';
import type { FrameRect } from '../types';
import { GrowField, typingSize } from './GrowField';

/** Gõ ngay trên khung. */
export interface ScriptTyping {
  scale: number;
  locked: boolean;
  onText: (i: number, value: string) => void;
  onKey: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
  onField: (el: HTMLTextAreaElement) => void;
  /** Bấm lại mục đang chọn. */
  onAgain: () => void;
}

/** Ô "Dán chữ" trên khung. */
export interface ScriptPaste {
  value: string;
  disabled: boolean;
  onChange: (v: string) => void;
  onAlign: () => void;
}

function lineBody(html: string, theme: Theme, marked: boolean) {
  const groups: MaskPiece[][] = [];
  for (const p of maskPieces(wordPieces(html).pieces)) {
    const last = groups.at(-1);
    if (last && last[0].mask === p.mask) last.push(p);
    else groups.push([p]);
  }
  let n = 0;
  return groups.map((g, i) => {
    const nodes: ReactNode[] = g.map((p) => runNode(p.run, theme, n++, p.text));
    if (g[0].mask === null) return nodes;
    return marked ? (
      <span key={i} className="lt-marked" data-testid="script-marked">
        {nodes}
      </span>
    ) : (
      <span
        key={i}
        className="lt-mask lt-mask--still"
        data-testid="script-mask-box"
        style={{ background: `color-mix(in srgb, ${colorOf(theme, 'ink')} 30%, transparent)` }}
      >
        <span className="lt-mask__text">{nodes}</span>
      </span>
    );
  });
}

export function ScriptEdit({
  theme,
  u,
  rect,
  script,
  zoom,
  marked,
  selected,
  reveal,
  track,
  onPick,
  typing,
  paste,
}: {
  typing: ScriptTyping;
  /** Đang dán chữ: ô dán thế chỗ các dòng. */
  paste: ScriptPaste | null;
  theme: Theme;
  u: number;
  rect: FrameRect;
  script: AudioScript | null;
  zoom: number;
  /** Chữ che hiện kèm dấu. */
  marked: boolean;
  /** Dòng đang chọn (null = không chọn dòng nào). */
  selected: number | null;
  /** Đổi thì cuộn tới dòng đang chọn. */
  reveal: number;
  track: TrackAudio | null;
  onPick: (i: number) => void;
}) {
  const { st } = useTrack(track);
  const lines = script?.lines ?? [];
  const playing = st ? activeLine(lines, st.t) : -1;
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  const fontSize = roleSize(type, 'body', densityK(type, AUDIO_DENSITY)) * u * zoom;
  const sp = theme.tokens.space;
  const box = useRef<HTMLDivElement>(null);
  // Chỉ cuộn trong khối script, không cuộn trang.
  const show = (i: number | null) => {
    const body = box.current;
    const el = i === null ? null : body?.querySelector<HTMLElement>(`[data-line="${i}"]`);
    if (!body || !el) return;
    if (el.offsetTop < body.scrollTop) body.scrollTop = el.offsetTop;
    else if (el.offsetTop + el.offsetHeight > body.scrollTop + body.clientHeight)
      body.scrollTop = el.offsetTop + el.offsetHeight - body.clientHeight;
  };
  useEffect(() => {
    show(selected);
  }, [reveal, selected]);
  useEffect(() => {
    if (playing >= 0) show(playing);
  }, [playing]);
  return (
    <div
      className="lt-script__body lt-editscript"
      data-testid="script-box"
      data-scrollbox="script"
      ref={box}
      style={{
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        color: colorOf(theme, 'ink'),
        fontFamily: fontFamily(theme.tokens.font.body),
      }}
    >
      {paste && (
        <div className="lt-editpaste" style={{ fontSize: typingSize(fontSize, typing.scale) }}>
          <label htmlFor="lt-paste">Chữ của bài nghe (mỗi dòng một dòng script)</label>
          <textarea
            id="lt-paste"
            data-own-undo="1"
            data-field="1"
            data-testid="audio-paste-text"
            readOnly={typing.locked}
            value={paste.value}
            onChange={(e) => paste.onChange(e.target.value)}
          />
          <button
            type="button"
            className="lt-btn lt-editbtn"
            data-testid="audio-paste-frame"
            disabled={paste.disabled}
            onClick={paste.onAlign}
          >
            Canh thời gian theo âm
          </button>
        </div>
      )}
      {(paste ? [] : lines).map((l, i) => {
        const style = {
          fontSize,
          lineHeight: type.roles.body.line,
          marginBottom: sp.sm * u,
          padding: `${sp.xs * u}px ${sp.sm * u}px`,
          borderRadius: (theme.tokens.radius.card ?? 0) * u * 0.4,
          background:
            playing === i
              ? `color-mix(in srgb, ${colorOf(theme, 'accent')} 22%, transparent)`
              : undefined,
        };
        if (selected === i)
          return (
            <div
              key={i}
              className="lt-editline"
              data-line={i}
              data-on="1"
              data-now={playing === i ? '1' : undefined}
              style={style}
              onClick={typing.onAgain}
            >
              <GrowField
                className="lt-editfield"
                aria-label={`Dòng ${i + 1}`}
                data-row={i}
                data-testid="audio-line"
                readOnly={typing.locked}
                value={l.html}
                style={{ fontSize: typingSize(fontSize, typing.scale) }}
                onFocus={(e) => typing.onField(e.currentTarget)}
                onChange={(e) => typing.onText(i, e.target.value)}
                onKeyDown={typing.onKey}
              />
              {!l.html.trim() && <p className="lt-editwarn">Dòng trống: bỏ khi áp dụng.</p>}
            </div>
          );
        return (
          <div
            key={i}
            className="lt-editline"
            role="button"
            tabIndex={0}
            data-line={i}
            data-testid="audio-line"
            data-now={playing === i ? '1' : undefined}
            style={style}
            onClick={() => onPick(i)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              onPick(i);
            }}
          >
            {l.html.trim() ? (
              lineBody(l.html, theme, marked)
            ) : (
              <span className="lt-editwarn">Dòng trống: bỏ khi áp dụng.</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
