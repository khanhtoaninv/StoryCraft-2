// Nhấn giữ trên màn cảm ứng để xem tên nút (đặt `data-tip` lên nút); nhả tay sau đó không chạy lệnh.

/** Giữ lâu hơn khoảng này (ms) là xem tên, không phải bấm. */
const HOLD_MS = 500;
const timers = new WeakMap<Element, number>();

const stop = (el: HTMLElement) => {
  clearTimeout(timers.get(el));
  delete el.dataset.tip;
};

interface Pointer {
  currentTarget: HTMLElement;
  pointerType: string;
}
interface Click {
  currentTarget: HTMLElement;
  preventDefault: () => void;
  stopPropagation: () => void;
}

export const longPress = {
  onPointerDown: (e: Pointer) => {
    const el = e.currentTarget;
    stop(el);
    delete el.dataset.held;
    if (e.pointerType === 'mouse') return;
    timers.set(
      el,
      window.setTimeout(() => {
        el.dataset.tip = '1';
        el.dataset.held = '1';
      }, HOLD_MS),
    );
  },
  onPointerUp: (e: Pointer) => stop(e.currentTarget),
  onPointerCancel: (e: Pointer) => stop(e.currentTarget),
  onPointerLeave: (e: Pointer) => stop(e.currentTarget),
  onContextMenu: (e: Click) => e.preventDefault(),
  onClickCapture: (e: Click) => {
    if (!e.currentTarget.dataset.held) return;
    delete e.currentTarget.dataset.held;
    e.preventDefault();
    e.stopPropagation();
  },
};
