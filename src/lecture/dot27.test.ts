// Mốc 10 đợt 27 (SPEC §7.5): đo chiều cao chữ x; giá trị `font-size-adjust` của app khớp Inter.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fontSizeAdjustSupported, INTER_X_HEIGHT, xHeightRatio, xHeightSpread } from './xHeight';

describe('đợt 27: chiều cao chữ x', () => {
  it('`font-size-adjust` trong CSS bằng chiều cao chữ x của Inter', () => {
    const css = readFileSync('src/lecture/lecture.css', 'utf8');
    expect(css).toContain(`font-size-adjust: ${INTER_X_HEIGHT}`);
  });
  it('không có canvas (môi trường đơn vị): trả null, không báo thiếu hỗ trợ', () => {
    expect(xHeightRatio('Inter')).toBeNull();
    expect(xHeightSpread(['Inter', 'Nunito'])).toBeNull();
    expect(fontSizeAdjustSupported()).toBe(true);
  });
});
