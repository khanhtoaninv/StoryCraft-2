// Video tương tác (SPEC §11.7, §12.4): dữ liệu, phụ đề CC, mốc, tách đoạn tiếng; một dạng câu cho cả quiz.
import { describe, expect, it } from 'vitest';
import { checkInteractive } from './audioKit';
import {
  autoBreaks,
  breakChunk,
  checkVideo,
  chunkAudio,
  chunksOf,
  cueGroups,
  cueNear,
  defaultPos,
  joinChunk,
  joinScripts,
  maskedWords,
  mergeBreaks,
  placeQuestions,
  readVideo,
  splitBreaks,
} from './videoKit';

const words = (s: string) => s.split(' ');
const line = (html: string, cc?: number[]) => ({ t0: 0, t1: 4, html, ...(cc ? { cc } : {}) });
const q = (id: string, answer: number | number[] = 0, extra = {}) => ({
  id,
  q: 'A?',
  options: ['1', '2', '3', '4'],
  answer,
  ...extra,
});

describe('phụ đề CC', () => {
  it('mỗi cụm tối đa 5 chữ, ưu tiên ngắt sau dấu câu', () => {
    expect(autoBreaks(words('a b c d e f g h'))).toEqual([5]);
    expect(autoBreaks(words('Hello, I am Tom and I like cats'))).toEqual([1, 6]);
    expect(autoBreaks(words('one two three'))).toEqual([]);
  });
  it('Enter ngắt, Backspace nối trong một câu', () => {
    const a = breakChunk(line('a b c d e f'), 2);
    expect(a.cc).toEqual([2, 5]);
    expect(joinChunk(a, 5).cc).toEqual([2]);
    expect(joinChunk(a, 0)).toBe(a);
    expect(chunksOf(a)).toEqual([
      [0, 2],
      [2, 5],
      [5, 6],
    ]);
  });
  it('ngắt câu thì chia chỗ ngắt, nối câu thì giữ chỗ ngắt cũ', () => {
    expect(splitBreaks(line('a b c d e f', [2, 4]), 3)).toEqual([[2], [1]]);
    expect(splitBreaks(line('a b c'), 1)).toEqual([undefined, undefined]);
    expect(mergeBreaks(line('a b c', [1]), line('d e', [1]))).toEqual([1, 3, 4]);
  });
  it('chữ trong ngoặc bị che, bỏ dấu ngoặc', () => {
    expect(maskedWords('I like [big cats].')).toEqual([
      { text: 'I', mask: null },
      { text: 'like', mask: null },
      { text: 'big', mask: 0 },
      { text: 'cats.', mask: 0 },
    ]);
  });
});

describe('dữ liệu và mốc', () => {
  it('giữ chỗ ngắt phụ đề, mốc theo thời gian, bỏ mốc không có thật của câu', () => {
    const r = checkVideo({
      v: 1,
      quizMode: 'cue',
      script: { lines: [line('a b c', [1, 9])] },
      cues: [
        { id: 'c2', t: 8 },
        { id: 'c1', t: 2 },
      ],
      quiz: [q('a', 0, { cue: 'c1', pos: { x: 120, y: 20 } }), q('b', 0, { cue: 'mat' })],
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.script!.lines[0].cc).toEqual([1]);
    expect(r.value.cues!.map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(r.value.quiz![0]).toMatchObject({ cue: 'c1', pos: { x: 100, y: 20 } });
    expect(r.value.quiz![1].cue).toBeUndefined();
    expect(cueGroups(r.value).map((g) => [g.no, g.questions.length])).toEqual([
      [1, 1],
      [2, 0],
    ]);
  });
  it('một dạng câu: dữ liệu lẫn dạng thành "Chọn nhiều", không mất đáp án', () => {
    for (const check of [checkVideo, checkInteractive]) {
      const r = check({ v: 1, quiz: [q('a', 2), q('b', [0, 1])] });
      expect(r.ok && r.value.qtype).toBe('many');
      expect(r.ok && r.value.quiz!.map((x) => x.answer)).toEqual([[2], [0, 1]]);
      expect(check({ v: 1, qtype: 'one', quiz: [q('b', [0, 1])] }).ok).toBe(false);
    }
  });
  it('dữ liệu hỏng thì coi như chưa có gì', () => {
    expect(readVideo('{')).toEqual({ v: 1, quizMode: 'cue', qtype: 'one' });
  });
  it('mốc cách dưới 1 giây là một; câu gợi ý vào mốc cuối câu căn cứ', () => {
    const cues = [{ id: 'c1', t: 4.5 }];
    expect(cueNear(cues, 4)?.id).toBe('c1');
    expect(cueNear(cues, 3)).toBeNull();
    let n = 0;
    const out = placeQuestions(
      cues,
      [q('a', 0, { line: 0 }), q('b', 0, { line: 1 }), q('c')],
      [
        { t0: 0, t1: 4, html: 'a' },
        { t0: 4, t1: 9, html: 'b' },
      ],
      () => `n${++n}`,
    );
    expect(out.cues).toEqual([
      { id: 'c1', t: 4.5 },
      { id: 'n1', t: 9 },
    ]);
    expect(out.questions.map((x) => x.cue)).toEqual(['c1', 'n1', undefined]);
    expect(defaultPos(0, 1)).toEqual({ x: 50, y: 50 });
  });
});

describe('tiếng tách từ video', () => {
  it('cắt đoạn ở chỗ im gần cuối, không mất mẫu nào', () => {
    const rate = 100;
    const samples = new Float32Array(rate * 25).fill(0.5);
    samples.fill(0, rate * 9, rate * 9 + 40);
    const parts = chunkAudio(samples, rate, 10);
    expect(parts[0][1]).toBeGreaterThanOrEqual(rate * 9);
    expect(parts[0][1]).toBeLessThanOrEqual(rate * 9 + 40);
    expect(parts.at(-1)![1]).toBe(samples.length);
    parts.forEach(([a, b], i) => {
      expect(b - a).toBeLessThanOrEqual(rate * 10);
      if (i) expect(a).toBe(parts[i - 1][1]);
    });
  });
  it('ghép script cộng thời gian lệch', () => {
    const s = { lines: [{ t0: 1, t1: 2, html: 'x' }], words: [{ w: 'x', t0: 1, t1: 2 }] };
    expect(
      joinScripts([
        { at: 0, script: s },
        { at: 600, script: s },
      ]).lines.map((l) => l.t0),
    ).toEqual([1, 601]);
  });
});
