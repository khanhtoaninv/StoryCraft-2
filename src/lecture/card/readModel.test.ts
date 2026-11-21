// Card Đọc (0.10.27): chia đoạn / câu / từ, khớp thời gian Whisper vào chữ gốc, từ mới.
import { describe, expect, it } from 'vitest';
import {
  alignWords,
  readDoc,
  readPlain,
  splitParas,
  vocabMarks,
  wordAt,
  rangeOf,
} from './readModel';

const W = (s: string, t0: number) => ({ w: s, t0, t1: t0 + 0.4 });

describe('Card Đọc: chia bài', () => {
  it('đoạn tách tại xuống dòng, định dạng không bị cắt, bỏ đoạn trống', () => {
    expect(splitParas('<b>a\nb</b>\n\nc')).toEqual(['<b>a</b>', '<b>b</b>', 'c']);
  });
  it('câu đếm liên tục qua các đoạn; từ biết đoạn và câu', () => {
    const d = readDoc('One two. Three!\nFour five.');
    expect(d.paras).toHaveLength(2);
    expect(d.sents).toBe(3);
    expect(d.words.map((w) => [w.norm, w.para, w.sent])).toEqual([
      ['one', 0, 0],
      ['two', 0, 0],
      ['three', 0, 1],
      ['four', 1, 2],
      ['five', 1, 2],
    ]);
    expect(readPlain('A <i>b</i>.\nC.')).toBe('A b.\nC.');
  });
});

describe('Card Đọc: khớp thời gian của Whisper vào chữ gốc', () => {
  it('khớp đủ: dùng đúng thời gian của từng từ', () => {
    const d = readDoc('Hello, world. Good day!');
    const a = alignWords(
      d.words.map((w) => w.norm),
      [W('Hello', 0), W('world', 1), W('good', 2), W('day', 3)],
    )!;
    expect(a.hits).toBe(4);
    expect(a.times.map((t) => t.t0)).toEqual([0, 1, 2, 3]);
    // Câu 2 = từ 2–3.
    expect(rangeOf(a.times, [2, 3])).toEqual({ t0: 2, t1: 3.4 });
    expect(wordAt(a.times, 2.5)).toBe(2);
    expect(wordAt(a.times, -1)).toBe(-1);
  });
  it('số đọc thành chữ: từ không khớp nội suy giữa hai từ khớp, các từ sau vẫn khớp', () => {
    const d = readDoc('Area is 759.500 hectares now');
    const a = alignWords(
      d.words.map((w) => w.norm),
      [
        W('Area', 0),
        W('is', 1),
        W('seven', 2),
        W('hundred', 3),
        W('fifty', 4),
        W('nine', 5),
        W('thousand', 6),
        W('hectares', 7),
        W('now', 8),
      ],
    )!;
    expect(a.matched).toEqual([true, true, false, true, true]);
    expect(a.times[3].t0).toBe(7);
    expect(a.times[2].t0).toBeGreaterThanOrEqual(1.4);
    expect(a.times[2].t1).toBeLessThanOrEqual(7);
  });
  it('Whisper thừa hoặc thiếu từ: vẫn bắt lại nhịp', () => {
    const d = readDoc('the big red dog runs');
    const extra = alignWords(
      d.words.map((w) => w.norm),
      [W('the', 0), W('uh', 1), W('big', 2), W('red', 3), W('dog', 4), W('runs', 5)],
    )!;
    expect(extra.hits).toBe(5);
    const missing = alignWords(
      d.words.map((w) => w.norm),
      [W('the', 0), W('big', 1), W('dog', 3), W('runs', 4)],
    )!;
    expect(missing.matched).toEqual([true, true, false, true, true]);
  });
  it('chưa có thời gian từng từ thì không khớp', () => {
    expect(alignWords(['a'], undefined)).toBeNull();
    expect(alignWords(['a'], [])).toBeNull();
  });
});

describe('Card Đọc: từ mới', () => {
  it('đánh dấu mọi lần xuất hiện, cụm nhiều từ, không phân biệt hoa thường / dấu câu', () => {
    const d = readDoc('Shrimp farms. Brackish water shrimp, brackish water!');
    const m = vocabMarks(d.words, [
      { id: 'v1', word: 'shrimp' },
      { id: 'v2', word: 'Brackish water' },
    ]);
    expect(m).toEqual(['v1', null, 'v2', 'v2', 'v1', 'v2', 'v2']);
  });
});
