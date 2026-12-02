// Nội dung của layer Audio / Video / Ảnh / Link (SPEC §2.3.1) và nút ✕ của layer phụ.
// Màu, bo, khoảng lấy từ token theme; khi soạn chỉ vẽ tĩnh (không bấm được).
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { layerKind } from '../core/layerKinds';
import { roleSize, typeOf } from '../core/typeScale';
import type { Course, Layer, Theme } from '../core/types';
import { LectureIcon } from './icons';
import { assetSrc, youtubeId } from './ObjectView';
import { colorOf, fontFamily, unit } from './theme';

export interface AudioMedia {
  src?: string | null;
  autoplay?: boolean;
  timebar?: boolean;
  loop?: boolean;
  closeOnEnd?: boolean;
}
export interface VideoMedia {
  src?: string | null;
  autoplay?: boolean;
  controls?: boolean;
  closeOnEnd?: boolean;
}
export interface GalleryMedia {
  mode?: 'single' | 'thumbs' | 'buttons';
  items?: string[];
  loop?: boolean;
}
export interface LinkMedia {
  url?: string | null;
}

/** Nút điều khiển khi dạy: cạnh tối thiểu 55 px ở khung 1080 (SPEC §10.2). */
export const CONTROL_PX = 56;

/** Khung nội dung của layer: `box` nếu có, không thì khung mặc định theo loại. */
export function mediaBox(layer: Layer, frame: Course['frame']) {
  if (layer.box) return layer.box;
  const u = unit(frame);
  const { w, h } = frame;
  if (layer.kind === 'audio') {
    const bw = Math.min(w * 0.7, 1100 * u);
    const bh = 170 * u;
    return { x: (w - bw) / 2, y: (h - bh) / 2, w: bw, h: bh };
  }
  const m = 0.1;
  return { x: w * m, y: h * m, w: w * (1 - 2 * m), h: h * (1 - 2 * m) };
}

function panelCss(theme: Theme, u: number): CSSProperties {
  const frame = (theme.tokens.frame ?? {}) as { radius?: number; border?: number; shadow?: string };
  const shadows = theme.tokens.shadow ?? {};
  return {
    background: colorOf(theme, 'card'),
    color: colorOf(theme, 'ink'),
    borderRadius: (frame.radius ?? 0) * u,
    border: frame.border ? `${frame.border * u}px solid ${colorOf(theme, 'line')}` : undefined,
    boxShadow: shadows[frame.shadow ?? 'none'] ?? undefined,
    fontFamily: fontFamily(theme.tokens.font.body),
    // Đợt 26: course có thang chữ mới thì nhãn nút điều khiển theo vai trò Nhãn.
    fontSize:
      (typeOf(theme) ? roleSize(typeOf(theme)!, 'label') : (theme.tokens.text?.S?.pct ?? 33)) * u,
    gap: theme.tokens.space.sm * u,
    padding: theme.tokens.space.sm * u,
  };
}

export function ControlButton({
  theme,
  u,
  icon,
  label,
  onClick,
  disabled,
  plain,
  testId,
  px,
}: {
  theme: Theme;
  u: number;
  icon: string;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  /** true = nền thẻ (phụ); false = nền màu chính. */
  plain?: boolean;
  testId?: string;
  /** Cỡ nút (đơn vị khung 1080); mặc định `CONTROL_PX`. */
  px?: number;
}) {
  const size = (px ?? CONTROL_PX) * u;
  return (
    <button
      type="button"
      className="lt-btn"
      aria-label={label}
      title={label}
      disabled={disabled}
      data-testid={testId}
      onClick={onClick}
      style={{
        width: size,
        height: size,
        padding: size * 0.24,
        borderRadius: '50%',
        background: colorOf(theme, plain ? 'card' : 'primary'),
        color: colorOf(theme, plain ? 'ink' : 'onPrimary'),
        boxShadow: plain ? `0 0 0 ${2 * u}px ${colorOf(theme, 'line')}` : undefined,
      }}
    >
      <LectureIcon name={icon} />
    </button>
  );
}

