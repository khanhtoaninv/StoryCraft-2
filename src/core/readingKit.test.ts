// Reading tương tác (SPEC §11.7): tách câu, dấu từ ẩn / từ mới, định dạng, mốc theo câu, bảng từ mới, ghép âm,
// lọc kết quả AI, bố cục khung dạy.
import { describe, expect, it } from 'vitest';
import { blockParts } from '../lecture/readingPieces';
import { layoutReading, readingCourse, runReading } from '../lecture/frame/readingFrame';
import { DEFAULT_THEME } from '../lecture/theme';
import { readingQuizPrompt, readQuiz, roleOf } from './readingAi';
import { readCompose } from './readingCompose';
import {
  blockText,
  checkReading,
  formatRange,
  insertText,
  readingFiles,
  sentenceAt,
  sentencesOf,
  sentenceTimes,
  setHeading,
  spokenKey,
  syncVocab,
  textToBlocks,
  toggleMark,
  vocabMarks,
  type ReadingData,
  type Sel,
} from './readingKit';
import { joinMp3, speechParts } from './speechJoin';

const BODY = textToBlocks(
  '## A roof garden\nStudents plant [[herbs]]. They water the [plants] daily.\nMr. Lee helps them.',
);
const HEARD = 'A roof garden Students plant herbs They water the plants daily Mr Lee helps them'
  .split(' ')
  .map((w, i) => ({ w, t0: i, t1: i + 0.8 }));
const sel = (block: number, a: number, z = a, last = block): Sel => ({
  from: { block, at: a },
  to: { block: last, at: z },
});

describe('câu và dấu', () => {
  it('tiêu đề là một câu; không ngắt ở chữ viết tắt; dấu không vào chữ và khóa', () => {
    const s = sentencesOf(BODY);
    expect(s.map((x) => x.text)).toEqual([
      'A roof garden',
      'Students plant herbs.',
      'They water the plants daily.',
      'Mr. Lee helps them.',
    ]);
    expect(s[2].key).toBe('they water the plants daily');
  });

  it('đổi định dạng, thêm dấu không đổi chữ đọc; đổi từ thì khác', () => {
    const bold = formatRange(BODY, sel(1, 0, 8), 'b');
    expect(spokenKey(bold)).toBe(spokenKey(BODY));
    const marked = toggleMark(BODY, sel(2, 4, 7), 'vocab');
    expect('error' in marked).toBe(false);
    if (!('error' in marked)) expect(spokenKey(marked.blocks)).toBe(spokenKey(BODY));
    expect(spokenKey(textToBlocks('Students plant beans.'))).not.toBe(spokenKey(BODY));
  });

  it('bấm lại thì bỏ dấu; hai dấu không lồng hay chồng', () => {
    const one = textToBlocks('We grow green beans.');
    const on = toggleMark(one, sel(0, 8, 13), 'hidden');
    if ('error' in on) throw new Error(on.error);
    expect(blockText(on.blocks[0])).toBe('We grow [green] beans.');
    expect(toggleMark(on.blocks, sel(0, 10), 'vocab')).toHaveProperty('error');
    expect(toggleMark(on.blocks, sel(0, 3, 12), 'hidden')).toHaveProperty('error');
    const off = toggleMark(on.blocks, on.sel, 'hidden');
    if ('error' in off) throw new Error(off.error);
    expect(blockText(off.blocks[0])).toBe('We grow green beans.');
  });

  it('định dạng bật rồi tắt; tiêu đề bật rồi tắt; chèn nhiều dòng tách đoạn', () => {
    const one = textToBlocks('Hello world');
    const b = formatRange(one, sel(0, 0, 5), 'b');
    expect(b[0].runs).toEqual([{ t: 'Hello', b: true }, { t: ' world' }]);
    expect(formatRange(b, sel(0, 0, 5), 'b')).toEqual(one);
    const h = setHeading(one, sel(0, 2), 2);
    expect(h[0].h).toBe(2);
    expect(setHeading(h, sel(0, 2), 2)[0].h).toBeUndefined();
    const cut = insertText(one, sel(0, 5), '\n');
    expect(cut.blocks.map(blockText)).toEqual(['Hello', ' world']);
    expect(cut.at).toEqual({ block: 1, at: 0 });
    const joined = insertText(cut.blocks, sel(0, 5, 0, 1), '');
    expect(joined.blocks.map(blockText)).toEqual(['Hello world']);
  });

  it('chia chữ để vẽ: dấu ngoặc không hiện, từ ẩn và từ mới thành cụm riêng', () => {
    const s = sentencesOf(BODY);
    const parts = blockParts(BODY[1], 1, s);
    const text = parts.flatMap((p) => p.groups.flatMap((g) => g.runs.map((r) => r.t))).join('');
    expect(text).toBe('Students plant herbs. They water the plants daily.');
    const marks = parts.flatMap((p) => p.groups.flatMap((g) => (g.mark ? [g.mark.kind] : [])));
    expect(marks).toEqual(['vocab', 'hidden']);
  });
});

