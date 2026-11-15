// Script của tệp âm (SPEC §12.4): dòng / từ đang đọc (kể cả dòng có định dạng), script nhập tay
// không tô, ngắt / gộp dòng.
import { describe, expect, it } from 'vitest';
import {
  activeLine,
  activeWord,
  assetIdOf,
  lineWords,
  linesFromText,
  mergeLines,
  splitLine,
  wordPieces,
  wordStarts,
} from './script';

describe('script', () => {
  it('script nhập tay (chưa có thời gian) không có dòng đang đọc; dòng chưa có thời gian bị bỏ qua', () => {
    const lines = linesFromText('ab\n\n  abcdef  \nab');
    expect(lines.map((l) => l.html)).toEqual(['ab', 'abcdef', 'ab']);
    expect(activeLine(lines, 0)).toBe(-1);
    expect(activeLine(lines, 5)).toBe(-1);
    const mixed = [
      { t0: 0, t1: 2, html: 'a' },
      { t0: 0, t1: 0, html: 'thêm tay' },
      { t0: 2, t1: 4, html: 'b' },
    ];
    expect(activeLine(mixed, 1)).toBe(0);
    expect(activeLine(mixed, 3)).toBe(2);
  });

  it('dòng đang đọc và từ đang đọc', () => {
    const lines = [
      { t0: 1, t1: 2, html: 'Hello there' },
      { t0: 2, t1: 4, html: 'I like cats.' },
    ];
    expect(activeLine(lines, 0.5)).toBe(-1);
    expect(activeLine(lines, 1.5)).toBe(0);
    expect(activeLine(lines, 3)).toBe(1);
    const words = [
      { w: 'Hello', t0: 1, t1: 1.4 },
      { w: 'there', t0: 1.5, t1: 1.9 },
      { w: 'I', t0: 2, t1: 2.2 },
      { w: 'like', t0: 2.3, t1: 2.8 },
      { w: 'cats', t0: 3, t1: 3.5 },
    ];
    const lw = lineWords(words, lines[1]);
    expect(lw.map((w) => w.w)).toEqual(['I', 'like', 'cats']);
    const { pieces, lens } = wordPieces(lines[1].html);
    expect(pieces.map((p) => [p.text, p.word])).toEqual([
      ['I', 0],
      [' ', -1],
      ['like', 1],
      [' ', -1],
      ['cats.', 2],
    ]);
    const starts = wordStarts(lines[1], lw, lens);
    expect(starts).toEqual([2, 2.3, 3]);
    expect(activeWord(starts, 2.5)).toBe(1);
    expect(activeWord(starts, 1)).toBe(-1);
  });

  it('dòng có định dạng vẫn tô từng từ; một từ nằm trên nhiều đoạn định dạng tính là một từ', () => {
    const { pieces, lens } = wordPieces('<b>I</b> li<i>ke</i> cats');
    expect(lens).toEqual([1, 4, 4]);
    expect(pieces.map((p) => [p.text, p.word, !!p.run.b, !!p.run.i])).toEqual([
      ['I', 0, true, false],
      [' ', -1, false, false],
      ['li', 1, false, false],
      ['ke', 1, false, true],
      [' ', -1, false, false],
      ['cats', 2, false, false],
    ]);
  });

  it('số từ có thời gian lệch số từ của dòng: chia thời gian của dòng theo độ dài chữ', () => {
    const line = { t0: 2, t1: 6, html: 'ab abcdef ab' };
    const { lens } = wordPieces(line.html);
    expect(lens).toEqual([2, 6, 2]);
    const st = wordStarts(line, [{ w: 'x', t0: 2, t1: 3 }], lens);
    expect(st.map((t) => Math.round(t * 100) / 100)).toEqual([2, 2.8, 5.2]);
  });

  it('ngắt dòng chia thời gian theo độ dài; gộp lấy khoảng thời gian chung', () => {
    const [a, b] = splitLine({ t0: 0, t1: 10, html: 'abc def' }, 'abc ', 'def');
    expect(a.t0).toBe(0);
    expect(a.t1).toBe(5);
    expect(a.html).toBe('abc');
    expect(b).toEqual({ t0: 5, t1: 10, html: 'def' });
    expect(mergeLines(a, b)).toEqual({ t0: 0, t1: 10, html: 'abc def' });
    expect(mergeLines({ t0: 0, t1: 0, html: 'x' }, { t0: 1, t1: 2, html: 'y' })).toEqual({
      t0: 0,
      t1: 0,
      html: 'x y',
    });
    expect(splitLine({ t0: 0, t1: 0, html: 'xy' }, 'x', 'y')[1]).toEqual({
      t0: 0,
      t1: 0,
      html: 'y',
    });
  });

  it('id tài nguyên của tham chiếu', () => {
    expect(assetIdOf('asset:a_1')).toBe('a_1');
    expect(assetIdOf('https://x/y.mp3')).toBeNull();
    expect(assetIdOf(null)).toBeNull();
  });
});
