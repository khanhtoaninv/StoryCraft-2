import type { KeyboardEvent, PointerEvent } from 'react';

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  /** Bên của vùng được đổi cỡ: kéo sang phải làm rộng (left) hay hẹp (right). */
  side: 'left' | 'right';
  onChange: (v: number) => void;
};

/** Vạch kéo đổi độ rộng; dùng được bằng chuột và bàn phím (mũi tên, Shift = bước lớn). */
export function ResizeHandle({ label, value, min, max, side, onChange }: Props) {
  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const start = value;
    const move = (ev: globalThis.PointerEvent) => {
      const dx = ev.clientX - startX;
      onChange(side === 'left' ? start + dx : start - dx);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 40 : 10;
    const dir = side === 'left' ? 1 : -1;
    if (e.key === 'ArrowRight') onChange(value + step * dir);
    else if (e.key === 'ArrowLeft') onChange(value - step * dir);
    else return;
    e.preventDefault();
  };
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      tabIndex={0}
      className="resize-handle"
      onPointerDown={down}
      onKeyDown={key}
    />
  );
}
