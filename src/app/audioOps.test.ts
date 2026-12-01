import { describe, expect, it } from 'vitest';
import { audioQuestionError, checkInteractive, checkQuiz, questionError } from '../core/audioKit';
import { draftData, type AudioDraft } from './audioDraft';
import {
  addOption,
  dropOption,
  markAnswer,
  mergeLine,
  setCrop,
  setType,
  splitAt,
  toggleMask,
  dropScript,
} from './audioOps';

const line = (html: string, t0: number) => ({ t0, t1: t0 + 2, html });
const base = (): AudioDraft => ({
  file: null,
  image: null,
  imageUrl: null,
  script: { lines: [line('A duck can swim', 0), line('The cat sits', 2), line('We play', 4)] },
  qtype: 'one',
  quiz: [
    { id: 'q1', q: 'One?', options: ['a', 'b', 'c', 'd'], answer: 2, line: 1 },
    { id: 'q2', q: 'Two?', options: ['a', 'b'], answer: 1, line: 2 },
  ],
});
const sources = (d: AudioDraft) => d.quiz.map((q) => q.line);

describe('quiz Audio 2–4 đáp án', () => {
  it('Audio nhận 2, 3 đáp án; loại khác vẫn đòi đủ 4', () => {
    const q = base().quiz[1];
    expect(audioQuestionError(q)).toBeNull();
    expect(questionError(q)).toBe('Cần đủ 4 đáp án.');
    expect(checkQuiz([q]).ok).toBe(false);
    expect(checkInteractive({ v: 1, quiz: [q] }).ok).toBe(true);
    expect(audioQuestionError({ ...q, options: ['a'], answer: 0 })).toBe('Cần 2 đến 4 đáp án.');
    expect(audioQuestionError({ ...q, options: ['a', ''] })).toBe('Còn đáp án trống.');
    expect(audioQuestionError({ ...q, answer: 2 })).toBe('Chọn đáp án đúng.');
  });

  it('thêm tối đa 4; xóa thì đáp án sau dồn lên, dấu đúng đi theo; còn 2 thì thôi', () => {
    let d = base();
    expect(addOption(d, 'q1')).toBe(d);
    d = addOption(d, 'q2');
    expect(d.quiz[1].options).toEqual(['a', 'b', '']);
    d = dropOption(base(), 'q1', 0);
    expect(d.quiz[0]).toMatchObject({ options: ['b', 'c', 'd'], answer: 1 });
    expect(dropOption(base(), 'q1', 2).quiz[0].answer).toEqual([]);
    const two = base();
    expect(dropOption(two, 'q2', 0)).toBe(two);
  });

  it('đánh dấu đúng theo dạng; đổi dạng giữ dấu đầu tiên', () => {
    const one = markAnswer(base(), 'q1', 0);
    expect(one.quiz[0].answer).toBe(0);
    let many = setType(one, 'many');
    many = markAnswer(many, 'q1', 3);
    expect(many.quiz[0].answer).toEqual([0, 3]);
    expect(setType(many, 'one').quiz[0].answer).toBe(0);
  });
});

describe('dòng căn cứ đi theo dòng', () => {
  it('ngắt, gộp dời căn cứ', () => {
    const split = splitAt(base(), 0, 'A duck', 'can swim');
    expect(split.script!.lines).toHaveLength(4);
    expect(sources(split)).toEqual([2, 3]);
    expect(sources(mergeLine(base(), 1))).toEqual([0, 1]);
    expect(sources(mergeLine(base(), 2))).toEqual([1, 1]);
  });

  it('dòng xóa trắng bỏ khi ghi, căn cứ dời theo; mất chính dòng căn cứ thì bỏ', () => {
    const d = base();
    d.script!.lines[0] = line('', 0);
    d.script!.lines[2] = line(' ', 4);
    const out = checkInteractive(draftData(d), { draft: true });
    expect(out.ok && out.value.script!.lines).toHaveLength(1);
    expect(out.ok && out.value.quiz!.map((q) => q.line)).toEqual([0, undefined]);
  });
});

describe('che chữ và khung ảnh', () => {
  it('bọc đoạn đang chọn; bấm lại thì bỏ che', () => {
    const on = toggleMask('A duck can swim', 11, 15)!;
    expect(on.html).toBe('A duck can [swim]');
    expect(on.masked).toBe(true);
    const off = toggleMask(on.html, on.from, on.to)!;
    expect(off).toMatchObject({ html: 'A duck can swim', masked: false });
    expect(toggleMask('a  b', 1, 3)).toBeNull();
    expect(toggleMask('A [duck] swims', 0, 14)!.html).toBe('[A duck swims]');
  });

  it('tâm, độ phóng nằm trong giới hạn; về giữa thì không ghi khung cắt', () => {
    const d: AudioDraft = {
      ...base(),
      image: { hash: 'a'.repeat(64), name: 'a.png', mime: 'image/png', size: 1 },
    };
    const moved = setCrop(d, { x: 120, zoom: 9 });
    expect(moved.image).toMatchObject({ fit: 'wide', crop: { x: 100, y: 50, zoom: 2.5 } });
    expect(setCrop(moved, { x: 50, zoom: 1 }).image!.crop).toBeUndefined();
    expect(setCrop(d, { zoom: 1 })).toBe(d);
  });
});

describe('xoá script', () => {
  it('giữ câu hỏi, bỏ căn cứ; chưa có script thì không đổi gì', () => {
    const d = {
      file: null,
      image: null,
      imageUrl: null,
      script: { lines: [{ t0: 0, t1: 1, html: 'Hi' }] },
      qtype: 'one' as const,
      quiz: [{ id: 'q1', q: 'A?', options: ['a', 'b'], answer: 0, line: 0 }],
    };
    const next = dropScript(d);
    expect(next.script).toBeNull();
    expect(next.quiz[0]).not.toHaveProperty('line');
    expect(dropScript(next)).toBe(next);
  });
});