describe('mốc thời gian', () => {
  it('mỗi câu một khoảng; sửa tay đầu câu; ít từ khớp thì cần kiểm tra', () => {
    const s = sentencesOf(BODY);
    const times = sentenceTimes(s, { heard: HEARD })!;
    expect(times.map((t) => Math.round(t.t0))).toEqual([0, 3, 6, 11]);
    expect(times.every((t) => t.ok)).toBe(true);
    expect(sentenceAt(times, 6.2)).toBe(2);
    expect(sentenceAt(times, 99)).toBe(-1);
    const fixed = sentenceTimes(s, { heard: HEARD, fix: { [s[2].key]: 5.5 } })!;
    expect(fixed[2].t0).toBe(5.5);
    expect(fixed[1].t1).toBeLessThanOrEqual(5.5);
    const bad = HEARD.map((w, i) => (i >= 11 ? { ...w, w: 'zzz' } : w));
    expect(sentenceTimes(s, { heard: bad })!.at(-1)!.ok).toBe(false);
    expect(sentenceTimes(s, { heard: [{ w: 'nothing', t0: 0, t1: 1 }] })).toBeNull();
  });
});

describe('từ mới và dữ liệu', () => {
  it('cùng một chữ dùng chung một dòng; dòng đã có nội dung không mất khi bỏ dấu', () => {
    const blocks = textToBlocks('[[Herbs]] grow. We eat [[herbs]] and [[soil]].');
    expect(vocabMarks(blocks).map((m) => m.mark)).toEqual(['herbs', 'soil']);
    let n = 0;
    const rows = syncVocab(blocks, [], () => `v${++n}`);
    const filled = [{ ...rows[0], explain: 'a plant' }, rows[1]];
    const after = syncVocab(textToBlocks('Nothing marked.'), filled, () => 'x');
    expect(after).toEqual([filled[0]]);
  });

  it('bỏ đoạn trống và khóa lạ; giữ dẫn chứng; chặn tệp sai loại', () => {
    const file = { hash: 'a'.repeat(64), size: 1, name: 'a.mp3', mime: 'audio/mpeg' };
    const data = {
      v: 1,
      original: 'x',
      source: '  BBC  ',
      blocks: [...BODY, { runs: [{ t: '  ' }] }],
      vocab: [],
      audio: { file, spoken: 'x', extra: 1 },
      quiz: [{ id: 'q1', q: 'A?', options: ['1', '2', '3', '4'], answer: 0, evidence: ['k', 'k'] }],
      junk: true,
    };
    const out = checkReading(data);
    if (!out.ok) throw new Error(out.error);
    expect(out.value.blocks).toHaveLength(BODY.length);
    expect(out.value.source).toBe('BBC');
    expect(out.value.quiz![0].evidence).toEqual(['k']);
    expect(out.value).not.toHaveProperty('junk');
    expect(readingFiles(out.value)).toEqual([{ ...file, kind: 'audio' }]);
    expect(
      checkReading({ ...data, audio: { file: { ...file, mime: 'text/html' }, spoken: '' } }).ok,
    ).toBe(false);
    // Dữ liệu bản 1: bài gốc thành một nguồn.
    expect(out.value.v).toBe(3);
    expect(out.value.materials).toEqual([
      { id: 'm_goc', type: 'paste', name: 'Bài gốc', text: 'x' },
    ]);
    expect(checkReading({ ...data, original: 'a'.repeat(60_001) }).ok).toBe(false);
  });
});

