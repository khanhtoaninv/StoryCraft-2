// Khung nổi giữa màn hình dùng chung cho xem nhanh Video, Note, Script (SPEC §10.4).
// Nằm ngoài layer (không bị `box` cắt), nền tối theo token `overlay` chặn bấm xuống dưới,
// có nút toàn màn hình và nút đóng. Màu, cỡ lấy từ theme.
import type { ReactNode } from 'react';
import type { Course } from '../core/types';
import { ControlButton } from './LayerMedia';
import { assetSrc, youtubeId } from './ObjectView';
import { colorOf, unit } from './theme';

export function FloatFrame({
  course,
  ratio,
  full,
  onFull,
  onClose,
  label,
  testId,
  children,
}: {
  course: Course;
  /** Tỉ lệ rộng / cao của khung khi chưa toàn màn hình (16:9 cho video, 3:4 cho Note). */
  ratio: number;
  full: boolean;
  onFull: (full: boolean) => void;
  onClose: () => void;
  label: string;
  testId?: string;
  children: ReactNode;
}) {
  const theme = course.theme;
  const u = unit(course.frame);
  const { w, h } = course.frame;
  const pad = theme.tokens.space.md * u;
  // Khung: vừa trong 80 % khung slide theo tỉ lệ; toàn màn hình: phủ kín, chừa lề cho nút.
  const maxW = full ? w : w * 0.8;
  const maxH = full ? h : h * 0.8;
  const bw = Math.min(maxW, maxH * ratio);
  const bh = bw / ratio;
  return (
    <div
      className="lt-float"
      role="dialog"
      aria-label={label}
      data-testid={testId}
      data-full={full ? '1' : undefined}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Nền tối (token overlay): bấm vào thì đóng. */}
      <div
        className="lt-float__dim"
        data-testid="float-dim"
        style={{ background: colorOf(theme, 'overlay'), opacity: full ? 1 : 0.8 }}
        onClick={onClose}
      />
      <div
        className="lt-float__box"
        style={{
          width: full ? w : bw,
          height: full ? h : bh,
          borderRadius: full ? 0 : (theme.tokens.radius.card ?? 0) * u,
          background: colorOf(theme, 'overlay'),
        }}
      >
        {children}
      </div>
      <div
        className="lt-float__bar"
        style={{ right: pad, top: pad, gap: theme.tokens.space.sm * u }}
      >
        <ControlButton
          theme={theme}
          u={u}
          icon={full ? 'shrink' : 'expand'}
          label={full ? 'Thu nhỏ' : 'Toàn màn hình'}
          plain
          onClick={() => onFull(!full)}
          testId="float-full"
        />
        <ControlButton
          theme={theme}
          u={u}
          icon="close"
          label="Đóng"
          plain
          onClick={onClose}
          testId="float-close"
        />
      </div>
    </div>
  );
}

/** Khung xem nhanh của đối tượng Video: tệp tải lên hoặc YouTube, tự phát, có nút điều khiển. */
export function QuickVideo({
  course,
  src,
  name,
  full,
  onFull,
  onClose,
  onMedia,
}: {
  course: Course;
  src: string;
  name: string;
  full: boolean;
  onFull: (full: boolean) => void;
  onClose: () => void;
  onMedia?: (ev: 'play' | 'end', el: HTMLMediaElement) => void;
}) {
  const url = assetSrc(course, src);
  const yt = youtubeId(url);
  return (
    <FloatFrame
      course={course}
      ratio={16 / 9}
      full={full}
      onFull={onFull}
      onClose={onClose}
      label={`Video: ${name}`}
      testId="quick-video"
    >
      {yt ? (
        <iframe
          title={name}
          src={`https://www.youtube.com/embed/${yt}?autoplay=1`}
          allow="autoplay; fullscreen"
          allowFullScreen
        />
      ) : url ? (
        <video
          src={url}
          autoPlay
          controls
          playsInline
          onPlay={(e) => onMedia?.('play', e.currentTarget)}
          onEnded={(e) => onMedia?.('end', e.currentTarget)}
        />
      ) : null}
    </FloatFrame>
  );
}
