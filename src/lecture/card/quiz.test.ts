// Lõi Quiz (CARD-QUIZ-CHI-TIET §3.4): mỗi kiểu câu có kiểm đúng / sai / hết lượt; điểm, đạt, xáo, sự kiện.
import { describe, expect, it } from 'vitest';
import type { Obj } from '../../core/types';
import {
  correctResp,
  grade,
  isAnswered,
  isExam,
  optColsOf,
  optLayoutOf,
  parseTemplate,
  quizDataOf,
  quizStep,
  scoreFor,
  startQuiz,
  tokensOf,
  type QKind,
  type Question,
  type QuizAction,
  type QuizData,
  type QuizRun,
} from './quiz';
import { applyQuizPreset, makeQuiz, QUIZ_PRESETS, quizPartOn } from './quizModel';

const q = (kind: QKind, extra: Partial<Question>): Question => ({
  id: 'q1',
  kind,
  prompt: '?',
  points: 1,
  ...extra,
});
const OPTS = [
  { id: 'a', text: 'cat' },
  { id: 'b', text: 'dog' },
  { id: 'c', text: 'bird' },
];
const PAIRS = [
  { item: 'cat', target: 'mèo' },
  { item: 'dog', target: 'chó' },
];
/** Mỗi kiểu câu: câu hỏi, một câu trả lời đúng, một câu trả lời sai. */
const CASES: Record<QKind, { q: Question; right: string[]; wrong: string[] }> = {
  one: { q: q('one', { options: OPTS, answer: ['a'] }), right: ['a'], wrong: ['b'] },
  many: { q: q('many', { options: OPTS, answer: ['a', 'c'] }), right: ['c', 'a'], wrong: ['a'] },
  tf: {
    q: q('tf', { options: OPTS, answer: ['b'] }),
    right: ['F', 'T', 'F'],
    wrong: ['T', 'T', 'F'],
  },
  underline: {
    q: q('underline', { template: 'The cat [sits] and [sleeps] now.' }),
    right: ['2', '4'],
    wrong: ['2'],
  },
  write: { q: q('write', { accept: ['cat', 'a cat'] }), right: ['  A  Cat '], wrong: ['dog'] },
  cloze: {
    q: q('cloze', { template: 'A [cat/kitten] says [meow].' }),
    right: ['Kitten', 'meow'],
    wrong: ['cat', 'woof'],
  },
  'dnd-pairs': { q: q('dnd-pairs', { pairs: PAIRS }), right: ['0', '1'], wrong: ['1', '0'] },
  'dnd-topbottom': {
    q: q('dnd-topbottom', { pairs: PAIRS }),
    right: ['0', '1'],
    wrong: ['1', '0'],
  },
  link: { q: q('link', { pairs: PAIRS }), right: ['0', '1'], wrong: ['1', '0'] },
  order: {
    q: q('order', { options: OPTS, answer: ['a', 'b', 'c'] }),
    right: ['a', 'b', 'c'],
    wrong: ['b', 'a', 'c'],
  },
  'dnd-sort': {
    q: q('dnd-sort', {
      groups: [
        { name: 'Fruit', items: ['apple', 'pear'] },
        { name: 'Animal', items: ['cat'] },
      ],
    }),
    right: ['0', '0', '1'],
    wrong: ['0', '1', '1'],
  },
  'dnd-words': {
    q: q('dnd-words', { template: 'I like [apples] and [pears].' }),
    right: ['apples', 'pears'],
    wrong: ['pears', 'apples'],
  },
};
const quizOf = (question: Question, extra: Partial<QuizData> = {}): QuizData => ({
  form: 'choice',
  preset: 'choice-abcd',
  questions: [question],
  tries: 2,
  passPct: 80,
  shuffle: false,
  ...extra,
});
function play(quiz: QuizData, actions: QuizAction[]) {
  let run: QuizRun = startQuiz(quiz, () => 0.999999);
  const events: string[] = [];
  for (const a of actions) {
    const r = quizStep(quiz, run, a);
    run = r.run;
    events.push(...r.events.map((e) => e.name));
  }
  return { run, events };
}

describe('tách câu mẫu', () => {
  it('tách đoạn thường và đoạn trong [ngoặc vuông]', () => {
    expect(parseTemplate('I like [apple] and [pear].')).toEqual([
      { text: 'I like ', key: false },
      { text: 'apple', key: true },
      { text: ' and ', key: false },
      { text: 'pear', key: true },
      { text: '.', key: false },
    ]);
  });
  it('câu gạch chân: cụm trong ngoặc là một mục, phần còn lại tách theo từ', () => {
    const tokens = tokensOf(q('underline', { template: 'The cat [sits down] now.' }));
    expect(tokens.map((t) => t.text)).toEqual(['The', 'cat', 'sits down', 'now.']);
    expect(tokens.map((t) => t.key)).toEqual([false, false, true, false]);
  });
});

