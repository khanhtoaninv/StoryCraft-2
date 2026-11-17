// Quick menu (SPEC §8.4.1): thanh nút nổi cạnh thứ đang chọn, popover chọn giá trị, menu dọc của
// nút `⋯` và chuột phải (dùng chung một danh sách). Thuộc lớp UI của app, không theo theme bài giảng.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { Icon } from '../ui/Icon';
import { useEditor } from './ctx';
import type { Rect } from './geom';
import { canvasMenu, previewSound, quickContext } from './quickItems';
import {
  barLimit,
  GAP,
  MAX_BAR,
  overflowEntries,
  placeBar,
  splitBar,
  type MenuEntry,
  type QItem,
} from './quickLogic';

// ---------- Lối vào từ ngoài (chuột phải, phím tắt) ----------

type Request =
  | { kind: 'focus' }
  | { kind: 'menu' }
  | { kind: 'context'; x: number; y: number; canvasAt: { x: number; y: number } | null };
const listeners = new Set<(r: Request) => void>();
/** F6: đưa tiêu điểm vào thanh nổi. */
export const focusQuickMenu = () => listeners.forEach((f) => f({ kind: 'focus' }));
/** Shift F10 / phím Menu: mở menu dọc của đối tượng đang chọn. */
export const openQuickMenu = () => listeners.forEach((f) => f({ kind: 'menu' }));
/**
 * Chuột phải tại điểm (tọa độ màn hình). `canvasAt` = điểm bấm trên khung (đơn vị logic) khi bấm vào
 * chỗ trống: hiện menu của chỗ trống; null = menu của đối tượng đang chọn.
 */
export const openContextMenu = (x: number, y: number, canvasAt: { x: number; y: number } | null) =>
  listeners.forEach((f) => f({ kind: 'context', x, y, canvasAt }));

interface Floating {
  x: number;
  y: number;
}
interface MenuState extends Floating {
  entries: MenuEntry[];
  /** Mở bằng bàn phím: tiêu điểm vào mục đầu. */
  keyboard: boolean;
}
interface PopState extends Floating {
  id: string;
  render: (close: () => void) => ReactNode;
}

/** Vị trí (tọa độ trong vùng chứa) của phần tử dưới / cạnh `el`. */
function below(el: HTMLElement, wrap: HTMLElement): Floating {
  const r = el.getBoundingClientRect();
  const w = wrap.getBoundingClientRect();
  return { x: r.left - w.left, y: r.bottom - w.top + 4 };
}

