// Mốc 10 đợt 26 (SPEC §7.5): khung Link theo thang chữ; ô Đúng / Sai lớn theo khối chứa.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/lecture/lecture.css', 'utf8');
const kit = readFileSync('src/lecture/card/kit.tsx', 'utf8');

describe('đợt 26', () => {
  it('khung Link: chữ lấy từ biến thang (Nhãn / Phụ), khoảng và bo nhân hệ số co', () => {
    const a = css.indexOf('.lt-linkmenu {');
    const b = css.indexOf('.lt-linkframe > iframe {');
    const blk = css.slice(a, b);
    expect(blk).toContain('var(--lk-label');
    expect(blk).toContain('var(--lk-aux');
    // Mọi số px còn lại nằm trong calc(... * var(--lk-k)) hoặc là viền 1px.
    const bare =
      blk.replace(/calc\([^;]*?var\(--lk-k, 1\)\)/g, '').match(/(?<![\w.-])(\d+)px/g) ?? [];
    expect(bare.filter((x) => x !== '1px')).toEqual([]);
  });
  it('ô Đúng / Sai lớn nằm trong danh sách chế độ 2 (useBox2)', () => {
    expect(kit).toContain("data-view='big'] .lq-tf__btn");
  });
});
