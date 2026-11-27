// Khung xem ảnh phóng to khi dạy (SPEC §10.2): kéo để dời, cuộn để phóng, nút lớn.
import { useRef, useState, type PointerEvent } from 'react';
import type { Course } from '../core/types';
import type { FloatBounds } from '../lecture/FloatView';
import { ControlButton } from '../lecture/LayerMedia';
import { colorOf, unit } from '../lecture/theme';

const MIN = 1;
const MAX = 5;

export function ZoomView({
  course,
  src,
  onClose,
  bounds,
  full,
  onFull,
  thumbs,
  cover,
}: {
  course: Course;
  src: string;
  /** Trình chiếu: thumbnail các hình ở dưới, bấm để xem hình đó. */
  thumbs?: { src: string; active: boolean; onPick: () => void }[];
  onClose: () => void;
  /**
   * Ảnh phóng to từ Task (SPEC §6.11): khung chỉ phủ khung nội dung của bài học, có nút toàn màn
   * hình; ở toàn màn hình ✕ thu về khung, ✕ lần nữa mới đóng.
   */
  bounds?: FloatBounds | null;
  full?: boolean;
  onFull?: (full: boolean) => void;
  /** Khung tương tác (SPEC §11.7): nền đặc, che hẳn header và thanh phát. */
  cover?: boolean;
}) {
  const theme = course.theme;
  const u = unit(course.frame);
  const lim = bounds && !full ? bounds.box : null;
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number; k: number } | null>(null);
  const change = (z: number) => {
    const next = Math.max(MIN, Math.min(MAX, z));
    setZoom(next);
    if (next === 1) setPos({ x: 0, y: 0 });
  };
  const moved = useRef(false);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    moved.current = false;
    const r = e.currentTarget.getBoundingClientRect();
    // Tỉ lệ px màn hình → đơn vị logic của khung.
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      px: pos.x,
      py: pos.y,
      k: (lim?.w ?? course.frame.w) / r.width,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) moved.current = true;
    setPos({ x: d.px + (e.clientX - d.x) * d.k, y: d.py + (e.clientY - d.y) * d.k });
  };
  const pad = theme.tokens.space.md * u;
  return (
    <div
      className="lt-zoom"
      data-testid="zoom-view"
      data-zoom={zoom}
      data-full={bounds && full ? '1' : undefined}
      data-bounded={bounds ? '1' : undefined}
      style={{
        background: colorOf(theme, cover ? 'card' : 'overlay'),
        ...(lim && {
          inset: 'auto',
          left: lim.x,
          top: lim.y,
          width: lim.w,
          height: lim.h,
          borderRadius: bounds!.radius,
        }),
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => {
        const wasDrag = moved.current;
        drag.current = null;
        // Bấm (không kéo) vào vùng tối quanh ảnh thì đóng.
        if (!wasDrag && bounds && e.target === e.currentTarget) onClose();
      }}
      onWheel={(e) => change(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15))}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        style={{ translate: `${pos.x}px ${pos.y}px`, scale: String(zoom) }}
      />
      {thumbs && thumbs.length > 1 && (
        <div
          className="lt-zoom__thumbs"
          data-testid="zoom-thumbs"
          style={{ bottom: pad, gap: theme.tokens.space.sm * u }}
        >
          {thumbs.map((t, i) => (
            <button
              key={i}
              type="button"
              className="lt-zoom__thumb"
              aria-label={`Hình ${i + 1}`}
              aria-pressed={t.active}
              data-active={t.active ? '1' : undefined}
              style={{
                height: (theme.tokens.space.xl ?? 40) * 2 * u,
                borderRadius: (theme.tokens.radius.card ?? 0) * u * 0.5,
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={t.onPick}
            >
              <img src={t.src} alt="" draggable={false} />
            </button>
          ))}
        </div>
      )}
      <div
        className="lt-zoom__bar"
        style={{ right: pad, top: pad, gap: theme.tokens.space.sm * u }}
      >
        <ControlButton
          theme={theme}
          u={u}
          icon="zoomOut"
          label="Thu nhỏ"
          plain
          disabled={zoom <= MIN}
          onClick={() => change(zoom / 1.5)}
        />
        <ControlButton
          theme={theme}
          u={u}
          icon="zoomIn"
          label="Phóng to"
          plain
          disabled={zoom >= MAX}
          onClick={() => change(zoom * 1.5)}
        />
        {bounds && onFull && (
          <ControlButton
            theme={theme}
            u={u}
            icon={full ? 'shrink' : 'expand'}
            label={full ? 'Thu nhỏ' : 'Toàn màn hình'}
            plain
            onClick={() => onFull(!full)}
            testId="zoom-full"
          />
        )}
        {/* Trong Task: không có ✕ riêng; đóng bằng ✕ của menu dọc bên phải hoặc bấm vùng tối. */}
        {!bounds && (
          <ControlButton
            theme={theme}
            u={u}
            icon="close"
            label="Đóng ảnh"
            plain
            onClick={onClose}
            testId="zoom-close"
          />
        )}
      </div>
    </div>
  );
}

/** Pháo giấy cho sự kiện `celebrate`; màu lấy từ theme. `n` đổi thì bắn lại. */
export function Confetti({ course, n }: { course: Course; n: number }) {
  if (!n) return null;
  const c = course.theme.tokens.color;
  const colors = [c.primary, c.secondary, c.accent, c.reward, c.success];
  const u = unit(course.frame);
  return (
    <div className="lt-confetti" key={n} data-testid="confetti" aria-hidden="true">
      {Array.from({ length: 48 }, (_, i) => {
        // Phân bố giả ngẫu nhiên nhưng cố định theo chỉ số (vẽ lại không đổi).
        const a = (i * 73) % 100;
        const b = (i * 37) % 100;
        return (
          <i
            key={i}
            style={{
              left: `${a}%`,
              width: (10 + (b % 3) * 5) * u,
              height: (16 + (a % 3) * 6) * u,
              background: colors[i % colors.length],
              animationDelay: `${b * 6}ms`,
              ['--dx' as string]: `${(b - 50) * 3 * u}px`,
              ['--fall' as string]: `${course.frame.h * 1.1}px`,
              ['--rot' as string]: `${(a - 50) * 14}deg`,
            }}
          />
        );
      })}
    </div>
  );
}
