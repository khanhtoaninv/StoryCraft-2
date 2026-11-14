// Script của tệp âm (SPEC §12.4): thời gian ước lượng, dòng / từ đang đọc, ngắt / gộp dòng.
import { describe, expect, it } from 'vitest';
import {
  activeLine,
  activeWord,
  assetIdOf,
  lineWords,
  linesFromText,
  mergeLines,
  splitLine,
  timedLines,
  wordTokens,
} from './script';

describe('script', () => {
  it('chưa có thời gian thì chia theo độ dài chữ trên tổng thời lượng', () => {
    const lines = linesFromText('ab\n\n  abcdef  \nab');
    expect(lines.map((l) => l.html)).toEqual(['ab', 'abcdef', 'ab']);
    const t = timedLines(lines, 10);
    expect(t.map((l) => [l.t0, l.t1])).toEqual([
      [0, 2],
      [2, 8],
      [8, 10],
    ]);
    const timed = [{ t0: 0, t1: 1, html: 'a' }];
    expect(timedLines(timed, 50)).toBe(timed);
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
    expect(wordTokens(lines[1], lw)).toEqual(['I', ' ', 'like', ' ', 'cats.']);
    expect(activeWord(lw, 2.5)).toBe(1);
    // Dòng có định dạng hoặc số chữ không khớp: tô cả dòng.
    expect(wordTokens({ ...lines[1], html: '<b>I</b> like cats.' }, lw)).toBeNull();
    expect(wordTokens({ ...lines[1], html: 'I like' }, lw)).toBeNull();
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