describe('âm và AI', () => {
  it('cắt bài dài ở cuối đoạn rồi cuối câu; không gửi dấu ngoặc', () => {
    const parts = speechParts(BODY, 40);
    expect(parts.every((p) => p.length <= 40)).toBe(true);
    expect(parts.join(' ')).not.toMatch(/[[\]]/);
    expect(parts[0]).toBe('A roof garden\n\nStudents plant herbs.');
    expect(parts[1]).toBe('They water the plants daily.');
    expect(speechParts(BODY)).toHaveLength(1);
  });

  it('ghép mp3: bỏ thẻ ID3 của từng phần', () => {
    const part = (n: number) =>
      new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 2, 9, 9, 0xff, 0xf3, n, n]);
    expect([...joinMp3([part(1), part(2)])]).toEqual([0xff, 0xf3, 1, 1, 0xff, 0xf3, 2, 2]);
  });

  it('câu đầu tổng quan, câu cuối phản biện; dẫn chứng đổi sang khóa câu', () => {
    expect([0, 1, 4].map((i) => roleOf(i, 5))).toEqual(['overview', 'detail', 'critical']);
    const p = readingQuizPrompt(['One.', 'Two.'], {
      count: 5,
      level: 'easy',
      type: 'one',
      avoid: [],
    });
    expect(p.user).toMatch(/Question 5 is a critical-thinking question .*it is always hard/);
    const q = readQuiz(
      {
        questions: [
          { question: 'A?', options: ['1', '2', '3', '4'], answer: 0, evidence: [1, 9] },
          { question: 'bad', options: ['1', '1', '3', '4'], answer: 0, evidence: [] },
        ],
      },
      { keys: ['one', 'two'], count: 5, type: 'one', newId: () => 'q1' },
    );
    expect(q).toHaveLength(1);
    expect(q[0].evidence).toEqual(['two']);
    expect(
      readCompose({
        blocks: [
          { type: 'title', text: 'T' },
          { type: 'paragraph', text: 'A [b].' },
        ],
      }).text,
    ).toBe('# T\n\nA b.');
  });
});

describe('khung dạy', () => {
  const data: ReadingData = {
    v: 3,
    materials: [],
    images: [],
    source: 'BBC',
    blocks: BODY,
    vocab: [],
    qtype: 'one',
    quiz: [
      {
        id: 'q1',
        q: 'A?',
        options: ['1', '2', '3', '4'],
        answer: 0,
        evidence: [sentencesOf(BODY)[2].key, 'câu đã đổi'],
      },
    ],
  };
  const course = readingCourse(
    { id: 'it_1', title: 'T', data, fileUrl: (f) => f.hash },
    DEFAULT_THEME,
  );
  const layer = course.scenes[0].slides[0].layers[0];
  const doc = (objs: typeof layer.objects) =>
    objs.find((o) => o.id === 'au_script')!.config!.reading as { evidence: number[] };

  it('không có âm thì không có thanh phát; dẫn chứng chỉ tô sau Submit hoặc Hiện đáp án', () => {
    expect(layer.objects.map((o) => o.id)).toEqual(['au_script', 'au_quiz']);
    const base = {
      quiz: true,
      split: true,
      page: 0,
      oneByOne: false,
      zoom: 100,
      reveal: false,
      mask: false,
      opened: [],
      see: null,
      proof: [] as string[],
    };
    expect(doc(layoutReading(layer.objects, base, false)).evidence).toEqual([]);
    // Hiện đáp án chỉ cho phép nút Evidence; chưa bật thì chưa tô.
    expect(doc(layoutReading(layer.objects, { ...base, reveal: true }, false)).evidence).toEqual(
      [],
    );
    expect(
      doc(layoutReading(layer.objects, { ...base, reveal: true, proof: ['q1'] }, false)).evidence,
    ).toEqual([2]);
    // Chưa Submit hay Hiện đáp án thì bật cũng không tô.
    expect(doc(layoutReading(layer.objects, { ...base, proof: ['q1'] }, false)).evidence).toEqual(
      [],
    );
    const seq = layoutReading(
      layer.objects,
      { ...base, split: false, reveal: true, page: 1 },
      false,
    );
    expect(seq.map((o) => o.id)).toEqual(['au_quiz']);
    expect(seq[0].config!.seeIn).toEqual(['q1']);
    // Chung màn cũng có nút Evidence.
    const both = layoutReading(layer.objects, { ...base, reveal: true }, false);
    expect(both.find((o) => o.id === 'au_quiz')!.config!.seeIn).toEqual(['q1']);
    // Bật: Lần lượt sang trang bài đọc; bấm lại thì tắt.
    const seen = runReading(layer, { ...base, split: false, page: 1 }, 'see:q1', false);
    expect(seen.state).toMatchObject({ page: 0, proof: ['q1'], see: { q: 'q1', n: 1 } });
    const off = runReading(layer, seen.state, 'see:q1', false);
    expect(off.state).toMatchObject({ proof: [], see: null });
    // Chung màn: không đổi trang.
    const side = runReading(layer, { ...base, split: true, page: 0 }, 'see:q1', false);
    expect(side.state).toMatchObject({ page: 0, proof: ['q1'] });
    // Mỗi lúc chỉ một câu: bật câu khác thay câu cũ; "see:" (rỗng, khi đổi câu) tắt hết.
    const other = runReading(layer, seen.state, 'see:q2', false);
    expect(other.state.proof).toEqual(['q2']);
    expect(runReading(layer, seen.state, 'see:', false).state).toMatchObject({
      proof: [],
      see: null,
    });
    // Làm lại bỏ hết Evidence.
    expect(runReading(layer, side.state, 'retry', false).state.proof).toEqual([]);
  });
});
