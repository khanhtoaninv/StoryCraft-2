// Tay nắm chia vùng của Block (0.10.1): các con trong luồng luôn phủ đầy Block mẹ, kéo đường chia để đổi tỉ lệ.
// Hai dạng: Block flex không xuống dòng (trọng số `sizing.grow` của từng con) và Block lưới (trọng số cột / hàng
// `layout.colW` / `layout.rowH`). Mọi con vẫn là hình chữ nhật, không chồng, không hở: đường chia là một đường
// thẳng suốt Block, kéo nó chỉ đổi tỉ lệ của hai rãnh hai bên.
import { childrenOf } from './courseOps';
import type { Layer, Obj } from './types';

/** Cỡ tối thiểu của một rãnh so với cỡ của Block mẹ theo trục kéo. */
export const MIN_SPLIT = 0.1;

export interface SplitLine {
  /** `x`: đường dọc (đổi bề rộng hai rãnh); `y`: đường ngang (đổi chiều cao hai rãnh). */
  axis: 'x' | 'y';
  /** Đường nằm giữa rãnh `index` và `index + 1` theo trục của nó. */
  index: number;
  /** id các con sát đường ở phía trước / phía sau (để biết đường nào là cạnh của con đang chọn). */
  before: string[];
  after: string[];
}

export interface SplitInfo {
  kind: 'flex' | 'grid';
  /** Trọng số hiện có của các rãnh theo từng trục (flex chỉ có trục chính). */
  weights: { x?: number[]; y?: number[] };
  lines: SplitLine[];
  kids: Obj[];
  cols: number;
  rows: number;
}

const flow = (layer: Layer, id: string) => childrenOf(layer, id).filter((o) => !o.free);
const w = (n: number | null | undefined) => (n != null && n > 0 ? n : 1);

/** Số hàng thực của lưới: số hàng đã đặt, hoặc đủ để chứa các ô đang có. */
export function gridRowCount(block: Obj, kids: number): number {
  const cols = Math.max(1, block.layout?.cols ?? 2);
  return Math.max(1, block.layout?.rows || Math.ceil(kids / cols));
}

/** Trọng số cột / hàng của lưới, bù 1 cho phần thiếu (dữ liệu cũ không có). */
function track(list: number[] | undefined, n: number): number[] {
  return Array.from({ length: n }, (_, i) => w(list?.[i]));
}

/**
 * Thông tin chia vùng của Block, hoặc null khi Block không chia được: không phải flex không xuống dòng / lưới,
 * ít hơn 2 con trong luồng, hoặc có con chưa lấp đầy theo trục chia (cỡ cố định thì không phủ đầy).
 */
export function splitInfo(layer: Layer, block: Obj): SplitInfo | null {
  const lay = block.layout;
  if (block.type !== 'block' || !lay) return null;
  const kids = flow(layer, block.id);
  if (kids.length < 2) return null;
  if (lay.mode === 'grid') {
    if (!kids.every((k) => k.sizing?.w === 'fill' && k.sizing?.h === 'fill')) return null;
    const cols = Math.max(1, lay.cols ?? 2);
    const rows = gridRowCount(block, kids.length);
    const at = (c: number, r: number) => kids[r * cols + c]?.id;
    const lines: SplitLine[] = [];
    for (let c = 0; c < cols - 1; c++)
      lines.push({
        axis: 'x',
        index: c,
        before: Array.from({ length: rows }, (_, r) => at(c, r)).filter((x): x is string => !!x),
        after: Array.from({ length: rows }, (_, r) => at(c + 1, r)).filter((x): x is string => !!x),
      });
    for (let r = 0; r < rows - 1; r++)
      lines.push({
        axis: 'y',
        index: r,
        before: Array.from({ length: cols }, (_, c) => at(c, r)).filter((x): x is string => !!x),
        after: Array.from({ length: cols }, (_, c) => at(c, r + 1)).filter((x): x is string => !!x),
      });
    if (!lines.length) return null;
    return {
      kind: 'grid',
      weights: { x: track(lay.colW, cols), y: track(lay.rowH, rows) },
      lines,
      kids,
      cols,
      rows,
    };
  }
  if (lay.wrap) return null;
  const row = (lay.dir ?? 'row') === 'row';
  const main = (k: Obj) => (row ? k.sizing?.w : k.sizing?.h);
  if (!kids.every((k) => main(k) === 'fill')) return null;
  const axis = row ? 'x' : 'y';
  return {
    kind: 'flex',
    weights: { [axis]: kids.map((k) => w(k.sizing?.grow)) },
    lines: kids
      .slice(0, -1)
      .map((k, i) => ({ axis, index: i, before: [k.id], after: [kids[i + 1].id] })),
    kids,
    cols: row ? kids.length : 1,
    rows: row ? 1 : kids.length,
  };
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Kéo đường chia `index` đi `delta` (px, dương = sang phải / xuống): trả trọng số mới của các rãnh.
 * `sizes` là cỡ px hiện tại của hai rãnh hai bên đường, `total` là cỡ px của Block mẹ theo trục kéo.
 * Tổng trọng số của hai rãnh giữ nguyên (các rãnh khác không đổi) nên các con vẫn phủ đầy Block mẹ;
 * mỗi rãnh không nhỏ hơn `MIN_SPLIT` của Block mẹ (rãnh đã nhỏ hơn mức đó thì chỉ được lớn lên).
 */
export function dragSplit(
  weights: number[],
  index: number,
  delta: number,
  sizes: [number, number],
  total: number,
): number[] {
  const [a, b] = sizes;
  const sum = a + b;
  if (!(sum > 0) || index < 0 || index + 1 >= weights.length) return weights;
  const min = total * MIN_SPLIT;
  const dd = Math.max(-Math.max(0, a - min), Math.min(Math.max(0, b - min), delta));
  const pair = weights[index] + weights[index + 1];
  const first = round3((pair * (a + dd)) / sum);
  const out = weights.slice();
  out[index] = first;
  out[index + 1] = round3(pair - first);
  return out;
}

/** Ghi trọng số mới vào bản nháp: flex vào `sizing.grow` của từng con, lưới vào `layout.colW` / `layout.rowH`. */
export function applySplitWeights(
  layer: Layer,
  block: Obj,
  axis: 'x' | 'y',
  next: number[],
): boolean {
  const info = splitInfo(layer, block);
  if (!info || !block.layout) return false;
  if (info.kind === 'grid') {
    if (axis === 'x') block.layout.colW = next;
    else block.layout.rowH = next;
    return true;
  }
  info.kids.forEach((k, i) => {
    k.sizing = { ...(k.sizing ?? {}), grow: next[i] };
  });
  return true;
}

/**
 * "Phủ đầy": các con trong luồng của Block lấp đầy Block mẹ (cả hai trục), chia đều. Bỏ cỡ cố định và tỉ lệ cũ.
 * Block xuống dòng thì tắt xuống dòng (nếu không các con không phủ đầy được).
 */
export function fillBlock(layer: Layer, block: Obj): boolean {
  const lay = block.layout;
  if (block.type !== 'block' || !lay) return false;
  const kids = flow(layer, block.id);
  if (kids.length < 1) return false;
  if (lay.mode === 'flex') {
    lay.wrap = false;
    lay.align = 'stretch';
  }
  delete lay.colW;
  delete lay.rowH;
  for (const k of kids) {
    k.sizing = { ...(k.sizing ?? {}), w: 'fill', h: 'fill', wPct: null, hPct: null, grow: 1 };
  }
  return true;
}
