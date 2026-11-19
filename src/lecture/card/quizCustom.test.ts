// Mốc 10 đợt 5 (0.10.8): tùy biến câu hỏi. Mỗi tùy biến chấm đúng / sai như khai báo; dữ liệu cũ chấm như trước.
import { describe, expect, it } from 'vitest';
import type { Obj } from '../../core/types';
import { parseRich, serializeRuns } from '../rich';
import { blanksIn, blankOptions, freeQuizToQuiz, setBlankKind, unitTokens } from './freeQuizLogic';
import { blankChoices, correctResp, grade, quizDataOf, type Question } from './quiz';

const q = (extra: Partial<Question>): Question => ({
  id: 'q',
  kind: 'write',
  prompt: '',
  ...extra,
});

describe('Viết, Text Entry: biến thể, từ khóa, bỏ qua', () => {
  it('Viết: từ khóa', () => {
    const w = q({ accept: ['in a cave'], grade: { keywords: [['cave', 'caves']] } });
    expect(grade(w, ['They live in caves'])).toBe(true);
    expect(grade(w, ['They live in houses'])).toBe(false);
  });
  it('Text Entry: grade trong config được dùng; không có thì như cũ', () => {
    const te = (config: Record<string, unknown>): Obj => ({
      id: 't',
      type: 'textEntry',
      name: 't',
      x: 0,
      y: 0,
      w: 1,
      h: 1,
      config,
    });
    const old = quizDataOf(te({ answers: ['cat'] }))!.questions[0];
    expect(grade(old, ['cat.'])).toBe(false);
    const neu = quizDataOf(te({ answers: ['cat'], grade: { ignore: { punct: true } } }))!
      .questions[0];
    expect(grade(neu, ['cat.'])).toBe(true);
  });
});

describe('Đúng / Sai 3 ô', () => {
  const tf = q({
    kind: 'tf',
    labels: ['True', 'False', 'Not Given'],
    options: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
    answer: ['a', 'n:c'],
  });
  it('chấm theo T / F / N', () => {
    expect(correctResp(tf)).toEqual(['T', 'F', 'N']);
    expect(grade(tf, ['T', 'F', 'N'])).toBe(true);
    expect(grade(tf, ['T', 'F', 'F'])).toBe(false);
  });
  it('2 ô (dữ liệu cũ) như trước: n:<id> không tính', () => {
    const two = { ...tf, labels: undefined };
    expect(correctResp(two)).toEqual(['T', 'F', 'F']);
    expect(grade(two, ['T', 'F', 'F'])).toBe(true);
  });
});

describe('Ô trống chọn trong câu / sửa lỗi', () => {
  it('chọn: lựa chọn xếp theo chữ cái; chỉ đáp án là đúng', () => {
    const c = q({ kind: 'cloze', blankKind: 'choose', template: 'She [went|goed|goes] home.' });
    expect(blankChoices(c, 'went|goed|goes')).toEqual(['goed', 'goes', 'went']);
    expect(grade(c, ['went'])).toBe(true);
    expect(grade(c, ['goes'])).toBe(false);
    expect(correctResp(c)).toEqual(['went']);
  });
  it('sửa lỗi: gõ chữ đúng; từ sai không được chấp nhận', () => {
    const c = q({ kind: 'cloze', blankKind: 'fix', template: 'She [went/had gone|goed] home.' });
    expect(grade(c, ['had gone'])).toBe(true);
    expect(grade(c, ['goed'])).toBe(false);
  });
  it('dữ liệu cũ (không blankKind): "|" vẫn là chữ của đáp án', () => {
    const c = q({ kind: 'cloze', template: 'A [a|b].' });
    expect(grade(c, ['a|b'])).toBe(true);
  });
  it('Điền của Quiz Card: bỏ dấu câu', () => {
    const c = q({ kind: 'cloze', template: '[cat]', grade: { ignore: { punct: true } } });
    expect(grade(c, ['cat!'])).toBe(true);
  });
});

describe('FreeQuiz: ô trống kiểu chọn / sửa; sắp theo từ / ký tự', () => {
  it('data-kind, data-opts đọc và ghi lại được', () => {
    const html = 'She <span data-blank="b1">went</span> home.';
    const out = setBlankKind(html, 'b1', 'choose', ['goed', ' goes ']);
    expect(out).toContain('data-kind="choose"');
    const b = blanksIn(out)[0];
    expect(b).toMatchObject({ kind: 'choose', opts: ['goed', 'goes'] });
    expect(blankOptions(b)).toEqual(['goed', 'goes', 'went']);
    expect(serializeRuns(parseRich(out))).toBe(out);
    expect(blanksIn(setBlankKind(out, 'b1', 'type', [])).at(0)?.kind).toBeUndefined();
  });

  it('sắp theo ký tự: thẻ là chữ cái, hai thẻ cùng chữ đổi chỗ vẫn đúng', () => {
    expect(unitTokens('a pple', 'char')).toEqual(['a', 'p', 'p', 'l', 'e']);
    expect(unitTokens(' I  like cats ', 'word')).toEqual(['I', 'like', 'cats']);
    const text: Obj = { id: 'w', type: 'text', name: 'w', x: 0, y: 0, w: 1, h: 1, text: 'apple' };
    const fd: Obj = {
      id: 'fd',
      type: 'freequiz',
      name: 'fd',
      x: 0,
      y: 0,
      w: 1,
      h: 1,
      config: {
        submit: 'question',
        questions: [{ id: 'q1', kind: 'order', unit: 'char', items: [{ obj: 'w' }] }],
      },
    };
    const qq = freeQuizToQuiz(fd, [text]).questions[0];
    expect(qq.options?.map((o) => o.text)).toEqual(['a', 'p', 'p', 'l', 'e']);
    expect(grade(qq, ['t0', 't2', 't1', 't3', 't4'])).toBe(true);
    expect(grade(qq, ['t0', 't3', 't1', 't2', 't4'])).toBe(false);
  });
});
