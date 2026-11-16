import { describe, expect, it } from 'vitest';
import { spacingSnap } from './snap';

const r = (x: number, y: number, w = 100, h = 100) => ({ x, y, w, h });

describe('hít khoảng cách đều (SPEC §8.4)', () => {
  const others = [r(200, 300), r(400, 300)]; // khoảng hở 100
  it('sau hai đối tượng: khoảng hở bằng khoảng hở của chúng', () => {
    const s = spacingSnap(r(603, 300), others, 'x', 12);
    expect(s?.d).toBe(-3);
    expect(s?.marks).toHaveLength(2);
    expect(s?.marks.every((m) => m.to - m.from === 100)).toBe(true);
  });
  it('trước hai đối tượng', () => {
    expect(spacingSnap(r(5, 300), others, 'x', 12)?.d).toBe(-5); // đích x = 200 - 100 - 100 = 0
  });
  it('chính giữa hai đối tượng cách xa nhau', () => {
    const s = spacingSnap(r(447, 300), [r(200, 300), r(700, 300)], 'x', 12);
    expect(s?.d).toBe(3); // đích x = 300 + (400 - 100) / 2 = 450
  });
  it('ngoài ngưỡng thì không hít', () => {
    expect(spacingSnap(r(640, 300), others, 'x', 12)).toBeNull();
  });
  it('chỉ xét đối tượng cùng hàng (chồng nhau theo trục kia)', () => {
    expect(spacingSnap(r(603, 800), others, 'x', 12)).toBeNull();
  });
  it('theo chiều dọc', () => {
    const col = [r(300, 100), r(300, 250)]; // hở 50
    expect(spacingSnap(r(300, 404), col, 'y', 12)?.d).toBe(-4); // đích y = 350 + 50 = 400
  });
});

import { marginLines, PAGE_MARGIN } from './snap';
describe('lề trang 30 (đợt dùng thử 0-01)', () => {
  it('khung 1920 × 1080: bốn đường lề cách mép 30', () => {
    expect(PAGE_MARGIN).toBe(30);
    expect(marginLines({ w: 1920, h: 1080 })).toEqual({ xs: [30, 1890], ys: [30, 1050] });
  });
  it('khung khác co theo cạnh ngắn', () => {
    expect(marginLines({ w: 1080, h: 1920 })).toEqual({ xs: [30, 1050], ys: [30, 1890] });
    expect(marginLines({ w: 960, h: 540 })).toEqual({ xs: [15, 945], ys: [15, 525] });
  });
});
