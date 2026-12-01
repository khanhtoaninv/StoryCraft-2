import { describe, expect, it } from 'vitest';
import { clearVideo, cueNote, deleteCaption, settleCues, type VideoParts } from './videoOps';

/** Ba câu: 1–4, 5–8, 8–12 giây (khoảng lặng 4–5, trước câu đầu 0–1). */
const script = {
  lines: [
    { t0: 1, t1: 4, html: 'One.' },
    { t0: 5, t1: 8, html: 'Two.' },
    { t0: 8, t1: 12, html: 'Three.' },
  ],
};
const q = (id: string, cue: string) => ({
  id,
  q: id,
  options: ['a', 'b'],
  answer: 0,
  cue,
  line: 1,
  pos: { x: 10, y: 10 },
});
const draft = (times: number[]): VideoParts => ({
  cover: null,
  coverUrl: null,
  script,
  cues: times.map((t, i) => ({ id: `c${i}`, t })),
  quiz: times.map((_, i) => q(`q${i}`, `c${i}`)),
});

describe('mốc tự dời khi Caption đổi', () => {
  it('giữa câu → cuối câu; khoảng lặng → cuối câu vừa xong; trước câu đầu → cuối câu đầu', () => {
    expect(settleCues(draft([6])).draft.cues[0].t).toBe(8);
    expect(settleCues(draft([4.5])).draft.cues[0].t).toBe(4);
    expect(settleCues(draft([0.2])).draft.cues[0].t).toBe(4);
    expect(settleCues(draft([20])).draft.cues[0].t).toBe(12);
  });
  it('đã ở cuối câu thì trả đúng đối tượng cũ', () => {
    const d = draft([4, 12]);
    expect(settleCues(d)).toEqual({ draft: d, moved: 0, merged: 0 });
    expect(settleCues(d).draft).toBe(d);
  });
  it('hai mốc về cùng chỗ: giữ mốc trước, câu của mốc sau chuyển sang, icon về mặc định', () => {
    const r = settleCues(draft([6, 7]));
    expect(r.draft.cues).toEqual([{ id: 'c0', t: 8 }]);
    expect(r.draft.quiz.map((x) => x.cue)).toEqual(['c0', 'c0']);
    expect(r.draft.quiz[1].pos).toBeUndefined();
    expect([r.moved, r.merged]).toEqual([1, 1]);
    expect(cueNote(r)).toBe('Đã dời 1 mốc về cuối câu. Gộp 1 mốc trùng chỗ.');
  });
  it('chưa có Caption thì mốc đứng yên', () => {
    const d = { ...draft([6]), script: null };
    expect(settleCues(d).draft).toBe(d);
    expect(cueNote(settleCues(d))).toBeNull();
  });
});

describe('xoá Caption, gỡ video', () => {
  it('xoá Caption giữ mốc, câu hỏi; câu mất căn cứ', () => {
    const d = draft([4]);
    const next = deleteCaption(d);
    expect(next.script).toBeNull();
    expect(next.cues).toBe(d.cues);
    expect(next.quiz[0]).not.toHaveProperty('line');
    expect(deleteCaption(next)).toBe(next);
  });
  it('gỡ video bỏ mọi phần đi theo tệp', () => {
    expect(clearVideo(draft([4]))).toMatchObject({ script: null, cues: [], quiz: [] });
  });
});
