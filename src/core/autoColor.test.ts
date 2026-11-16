import { describe, expect, it } from 'vitest';
import {
  borderFor,
  contrastOf,
  hexToOklch,
  inkFor,
  MAX_CHROMA,
  oklchToHex,
  shadowFor,
  tonesOf,
} from './autoColor';
import { autoShadowScale, scaleShadow, syncedSizes, textRole } from './autoStyle';

describe('luật màu tự thích ứng (đợt D–L 6)', () => {
  it('đổi qua lại hex ↔ OKLCH giữ nguyên màu', () => {
    for (const hex of ['#2563EB', '#FFC233', '#000000', '#FFFFFF', '#0E7C66', '#C8451E'])
      expect(oklchToHex(hexToOklch(hex))).toBe(hex);
  });
  it('bảng 5 bậc từ màu chủ đạo: cùng sắc, sáng dần → đậm dần, độ rực có giới hạn', () => {
    const tones = tonesOf('#2563EB');
    expect(tones).toHaveLength(5);
    const lch = tones.map(hexToOklch);
    for (let i = 1; i < lch.length; i++) expect(lch[i].l).toBeLessThan(lch[i - 1].l);
    for (const t of lch) expect(t.c).toBeLessThanOrEqual(MAX_CHROMA + 0.005);
    const hue = hexToOklch('#2563EB').h;
    for (const t of lch.slice(2)) expect(Math.abs(t.h - hue)).toBeLessThan(6);
    expect(tonesOf('không phải màu')).toEqual([]);
  });
  it('mọi bậc dùng làm nền đều có màu chữ đạt 4,5 : 1 (gần đen hoặc gần trắng)', () => {
    const ink = '#1E293B';
    const light = '#FFFFFF';
    for (const base of ['#2563EB', '#FFC233', '#16A34A', '#DC2626', '#7C3AED'])
      for (const bg of tonesOf(base))
        expect(contrastOf(inkFor(bg, [ink, light]), bg)).toBeGreaterThanOrEqual(4.5);
  });
  it('nền đen ra chữ trắng; nền xanh nhạt, cam nhạt ra chữ đen', () => {
    const ink = '#1E293B';
    const light = '#FFFFFF';
    expect(inkFor('#000000', [ink, light])).toBe(light);
    expect(inkFor('#DBEAFE', [ink, light])).toBe(ink);
    expect(inkFor('#FFE4C4', [ink, light])).toBe(ink);
  });
  it('viền cùng sắc với nền, tách khỏi nền; nền rất tối thì viền sáng hơn', () => {
    for (const fill of ['#2563EB', '#FFC233', '#DBEAFE', '#FFFFFF']) {
      const b = borderFor(fill);
      expect(contrastOf(b, fill)).toBeGreaterThanOrEqual(1.6);
      expect(hexToOklch(b).l).toBeLessThan(hexToOklch(fill).l);
    }
    const dark = borderFor('#111111');
    expect(hexToOklch(dark).l).toBeGreaterThan(hexToOklch('#111111').l);
  });
  it('bóng cùng sắc, tối và ít rực', () => {
    const s = hexToOklch(shadowFor('#FFC233'));
    expect(s.l).toBeLessThanOrEqual(0.33);
    expect(s.c).toBeLessThanOrEqual(0.085);
  });
});

describe('bóng theo kích thước và cỡ chữ theo vai trò (đợt D–L 6)', () => {
  it('hệ số bóng: 400 là chuẩn, trong khoảng 0,5–2', () => {
    expect(autoShadowScale(400)).toBe(1);
    expect(autoShadowScale(200)).toBe(0.5);
    expect(autoShadowScale(800)).toBe(2);
    expect(autoShadowScale(50)).toBe(0.5);
    expect(autoShadowScale(5000)).toBe(2);
    expect(autoShadowScale(0)).toBe(1);
  });
  it('nhân số đo px của bóng, giữ màu', () => {
    expect(scaleShadow('0 6px 18px rgba(30,41,59,0.12)', 2)).toBe(
      '0 12px 36px rgba(30,41,59,0.12)',
    );
    expect(scaleShadow('0 6px 0 red, 0 2px 4px blue', 0.5)).toBe('0 3px 0 red, 0 1px 2px blue');
    expect(scaleShadow('none', 2)).toBe('none');
  });
  it('vai trò: L, XL (hoặc px từ bậc L) là tiêu đề; còn lại là nội dung', () => {
    expect(textRole('XL', 87)).toBe('heading');
    expect(textRole('L', 87)).toBe('heading');
    expect(textRole('M', 87)).toBe('body');
    expect(textRole(90, 87)).toBe('heading');
    expect(textRole(40, 87)).toBe('body');
  });
  it('cùng vai trò thì về cỡ dùng nhiều nhất; bằng nhau thì lấy cỡ lớn hơn; khác vai trò không ảnh hưởng nhau', () => {
    expect(syncedSizes(['L', 'XL', 'L', 'M', 'S', 'M'], 87)).toEqual([
      'L',
      'L',
      'L',
      'M',
      'M',
      'M',
    ]);
    expect(syncedSizes(['L', 'XL'], 87)).toEqual(['XL', 'XL']);
    expect(syncedSizes(['S', 'M'], 87)).toEqual(['M', 'M']);
    expect(syncedSizes(['M'], 87)).toEqual(['M']);
    expect(syncedSizes([], 87)).toEqual([]);
  });
});