describe.each(Object.entries(CASES))('kiểu câu %s', (_kind, c) => {
  it('chấm đúng với câu trả lời đúng, sai với câu trả lời sai', () => {
    expect(grade(c.q, c.right)).toBe(true);
    expect(grade(c.q, c.wrong)).toBe(false);
    expect(grade(c.q, [])).toBe(false);
  });
  it('đáp án đúng do máy đưa ra thì chấm đúng', () => {
    expect(grade(c.q, correctResp(c.q))).toBe(true);
    expect(isAnswered(c.q, correctResp(c.q))).toBe(true);
    expect(isAnswered(c.q, [])).toBe(false);
  });
  it('đúng: phát correct rồi complete, đủ điểm, đạt', () => {
    const { run, events } = play(quizOf(c.q), [
      { t: 'set', q: 'q1', resp: c.right },
      { t: 'submit', q: 'q1' },
    ]);
    expect(events).toEqual(['correct', 'complete']);
    expect(run.qs.q1).toMatchObject({ done: true, ok: true, last: 'ok', tries: 1, score: 1 });
    expect(run).toMatchObject({ complete: true, score: 1, max: 1, passed: true });
  });
  it('sai: phát wrong, còn lượt thì làm lại được', () => {
    const { run, events } = play(quizOf(c.q), [
      { t: 'set', q: 'q1', resp: c.wrong },
      { t: 'submit', q: 'q1' },
    ]);
    expect(events).toEqual(['wrong']);
    expect(run.qs.q1).toMatchObject({ done: false, ok: null, last: 'no', tries: 1 });
    expect(run.complete).toBe(false);
  });
  it('hết lượt: khóa câu, đánh dấu sai, phát complete với 0 điểm và không đạt', () => {
    const { run, events } = play(quizOf(c.q), [
      { t: 'set', q: 'q1', resp: c.wrong },
      { t: 'submit', q: 'q1' },
      { t: 'submit', q: 'q1' },
      { t: 'set', q: 'q1', resp: c.right },
      { t: 'submit', q: 'q1' },
    ]);
    expect(events).toEqual(['wrong', 'wrong', 'complete']);
    expect(run.qs.q1).toMatchObject({ done: true, ok: false, last: 'fail', tries: 2, score: 0 });
    expect(run.qs.q1.resp).toEqual(c.wrong); // câu đã khóa: không đổi được câu trả lời
    expect(run).toMatchObject({ complete: true, score: 0, passed: false });
  });
});

