// Đối tượng `stageVideo` (SPEC §11.7): video phát tại chỗ trong khung tương tác, kèm phụ đề CC, icon số của mốc,
// nút phóng to và nút "Tiếp tục". Video không bị gỡ khỏi trang khi đổi bố cục (chỉ ẩn / đổi chỗ) nên giữ vị trí;
// thanh phát và script điều khiển chính thẻ video này qua trình dạy. Trạng thái do khung đặt vào `config`.
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { chunksOf, maskedWords, type VideoLine } from '../core/videoKit';
import type { Obj } from '../core/types';
import { CTRL } from './frame/audioFrame';
import { LectureIcon } from './icons';
import { assetSrc, type ViewCtx } from './ObjectView';
import { activeWord, assetIdOf, lineWords, wordStarts } from './script';
import { captionOf } from './themes/caption';
import { colorOf, fontFamily, unit } from './theme';

/** Phần khung đặt vào `config` của đối tượng `stageVideo`. */
export interface StageConfig {
  src: string;
  /** Ảnh bìa tải lên; vắng mặt thì thấy khung hình đầu. */
  poster?: string;
  /** Ẩn (đang ở trang khác); video vẫn ở trên trang. */
  off?: boolean;
  /** Đang hiện phụ đề. */
  cc?: boolean;
  /** Chỗ ngắt phụ đề của từng dòng script. */
  breaks?: (number[] | null)[];
  /** Đang dừng ở mốc: nền tối trên video. */
  dim?: boolean;
  icons?: { key: number; no: number; x: number; y: number; done: boolean }[];
  /** Hiện nút "Tiếp tục". */
  resume?: boolean;
  /** Đang phóng to. */
  full?: boolean;
  /** Đang dừng ở mốc: bấm video không phát tiếp. */
  held?: boolean;
}

/** Vị trí phát, đọc theo từng khung hình khi cần vẽ phụ đề. */
function useClock(el: HTMLVideoElement | null, on: boolean) {
  const [t, setT] = useState<number | null>(null);
  useEffect(() => {
    if (!el || !on) return;
    let raf = 0;
    const read = () => {
      setT(el.currentTime > 0 || !el.paused ? el.currentTime : null);
      raf = requestAnimationFrame(read);
    };
    read();
    return () => cancelAnimationFrame(raf);
  }, [el, on]);
  return on ? t : null;
}

function Caption({ obj, ctx, t }: { obj: Obj; ctx: ViewCtx; t: number }) {
  const theme = ctx.course.theme;
  const config = obj.config as unknown as StageConfig;
  const script = ctx.course.library[assetIdOf(config.src) ?? '']?.script;
  if (!script) return null;
  let at = -1;
  script.lines.forEach((l, i) => {
    if (l.t1 > l.t0 && l.t0 <= t) at = i;
  });
  const line = script.lines[at];
  if (!line || t >= line.t1) return null;
  const words = maskedWords(line.html);
  const cc: VideoLine = { ...line, cc: config.breaks?.[at] ?? undefined };
  const k = activeWord(
    wordStarts(
      line,
      lineWords(script.words, line),
      words.map((w) => Math.max(1, w.text.length)),
    ),
    t,
  );
  const [from, to] = chunksOf(cc).find(([, end]) => Math.max(0, k) < end) ?? [0, words.length];
  const token = captionOf(theme);
  const edge = [-1, 1]
    .flatMap((x) => [-1, 1].map((y) => `${x * 0.06}em ${y * 0.06}em 0 ${token.edge}`))
    .concat(`0 0.12em 0.2em ${token.edge}`)
    .join(', ');
  const mask = ctx.scriptMask;
  return (
    <div
      className="lt-stagevideo__cc"
      data-testid="video-cc"
      style={{
        color: token.text,
        textShadow: edge,
        fontFamily: fontFamily(theme.tokens.font.body),
      }}
    >
      {words.slice(from, to).map((w, j) => {
        const i = from + j;
        if (!w.text) return null;
        const key = `${at}:${w.mask}`;
        const hidden = w.mask !== null && !!mask && !mask.all && !mask.opened.includes(key);
        const on = i === k;
        return (
          <span
            key={i}
            data-testid="video-cc-word"
            data-on={on ? '1' : undefined}
            style={on ? { background: token.mark } : undefined}
          >
            {hidden ? (
              <span
                className="lt-mask"
                role="button"
                tabIndex={0}
                aria-label="Chữ bị che, bấm để hiện"
                data-testid="video-cc-mask"
                onClick={() => mask!.open(key)}
                style={{ background: on ? token.mark : token.text, textShadow: 'none' }}
              >
                <span className="lt-mask__text" aria-hidden="true">
                  {w.text}
                </span>
              </span>
            ) : (
              w.text
            )}
          </span>
        );
      })}
    </div>
  );
}

