import { describe, expect, it } from 'vitest';
import { isRich, parseRich, plainText, safeHref, serializeRuns } from './rich';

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
  it('liên kết: ghi rồi đọc lại; chỉ nhận http, https, mailto (SPEC §6.12 bản 1.9)', () => {
    const runs = [
      { text: 'xem ' },
      { text: 'tài liệu', b: true, href: 'https://example.com/a?x=1&y=2' },
    ];
    const s = serializeRuns(runs);
    expect(s).toBe('xem <a href="https://example.com/a?x=1&amp;y=2"><b>tài liệu</b></a>');
    expect(parseRich(s)).toEqual(runs);
    expect(plainText(s)).toBe('xem tài liệu');
    expect(safeHref('mailto:a@b.co')).toBe('mailto:a@b.co');
    expect(safeHref('example.com/bai-1')).toBe('https://example.com/bai-1');
    expect(safeHref(' http://a.b ')).toBe('http://a.b');
  });
  it('liên kết javascript: và địa chỉ lạ bị chặn, chữ vẫn giữ', () => {
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'file:///etc', 'x y', ''])
      expect(safeHref(bad)).toBeNull();
    const runs = parseRich('<a href="javascript:alert(1)">bấm</a> <b>x</b>');
    expect(runs.every((r) => !r.href)).toBe(true);
    expect(runs.map((r) => r.text).join('')).toBe('bấm x');
  });
});