describe('chấm, lượt thử, điểm', () => {
  const one = CASES.one;
  it('chưa trả lời đủ thì Submit không tính lượt', () => {
    const { run, events } = play(quizOf(CASES.cloze.q), [
      { t: 'set', q: 'q1', resp: ['cat', ''] },
      { t: 'submit', q: 'q1' },
    ]);
    expect(events).toEqual([]);
    expect(run.qs.q1.tries).toBe(0);
  });
  it('tries = 0: không giới hạn lượt', () => {
    const acts: QuizAction[] = [{ t: 'set', q: 'q1', resp: one.wrong }];
    for (let i = 0; i < 6; i++) acts.push({ t: 'submit', q: 'q1' });
    const { run } = play(quizOf(one.q, { tries: 0 }), acts);
    expect(run.qs.q1).toMatchObject({ done: false, tries: 6 });
  });
  it('điểm đủ ở mọi lượt đúng khi không bật giảm điểm (mặc định)', () => {
    const quiz = quizOf(one.q, { tries: 3 });
    expect([1, 2, 3].map((t) => scoreFor(quiz, one.q, t, false))).toEqual([1, 1, 1]);
  });
  it('bật giảm điểm: lượt 1 đủ, lượt 2 một nửa, từ lượt 3 một phần tư', () => {
    const question = { ...one.q, points: 4 };
    const quiz = quizOf(question, { tries: 0, scoring: { decay: true } });
    expect([1, 2, 3, 4].map((t) => scoreFor(quiz, question, t, false))).toEqual([4, 2, 1, 1]);
    const { run } = play(quiz, [
      { t: 'set', q: 'q1', resp: one.wrong },
      { t: 'submit', q: 'q1' },
      { t: 'set', q: 'q1', resp: one.right },
      { t: 'submit', q: 'q1' },
    ]);
    expect(run.qs.q1.score).toBe(2);
  });
  it('gợi ý: bấm mới bật; có trừ điểm khi đặt hintPenalty', () => {
    const quiz = quizOf(one.q, { scoring: { hintPenalty: 0.5 } });
    const { run } = play(quiz, [
      { t: 'hint', q: 'q1' },
      { t: 'set', q: 'q1', resp: one.right },
      { t: 'submit', q: 'q1' },
    ]);
    expect(run.qs.q1).toMatchObject({ hint: true, score: 0.5 });
  });
  it('nhiều câu: complete một lần khi xong mọi câu; đạt theo ngưỡng', () => {
    const quiz = quizOf(one.q, {
      questions: [one.q, { ...CASES.write.q, id: 'q2' }, { ...CASES.many.q, id: 'q3' }],
      tries: 1,
      passPct: 60,
    });
    const { run, events } = play(quiz, [
      { t: 'set', q: 'q1', resp: one.right },
      { t: 'submit', q: 'q1' },
      { t: 'go', at: 1 },
      { t: 'set', q: 'q2', resp: CASES.write.wrong },
      { t: 'submit', q: 'q2' },
      { t: 'go', at: 2 },
      { t: 'set', q: 'q3', resp: CASES.many.right },
      { t: 'submit', q: 'q3' },
    ]);
    expect(events).toEqual(['correct', 'wrong', 'correct', 'complete']);
    expect(run).toMatchObject({ at: 2, complete: true, score: 2, max: 3, passed: true });
    expect(play({ ...quiz, passPct: 80 }, []).run.passed).toBe(false);
  });
  it('Submit chung (mẫu nhiều câu): chấm mọi câu đã trả lời đủ', () => {
    const quiz = quizOf(one.q, { questions: [one.q, { ...CASES.write.q, id: 'q2' }] });
    const { run, events } = play(quiz, [
      { t: 'set', q: 'q1', resp: one.right },
      { t: 'set', q: 'q2', resp: CASES.write.right },
      { t: 'submit' },
    ]);
    expect(events).toEqual(['correct', 'correct', 'complete']);
    expect(run.score).toBe(2);
  });
  it('Làm lại: về trạng thái đầu', () => {
    const { run } = play(quizOf(one.q), [
      { t: 'set', q: 'q1', resp: one.right },
      { t: 'submit', q: 'q1' },
      { t: 'reset' },
    ]);
    expect(run).toMatchObject({ complete: false, score: 0, at: 0 });
    expect(run.qs.q1).toMatchObject({ done: false, tries: 0, resp: [] });
  });
  it('xáo đáp án: tắt thì giữ thứ tự soạn, bật thì đổi theo nguồn ngẫu nhiên', () => {
    expect(startQuiz(quizOf(one.q), () => 0).qs.q1.order).toEqual(['a', 'b', 'c']);
    const mixed = startQuiz(quizOf(one.q, { shuffle: true }), () => 0).qs.q1.order;
    expect(mixed).not.toEqual(['a', 'b', 'c']);
    expect([...mixed].sort()).toEqual(['a', 'b', 'c']);
  });
  it('viết: phân biệt hoa / thường khi bật caseSensitive', () => {
    const w = { ...CASES.write.q, caseSensitive: true };
    expect(grade(w, ['Cat'])).toBe(false);
    expect(grade(w, ['cat'])).toBe(true);
  });
});

describe('mẫu Quiz Card', () => {
  it('mỗi mẫu tạo được quiz hợp lệ, đáp án mẫu chấm đúng', () => {
    for (const p of QUIZ_PRESETS) {
      const quiz = makeQuiz(p.id);
      expect(quiz.form).toBe(p.form);
      expect(quiz.questions.length).toBe(p.count ?? 1);
      for (const question of quiz.questions) {
        expect(p.kinds).toContain(question.kind);
        expect(grade(question, correctResp(question))).toBe(true);
      }
      for (const key of ['q', 'opts', 'check']) expect(quizPartOn(quiz, key)).toBe(true);
    }
  });
  it('đổi mẫu trong cùng dạng không mất nội dung', () => {
    const quiz = makeQuiz('match-pairs');
    quiz.questions[0].prompt = 'Nối từ';
    quiz.questions[0].pairs = [
      { item: 'một', target: 'one' },
      { item: 'hai', target: 'two' },
    ];
    quiz.text = { ...quiz.text, chip: 'Bài 1' };
    const sorted = applyQuizPreset(quiz, 'match-sort');
    expect(sorted.preset).toBe('match-sort');
    expect(sorted.questions[0]).toMatchObject({ kind: 'dnd-sort', prompt: 'Nối từ' });
    expect(sorted.questions[0].pairs).toEqual(quiz.questions[0].pairs);
    expect(sorted.questions[0].groups?.length).toBeGreaterThan(0);
    const back = applyQuizPreset(sorted, 'match-link');
    expect(back.questions[0]).toMatchObject({ kind: 'link', prompt: 'Nối từ' });
    expect(back.questions[0].pairs).toEqual(quiz.questions[0].pairs);
    expect(back.text?.chip).toBe('Bài 1');
  });
});

