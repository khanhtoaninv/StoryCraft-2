// Hình thu nhỏ của mẫu Block (SPEC §2.9): vẽ bố cục để chọn cho đúng. Dùng ở Thư viện mẫu (mốc 10 đợt 3).
import type { BlockTemplate } from './commands';

/** Các ô của hình thu nhỏ trong khung 44 × 30: [x, y, rộng, cao, loại]. */
type Cell = [number, number, number, number, ('img' | 'text')?];
const THUMBS: Record<BlockTemplate, Cell[]> = {
  empty: [],
  col1: [[4, 4, 36, 22]],
  col2: [
    [4, 4, 17, 22],
    [23, 4, 17, 22],
  ],
  col3: [
    [4, 4, 10.6, 22],
    [16.7, 4, 10.6, 22],
    [29.4, 4, 10.6, 22],
  ],
  row2: [
    [4, 4, 17, 22],
    [23, 4, 17, 22],
  ],
  imageText: [
    [4, 4, 12, 22, 'img'],
    [18, 6, 20, 4, 'text'],
    [18, 13, 22, 2.5, 'text'],
    [18, 18, 16, 2.5, 'text'],
  ],
  grid2: [
    [4, 4, 17, 10],
    [23, 4, 17, 10],
    [4, 16, 17, 10],
    [23, 16, 17, 10],
  ],
  grid3: [
    [4, 4, 10.6, 10],
    [16.7, 4, 10.6, 10],
    [29.4, 4, 10.6, 10],
    [4, 16, 10.6, 10],
    [16.7, 16, 10.6, 10],
    [29.4, 16, 10.6, 10],
  ],
  list: [
    [4, 5, 36, 4, 'text'],
    [4, 13, 36, 4, 'text'],
    [4, 21, 36, 4, 'text'],
  ],
};
/** Mẫu theo hàng: vẽ thêm khung hàng bao quanh các ô. */
const ROW_FRAME: Partial<Record<BlockTemplate, boolean>> = { row2: true, imageText: true };

export function BlockThumb({ id }: { id: BlockTemplate }) {
  return (
    <svg className="bp-thumb" viewBox="0 0 44 30" aria-hidden="true">
      <rect className="bp-thumb__frame" x="1" y="1" width="42" height="28" rx="2" />
      {ROW_FRAME[id] && <rect className="bp-thumb__row" x="2.5" y="2.5" width="39" height="25" />}
      {THUMBS[id].map(([x, y, w, h, kind], i) => (
        <rect
          key={i}
          className={`bp-thumb__cell${kind ? ` bp-thumb__cell--${kind}` : ''}`}
          x={x}
          y={y}
          width={w}
          height={h}
          rx={kind === 'text' ? 1 : 1.5}
        />
      ))}
    </svg>
  );
}