const clock = (t: number) => {
  const s = Number.isFinite(t) ? Math.max(0, Math.floor(t)) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

type MediaCb = (ev: 'play' | 'end', el: HTMLMediaElement) => void;

function AudioBody({
  m,
  src,
  theme,
  u,
  play,
  onMedia,
}: {
  m: AudioMedia;
  src: string | null;
  theme: Theme;
  u: number;
  play: boolean;
  onMedia?: MediaCb;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) void el.play().catch(() => undefined);
    else el.pause();
  };
  return (
    <div className="lt-media__row" style={{ gap: theme.tokens.space.sm * u, flex: 1 }}>
      {play && src && (
        <audio
          ref={ref}
          src={src}
          autoPlay={!!m.autoplay}
          loop={!!m.loop}
          onPlay={(e) => {
            setOn(true);
            onMedia?.('play', e.currentTarget);
          }}
          onPause={() => setOn(false)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
          onEnded={(e) => {
            setOn(false);
            onMedia?.('end', e.currentTarget);
          }}
        />
      )}
      <ControlButton
        theme={theme}
        u={u}
        icon={on ? 'pause' : 'play'}
        label={on ? 'Tạm dừng' : 'Phát'}
        disabled={!src}
        onClick={toggle}
        testId="layer-audio-toggle"
      />
      {m.timebar !== false && (
        <>
          <input
            type="range"
            aria-label="Thanh thời gian"
            min={0}
            max={dur || 1}
            step={0.1}
            value={Math.min(time, dur || 1)}
            style={{ color: colorOf(theme, 'primary') }}
            onChange={(e) => {
              if (ref.current) ref.current.currentTime = Number(e.target.value);
              setTime(Number(e.target.value));
            }}
          />
          <span>
            {clock(time)} / {clock(dur)}
          </span>
        </>
      )}
      {!src && <span className="lt-empty">Chưa có tệp âm thanh</span>}
    </div>
  );
}

function GalleryBody({
  m,
  course,
  theme,
  u,
}: {
  m: GalleryMedia;
  course: Course;
  theme: Theme;
  u: number;
}) {
  const items = (m.items ?? []).map((ref) => assetSrc(course, ref)).filter((s): s is string => !!s);
  const [raw, setAt] = useState(0);
  const at = Math.min(raw, Math.max(0, items.length - 1));
  const mode = m.mode ?? 'single';
  const go = (d: number) => {
    const n = items.length;
    const next = at + d;
    setAt(m.loop ? (next + n) % n : Math.max(0, Math.min(n - 1, next)));
  };
  if (!items.length) return <div className="lt-media__main lt-empty">Chưa có ảnh</div>;
  const gap = theme.tokens.space.sm * u;
  const thumb = 96 * u;
  return (
    <>
      <div className="lt-media__main" style={{ gap }}>
        {items.length > 1 && (
          <ControlButton
            theme={theme}
            u={u}
            icon="left"
            label="Ảnh trước"
            plain
            disabled={!m.loop && at === 0}
            onClick={() => go(-1)}
          />
        )}
        <div className="lt-media__main" style={{ height: '100%' }}>
          <img src={items[at]} alt="" draggable={false} data-gallery-index={at} />
        </div>
        {items.length > 1 && (
          <ControlButton
            theme={theme}
            u={u}
            icon="right"
            label="Ảnh sau"
            plain
            disabled={!m.loop && at === items.length - 1}
            onClick={() => go(1)}
          />
        )}
      </div>
      {mode !== 'single' && items.length > 1 && (
        <div className="lt-media__row" data-center style={{ gap }}>
          {items.map((src, i) =>
            mode === 'thumbs' ? (
              <button
                key={i}
                type="button"
                className="lt-thumb"
                aria-label={`Ảnh ${i + 1}`}
                aria-current={i === at}
                onClick={() => setAt(i)}
                style={{
                  width: thumb,
                  height: thumb * 0.75,
                  borderRadius: 8 * u,
                  border: `${3 * u}px solid ${colorOf(theme, i === at ? 'primary' : 'line')}`,
                }}
              >
                <img src={src} alt="" draggable={false} />
              </button>
            ) : (
              <button
                key={i}
                type="button"
                className="lt-btn"
                aria-label={`Ảnh ${i + 1}`}
                aria-current={i === at}
                onClick={() => setAt(i)}
                style={{
                  width: CONTROL_PX * u,
                  height: CONTROL_PX * u,
                  borderRadius: '50%',
                  background: colorOf(theme, i === at ? 'primary' : 'card'),
                  color: colorOf(theme, i === at ? 'onPrimary' : 'ink'),
                  boxShadow: `0 0 0 ${2 * u}px ${colorOf(theme, 'line')}`,
                }}
              >
                {i + 1}
              </button>
            ),
          )}
        </div>
      )}
    </>
  );
}

/** Nội dung media của layer theo loại. `play` = đang dạy (bấm được, phát được). */
export function LayerMedia({
  course,
  layer,
  play,
  onMedia,
}: {
  course: Course;
  layer: Layer;
  play: boolean;
  onMedia?: MediaCb;
}) {
  const theme = course.theme;
  const u = unit(course.frame);
  const videoRef = useRef<HTMLVideoElement>(null);
  const m = (layer.media ?? {}) as AudioMedia & VideoMedia & GalleryMedia & LinkMedia;
  // Tự phát video: gọi play() để trình duyệt chặn thì vẫn không lỗi.
  useEffect(() => {
    if (play && layer.kind === 'video' && m.autoplay)
      void videoRef.current?.play().catch(() => undefined);
  }, [play, layer.kind, m.autoplay]);
  if (layerKind(layer.kind).box !== 'media') return null;
  const box = mediaBox(layer, course.frame);
  const style: CSSProperties = {
    left: box.x,
    top: box.y,
    width: box.w,
    height: box.h,
    ...panelCss(theme, u),
  };
  const src = assetSrc(course, m.src);
  let body: ReactNode;
  if (layer.kind === 'audio') {
    body = <AudioBody m={m} src={src} theme={theme} u={u} play={play} onMedia={onMedia} />;
  } else if (layer.kind === 'video') {
    const yt = youtubeId(src);
    body = (
      <div className="lt-media__main" style={{ background: colorOf(theme, 'overlay') }}>
        {yt && play ? (
          <iframe
            title={layer.name}
            src={`https://www.youtube.com/embed/${yt}${m.autoplay ? '?autoplay=1' : ''}`}
            allow="autoplay; fullscreen"
            allowFullScreen
          />
        ) : src && !yt ? (
          <video
            ref={videoRef}
            src={src}
            preload="metadata"
            playsInline
            controls={play && m.controls !== false}
            onPlay={(e) => onMedia?.('play', e.currentTarget)}
            onEnded={(e) => onMedia?.('end', e.currentTarget)}
          />
        ) : (
          <span className="lt-empty" style={{ color: colorOf(theme, 'onPrimary') }}>
            {yt ? 'Video YouTube' : 'Chưa có video'}
          </span>
        )}
      </div>
    );
  } else if (layer.kind === 'gallery') {
    body = <GalleryBody m={m} course={course} theme={theme} u={u} />;
  } else {
    const url = m.url && /^https?:\/\//.test(m.url) ? m.url : null;
    body = (
      <>
        <div className="lt-media__main">
          {url && play ? (
            <iframe
              title={layer.name}
              src={url}
              sandbox="allow-scripts allow-same-origin allow-forms"
            />
          ) : (
            <span className="lt-empty">{url ?? 'Chưa có link'}</span>
          )}
        </div>
        {url && (
          <div className="lt-media__row" data-center>
            {/* Trang không cho nhúng thì khung trên trống: luôn có nút mở tab mới. */}
            <a
              className="lt-btn"
              href={url}
              target="_blank"
              rel="noreferrer noopener"
              data-testid="layer-link-open"
              style={{
                minHeight: CONTROL_PX * u,
                padding: `0 ${theme.tokens.space.md * u}px`,
                gap: theme.tokens.space.xs * u,
                borderRadius: (theme.tokens.radius.pill ?? 0) * u,
                background: colorOf(theme, 'primary'),
                color: colorOf(theme, 'onPrimary'),
              }}
            >
              Mở trong tab mới
            </a>
          </div>
        )}
      </>
    );
  }
  return (
    <div
      className="lt-media"
      data-media={layer.kind}
      data-inert={play ? undefined : '1'}
      style={style}
    >
      {body}
    </div>
  );
}

/** Nút ✕ của layer phụ: ở góc trên phải khung nội dung (hoặc góc khung nếu layer không có khung riêng). */
export function LayerClose({
  course,
  layer,
  onClose,
}: {
  course: Course;
  layer: Layer;
  onClose?: () => void;
}) {
  const u = unit(course.frame);
  const media = layerKind(layer.kind).box === 'media';
  const box =
    layer.box ??
    (media ? mediaBox(layer, course.frame) : { x: 0, y: 0, w: course.frame.w, h: course.frame.h });
  const size = CONTROL_PX * u;
  const inside = !media || !!layer.box;
  const pad = course.theme.tokens.space.sm * u;
  return (
    <div
      className="lt-close"
      style={{
        left: inside
          ? box.x + box.w - size - pad
          : Math.min(box.x + box.w + pad, course.frame.w - size - pad),
        top: inside ? box.y + pad : Math.max(pad, box.y - size - pad),
      }}
    >
      <ControlButton
        theme={course.theme}
        u={u}
        icon="close"
        label="Đóng"
        plain
        onClick={onClose}
        testId="layer-close"
      />
    </div>
  );
}
