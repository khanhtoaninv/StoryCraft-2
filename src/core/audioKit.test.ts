// Audio tương tác (SPEC §11.7): kiểm dữ liệu, canh chữ dán theo âm, lọc câu hỏi gợi ý.
import { describe, expect, it } from 'vitest';
import {
  alignPasted,
  checkInteractive,
  filterSuggestions,
  questionError,
  readInteractive,
  suggestPrompt,
} from './audioKit';
import type { ScriptWord } from './types';

const q = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  q: 'Con gì kêu meo?',
  options: ['Mèo', 'Chó', 'Gà', 'Vịt'],
  answer: 0,
  ...over,
});

describe('dữ liệu phần tương tác', () => {
  it('nhận đủ ảnh, script, quiz; bỏ khóa lạ và dòng trống', () => {
    const r = checkInteractive({
      v: 1,
      la: 1,
      image: { hash: 'a'.repeat(64), name: 'a.png', mime: 'image/png', size: 3 },
      script: {
        lines: [
          { t0: 0, t1: 1, html: 'Hello' },
          { t0: 1, t1: 2, html: '  ' },
        ],
      },
      quiz: [q('q_1', { line: 0, draft: true })],
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).not.toHaveProperty('la');
    expect(r.value.script?.lines).toHaveLength(1);
    expect(r.value.quiz?.[0]).toEqual(q('q_1', { line: 0 }));
  });
  it('từ chối câu thiếu / trùng đáp án, mã trùng, ảnh SVG, thời gian sai', () => {
    const bad = [
      { v: 1, quiz: [q('a', { options: ['x'] })] },
      { v: 1, quiz: [q('a', { options: ['x', 'y', 'z', 't', 'u'] })] },
      { v: 1, quiz: [q('a', { options: ['x', 'X', 'y', 'z'] })] },
      { v: 1, quiz: [q('a', { answer: 4 })] },
      { v: 1, quiz: [q('a'), q('a')] },
      { v: 1, image: { hash: 'a'.repeat(64), name: 'a', mime: 'image/svg+xml' } },
      { v: 1, script: { lines: [{ t0: -1, t1: 0, html: 'x' }] } },
      { v: 2 },
    ];
    for (const x of bad) expect(checkInteractive(x).ok).toBe(false);
    expect(readInteractive('{hỏng')).toEqual({ v: 1 });
    expect(questionError(q('a', { q: ' ' }))).toBe('Thiếu câu hỏi.');
    // Quiz Audio nhận 2–4 đáp án (SPEC §11.8).
    for (const options of [
      ['x', 'y'],
      ['x', 'y', 'z'],
    ])
      expect(checkInteractive({ v: 1, quiz: [q('a', { options })] }).ok).toBe(true);
  });
});

describe('khung ảnh', () => {
  const image = { hash: 'a'.repeat(64), name: 'a.png', mime: 'image/png', size: 3 };
  const read = (over: Record<string, unknown>) => {
    const r = checkInteractive({ v: 1, image: { ...image, ...over } });
    return r.ok ? r.value.image : null;
  };
  it('Normal không ghi gì; Fit ngang giữ tâm và độ phóng trong giới hạn', () => {
    expect(read({ crop: { x: 1, y: 2, zoom: 2 } })).toEqual(image);
    expect(read({ fit: 'la' })).toEqual(image);
    expect(read({ fit: 'wide', crop: { x: -5, y: 120, zoom: 9 } })).toEqual({
      ...image,
      fit: 'wide',
      crop: { x: 0, y: 100, zoom: 2.5 },
    });
    expect(read({ fit: 'wide', crop: { x: 50, y: 50, zoom: 1 } })).toEqual({
      ...image,
      fit: 'wide',
    });
  });
});

describe('canh chữ dán theo âm', () => {
  const heard: ScriptWord[] = ['hello', 'i', 'am', 'tom', 'i', 'like', 'cats'].map((w, i) => ({
    w,
    t0: i,
    t1: i + 0.8,
  }));
  it('giữ nguyên chữ dán, lấy thời gian của từ khớp, nội suy từ không khớp', () => {
    const s = alignPasted('Hello, I am Tom!\nI really like cats.', heard);
    expect(s.lines.map((l) => l.html)).toEqual(['Hello, I am Tom!', 'I really like cats.']);
    expect(s.lines[0].t0).toBe(0);
    expect(s.lines[1].t0).toBe(4);
    expect(s.lines[1].t1).toBeCloseTo(6.8);
    const really = s.words!.find((w) => w.w === 'really')!;
    expect(really.t0).toBeGreaterThanOrEqual(4.8);
    expect(really.t1).toBeLessThanOrEqual(5);
    // Thời gian không đi lùi, mỗi dòng đủ từ để tô.
    const starts = s.words!.map((w) => w.t0);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
    expect(s.words).toHaveLength(8);
  });
  it('chữ không phải của tệp thì báo lỗi', () => {
    expect(() => alignPasted('Xin chào các bạn học sinh', heard)).toThrow(/không khớp/);
    expect(() => alignPasted('   ', heard)).toThrow();
  });
});

describe('câu hỏi gợi ý', () => {
  it('loại câu sai dạng, giữ đúng số câu, bỏ dòng căn cứ ngoài script', () => {
    let n = 0;
    const out = filterSuggestions(
      {
        questions: [
          { question: 'A?', options: ['1', '2', '3', '4'], answer: 2, line: 1 },
          { question: 'B?', options: ['1', '1', '3', '4'], answer: 0, line: 0 },
          { question: 'C?', options: ['1', '2', '3'], answer: 0, line: 0 },
          { question: 'D?', options: ['1', '2', '3', '4'], answer: 7, line: 0 },
          { question: 'E?', options: ['1', '2', '3', '4'], answer: 3, line: 9 },
          { question: 'F?', options: ['1', '2', '3', '4'], answer: 1, line: 0 },
        ],
      },
      { lines: 2, count: 2, newId: () => `q_${++n}` },
    );
    expect(out.map((x) => x.q)).toEqual(['A?', 'E?']);
    expect(out[0].line).toBe(1);
    expect(out[1].line).toBeUndefined();
    expect(filterSuggestions(null, { lines: 1, count: 3, newId: () => 'x' })).toEqual([]);
  });
  it('câu "Chọn nhiều": đáp án là mảng; gợi ý chỉ nhận đúng dạng đã chọn', () => {
    const read = (answer: unknown) => checkInteractive({ v: 1, quiz: [q('a', { answer })] });
    const many = read([2, 0, 2]);
    expect(many.ok && many.value.quiz?.[0].answer).toEqual([0, 2]);
    for (const x of [[], [4], [0, 'b']]) expect(read(x).ok).toBe(false);
    const opts = ['1', '2', '3', '4'];
    const raw = {
      questions: [1, [1], [0, 1, 2, 3], [0, 2]].map((answer, i) => ({
        question: `${i}?`,
        options: opts,
        answer,
        line: 0,
      })),
    };
    const base = { lines: 1, count: 5, newId: () => 'x' };
    expect(filterSuggestions(raw, { ...base, type: 'many' }).map((x) => x.q)).toEqual(['3?']);
    expect(filterSuggestions(raw, base).map((x) => x.q)).toEqual(['0?']);
    expect(suggestPrompt(['Hello'], 3, 'easy', [], 'many').system).toContain('2 or 3 are correct');
  });
  it('lời nhắc yêu cầu cùng ngôn ngữ với script và tránh câu đã có', () => {
    const p = suggestPrompt(['Hello'], 3, 'hard', ['Cũ?']);
    expect(p.system).toContain('same language as the script');
    expect(p.user).toContain('[0] Hello');
    expect(p.user).toContain('- Cũ?');
  });
});
