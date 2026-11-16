import { describe, expect, it } from 'vitest';
import { autoBorder, autoRadius, tintShadow } from './autoStyle';

describe('công thức viền / bo góc tự động (đợt dùng thử 0-06)', () => {
  it('bo góc = 12 % cạnh ngắn, kẹp 4–48, không vượt nửa cạnh', () => {
    expect(autoRadius(120)).toBe(14);
    expect(autoRadius(400)).toBe(48);
    expect(autoRadius(1000)).toBe(48);
    expect(autoRadius(20)).toBe(4);
    expect(autoRadius(6)).toBe(3);
    expect(autoRadius(0)).toBe(0);
  });
  it('viền = cạnh ngắn / 80, kẹp 2–6', () => {
    expect(autoBorder(120)).toBe(2);
    expect(autoBorder(400)).toBe(5);
    expect(autoBorder(2000)).toBe(6);
    expect(autoBorder(10)).toBe(2);
    expect(autoBorder(0)).toBe(0);
  });
});

describe('màu bóng (đợt dùng thử 0-05)', () => {
  it('không chọn màu thì giữ bóng của theme', () => {
    expect(tintShadow('0 6px 18px rgba(30,41,59,0.12)', null)).toBe(
      '0 6px 18px rgba(30,41,59,0.12)',
    );
    expect(tintShadow('none', '#FF0000')).toBe('none');
  });
  it('bóng nhẹ (có nhòe) pha 35 %, bóng đặc dùng nguyên màu', () => {
    expect(tintShadow('0 6px 18px rgba(30,41,59,0.12)', '#FF0000')).toBe(
      '0 6px 18px color-mix(in srgb, #FF0000 35%, transparent)',
    );
    expect(tintShadow('0 6px 0 rgba(30,41,59,0.22)', '#FF0000')).toBe('0 6px 0 #FF0000');
  });
});
