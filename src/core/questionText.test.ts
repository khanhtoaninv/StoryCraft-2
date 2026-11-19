// Mốc 10 đợt 7 (0.10.10): câu hỏi Quiz Card ↔ chữ (ô thay "Các câu hỏi" của 20 dạng Task phổ thông).
import { describe, expect, it } from 'vitest';
import { questionsToText, textToQuestions, type QLike } from './questionText';
import { readSlot, writeSlot } from './templateSlots';
import type { Obj, TemplateSlot } from './types';

const one = (): QLike => ({
  id: 'q1',
  kind: 'one',
  prompt: 'Which one is a cat?',
  options: [
    { id: 'a', text: 'cat' },
    { id: 'b', text: 'dog' },
  ],
  answer: ['a'],
  why: 'Giải thích giữ nguyên',
});

describe('Chọn một / nhiều', () => {
  it('đọc ra chữ, * = đáp án đúng; ghi lại giữ id và phần khác của câu', () => {
    expect(questionsToText([one()])).toBe('Which one is a cat?\n*cat\ndog');
    const [q] = textToQuestions('What is it?\ncat\n*dog\nbird', [one()]);
    expect(q.id).toBe('q1');
    expect(q.why).toBe('Giải thích giữ nguyên');
    expect(q.options!.map((o) => o.text)).toEqual(['cat', 'dog', 'bird']);
    expect(q.options![0].id).toBe('a');
    expect(q.answer).toEqual(['b']);
  });
  it('khối thừa thành câu mới cùng kiểu; khối thiếu thì bỏ câu; nhiều dấu * thì thành Chọn nhiều', () => {
    const qs = textToQuestions('Q1\n*a\nb\n\nQ2\nA. x\n*B. y\n*C. z', [one()]);
    expect(qs).toHaveLength(2);
    expect(qs[1].kind).toBe('many');
    expect(qs[1].options!.map((o) => o.text)).toEqual(['x', 'y', 'z']);
    expect(textToQuestions('Q1\n*a', qs)).toHaveLength(1);
    expect(textToQuestions('   ', qs)).toBe(qs);
  });
});

describe('Đúng / Sai, Viết, Điền, Ghép, Phân loại', () => {
  it('Đúng / Sai: T / F / NG; có NG thì 3 nhãn', () => {
    const base: QLike = { id: 'q', kind: 'tf', prompt: 'True or false?', options: [], answer: [] };
    const [q] = textToQuestions('T: Ben has a dog.\nF: Max is black.\nNG: Max is three.', [base]);
    expect(q.prompt).toBe('True or false?');
    expect(q.labels).toHaveLength(3);
    const [t, , n] = q.options!;
    expect(q.answer).toEqual([t.id, `n:${n.id}`]);
    expect(questionsToText([q])).toBe(
      'True or false?\nT: Ben has a dog.\nF: Max is black.\nNG: Max is three.',
    );
  });
  it('Viết: dòng "= …" là đáp án chấp nhận', () => {
    const base: QLike = { id: 'q', kind: 'write', prompt: '', accept: ['x'] };
    const [q] = textToQuestions('Where is Max?\n= in the park\n= the park', [base]);
    expect(q).toMatchObject({ prompt: 'Where is Max?', accept: ['in the park', 'the park'] });
    expect(questionsToText([q])).toBe('Where is Max?\n= in the park\n= the park');
  });
  it('Điền: dòng có [ ] là câu mẫu; không có câu hỏi thì bỏ câu hỏi mẫu; câu mới giữ kiểu ô trống', () => {
    const base: QLike = {
      id: 'q',
      kind: 'cloze',
      prompt: 'Complete.',
      template: 'A [cat].',
      blankKind: 'choose',
    };
    const qs = textToQuestions('I [have|has] a bike.\n\nShe [is|are] here.', [base]);
    expect(qs[0]).toMatchObject({ prompt: '', template: 'I [have|has] a bike.' });
    expect(qs[1]).toMatchObject({
      kind: 'cloze',
      blankKind: 'choose',
      template: 'She [is|are] here.',
    });
    const [notes] = textToQuestions('Name: [Lan]\nAge: [11]', [base]);
    expect(notes.template).toBe('Name: [Lan]\nAge: [11]');
  });
  it('Ghép: "trái = phải"; Phân loại: "Nhóm: a, b"', () => {
    const pairs: QLike = { id: 'p', kind: 'link', prompt: 'Match.', pairs: [] };
    const [p] = textToQuestions('Match them.\napple = quả táo\nbook = quyển sách', [pairs]);
    expect(p.pairs).toEqual([
      { item: 'apple', target: 'quả táo' },
      { item: 'book', target: 'quyển sách' },
    ]);
    const sort: QLike = { id: 's', kind: 'dnd-sort', prompt: 'Sort.', groups: [] };
    const [s] = textToQuestions('Fruit: apple, pear\nAnimal: cat; dog', [sort]);
    expect(s.prompt).toBe('Sort.');
    expect(s.groups).toEqual([
      { name: 'Fruit', items: ['apple', 'pear'] },
      { name: 'Animal', items: ['cat', 'dog'] },
    ]);
    expect(questionsToText([s])).toBe('Sort.\nFruit: apple, pear\nAnimal: cat, dog');
  });
});

describe('ô thay "Các câu hỏi" (quiz.questions)', () => {
  it('đọc / ghi qua readSlot, writeSlot', () => {
    const o = {
      id: 'qc',
      type: 'quizCard',
      name: 'Quiz Card',
      x: 0,
      y: 0,
      w: 1,
      h: 1,
      quiz: { questions: [one()] },
    } as unknown as Obj;
    const slot: TemplateSlot = {
      id: 's1',
      label: 'Các câu hỏi',
      kind: 'answers',
      target: { obj: 'qc', field: 'quiz.questions' },
    };
    expect(readSlot([o], slot)).toBe('Which one is a cat?\n*cat\ndog');
    expect(writeSlot([o], slot, 'A?\n*x\ny\n\nB?\nz\n*w')).toBe(true);
    const qs = (o.quiz as { questions: QLike[] }).questions;
    expect(qs).toHaveLength(2);
    expect(qs[1].kind).toBe('one');
  });
});