describe('Quiz đối tượng đưa về cùng mô hình', () => {
  const obj = (type: Obj['type'], config: Record<string, unknown>): Obj => ({
    id: 'o',
    type,
    name: 'o',
    x: 0,
    y: 0,
    w: 1,
    h: 1,
    config,
  });
  it('Chọn một / Chọn nhiều', () => {
    const one = quizDataOf(obj('pickOne', { options: ['🍎', '🍌'], answer: [1], tries: 2 }))!;
    expect(one.questions[0]).toMatchObject({ kind: 'one', answer: ['1'] });
    expect(one.tries).toBe(2);
    expect(grade(one.questions[0], ['1'])).toBe(true);
    const many = quizDataOf(obj('pickMany', { options: ['a', 'b', 'c'], answer: [0, 2] }))!;
    expect(grade(many.questions[0], ['2', '0'])).toBe(true);
    expect(grade(many.questions[0], ['0'])).toBe(false);
  });
  it('Kéo thả, Nhập chữ, Quiz vùng bấm', () => {
    const dd = quizDataOf(obj('dragDrop', { pairs: [{ item: '🍎', target: 'apple' }] }))!;
    expect(dd.questions[0].kind).toBe('dnd-pairs');
    expect(grade(dd.questions[0], ['0'])).toBe(true);
    const te = quizDataOf(obj('textEntry', { answers: ['apple'], caseSensitive: false }))!;
    expect(grade(te.questions[0], ['Apple'])).toBe(true);
    const hs = quizDataOf(obj('hotspotQuiz', { zones: ['h1', 'h2'], correct: ['h2'] }))!;
    expect(grade(hs.questions[0], ['h2'])).toBe(true);
    expect(grade(hs.questions[0], ['h1'])).toBe(false);
    expect(quizDataOf(obj('text', {}))).toBeNull();
  });
});

describe('chế độ bài kiểm tra (bản 0.6.9)', () => {
  const one = CASES.one;
  const two = (extra: Partial<QuizData> = {}) =>
    quizOf(one.q, { questions: [one.q, { ...one.q, id: 'q2' }], tries: 3, ...extra });
  it('chưa đặt: quiz một câu là luyện tập, từ hai câu là bài kiểm tra; đặt rõ thì theo đó', () => {
    expect(isExam(quizOf(one.q))).toBe(false);
    expect(isExam(two())).toBe(true);
    expect(isExam(two({ exam: false }))).toBe(false);
    expect(isExam(quizOf(one.q, { exam: true }))).toBe(true);
  });
  it('bài kiểm tra: sai một lần là khóa câu (bỏ qua số lượt thử), vẫn hoàn thành khi xong mọi câu', () => {
    const { run, events } = play(two(), [
      { t: 'set', q: 'q1', resp: one.wrong },
      { t: 'submit', q: 'q1' },
      { t: 'set', q: 'q1', resp: one.right },
      { t: 'submit', q: 'q1' },
      { t: 'set', q: 'q2', resp: one.right },
      { t: 'submit', q: 'q2' },
    ]);
    expect(run.qs.q1).toMatchObject({ done: true, ok: false, last: 'fail', tries: 1 });
    expect(events).toEqual(['wrong', 'correct', 'complete']);
    expect(run).toMatchObject({ complete: true, score: 1, max: 2, passed: false });
  });
  it('luyện tập nhiều câu (exam: false): sai còn lượt thì thử lại được', () => {
    const { run } = play(two({ exam: false }), [
      { t: 'set', q: 'q1', resp: one.wrong },
      { t: 'submit', q: 'q1' },
    ]);
    expect(run.qs.q1).toMatchObject({ done: false, last: 'no', tries: 1 });
  });
});

describe('Bố cục đáp án Mẫu / Dọc / Ngang (SPEC §5.1, bản 1.4)', () => {
  it('chưa đặt = Mẫu; Dọc = 1 cột; Ngang mặc định bằng số đáp án, có số cột thì theo số đó', () => {
    expect(optLayoutOf(undefined)).toBe('preset');
    expect(optColsOf(undefined, 4)).toBeUndefined();
    expect(optColsOf({ content: 'text' }, 4)).toBeUndefined();
    expect(optColsOf({ layout: 'col' }, 4)).toBe(1);
    expect(optColsOf({ layout: 'col', cols: 3 }, 4)).toBe(1);
    expect(optColsOf({ layout: 'row' }, 4)).toBe(4);
    expect(optColsOf({ layout: 'row', cols: 2 }, 4)).toBe(2);
  });
  it('dữ liệu cũ chỉ có cols: 1 → Dọc, 2 / 3 → Ngang với số cột đó', () => {
    expect(optLayoutOf({ cols: 1 })).toBe('col');
    expect(optLayoutOf({ cols: 3 })).toBe('row');
    expect(optColsOf({ cols: 3 }, 4)).toBe(3);
    expect(optColsOf({ cols: 1 }, 4)).toBe(1);
  });
});
