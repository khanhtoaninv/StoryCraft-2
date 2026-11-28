// Bản in của bài đọc (SPEC §11.7, bản 3.11): nội dung theo tùy chọn, từ ẩn, đáp án, chia trang.
import { describe, expect, it } from 'vitest';
import { emptyReading, textToBlocks, type ReadingData } from './readingKit';
import {
  BLANK,
  paginate,
  PRINT_DEFAULT,
  printAvailable,
  printItems,
  sliceRuns,
  type Measured,
  type PrintItem,
} from './readingPrint';

const data: ReadingData = {
  ...emptyReading(),
  source: 'BBC',
  blocks: textToBlocks('# Beans\nWe grow [[beans]] in [soil] and [water].'),
  images: [
    {
      id: 'p',
      file: { hash: 'b'.repeat(64), size: 1, name: 'a.png', mime: 'image/png' },
      w: 4,
      h: 3,
      width: 60,
      after: 1,
    },
  ],
  vocab: [
    { id: 'v1', mark: 'beans', word: 'bean', ipa: '', explain: 'A seed.' },
    { id: 'v2', mark: 'x', word: 'empty', ipa: '', explain: '' },
  ],
  qtype: 'many',
  quiz: [{ id: 'q1', q: 'What?', options: ['a', 'b', 'c', 'd'], answer: [2, 0] }],
};
const kinds = (list: PrintItem[]) => list.map((x) => x.k);
const textOf = (x: PrintItem) => (x.k === 'text' ? x.runs.map((r) => r.t).join('') : '');

describe('nội dung bản in', () => {
  it('mặc định: đúng thứ tự, không có trang đáp án', () => {
    const list = printItems('Garden', data, PRINT_DEFAULT);
    expect(kinds(list)).toEqual([
      'name',
      'title',
      'text',
      'picture',
      'text',
      'source',
      'section',
      'vocab',
      'section',
      'note',
      'question',
    ]);
    expect(textOf(list[4])).toBe('We grow beans in soil and water.');
    expect(list[4]).toMatchObject({
      runs: [{ t: 'We grow ' }, { t: 'beans', b: true, u: true }, { t: ' in soil and water.' }],
    });
  });

  it('tắt từng phần', () => {
    const off = { images: false, vocab: false, questions: false, nameLine: false };
    const list = printItems('Garden', data, { ...PRINT_DEFAULT, ...off });
    expect(kinds(list)).toEqual(['title', 'text', 'text', 'source']);
  });

  it('chừa chỗ trống dài bằng nhau; đáp án ở trang riêng có "Từ điền"', () => {
    const list = printItems('Garden', data, { ...PRINT_DEFAULT, blank: true, answers: true });
    expect(textOf(list[4])).toBe(`We grow beans in ${BLANK} and ${BLANK}.`);
    expect(list.slice(-3)).toEqual([
      { k: 'section', text: 'Đáp án (dành cho giáo viên)', fresh: true },
      { k: 'answer', text: '1. A, C' },
      { k: 'answer', text: 'Từ điền: soil, water' },
    ]);
  });

  it('không có gì để trả lời thì không có trang đáp án', () => {
    const bare = { ...emptyReading(), blocks: textToBlocks('A.') };
    const list = printItems('T', bare, { ...PRINT_DEFAULT, answers: true, blank: true });
    expect(kinds(list)).toEqual(['name', 'title', 'text']);
    expect(printAvailable(bare)).toEqual({
      body: true,
      images: false,
      vocab: false,
      questions: false,
      hidden: false,
    });
  });

  it('cắt chữ của đoạn theo ký tự', () => {
    const runs = [{ t: 'abc', b: true as const }, { t: 'def' }];
    expect(sliceRuns(runs, 2, 4)).toEqual([{ t: 'c', b: true }, { t: 'd' }]);
    expect(sliceRuns(runs, 3)).toEqual([{ t: 'def' }]);
  });
});

describe('chia trang', () => {
  const box = (height: number, more: Partial<Measured> = {}): Measured => ({ height, ...more });
  /** Đoạn `n` dòng cao 10, thêm 2 khoảng dưới; mỗi dòng 5 ký tự. */
  const para = (n: number): Measured => ({
    height: n * 10 + 2,
    lines: Array.from({ length: n }, (_, i) => ({ at: i * 5, top: i * 10 })),
  });

  it('mục không cắt được thì sang trang', () => {
    expect(paginate([box(60), box(60), box(30)], 100)).toEqual([[{ i: 0 }], [{ i: 1 }, { i: 2 }]]);
  });

  it('đoạn dài cắt theo dòng qua nhiều trang', () => {
    expect(paginate([box(75), para(25)], 100)).toEqual([
      [{ i: 0 }, { i: 1, to: 10 }],
      [{ i: 1, from: 10, to: 60 }],
      [{ i: 1, from: 60, to: 110 }],
      [{ i: 1, from: 110 }],
    ]);
  });

  it('tiêu đề đi cùng đoạn sau', () => {
    const head = box(20, { keep: true });
    expect(paginate([box(75), head, para(3)], 100)).toEqual([[{ i: 0 }], [{ i: 1 }, { i: 2 }]]);
    // Còn chỗ cho một dòng thì tiêu đề ở lại.
    expect(paginate([box(65), head, para(3)], 100)[0]).toEqual([
      { i: 0 },
      { i: 1 },
      { i: 2, to: 5 },
    ]);
    expect(paginate([box(75), head, box(10, { keep: true }), box(30)], 100)[0]).toEqual([{ i: 0 }]);
  });

  it('đáp án sang trang mới; mục cao hơn trang vẫn đặt được', () => {
    expect(paginate([box(10), box(10, { fresh: true })], 100)).toEqual([[{ i: 0 }], [{ i: 1 }]]);
    expect(paginate([box(150), box(10)], 100)).toEqual([[{ i: 0 }], [{ i: 1 }]]);
  });
});
