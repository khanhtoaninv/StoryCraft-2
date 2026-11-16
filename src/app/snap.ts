// Hít khoảng cách đều khi kéo đối tượng (hàm thuần, kiểm đơn vị được).
import type { Rect } from './geom';

/** Lề trang (đợt dùng thử 0.1): 30 đơn vị ở khung 1920 × 1080, cả bốn phía; co theo cạnh ngắn của khung. */
export const PAGE_MARGIN = 30;
/** Bốn đường lề trang để bắt dính khi di chuyển / đổi cỡ đối tượng. */
export function marginLines(frame: { w: number; h: number }): { xs: number[]; ys: number[] } {
  const m = Math.round((PAGE_MARGIN * Math.min(frame.w, frame.h)) / 1080);
  return { xs: [m, frame.w - m], ys: [m, frame.h - m] };
}

/** Vạch báo khoảng cách đều: đoạn [from, to] dọc theo `axis`, nằm ở tọa độ `at` của trục kia. */
export interface GapMark {
  axis: 'x' | 'y';
  from: number;
  to: number;
  at: number;
}

/**
 * Hít khoảng cách đều (SPEC §8.4): tìm vị trí của `box` dọc theo `axis` sao cho khoảng hở tới đối tượng
 * bên cạnh bằng khoảng hở giữa hai đối tượng khác, hoặc nằm chính giữa hai đối tượng.
 */
export function spacingSnap(
  box: Rect,
  others: Rect[],
  axis: 'x' | 'y',
  tol: number,
): { d: number; marks: GapMark[] } | null {
  const pos = axis === 'x' ? 'x' : 'y';
  const size = axis === 'x' ? 'w' : 'h';
  const cpos = axis === 'x' ? 'y' : 'x';
  const csize = axis === 'x' ? 'h' : 'w';
  const row = others
    .filter((r) => r[cpos] < box[cpos] + box[csize] && r[cpos] + r[csize] > box[cpos])
    .sort((a, b) => a[pos] - b[pos]);
  const at = box[cpos] + box[csize] / 2;
  const mark = (from: number, to: number): GapMark => ({ axis, from, to, at });
  let best: { d: number; marks: GapMark[] } | null = null;
  const consider = (target: number, marks: GapMark[]) => {
    const d = target - box[pos];
    if (Math.abs(d) <= tol && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, marks };
  };
  for (let i = 0; i + 1 < row.length; i++) {
    const a = row[i];
    const b = row[i + 1];
    const aEnd = a[pos] + a[size];
    const bEnd = b[pos] + b[size];
    const g = b[pos] - aEnd;
    if (g <= 0) continue;
    consider(bEnd + g, [mark(aEnd, b[pos]), mark(bEnd, bEnd + g)]);
    consider(a[pos] - g - box[size], [mark(a[pos] - g, a[pos]), mark(aEnd, b[pos])]);
    if (g > box[size]) {
      const half = (g - box[size]) / 2;
      consider(aEnd + half, [mark(aEnd, aEnd + half), mark(b[pos] - half, b[pos])]);
    }
  }
  return best;
}
