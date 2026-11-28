// Kéo để dời tâm, cuộn chuột để phóng và phím mũi tên trong một khung cắt ảnh. Dùng chung cho ảnh bài nghe và ảnh
// minh họa của bài đọc.
import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { CROP_ZOOM_MAX, type ImageCrop } from '../core/audioKit';

/** Bước dời tâm bằng phím mũi tên (%). */
const KEY_STEP = 2;
const percent = (v: number) => Math.round(Math.min(100, Math.max(0, v)) * 100) / 100;
export const zoomIn = (v: number) =>
  Math.round(Math.min(CROP_ZOOM_MAX, Math.max(1, v)) * 100) / 100;

export function useCropFrame({
  box,
  natural,
  crop,
  disabled,
  onChange,
  onEnd,
}: {
  /** Khung cắt: nhận cuộn chuột khi đang được chọn. */
  box: RefObject<HTMLElement | null>;
  /** Kích thước gốc của ảnh; chưa đo được thì không kéo. */
  natural: { w: number; h: number } | null;
  crop: ImageCrop;
  disabled: boolean;
  /** Mỗi lần đổi (cuộn, phím; cả khi đang kéo nếu không có `onEnd`). */
  onChange: (next: ImageCrop) => void;
  /** Có thì lúc kéo chỉ gọi `preview`, thả ra mới ghi bằng hàm này. */
  onEnd?: { preview: (next: ImageCrop | null) => void; commit: (next: ImageCrop) => void };
}) {
  // Cuộn chuột trên khung đang chọn thì phóng (nghe trực tiếp để chặn được cuộn trang).
  const wheel = useRef<(e: WheelEvent) => void>(() => {});
  useEffect(() => {
    wheel.current = (e) => {
      if (disabled || document.activeElement !== box.current) return;
      e.preventDefault();
      onChange({ ...crop, zoom: zoomIn(crop.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)) });
    };
  });
  // Khung có thể được dựng lại (đổi kiểu khung): gắn lại khi phần tử đổi.
  const bound = useRef<HTMLElement | null>(null);
  const on = useRef((e: WheelEvent) => wheel.current(e));
  useEffect(() => {
    const el = box.current;
    if (bound.current === el) return;
    bound.current?.removeEventListener('wheel', on.current);
    el?.addEventListener('wheel', on.current, { passive: false });
    bound.current = el;
  });
  useEffect(() => {
    const listener = on.current;
    return () => {
      bound.current?.removeEventListener('wheel', listener);
      bound.current = null;
    };
  }, []);

  /** Kéo: ảnh đi theo con trỏ (tính theo phần ảnh đang thừa ra ngoài khung). */
  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (disabled || !natural || e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.focus({ preventScroll: true });
    el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    const cover = Math.max(r.width / natural.w, r.height / natural.h);
    const over = {
      x: natural.w * cover * crop.zoom - r.width,
      y: natural.h * cover * crop.zoom - r.height,
    };
    const start = { x: e.clientX, y: e.clientY, c: crop };
    let last: ImageCrop | null = null;
    const move = (ev: globalThis.PointerEvent) => {
      last = {
        zoom: start.c.zoom,
        x: over.x > 0.5 ? percent(start.c.x - ((ev.clientX - start.x) / over.x) * 100) : start.c.x,
        y: over.y > 0.5 ? percent(start.c.y - ((ev.clientY - start.y) / over.y) * 100) : start.c.y,
      };
      if (onEnd) onEnd.preview(last);
      else onChange(last);
    };
    const up = (ev: globalThis.PointerEvent) => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      if (!onEnd) return;
      onEnd.preview(null);
      if (last && ev.type === 'pointerup') onEnd.commit(last);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };
  /** true: phím mũi tên đã dùng để dời tâm. */
  const onArrow = (e: KeyboardEvent) => {
    const d = {
      ArrowLeft: { x: percent(crop.x - KEY_STEP) },
      ArrowRight: { x: percent(crop.x + KEY_STEP) },
      ArrowUp: { y: percent(crop.y - KEY_STEP) },
      ArrowDown: { y: percent(crop.y + KEY_STEP) },
    }[e.key];
    if (!d || disabled) return false;
    e.preventDefault();
    onChange({ ...crop, ...d });
    return true;
  };
  return { onPointerDown, onArrow };
}
