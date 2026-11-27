// FreeQuiz (phiên 19): đưa về mô hình chấm của Quiz, bấm đáp án, dọn tham chiếu, Cách 2 tạo câu.
import { describe, expect, it } from 'vitest';
import type { Obj } from '../../core/types';
import { migrateCourse } from '../../core/migrate';
import { parseRich, serializeRuns } from '../rich';
import {
  blanksIn,
  canBeAnswer,
  clickResp,
  freeQuizOf,
  freeQuizToQuiz,
  freeQuizUsing,
  matchClick,
  pruneFreeQuiz,
  refsFromSelection,
  setBlankAnswers,
  sortRefs,
  type FQuestion,
} from './freeQuizLogic';
import { quizStep, startQuiz } from './quiz';

const obj = (id: string, extra: Partial<Obj> = {}): Obj => ({
  id,
  type: 'text',
  name: id,
  x: 0,
  y: 0,
  w: 100,
  h: 50,
  ...extra,
});
const fd = (questions: FQuestion[], submit: 'question' | 'page' = 'question'): Obj =>
  obj('fd', { type: 'freequiz', config: { submit, questions } as never });
const pick = (extra: Partial<FQuestion> = {}): FQuestion => ({
  id: 'q1',
  kind: 'pickOne',
  options: [{ obj: 'a' }, { obj: 'b' }, { group: 'g1' }],
  correct: [1],
  tries: 2,
  points: 1,
  ...extra,
});

describe('FreeQuiz: chấm theo mô hình Quiz', () => {
  it('Chọn một: id đáp án là khóa tham chiếu; đúng thì correct + complete', () => {
    const quiz = freeQuizToQuiz(fd([pick()]));
    expect(quiz.questions[0]).toMatchObject({ kind: 'one', answer: ['b'], tries: 2 });
    expect(quiz.questions[0].options!.map((o) => o.id)).toEqual(['a', 'b', 'g:g1']);
    let run = startQuiz(quiz);
    run = quizStep(quiz, run, { t: 'set', q: 'q1', resp: ['b'] }).run;
    const r = quizStep(quiz, run, { t: 'submit', q: 'q1' });
    expect(r.events.map((e) => e.name)).toEqual(['correct', 'complete']);
  });
  it('Chọn nhiều: đúng khi chọn đủ và không thừa; lượt thử theo câu', () => {
    const quiz = freeQuizToQuiz(fd([pick({ kind: 'pickMany', correct: [0, 2], tries: 1 })]));
    let run = startQuiz(quiz);
    run = quizStep(quiz, run, { t: 'set', q: 'q1', resp: ['a'] }).run;
    const r = quizStep(quiz, run, { t: 'submit', q: 'q1' });
    expect(r.events.map((e) => e.name)).toEqual(['wrong', 'complete']);
    expect(r.run.qs.q1).toMatchObject({ done: true, ok: false, last: 'fail' });
  });
  it('toàn trang: Submit không nêu câu chấm mọi câu đã trả lời; điểm = tổng', () => {
    const quiz = freeQuizToQuiz(fd([pick(), pick({ id: 'q2', points: 3, correct: [0] })], 'page'));
    let run = startQuiz(quiz);
    run = quizStep(quiz, run, { t: 'set', q: 'q1', resp: ['b'] }).run;
    run = quizStep(quiz, run, { t: 'set', q: 'q2', resp: ['a'] }).run;
    run = quizStep(quiz, run, { t: 'submit' }).run;
    expect(run).toMatchObject({ score: 4, max: 4, complete: true, passed: true });
  });
  it('làm lại một câu: chỉ câu đó về đầu', () => {
    const quiz = freeQuizToQuiz(fd([pick(), pick({ id: 'q2', correct: [0] })]));
    let run = startQuiz(quiz);
    for (const [q, a] of [
      ['q1', 'b'],
      ['q2', 'a'],
    ]) {
      run = quizStep(quiz, run, { t: 'set', q, resp: [a] }).run;
      run = quizStep(quiz, run, { t: 'submit', q }).run;
    }
    run = quizStep(quiz, run, { t: 'reset', q: 'q1' }).run;
    expect(run.qs.q1).toMatchObject({ done: false, resp: [] });
    expect(run.qs.q2).toMatchObject({ done: true, ok: true });
    expect(run).toMatchObject({ complete: false, score: 1 });
  });
  it('đảo vị trí theo câu: tắt thì giữ thứ tự soạn', () => {
    const rand = () => 0;
    const off = startQuiz(freeQuizToQuiz(fd([pick({ shuffle: false })])), rand);
    expect(off.qs.q1.order).toEqual(['a', 'b', 'g:g1']);
    const on = startQuiz(freeQuizToQuiz(fd([pick({ shuffle: true })])), rand);
    expect(on.qs.q1.order).not.toEqual(['a', 'b', 'g:g1']);
  });
  it('bấm đáp án: Chọn một thay, Chọn nhiều bật / tắt', () => {
    expect(clickResp('pickOne', ['a'], 'b')).toEqual(['b']);
    expect(clickResp('pickOne', ['b'], 'b')).toEqual([]);
    expect(clickResp('pickMany', ['a'], 'b')).toEqual(['a', 'b']);
    expect(clickResp('pickMany', ['a', 'b'], 'a')).toEqual(['b']);
  });
});

