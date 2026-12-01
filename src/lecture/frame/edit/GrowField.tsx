// Ô chữ nhiều dòng trên khung sửa: cao vừa nội dung, chữ ít nhất 14 px trên màn dù khung thu nhỏ (SPEC §11.8).
import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';

/** Cỡ chữ (đơn vị khung) không dưới 14 px trên màn. */
export const typingSize = (size: number, scale: number) => Math.max(size, 14 / (scale || 1));

export function GrowField(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  });
  return <textarea ref={ref} rows={1} data-field="1" {...props} />;
}
