import { describe, expect, it } from 'vitest';
import { maskPieces, splitLine, wordPieces } from '../lecture/script';
import { hasMarks, stripMarks } from './scriptMask';

const view = (html: string) =>
  maskPieces(wordPieces(html).pieces)
    .map((p) => (p.mask === null ? p.text : `{${p.mask}:${p.text}}`))
    .join('');

describe('chữ che của script', () => {
  it('nhận [chữ] và [cụm nhiều từ]; ngoặc rỗng hoặc thiếu một nửa là chữ thường', () => {
    expect(hasMarks('I like [cats].')).toBe(true);
    for (const s of ['[]', '[  ]', 'a [b', 'c] d', 'không có']) expect(hasMarks(s)).toBe(false);
    expect(stripMarks('I [like] [big cats] [] [x')).toBe('I like big cats [] [x');
  });
  it('tách mảnh: bỏ dấu ngoặc, đánh số từng nhóm che, giữ định dạng chia nhiều đoạn', () => {
    expect(view('I [like] [big cats].')).toBe('I {0:like} {1:big}{1: }{1:cats}.');
    expect(view('a[<b>n</b>t]s')).toBe('a{0:n}{0:t}s');
    expect(view('[] [x')).toBe('[] [x');
  });
  it('ngắt dòng cắt đúng mốc từng từ khi ngắt giữa hai từ', () => {
    const line = { t0: 0, t1: 9, html: 'one two three' };
    const words = ['one', 'two', 'three'].map((w, i) => ({ w, t0: i * 2, t1: i * 2 + 1 }));
    const [a, b] = splitLine(line, 'one ', 'two three', words);
    expect([a.t1, b.t0]).toEqual([2, 2]);
    // Ngắt giữa một từ: chia theo độ dài chữ.
    expect(splitLine(line, 'one tw', 'o three', words)[1].t0).not.toBe(2);
  });
});
