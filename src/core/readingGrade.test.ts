// Chấm bài đọc (SPEC §11.7, bản 3.12): cách tính điểm, nhãn, "Điểm cũ", tiêu chí mặc định.
import { describe, expect, it } from 'vitest';
import { readingQuizPrompt } from './readingAi';
import { checkCriteria, DEFAULT_CRITERIA, withDefault } from './readingCompose';
import { isOld, labelOf, readGrade, targetList, type GradeAsk } from './readingGrade';
import { textToBlocks } from './readingKit';
import { DEFAULT_SCORE } from './readingRubric';

const blocks = textToBlocks(
  '# Bees\nBees visit flowers. As a result, plants grow. Farmers see fewer bees.',
);
const ask: GradeAsk = {
  blocks,
  level: 'A2',
  genre: 'cause',
  targets: ['as a result', 'because of'],
  sources: [{ name: 'S', text: 'Bees visit flowers.' }],
  warnings: [],
};
const q = (i: number, evidence: number[], genre = false) => ({
  question: `Question ${i}?`,
  options: ['a', 'b', 'c', 'd'],
  answer: 0,
  evidence,
  genre,
});
const answer = {
  criteria: ['c1', 'c2', 'c3'].map((id, i) => ({
    id,
    score: [9, 8, 9][i],
    why: 'ok',
    quote: '',
    fix: '',
  })),
  flags: ['x'],
  elements: [0, 1, 2, 3].map((index) => ({ index, present: true, sentence: 1 })),
  targets: [
    { index: 0, present: true, sentence: 2, words: 'As a result' },
    // Chữ không có trong câu nêu ra: không tính.
    { index: 1, present: true, sentence: 2, words: 'because of' },
  ],
  // Một câu không có dẫn chứng bị loại.
  questions: [q(1, [1], true), q(2, [2], true), q(3, [3]), q(4, [1]), q(5, [])],
};
const meta = { at: 1, by: 'A' };

describe('chấm bài đọc', () => {
  it('tính 4a, 4b, 4c, điểm chung và nhãn bằng mã', () => {
    const g = readGrade(answer, ask, DEFAULT_CRITERIA, meta)!;
    const of = (id: string) => g.rows.find((r) => r.id === id)?.score;
    expect([of('c4a'), of('c4b'), of('c4c')]).toEqual([10, 8, 5]);
    expect(of('c4')).toBe(7.7);
    expect(g.score).toBe(8.4);
    expect(g.label).toBe('pass');
    expect(g.noSources).toBe(false);
  });

  it('thiếu câu về thể loại thì 4b tối đa 6; không khai từ cần học thì bỏ 4c', () => {
    const g = readGrade(
      { ...answer, questions: [1, 2, 3, 4, 5].map((i) => q(i, [1])) },
      { ...ask, targets: [] },
      DEFAULT_CRITERIA,
      meta,
    )!;
    expect(g.rows.find((r) => r.id === 'c4b')?.score).toBe(6);
    expect(g.rows.find((r) => r.id === 'c4c')?.score).toBeNull();
  });

  it('thiếu điểm một tiêu chí thì không dùng được', () => {
    expect(
      readGrade({ ...answer, criteria: answer.criteria.slice(1) }, ask, DEFAULT_CRITERIA, meta),
    ).toBeNull();
  });

  it('nhãn theo bảng', () => {
    const t = DEFAULT_SCORE.labels;
    expect(labelOf(9, 6, [6, 10, 10], t)).toBe('fail');
    expect(labelOf(9, 9, [9, 4, 10], t)).toBe('fail');
    expect(labelOf(8, 8, [8, 6, 10], t)).toBe('pass');
    expect(labelOf(8, 7, [7, 9, 9], t)).toBe('review');
    expect(labelOf(8.5, 9, [9, 5, 10], t)).toBe('review');
  });

  it('"Điểm cũ" khi đổi chữ, cấp, thể loại, từ cần học; đổi định dạng thì không', () => {
    const g = readGrade(answer, ask, DEFAULT_CRITERIA, meta)!;
    const same = { blocks, bodyLevel: 'A2', genre: 'cause', targets: ask.targets };
    expect(isOld(g, same)).toBe(false);
    const marked = textToBlocks(
      '# Bees\nBees visit [[flowers]]. As a result, plants grow. Farmers see fewer bees.',
    );
    expect(isOld(g, { ...same, blocks: marked })).toBe(false);
    expect(isOld(g, { ...same, blocks: textToBlocks('Other.') })).toBe(true);
    expect(isOld(g, { ...same, bodyLevel: 'B1' })).toBe(true);
    expect(isOld(g, { ...same, genre: 'info' })).toBe(true);
    expect(isOld(g, { ...same, targets: [] })).toBe(true);
  });

  it('từ cần học: bỏ dòng trống, trùng, tối đa 20', () => {
    expect(targetList('a\n\n a \nb')).toEqual(['a', 'b']);
    expect(targetList(Array.from({ length: 30 }, (_, i) => `w${i}`))).toHaveLength(20);
  });
});

describe('tiêu chí', () => {
  it('bản lưu từ trước lấy mặc định ở mục chưa có', () => {
    const old = {
      rules: 'r',
      levels: DEFAULT_CRITERIA.levels,
      model: '',
      genres: [{ id: 'cause', name: 'C', layout: 'l' }],
    };
    const r = checkCriteria(old);
    expect(r.ok && r.value.score).toEqual(DEFAULT_SCORE);
    expect(r.ok && r.value.genres[0].elements).toContain('nguyên nhân');
  });

  it('"Tiêu chí mặc định" chỉ đổi một mục', () => {
    const mine = {
      ...DEFAULT_CRITERIA,
      rules: 'mine',
      question: { ...DEFAULT_CRITERIA.question, rules: 'q' },
    };
    const next = withDefault(mine, 'question');
    expect(next.rules).toBe('mine');
    expect(next.question).toEqual(DEFAULT_CRITERIA.question);
  });

  it('quiz 5 câu của bài có thể loại đòi ít nhất 2 câu về thể loại', () => {
    const p = readingQuizPrompt(['A.'], {
      count: 5,
      level: 'medium',
      type: 'one',
      avoid: [],
      genre: { name: 'So sánh', hints: 'giống nhau ở đâu' },
    });
    expect(p.user).toContain('At least 2 of the questions');
    expect(p.system).toContain('All of the above');
  });
});
