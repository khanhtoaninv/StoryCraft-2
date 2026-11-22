// Mốc 10 đợt 17 (SPEC §7.5, kế hoạch Q5): chế độ 2, Nút anh em cùng một cỡ; vai trò theo mật độ.
import { describe, expect, it } from 'vitest';
import type { Course, Obj } from '../core/types';
import { buttonSiblings, resolveStyle } from './style';
import { BUILTIN_THEMES, contrast, DEFAULT_THEME } from './theme';
import { DENSITIES, roleSize, typeOf } from '../core/typeScale';

const frame: Course['frame'] = { ratio: '16:9', w: 1920, h: 1080 };
const btn = (id: string, text: string, w: number, y = 100): Obj =>
  ({ id, type: 'button', name: id, text, x: 0, y, w, h: 110, rot: 0, parent: null }) as Obj;

describe('chế độ 2: Nút anh em', () => {
  it('cùng hàng thì cùng cỡ (bậc nhỏ nhất của nhóm); khác hàng thì riêng', () => {
    const a = btn('a', 'Start', 360);
    const b = btn('b', 'Bắt đầu bài học hôm nay', 360);
    const c = btn('c', 'Start', 360, 600);
    const all = [a, b, c];
    const size = (o: Obj) =>
      resolveStyle(o, DEFAULT_THEME, frame, 0, { siblings: buttonSiblings(o, all) }).fontSize;
    expect(size(a)).toBe(size(b));
    expect(size(a)).toBeLessThan(size(c));
    expect(size(c)).toBe(48);
  });
  it('Text có vai trò co theo mật độ; Nút (chế độ 2) không', () => {
    const t = { ...btn('t', 'Đoạn', 800), type: 'text', style: { role: 'body' } } as Obj;
    const at = (o: Obj, density: number) =>
      resolveStyle(o, DEFAULT_THEME, frame, 0, { density }).fontSize;
    expect(at(t, 1)).toBe(32);
    // Đợt 24: khoảng bậc tối thiểu nâng Thân ở Gọn từ 27,2 lên 28,04 (Lệnh 26,96 × 1,04).
    expect(at(t, 0.85)).toBeCloseTo(28.04, 1);
    expect(at(btn('x', 'Start', 360), 0.72)).toBe(48);
  });
});

describe('đợt 19: kiểm toàn diện (điều 2, 6)', () => {
  it('(6) Lệnh / Phụ (màu phụ) và Nhãn (màu chữ) tương phản ≥ 4,5 : 1 trên nền thẻ và nền trang, mọi theme', () => {
    for (const th of BUILTIN_THEMES) {
      const c = th.tokens.color;
      for (const bg of [c.card, c.paper]) {
        expect(contrast(c.muted, bg), `${th.name} muted/${bg}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(c.ink, bg), `${th.name} ink/${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it('(2) thứ bậc trong trang: Tiêu đề lớn > 1 > 2 > 3 > Thân > Lệnh > Phụ ở mọi mật độ', () => {
    const t = typeOf(DEFAULT_THEME)!;
    for (const d of DENSITIES) {
      const s = (['lg', 'h1', 'h2', 'h3', 'body', 'cmd', 'aux'] as const).map((r) =>
        roleSize(t, r, d),
      );
      for (let i = 1; i < s.length; i++) expect(s[i - 1], d).toBeGreaterThan(s[i]);
    }
  });
});
