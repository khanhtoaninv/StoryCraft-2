// Phần dùng chung của hai bản đồ (icon Map và Map tour): kiểm WebGL, và giữ cỡ thật khi khung dạy bị thu.
import { useEffect, useState, type CSSProperties } from 'react';

export const hasWebGl = () => {
  const c = document.createElement('canvas');
  return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
};

/** Tỉ lệ khung đang bị thu bằng `transform` (1 = không thu). */
export function useShrink(frame: HTMLElement | null): number {
  const [shrink, setShrink] = useState(1);
  useEffect(() => {
    if (!frame) return;
    const measure = () => {
      const w = frame.offsetWidth;
      const k = w ? frame.getBoundingClientRect().width / w : 1;
      // Lệch ít (hộp thoại đang mở có hiệu ứng) thì coi như không thu.
      setShrink(k > 0 && Math.abs(k - 1) > 0.06 ? k : 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(frame);
    addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      removeEventListener('resize', measure);
    };
  }, [frame]);
  return shrink;
}

/** Phóng ngược phần chứa bản đồ để chữ, nút, ghim giữ cỡ thật trên màn. */
export const unshrink = (shrink: number): CSSProperties | undefined =>
  shrink === 1
    ? undefined
    : {
        width: `${shrink * 100}%`,
        height: `${shrink * 100}%`,
        right: 'auto',
        bottom: 'auto',
        transform: `scale(${1 / shrink})`,
        transformOrigin: '0 0',
      };
