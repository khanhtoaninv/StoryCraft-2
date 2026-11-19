// Mốc 10 đợt 2 (0.10.5): ô thay của mẫu: đọc, ghi, đề xuất, đổi id.
import { describe, expect, it } from 'vitest';
import {
  fieldKind,
  htmlToPlain,
  readSlot,
  remapSlots,
  suggestSlots,
  writeSlot,
} from './templateSlots';
import type { Obj, TemplateSlot } from './types';

const base = { x: 0, y: 0, w: 100, h: 100 };
const card = (): Obj => ({
  ...base,
  id: 'c1',
  type: 'contentCard',
  name: 'Card',
  card: {
    form: 'media',
    preset: 'media-vertical',
    parts: { chip: true, ex: false },
    text: { title: 'Con mèo', sub: '<p>Mèo <b>kêu</b> meo</p>', chip: 'Nhãn', ex: 'ẩn' },
    media: { img: 'asset:a1', aud: null },
  },
});
const quiz = (): Obj => ({
  ...base,
  id: 'q1',
  type: 'quizCard',
  name: 'Quiz',
  quiz: {
    text: { chip: 'Quiz' },
    questions: [
      {
        id: 'k1',
        kind: 'one',
        prompt: 'Which one is a cat?',
        media: { img: null, audio: null },
        options: [
          { id: 'o1', text: 'cat', img: null, emoji: null },
          { id: 'o2', text: 'dog', img: null, emoji: null },
          { id: 'o3', text: 'bird', img: null, emoji: null },
        ],
        answer: ['o1', 'o3'],
      },
    ],
  },
});
const slot = (obj: string, field: string, kind: TemplateSlot['kind']): TemplateSlot => ({
  id: 's',
  label: field,
  kind,
  target: { obj, field },
});

describe('ô thay', () => {
  it('chỉ nhận trường trong danh sách cố định', () => {
    expect(fieldKind('card.text.title')).toBe('text');
    expect(fieldKind('quiz.questions.0.options')).toBe('answers');
    expect(fieldKind('img.items.2.src')).toBe('image');
    expect(fieldKind('card.text.chip')).toBeNull();
    expect(fieldKind('style.fill')).toBeNull();
    expect(fieldKind('id')).toBeNull();
  });

  it('đề xuất trường có nội dung; bỏ phần card đang tắt, nhãn trang trí, ô rỗng', () => {
    const s = suggestSlots([card()]);
    expect(s.map((x) => x.target)).toEqual([
      { obj: 'c1', field: 'card.text.title' },
      { obj: 'c1', field: 'card.text.sub' },
      { obj: 'c1', field: 'card.media.img' },
    ]);
    expect(s.map((x) => x.label)).toEqual(['Tiêu đề', 'Mô tả', 'Ảnh']);
    expect(new Set(s.map((x) => x.id)).size).toBe(3);
    // Nhiều đối tượng: nhãn kèm tên đối tượng.
    const two = suggestSlots([card(), quiz()]);
    expect(two.map((x) => x.label)).toContain('Quiz · Câu 1 · đáp án');
    expect(two[0].label).toBe('Card · Tiêu đề');
  });

  it('đọc / ghi chữ: HTML hiện chữ thường, ghi lại giữ thẻ đoạn', () => {
    const objs = [card()];
    const sub = slot('c1', 'card.text.sub', 'text');
    expect(readSlot(objs, sub)).toBe('Mèo kêu meo');
    expect(writeSlot(objs, slot('c1', 'card.text.title', 'text'), 'Con chó')).toBe(true);
    expect(writeSlot(objs, sub, 'Chó <sủa>\ngâu')).toBe(true);
    const t = objs[0].card!.text as Record<string, string>;
    expect(t.title).toBe('Con chó');
    expect(t.sub).toBe('<p>Chó &lt;sủa&gt;<br>gâu</p>');
    // Không đổi chữ thì giữ nguyên HTML gốc.
    const again = [card()];
    writeSlot(again, sub, 'Mèo kêu meo');
    expect((again[0].card!.text as Record<string, string>).sub).toBe('<p>Mèo <b>kêu</b> meo</p>');
    expect(htmlToPlain('a&amp;b&nbsp;c')).toBe('a&b c');
  });

  it('đáp án: mỗi dòng một đáp án; thừa thì thêm, thiếu thì bỏ (gỡ khỏi đáp án đúng)', () => {
    const objs = [quiz()];
    const s = slot('q1', 'quiz.questions.0.options', 'answers');
    expect(readSlot(objs, s)).toBe('cat\ndog\nbird');
    writeSlot(objs, s, 'lion\ntiger');
    const q = (objs[0].quiz!.questions as Record<string, unknown>[])[0];
    expect((q.options as { id: string; text: string }[]).map((o) => [o.id, o.text])).toEqual([
      ['o1', 'lion'],
      ['o2', 'tiger'],
    ]);
    expect(q.answer).toEqual(['o1']);
    // Dòng trống bỏ qua; dòng thừa thành đáp án mới.
    writeSlot(objs, s, 'a\nb\n\nc');
    expect(readSlot(objs, s)).toBe('a\nb\nc');
    expect((q.options as { id: string }[])[2].id).toMatch(/^op/);
  });

  it('ảnh / âm: ghi tham chiếu; trường lạ hoặc sai kiểu thì không ghi', () => {
    const objs = [card()];
    expect(writeSlot(objs, slot('c1', 'card.media.img', 'image'), 'asset:a9')).toBe(true);
    expect((objs[0].card!.media as Record<string, string>).img).toBe('asset:a9');
    expect(writeSlot(objs, slot('c1', 'card.media.aud', 'audio'), 'asset:s1')).toBe(true);
    expect(writeSlot(objs, slot('c1', 'style.fill', 'text'), 'red')).toBe(false);
    expect(writeSlot(objs, slot('c1', 'card.text.title', 'image'), 'x')).toBe(false);
    expect(writeSlot(objs, slot('zz', 'card.text.title', 'text'), 'x')).toBe(false);
  });

  it('đổi id đối tượng: ô trỏ theo id mới, ô mất đối tượng thì bỏ', () => {
    const out = remapSlots(
      [slot('c1', 'card.text.title', 'text'), slot('gone', 'text', 'text')],
      new Map([['c1', 'o_new']]),
    );
    expect(out).toEqual([slot('o_new', 'card.text.title', 'text')]);
  });
});
