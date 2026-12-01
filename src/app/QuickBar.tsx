// Quick menu trên khung sửa của tài nguyên (SPEC §11.8 "Vận hành: chọn, quick menu, xóa"): viên thuốc chỉ icon,
// tên hiện khi rê chuột hoặc dùng bàn phím. Mục chữ: menu ngay dưới mục, phần dưới lùi xuống để không bị che; ảnh,
// tệp: menu nổi phía trên. Mục cuộn khuất thì menu ẩn. Dùng chung cho mọi loại.
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { Icon, type IconName } from '../ui/Icon';

export interface QuickAction {
  id: string;
  label: string;
  icon: IconName;
  disabled?: boolean;
  danger?: boolean;
  run: () => void;
}

/** Khoảng cách giữa mục và menu (px trên màn). */
const SPACE = 5;
/** Vừa bấm sang dòng script khác thì chờ chừng này (ms) rồi mới lùi chữ: nháy đúp không bị trượt khỏi dòng. */
const HOLD = 500;

/** Đặt menu cạnh mục đang chọn; trả mục đã bị đẩy phần dưới xuống. */
function place(
  root: HTMLElement,
  menu: HTMLElement,
  below: boolean,
  scale: number,
  pushed: HTMLElement | null,
  /** Chưa xê dịch chữ: chỉ đặt menu. */
  hold: boolean,
): HTMLElement | null {
  const el = root.querySelector<HTMLElement>('.lt-editstage [data-on]');
  if (!hold && pushed && pushed !== el) pushed.style.marginBottom = '';
  menu.hidden = !el;
  if (!el) return hold ? pushed : null;
  const box = el.closest<HTMLElement>('[data-scrollbox]');
  const h = menu.offsetHeight;
  const w = menu.offsetWidth;
  const push = below && !!box;
  if (!hold) el.style.marginBottom = push ? `${(h + SPACE * 2) / (scale || 1)}px` : '';
  const r = el.getBoundingClientRect();
  const view = box?.getBoundingClientRect();
  if (view && (r.bottom < view.top + 4 || r.top > view.bottom - 4)) menu.hidden = true;
  else {
    const outer = root.getBoundingClientRect();
    let top = below ? r.bottom - outer.top + SPACE : r.top - outer.top - h - SPACE;
    if (top < SPACE) top = r.bottom - outer.top + SPACE;
    menu.style.top = `${Math.max(SPACE, Math.min(top, outer.height - h - SPACE))}px`;
    menu.style.left = `${Math.max(SPACE, Math.min(r.left - outer.left, outer.width - w - SPACE))}px`;
  }
  if (hold) return pushed;
  return push ? el : null;
}

export function QuickBar({
  area,
  items,
  below,
  scale,
}: {
  /** Vùng giữa: menu đặt trong vùng này, mục đang chọn là phần tử `[data-on]` của khung. */
  area: RefObject<HTMLDivElement | null>;
  items: QuickAction[];
  /** Mục chữ: đặt dưới mục, đẩy phần dưới xuống. */
  below: boolean;
  /** Hệ số thu của khung (để đổi px trên màn sang đơn vị của khung). */
  scale: () => number;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const pushed = useRef<HTMLElement | null>(null);
  const run = useRef(() => undefined as void);
  const wait = useRef<{ el: Element | null; until: number; timer: number }>({
    el: null,
    until: 0,
    timer: 0,
  });
  // Đặt lại sau mỗi lần vẽ (chữ đổi thì mục cao thấp khác đi).
  useLayoutEffect(() => {
    run.current = () => {
      const root = area.current;
      if (!root || !bar.current) return;
      const w = wait.current;
      const el = root.querySelector('.lt-editstage [data-on]');
      if (el !== w.el) {
        w.el = el;
        window.clearTimeout(w.timer);
        w.until = el?.classList.contains('lt-editline') ? performance.now() + HOLD : 0;
        if (w.until) w.timer = window.setTimeout(() => run.current(), HOLD);
      }
      const hold = performance.now() < w.until;
      pushed.current = place(root, bar.current, below, scale(), pushed.current, hold);
    };
    run.current();
  });
  useEffect(() => {
    const root = area.current;
    if (!root) return;
    // Khung đổi cỡ hay cuộn: đặt lại ở khung hình kế tiếp (sau khi khung đã thu theo cỡ mới).
    let raf = 0;
    const later = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => run.current());
    };
    const watch = new ResizeObserver(later);
    watch.observe(root);
    const w = wait.current;
    root.addEventListener('scroll', later, true);
    later();
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(w.timer);
      w.el = null;
      watch.disconnect();
      root.removeEventListener('scroll', later, true);
      if (pushed.current) pushed.current.style.marginBottom = '';
    };
  }, [area]);

  return (
    <div
      ref={bar}
      className="quickbar"
      role="toolbar"
      aria-label="Thao tác nhanh"
      data-testid="quick-bar"
      // Giữ con trỏ và đoạn bôi đen trong ô đang gõ.
      onPointerDown={(e) => e.preventDefault()}
    >
      {items.map((a) => (
        <button
          key={a.id}
          type="button"
          className={a.danger ? 'quickbar__btn quickbar__btn--danger' : 'quickbar__btn'}
          aria-label={a.label}
          data-testid={`quick-${a.id}`}
          disabled={a.disabled}
          onClick={a.run}
        >
          <Icon name={a.icon} />
        </button>
      ))}
    </div>
  );
}