export function StageVideoView({ obj, ctx }: { obj: Obj; ctx: ViewCtx }) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const config = obj.config as unknown as StageConfig;
  const [el, setEl] = useState<HTMLVideoElement | null>(null);
  const t = useClock(el, !!config.cc);
  const { mountVideo } = ctx;
  const ref = config.src;
  const attach = useCallback((node: HTMLVideoElement | null) => setEl(node), []);
  useEffect(() => {
    if (!el) return;
    mountVideo?.(ref, el);
    return () => mountVideo?.(ref, null);
  }, [el, mountVideo, ref]);
  const toggle = () => {
    if (!el || config.held) return;
    if (el.paused) void el.play().catch(() => undefined);
    else el.pause();
  };
  const pill: CSSProperties = {
    background: colorOf(theme, 'card'),
    color: colorOf(theme, 'ink'),
    border: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
    fontFamily: fontFamily(theme.tokens.font.body),
  };
  return (
    <div
      className="lt-stagevideo"
      data-testid="stage-video"
      data-full={config.full ? '1' : undefined}
      style={{
        visibility: config.off ? 'hidden' : undefined,
        background: colorOf(theme, 'overlay'),
        borderRadius: config.full ? 0 : (theme.tokens.radius.card ?? 0) * u,
      }}
    >
      <video
        ref={attach}
        src={assetSrc(ctx.course, config.src) ?? undefined}
        poster={config.poster ? (assetSrc(ctx.course, config.poster) ?? undefined) : undefined}
        preload="auto"
        playsInline
        aria-label={obj.name}
        onClick={toggle}
      />
      {config.cc && t !== null && !config.off && <Caption obj={obj} ctx={ctx} t={t} />}
      {config.dim && (
        <div
          className="lt-stagevideo__dim"
          data-testid="video-dim"
          style={{ background: colorOf(theme, 'overlay') }}
        />
      )}
      {config.icons?.map((i) => (
        <button
          key={i.key}
          type="button"
          className="lt-btn lt-stagevideo__icon"
          data-testid={`video-icon-${i.no}`}
          data-done={i.done ? '1' : undefined}
          aria-label={`Câu ${i.no}${i.done ? ' (đã làm)' : ''}`}
          onClick={() => ctx.frameRun?.(`icon:${i.key}`)}
          style={{
            left: `${i.x}%`,
            top: `${i.y}%`,
            background: colorOf(theme, i.done ? 'card' : 'primary'),
            color: colorOf(theme, i.done ? 'ink' : 'onPrimary'),
            border: `${Math.max(1, 3 * u)}px solid ${colorOf(theme, i.done ? 'primary' : 'card')}`,
            fontFamily: fontFamily(theme.tokens.font.body),
          }}
        >
          {i.done ? '✓' : i.no}
        </button>
      ))}
      {config.resume && (
        <button
          type="button"
          className="lt-btn lt-stagevideo__resume"
          data-testid="video-resume"
          onClick={() => ctx.frameRun?.('resume')}
          style={{
            ...pill,
            height: 64 * u,
            padding: `0 ${28 * u}px`,
            gap: 12 * u,
            fontSize: 28 * u,
          }}
        >
          <span style={{ width: 28 * u, height: 28 * u }}>
            <LectureIcon name="play" />
          </span>
          Tiếp tục
        </button>
      )}
      {!config.off && (
        <button
          type="button"
          className="lt-btn lt-stagevideo__tool"
          data-testid="video-expand"
          aria-label={config.full ? 'Thu video' : 'Phóng to video'}
          title={config.full ? 'Thu video' : 'Phóng to video'}
          aria-pressed={!!config.full}
          onClick={() => ctx.frameRun?.('expand')}
          style={{ ...pill, width: CTRL * u, height: CTRL * u, padding: 9 * u }}
        >
          <LectureIcon name={config.full ? 'shrink' : 'expand'} />
        </button>
      )}
    </div>
  );
}
