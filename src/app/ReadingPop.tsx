// Nút mở một khung nổi nhỏ của màn soạn Reading (màu chữ, âm của từ, ô ảnh của từ). Đóng bằng Esc, bấm ra ngoài,
// hoặc từ phần trong khung (`close`). Hộp hỏi mở chồng lên không tính là bấm ra ngoài.
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';

const DIALOG = '[role="dialog"], [role="alertdialog"]';

export function ReadingPop({
  face,
  button,
  name,
  align = 'left',
  children,
}: {
  /** Nội dung của nút. */
  face: ReactNode;
  /** Thuộc tính của nút. */
  button: ButtonHTMLAttributes<HTMLButtonElement> & { 'data-testid'?: string };
  /** Tên khung nổi. */
  name: string;
  align?: 'left' | 'right';
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    box.current?.scrollIntoView({ block: 'nearest' });
    const out = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!wrap.current?.contains(t) && !t.closest(DIALOG)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector(DIALOG)) return;
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      wrap.current?.querySelector('button')?.focus();
    };
    document.addEventListener('pointerdown', out, true);
    window.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', out, true);
      window.removeEventListener('keydown', key, true);
    };
  }, [open]);
  return (
    <span ref={wrap} className="rd-pop">
      <button
        type="button"
        {...button}
        aria-expanded={open}
        onClick={(e) => {
          button.onClick?.(e);
          setOpen((v) => !v);
        }}
      >
        {face}
      </button>
      {open && (
        <div ref={box} className="rd-pop__box" data-align={align} role="group" aria-label={name}>
          {children(() => setOpen(false))}
        </div>
      )}
    </span>
  );
}