export function QuickMenu({
  anchor,
  scale,
  hidden,
  aboveGap,
  frameEl,
  wrapEl,
}: {
  /** Khung của thứ đang chọn (đơn vị logic, theo khung slide). */
  anchor: Rect | null;
  scale: number;
  /** Ẩn khi đang kéo / đổi cỡ / xoay / sửa chữ. */
  hidden: boolean;
  /** Khoảng cách thêm phía trên (tay nắm xoay) để thanh không che tay nắm. */
  aboveGap: number;
  frameEl: () => HTMLElement | null;
  wrapEl: () => HTMLElement | null;
}) {
  // Vẽ lại theo mọi thay đổi trạng thái soạn (chọn, dữ liệu, phần, nội dung đang hiện).
  useEditor((s) => s.sel);
  useEditor((s) => s.course);
  useEditor((s) => s.part);
  useEditor((s) => s.shown);
  useEditor((s) => s.groupScope);
  useEditor((s) => s.cropping);
  useEditor((s) => s.preview);
  useEditor((s) => s.layerId);
  // Nút "Nghe thử" đổi thành "Dừng" khi đang phát.
  useSyncExternalStore(previewSound.subscribe, previewSound.getPlaying);
  const ctx = quickContext();
  const barRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const maxBar = ctx?.max ?? MAX_BAR;
  const [fit, setFit] = useState(maxBar);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [popup, setPopup] = useState<PopState | null>(null);
  const key = ctx ? `${ctx.kind}:${ctx.title}:${ctx.items.map((i) => i.id).join(',')}` : '';
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    // Đổi ngữ cảnh: đo lại số nút vừa chỗ, đóng popover của ngữ cảnh cũ (menu dọc giữ: chuột phải
    // chọn đối tượng rồi mới mở menu trong cùng một lần bấm).
    setLastKey(key);
    setFit(maxBar);
    setPopup(null);
  }

  // Đổi thứ đang chọn: dừng âm đang nghe thử.
  useEffect(() => () => previewSound.stop(), [key]);

  const anchorW = anchor ? anchor.w * scale : 0;
  const limit = barLimit(anchorW, fit, maxBar);
  const { bar, rest } = ctx ? splitBar(ctx.items, limit) : { bar: [], rest: [] };
  const objectEntries = ctx ? [...overflowEntries(rest), ...ctx.menu] : [];

  // Đặt vị trí thanh: trên đối tượng, lật xuống dưới / vào trong khi sát mép; kẹp trong vùng chứa.
  useLayoutEffect(() => {
    const el = barRef.current;
    const frame = frameEl();
    const wrap = wrapEl();
    if (!el || !frame || !wrap || !anchor) return;
    const place = () => {
      const fr = frame.getBoundingClientRect();
      const wr = wrap.getBoundingClientRect();
      const a = {
        x: fr.left - wr.left + anchor.x * scale,
        y: fr.top - wr.top + anchor.y * scale,
        w: anchor.w * scale,
        h: anchor.h * scale,
      };
      // Quá rộng so với chỗ có: bớt nút (nút ưu tiên thấp vào `⋯`).
      if (el.offsetWidth > wr.width - 16 && fit > 1) {
        setFit((f) => Math.max(1, Math.min(f, bar.length) - 1));
        return;
      }
      const p = placeBar(
        a,
        { w: el.offsetWidth, h: el.offsetHeight },
        { x: 0, y: 0, w: wr.width, h: wr.height },
        GAP + aboveGap,
      );
      el.style.left = `${Math.round(p.x)}px`;
      el.style.top = `${Math.round(p.y)}px`;
      el.dataset.side = p.side;
    };
    place();
    const stage = wrap.querySelector('[data-testid="stage"]');
    stage?.addEventListener('scroll', place);
    window.addEventListener('resize', place);
    return () => {
      stage?.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
    };
  });

  // Lối vào từ ngoài: F6, Shift F10, chuột phải.
  const reqRef = useRef<(r: Request) => void>(() => {});
  const onRequest = (r: Request) => {
    const wrap = wrapEl();
    if (!wrap) return;
    setPopup(null);
    if (r.kind === 'focus') {
      barRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
      return;
    }
    // Đọc ngữ cảnh mới nhất: chuột phải vừa đổi chọn trong cùng lần bấm, chưa kịp vẽ lại.
    const fresh = quickContext();
    const freshEntries = fresh
      ? [...overflowEntries(splitBar(fresh.items, limit).rest), ...fresh.menu]
      : [];
    if (r.kind === 'menu') {
      if (!fresh) return;
      const at = moreRef.current ? below(moreRef.current, wrap) : { x: 16, y: 16 };
      setMenu({ ...at, entries: freshEntries, keyboard: true });
      return;
    }
    const w = wrap.getBoundingClientRect();
    const entries = r.canvasAt ? canvasMenu(r.canvasAt) : freshEntries;
    if (!entries.length) return;
    setMenu({ x: r.x - w.left, y: r.y - w.top, entries, keyboard: false });
  };
  useEffect(() => {
    reqRef.current = onRequest;
  });
  useEffect(() => {
    const f = (r: Request) => reqRef.current(r);
    listeners.add(f);
    return () => void listeners.delete(f);
  }, []);

  // Menu / popover đang mở: bấm ra ngoài thì đóng; Esc đóng popover trước rồi mới tới menu.
  const open = !!menu || !!popup;
  useEffect(() => {
    if (!open) return;
    const inside = (t: EventTarget | null) =>
      [menuRef.current, popRef.current, barRef.current].some((el) => el?.contains(t as Node));
    const down = (e: PointerEvent) => {
      if (inside(e.target)) return;
      setPopup(null);
      setMenu(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('.ui-backdrop')) return; // hộp thoại tự đóng
      e.preventDefault();
      e.stopImmediatePropagation();
      if (popup) setPopup(null);
      else setMenu(null);
    };
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('keydown', key, true);
    };
  }, [open, popup]);

  // Menu mở bằng bàn phím: tiêu điểm vào mục đầu tiên.
  useEffect(() => {
    if (menu?.keyboard)
      menuRef.current
        ?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')
        ?.focus();
  }, [menu]);

  // Đặt popover / menu trong vùng chứa (không tràn ra ngoài).
  useLayoutEffect(() => {
    const wrap = wrapEl();
    for (const el of [menuRef.current, popRef.current]) {
      if (!el || !wrap) continue;
      const w = wrap.getBoundingClientRect();
      const x = Math.max(4, Math.min(parseFloat(el.style.left) || 0, w.width - el.offsetWidth - 4));
      const y = Math.max(
        4,
        Math.min(parseFloat(el.style.top) || 0, w.height - el.offsetHeight - 4),
      );
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    }
  });

  const openPop = (id: string, render: PopState['render'], from: HTMLElement | null) => {
    const wrap = wrapEl();
    if (!wrap) return;
    setMenu(null);
    if (popup?.id === id) return setPopup(null);
    const at = from ? below(from, wrap) : { x: 16, y: 16 };
    setPopup({ id, render, ...at });
  };
  const runItem = (it: QItem, el: HTMLElement) => {
    if (it.pop) return openPop(it.id, it.pop, el);
    setPopup(null);
    it.run?.();
  };
  const runEntry = (e: MenuEntry) => {
    if (e.pop) {
      const from = moreRef.current;
      setMenu(null);
      const wrap = wrapEl();
      if (!wrap) return;
      const at = menu ? { x: menu.x, y: menu.y } : from ? below(from, wrap) : { x: 16, y: 16 };
      setPopup({ id: e.id, render: e.pop, ...at });
      return;
    }
    setMenu(null);
    e.run?.();
  };

  // Bàn phím trong thanh: mũi tên trái / phải đi giữa các nút, Esc trả tiêu điểm về màn thao tác.
  const onBarKey = (e: ReactKeyboardEvent) => {
    const btns = [...(barRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])].filter(
      (b) => !b.disabled,
    );
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      e.stopPropagation();
      const d = e.key === 'ArrowRight' ? 1 : -1;
      btns[(i + d + btns.length) % btns.length]?.focus();
    } else if (e.key === 'Escape' && !open) {
      e.preventDefault();
      e.stopPropagation();
      (document.activeElement as HTMLElement | null)?.blur();
    }
  };
  // Bàn phím trong menu dọc: mũi tên lên / xuống.
  const onMenuKey = (e: ReactKeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    e.stopPropagation();
    const items = [
      ...(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []),
    ].filter((b) => !b.disabled);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const d = e.key === 'ArrowDown' ? 1 : -1;
    items[(i + d + items.length) % items.length]?.focus();
  };

  const showBar = !!ctx && !!anchor && !hidden;
  return (
    <>
      {showBar && (
        <div
          ref={barRef}
          className="qm-bar"
          data-chrome
          data-testid="quick-menu"
          data-ctx={ctx.kind}
          role="toolbar"
          aria-label={`Quick menu: ${ctx.title}`}
          onKeyDown={onBarKey}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {bar.map((it) => (
            <button
              key={it.id}
              type="button"
              className={`qm-btn${it.danger ? ' qm-btn--danger' : ''}${it.icon || it.node ? ' qm-btn--icon' : ''}`}
              data-qid={it.id}
              data-nav={it.nav ? '1' : undefined}
              aria-label={
                it.icon || it.node || (it.text && it.text !== it.label) ? it.label : undefined
              }
              aria-pressed={it.pressed}
              aria-haspopup={it.pop ? 'dialog' : undefined}
              aria-expanded={it.pop ? popup?.id === it.id : undefined}
              title={it.title ?? it.label}
              disabled={it.off}
              onClick={(e) => {
                runItem(it, e.currentTarget);
                // Bấm bằng chuột: không giữ tiêu điểm ở nút (Esc kế tiếp lùi cấp ở màn thao tác).
                if (e.detail > 0 && !it.pop) e.currentTarget.blur();
              }}
            >
              {it.node ?? (it.icon ? <Icon name={it.icon} /> : (it.text ?? it.label))}
            </button>
          ))}
          <button
            ref={moreRef}
            type="button"
            className="qm-btn qm-more"
            data-qid="more"
            aria-label="Thêm thao tác"
            aria-haspopup="menu"
            aria-expanded={!!menu}
            title="Thêm thao tác (Shift F10 hoặc chuột phải)"
            onClick={(e) => {
              const wrap = wrapEl();
              if (!wrap) return;
              setPopup(null);
              setMenu(
                menu
                  ? null
                  : { ...below(e.currentTarget, wrap), entries: objectEntries, keyboard: false },
              );
            }}
          >
            ⋯
          </button>
        </div>
      )}
      {menu && (
        <div
          ref={menuRef}
          className="qm-menu ui-pop"
          role="menu"
          aria-label="Thao tác"
          data-chrome
          data-testid="quick-menu-list"
          style={{ left: menu.x, top: menu.y }}
          onKeyDown={onMenuKey}
          onPointerDown={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
        >
          {menu.entries.map((e) =>
            e.sep ? (
              <div key={e.id} className="qm-menu__sep" role="separator" />
            ) : (
              <button
                key={e.id}
                type="button"
                role={e.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
                aria-checked={e.checked}
                data-mid={e.id}
                className={`qm-menu__item${e.danger ? ' qm-menu__item--danger' : ''}`}
                disabled={e.off}
                onClick={() => runEntry(e)}
              >
                <span className="qm-menu__check" aria-hidden="true">
                  {e.checked ? '✓' : ''}
                </span>
                <span className="qm-menu__label">{e.label}</span>
                {e.keys && <kbd className="qm-menu__keys">{e.keys}</kbd>}
              </button>
            ),
          )}
        </div>
      )}
      {popup && (
        <div
          ref={popRef}
          className="qm-pop ui-pop"
          role="dialog"
          aria-label="Chọn giá trị"
          data-chrome
          data-testid="quick-pop"
          style={{ left: popup.x, top: popup.y }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {popup.render(() => setPopup(null))}
        </div>
      )}
    </>
  );
}
