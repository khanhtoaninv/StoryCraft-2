import { describe, expect, it } from 'vitest';
import {
  dateChip,
  formatDate,
  isRich,
  parseRich,
  plainText,
  safeDate,
  safeHref,
  serializeRuns,
} from './rich';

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

describe('chip ngày (đợt D–L 3)', () => {
  it('ngày hợp lệ dạng YYYY-MM-DD; ngày sai trả null', () => {
    expect(safeDate('2026-11-20')).toBe('2026-11-20');
    for (const bad of ['2026-02-30', '20/11/2026', '', '2026-13-01', 'abc']) {
      expect(safeDate(bad)).toBeNull();
    }
    expect(formatDate('2026-11-20')).toBe('20/11/2026');
  });
  it('ghi rồi đọc lại giống hệt; chip nằm giữa chữ', () => {
    const s = `Hạn: ${dateChip('2026-11-20')} nhé`;
    expect(s).toBe('Hạn: <time datetime="2026-11-20">20/11/2026</time> nhé');
    const runs = parseRich(s);
    expect(runs).toEqual([
      { text: 'Hạn: ' },
      { text: '20/11/2026', date: '2026-11-20' },
      { text: ' nhé' },
    ]);
    expect(serializeRuns(runs)).toBe(s);
    expect(plainText(s)).toBe('Hạn: 20/11/2026 nhé');
  });
  it('hai chip liền nhau không gộp; ngày sai thì chỉ còn chữ', () => {
    const two = dateChip('2026-11-20') + dateChip('2026-11-20');
    expect(parseRich(two)).toHaveLength(2);
    expect(parseRich('<time datetime="x">abc</time>')).toEqual([{ text: 'abc' }]);
  });
});

describe('cách mở liên kết (đợt D–L 6)', () => {
  it('`data-open` = app | new được giữ khi ghi rồi đọc lại; giá trị lạ thì bỏ', () => {
    const s = '<a href="https://example.com/" data-open="app">trang</a>';
    expect(parseRich(s)).toEqual([{ text: 'trang', href: 'https://example.com/', open: 'app' }]);
    expect(serializeRuns(parseRich(s))).toBe(s);
    expect(parseRich('<a href="https://example.com/" data-open="xyz">t</a>')).toEqual([
      { text: 't', href: 'https://example.com/' },
    ]);
    // Hai liên kết cùng địa chỉ nhưng khác cách mở không gộp.
    expect(
      parseRich(
        '<a href="https://example.com/" data-open="app">a</a><a href="https://example.com/">b</a>',
      ),
    ).toHaveLength(2);
  });
});

describe('nhãn ký hiệu tắt (0.7.32, SPEC §8.5)', () => {
  it('ghi rồi đọc lại đủ ba kiểu; không gộp hai nhãn liền nhau', () => {
    const s =
      '<span data-tag="box">1</span> Pick <span data-tag="task">Task 2</span><span data-tag="ans">a</span>';
    const runs = parseRich(s);
    expect(runs.map((r) => [r.tag, r.text])).toEqual([
      ['box', '1'],
      [undefined, ' Pick '],
      ['task', 'Task 2'],
      ['ans', 'a'],
    ]);
    expect(serializeRuns(runs)).toBe(s);
  });
  it('ô số viền (outline) ghi và đọc lại; dữ liệu cũ task vẫn đọc được', () => {
    const s = '<span data-tag="outline">2</span><span data-tag="task">Task 1</span>';
    const runs = parseRich(s);
    expect(runs.map((r) => [r.tag, r.text])).toEqual([
      ['outline', '2'],
      ['task', 'Task 1'],
    ]);
    expect(serializeRuns(runs)).toBe(s);
  });
  it('kiểu nhãn lạ bị bỏ, chữ giữ lại', () => {
    expect(parseRich('<span data-tag="xyz">a</span>')).toEqual([{ text: 'a' }]);
  });
  it('chữ thuần của nhãn là nội dung nhãn', () => {
    expect(plainText('<span data-tag="box">3</span> Câu')).toBe('3 Câu');
  });
});
