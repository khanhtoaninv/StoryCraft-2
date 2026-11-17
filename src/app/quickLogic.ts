// Phần logic thuần của quick menu (SPEC §8.4.1): chia nút theo độ ưu tiên, đặt vị trí, lật.
// Không phụ thuộc DOM để kiểm đơn vị được.
import type { ReactNode } from 'react';
import type { IconName } from '../ui/Icon';

/** Số nút hiện sẵn tối đa trên thanh (còn lại vào `⋯`). */
export const MAX_BAR = 6;
/** Khoảng cách giữa thanh và đối tượng (px màn hình). */
export const GAP = 8;

/** Một nút của quick menu. */
export interface QItem {
  id: string;
  /** Tên đầy đủ: nhãn đọc màn hình và chữ trong menu dọc. */
  label: string;
  /** Chữ ngắn trên thanh (mặc định = label). */
  text?: string;
  /** Biểu tượng thay chữ trên thanh (hành động phổ biến); label vẫn là tên đọc và chú thích. */
  icon?: IconName;
  /** Nội dung riêng trên thanh (ví dụ ô màu hiện tại, "+" kèm icon); label vẫn là tên đọc và chú thích. */
  node?: ReactNode;
  title?: string;
  /** Độ ưu tiên: số nhỏ hiện trước; hết chỗ thì nút số lớn vào `⋯`. */
  prio: number;
  /** Bộ chuyển ‹ x/y ▾ › của Hình / Text: luôn ở thanh, không tính vào hạn mức nút của thanh. */
  nav?: boolean;
  /** Chỉ nằm trong `⋯` (không lên thanh dù còn chỗ): thanh chỉ gồm đúng các nút đã chốt cho ngữ cảnh. */
  more?: boolean;
  /** Áp được cho nhiều đối tượng cùng loại đang chọn. */
  multi?: boolean;
  pressed?: boolean;
  off?: boolean;
  danger?: boolean;
  /** Phím tắt hiện bên phải trong menu dọc. */
  keys?: string;
  run?: () => void;
  /** Nút cần chọn giá trị: nội dung popover (một popover một lúc, Esc đóng). */
  pop?: (close: () => void) => ReactNode;
}

/** Một dòng của menu dọc (`⋯` và chuột phải dùng chung). `sep` = đường kẻ ngăn nhóm. */
export interface MenuEntry {
  id: string;
  label: string;
  keys?: string;
  run?: () => void;
  pop?: (close: () => void) => ReactNode;
  off?: boolean;
  danger?: boolean;
  checked?: boolean;
  sep?: boolean;
}

/** Chia nút: `max` nút ưu tiên cao nhất ở thanh (giữ thứ tự gốc), phần còn lại vào `⋯`. */
export function splitBar(items: QItem[], max: number): { bar: QItem[]; rest: QItem[] } {
  const ranked = items
    .map((it, i) => ({ it, i }))
    .filter((r) => !r.it.more && !r.it.nav)
    .sort((a, b) => a.it.prio - b.it.prio || a.i - b.i)
    .slice(0, Math.max(0, max));
  const keep = new Set([
    ...ranked.map((r) => r.it.id),
    ...items.filter((i) => i.nav).map((i) => i.id),
  ]);
  return { bar: items.filter((i) => keep.has(i.id)), rest: items.filter((i) => !keep.has(i.id)) };
}

/** Chọn nhiều đối tượng: chỉ giữ nút áp được cho nhiều (cờ `multi`). */
export const multiOnly = (items: QItem[]): QItem[] => items.filter((i) => i.multi);

/** Nút thừa của thanh thành dòng của menu dọc (đặt đầu menu, ngăn với phần chung). */
export function overflowEntries(rest: QItem[]): MenuEntry[] {
  if (!rest.length) return [];
  return [
    ...rest.map((i) => ({
      id: `more-${i.id}`,
      label: i.label,
      keys: i.keys,
      run: i.run,
      pop: i.pop,
      off: i.off,
      danger: i.danger,
      checked: i.pressed,
    })),
    { id: 'sep-more', label: '', sep: true },
  ];
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Vị trí thanh (tọa độ màn hình): phía trên đối tượng cách `gap`; hết chỗ thì lật xuống dưới;
 * vẫn không đủ thì đặt vào trong khung (sát mép trên của vùng chứa). Theo chiều ngang: canh trái
 * theo đối tượng rồi kẹp trong vùng chứa.
 */
export function placeBar(
  anchor: Box,
  size: { w: number; h: number },
  bounds: Box,
  gap = GAP,
): { x: number; y: number; side: 'top' | 'bottom' | 'inside' } {
  const x = Math.max(bounds.x + 4, Math.min(anchor.x, bounds.x + bounds.w - size.w - 4));
  const above = anchor.y - gap - size.h;
  if (above >= bounds.y) return { x, y: above, side: 'top' };
  const below = anchor.y + anchor.h + gap;
  if (below + size.h <= bounds.y + bounds.h) return { x, y: below, side: 'bottom' };
  return { x, y: Math.max(bounds.y + 4, anchor.y + gap), side: 'inside' };
}

/** Số nút tối đa theo chỗ có: đối tượng bé (< 120 px màn hình) chỉ 4 nút; luôn ít nhất 1. */
export function barLimit(anchorW: number, fitted: number, max = MAX_BAR): number {
  const cap = anchorW < 120 ? 4 : max;
  return Math.max(1, Math.min(cap, fitted));
}