describe('FreeQuiz: soạn', () => {
  it('xóa đối tượng / bỏ nhóm: câu bỏ tham chiếu, chỉ số đáp án đúng dời theo', () => {
    const f = fd([pick({ correct: [1, 2] as never, kind: 'pickMany' })]);
    const objs = [obj('b'), obj('m1', { group: 'g1' }), f];
    expect(pruneFreeQuiz(f, objs)).toBe(true);
    const q = (f.config!.questions as FQuestion[])[0];
    expect(q.options).toEqual([{ obj: 'b' }, { group: 'g1' }]);
    expect(q.correct).toEqual([0, 1]);
    // Bỏ nhóm: không còn đối tượng nào mang id nhóm.
    expect(pruneFreeQuiz(f, [obj('b'), obj('m1'), f])).toBe(true);
    expect((f.config!.questions as FQuestion[])[0].options).toEqual([{ obj: 'b' }]);
  });
  it('biết FreeQuiz nào dùng đối tượng sắp xóa (để hỏi xác nhận)', () => {
    const f = fd([pick()]);
    const objs = [obj('a'), obj('b'), obj('m1', { group: 'g1' }), obj('m2', { group: 'g1' }), f];
    expect(freeQuizUsing(objs, new Set(['a'])).map((o) => o.id)).toEqual(['fd']);
    expect(freeQuizUsing(objs, new Set(['m1']))).toEqual([]);
    expect(freeQuizUsing(objs, new Set(['m1', 'm2'])).map((o) => o.id)).toEqual(['fd']);
  });
  it('Cách 2: thứ tự theo vị trí trên → dưới, trái → phải; một nhóm là một đáp án', () => {
    const sel = [
      obj('c', { x: 300, y: 0 }),
      obj('a', { x: 0, y: 10 }),
      obj('d', { x: 0, y: 200 }),
      obj('g1a', { x: 150, y: 0, group: 'g' }),
      obj('g1b', { x: 150, y: 60, group: 'g' }),
      obj('card', { type: 'quizCard', x: 0, y: 400 }),
    ];
    expect(refsFromSelection(sel)).toEqual([
      { obj: 'a' },
      { group: 'g' },
      { obj: 'c' },
      { obj: 'd' },
    ]);
  });
  it('phiên 20: Content Card làm đáp án được, Quiz thì không; Cấu hình mặc định có nút Làm lại, ẩn đáp án', () => {
    expect(canBeAnswer(obj('c', { type: 'contentCard' }))).toBe(true);
    for (const t of [
      'quizCard',
      'pickOne',
      'pickMany',
      'dragDrop',
      'textEntry',
      'hotspotQuiz',
      'freequiz',
    ])
      expect(canBeAnswer(obj('q', { type: t as Obj['type'] }))).toBe(false);
    expect(freeQuizOf(obj('f', { type: 'freequiz', config: {} }))).toMatchObject({
      retry: true,
      hideAnswer: true,
    });
    expect(
      freeQuizOf(obj('f', { type: 'freequiz', config: { retry: false, hideAnswer: false } })),
    ).toMatchObject({ retry: false, hideAnswer: false });
  });
  it('dữ liệu bản 7 lên bản hiện tại không đổi gì ngoài số bản', () => {
    const v7 = { formatVersion: 7, id: 'x', scenes: [] };
    expect(migrateCourse(v7)).toEqual({ formatVersion: 11, id: 'x', scenes: [] });
  });
  it('bản 8 lên bản 9: type freedom thành freequiz ở mọi layer, kể cả Task và lồng nhau', () => {
    const v8 = {
      formatVersion: 8,
      scenes: [
        {
          slides: [
            {
              layers: [
                {
                  kind: 'lesson',
                  objects: [
                    { id: 'a', type: 'freedom', config: { submit: 'page', questions: [] } },
                  ],
                },
                {
                  kind: 'task',
                  objects: [
                    { id: 'b', type: 'freedom' },
                    { id: 'c', type: 'text' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };
    const out = migrateCourse(v8) as typeof v8;
    expect(out.formatVersion).toBe(11);
    const objs = out.scenes[0].slides[0].layers.flatMap((l) => l.objects) as {
      id: string;
      type: string;
    }[];
    expect(objs.map((o) => o.type)).toEqual(['freequiz', 'freequiz', 'text']);
    expect(JSON.stringify(v8)).toContain('"freedom"'); // không sửa dữ liệu đầu vào
  });
});

describe('FreeQuiz: ô trống trong Text và kiểu Điền (0.7.26)', () => {
  const html =
    'The <span data-blank="b1" data-ans="kitten|Kitty">cat</span> says <span data-blank="b2">meow</span>.';
  it('đọc ô trống: chữ gốc là đáp án đầu, đáp án khác theo sau', () => {
    expect(blanksIn(html)).toEqual([
      { id: 'b1', text: 'cat', answers: ['cat', 'kitten', 'Kitty'] },
      { id: 'b2', text: 'meow', answers: ['meow'] },
    ]);
  });
  it('chữ có định dạng giữ ô trống khi đọc / ghi lại; đổi đáp án khác', () => {
    expect(serializeRuns(parseRich(html))).toBe(html);
    const next = setBlankAnswers(html, 'b2', ['miau', ' ', 'mew']);
    expect(blanksIn(next)[1].answers).toEqual(['meow', 'miau', 'mew']);
    expect(blanksIn(setBlankAnswers(next, 'b2', []))[1].answers).toEqual(['meow']);
  });
  it('chấm câu Điền: mọi ô khớp một đáp án (không phân biệt hoa / thường mặc định)', () => {
    const text = obj('t', { text: html });
    const f = fd([
      {
        id: 'q1',
        kind: 'fill',
        blanks: [
          { obj: 't', blank: 'b1' },
          { obj: 't', blank: 'b2' },
        ],
      },
    ]);
    const quiz = freeQuizToQuiz(f, [text, f]);
    expect(quiz.questions[0].kind).toBe('cloze');
    let run = startQuiz(quiz);
    run = quizStep(quiz, run, { t: 'set', q: 'q1', resp: ['KITTEN', ' meow '] }).run;
    expect(quizStep(quiz, run, { t: 'submit', q: 'q1' }).events[0].name).toBe('correct');
    // Xóa ô trống khỏi Text: câu bỏ tham chiếu.
    const plain = obj('t', { text: 'The cat says <span data-blank="b2">meow</span>.' });
    expect(pruneFreeQuiz(f, [plain, f])).toBe(true);
    expect((f.config!.questions as FQuestion[])[0].blanks).toEqual([{ obj: 't', blank: 'b2' }]);
  });
});

describe('FreeQuiz: Ghép cặp, Sắp xếp, Phân loại (0.7.27)', () => {
  const pairs = [
    { item: 'L1', target: 'R1' },
    { item: 'L2', target: 'R2' },
  ];
  it('Ghép cặp: bấm trái rồi phải thì nối; bấm lại một đầu thì gỡ; một vế phải một vế trái', () => {
    let r = matchClick(pairs, [], null, 'L1');
    expect(r).toEqual({ resp: ['', ''], pick: 'L1' });
    r = matchClick(pairs, r.resp, r.pick, 'R2');
    expect(r).toEqual({ resp: ['1', ''], pick: null });
    r = matchClick(pairs, r.resp, matchClick(pairs, r.resp, null, 'L2').pick, 'R2');
    expect(r.resp).toEqual(['', '1']);
    expect(matchClick(pairs, r.resp, null, 'L2').resp).toEqual(['', '']);
    expect(matchClick(pairs, ['1', ''], null, 'R2').resp).toEqual(['', '']);
  });
  it('chấm Ghép cặp, Sắp xếp, Phân loại', () => {
    const f = fd([
      {
        id: 'm',
        kind: 'match',
        pairs: [
          { left: { obj: 'L1' }, right: { obj: 'R1' } },
          { left: { obj: 'L2' }, right: { obj: 'R2' } },
        ],
      },
      { id: 'o', kind: 'order', items: [{ obj: 'c' }, { obj: 'a' }, { obj: 'b' }] },
      {
        id: 's',
        kind: 'sort',
        zones: [{ obj: 'Z1' }, { obj: 'Z2' }],
        items: [{ obj: 'x' }, { obj: 'y' }, { obj: 'z' }],
        answer: [1, 0, 1],
      },
    ]);
    const quiz = freeQuizToQuiz(f);
    let run = startQuiz(quiz);
    // Phân loại: chỉ số theo thứ tự chấm (theo vùng đúng): y (vùng 1), x, z (vùng 2).
    expect(sortRefs(freeQuizOf(f).questions[2]).map((r) => r.obj)).toEqual(['y', 'x', 'z']);
    for (const [q, resp] of [
      ['m', ['0', '1']],
      ['o', ['c', 'a', 'b']],
      ['s', ['0', '1', '1']],
    ] as const)
      run = quizStep(quiz, run, { t: 'set', q, resp: [...resp] }).run;
    run = quizStep(quiz, run, { t: 'submit' }).run;
    expect(run).toMatchObject({ complete: true, score: 3, max: 3 });
    const wrong = quizStep(quiz, startQuiz(quiz), { t: 'set', q: 'o', resp: ['a', 'c', 'b'] }).run;
    expect(quizStep(quiz, wrong, { t: 'submit', q: 'o' }).events[0].name).toBe('wrong');
  });
  it('xóa vùng: vùng đúng của các vật dời theo, vật mất vùng thì -1', () => {
    const f = fd([
      {
        id: 's',
        kind: 'sort',
        zones: [{ obj: 'Z1' }, { obj: 'Z2' }],
        items: [{ obj: 'x' }, { obj: 'y' }],
        answer: [0, 1],
      },
    ]);
    pruneFreeQuiz(f, [obj('Z2'), obj('x'), obj('y'), f]);
    expect((f.config!.questions as FQuestion[])[0]).toMatchObject({
      zones: [{ obj: 'Z2' }],
      answer: [-1, 0],
    });
  });
});
