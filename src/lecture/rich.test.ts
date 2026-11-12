import { describe, expect, it } from 'vitest';
import { isRich, parseRich, plainText, serializeRuns } from './rich';

describe('chữ có định dạng trong dòng (SPEC §3)', () => {
  it('chữ thường giữ nguyên, kể cả có ký tự < > &', () => {
    for (const s of ['Animals', 'a < b && c > d', 'Tom & Jerry', 'dòng 1\ndòng 2', '']) {
      expect(isRich(s)).toBe(false);
      expect(plainText(s)).toBe(s);
      expect(serializeRuns(parseRich(s))).toBe(s);
    }
  });
  it('đọc được đậm, nghiêng, gạch chân, màu, cỡ; lồng nhau', () => {
    const runs = parseRich(
      'a<b>b<i>c</i></b><span data-color="token:color.accent" data-size="1.5">d<u>e</u></span>f',
    );
    expect(runs).toEqual([
      { text: 'a' },
      { text: 'b', b: true },
      { text: 'c', b: true, i: true },
      { text: 'd', color: 'token:color.accent', size: 1.5 },
      { text: 'e', color: 'token:color.accent', size: 1.5, u: true },
      { text: 'f' },
    ]);
  });
  it('ghi ra dạng chuẩn rồi đọc lại giống hệt', () => {
    const runs = [
      { text: 'x < y ' },
      { text: 'đậm', b: true },
      { text: ' màu', color: '#FF0000', i: true },
      { text: ' to', size: 1.5, u: true },
    ];
    const s = serializeRuns(runs);
    expect(isRich(s)).toBe(true);
    expect(s).toContain('x &lt; y ');
    expect(parseRich(s)).toEqual(runs.map((r) => ({ ...r })));
    expect(plainText(s)).toBe('x < y đậm màu to');
  });
  it('gộp đoạn liền nhau cùng định dạng; bỏ định dạng thì về chữ thường', () => {
    expect(
      serializeRuns([
        { text: 'a', b: true },
        { text: 'b', b: true },
      ]),
    ).toBe('<b>ab</b>');
    expect(serializeRuns([{ text: 'a' }, { text: '' }, { text: 'b', size: 1 }])).toBe('ab');
  });
  it('bỏ qua thẻ lạ và thuộc tính lạ (không chạy mã)', () => {
    const s =
      '<b>a</b><script>alert(1)</script><span data-color="javascript:x" onclick="x">b</span>';
    const runs = parseRich(s);
    expect(runs.every((r) => !r.color)).toBe(true);
    expect(plainText(s)).toContain('<script>alert(1)</script>');
  });
});
