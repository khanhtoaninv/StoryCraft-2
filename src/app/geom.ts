// Hình học đo từ DOM: vị trí / cỡ thật (đơn vị logic) của mọi đối tượng trên màn thao tác.
// Đối tượng trong Block do trình duyệt dàn (flex / grid) nên tọa độ lấy bằng cách đo (SPEC §2.4).
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const rects = new Map<string, Rect>();
const subs = new Set<() => void>();
let version = 0;

export const geom = {
  get: (id: string): Rect | undefined => rects.get(id),
  version: () => version,
  subscribe(fn: () => void) {
    subs.add(fn);
    return () => subs.delete(fn);
  },
};

/** Đo lại mọi phần tử [data-oid] trong khung (bỏ qua transform nên không lệch khi đang kéo / xoay). */
export function measure(frame: HTMLElement): void {
  let changed = false;
  const seen = new Set<string>();
  frame.querySelectorAll<HTMLElement>('[data-oid]').forEach((el) => {
    let x = 0;
    let y = 0;
    let cur: HTMLElement | null = el;
    while (cur && cur !== frame) {
      x += cur.offsetLeft;
      y += cur.offsetTop;
      const parent = cur.offsetParent as HTMLElement | null;
      if (parent && parent !== frame) {
        x += parent.clientLeft;
        y += parent.clientTop;
      }
      cur = parent;
    }
    const id = el.dataset.oid!;
    seen.add(id);
    const next = { x, y, w: el.offsetWidth, h: el.offsetHeight };
    const prev = rects.get(id);
    if (!prev || prev.x !== next.x || prev.y !== next.y || prev.w !== next.w || prev.h !== next.h) {
      rects.set(id, next);
      changed = true;
    }
  });
  for (const id of [...rects.keys()]) {
    if (!seen.has(id)) {
      rects.delete(id);
      changed = true;
    }
  }
  if (changed) {
    version++;
    subs.forEach((f) => f());
  }
}

export function union(list: Rect[]): Rect | null {
  if (list.length === 0) return null;
  const x1 = Math.min(...list.map((r) => r.x));
  const y1 = Math.min(...list.map((r) => r.y));
  const x2 = Math.max(...list.map((r) => r.x + r.w));
  const y2 = Math.max(...list.map((r) => r.y + r.h));
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

export function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
export function contains(r: Rect, x: number, y: number): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
