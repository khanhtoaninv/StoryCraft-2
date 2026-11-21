// Mốc 10 đợt 8 (0.10.11): 12 dạng trình bày thông tin. Mỗi dạng dựng được từ nội dung mẫu và nội dung điền,
// có khối, đổi bố cục được, course vẫn hợp lệ với schema; nội dung theo dòng thành đúng số hàng / ô.
/* eslint-disable @typescript-eslint/no-explicit-any -- đọc dữ liệu card trong kiểm */
import { describe, expect, it } from 'vitest';
import { newCourse, newLesson } from '../core/courseOps';
import { hasBlocks, layoutsFor, liveBlocks, setTaskLayout } from '../core/taskBlocks';
import type { Course, Layer, Obj } from '../core/types';
import { validateCourse } from '../core/validate';
import { DEFAULT_THEME } from '../lecture/theme';
import { buildInfo, INFO_FORMS, infoSamples } from './infoForms';

const frame: Course['frame'] = { ratio: '16:9', w: 1920, h: 1080 };
const lesson = newLesson(frame);
function layerOf(id: string, values?: Record<string, string>): Layer {
  const b = buildInfo(id, lesson, frame, 'Task 1', values)!;
  return {
    id: 'ly_t',
    name: 'Task 1',
    base: false,
    kind: 'task',
    parent: lesson.id,
    objects: b.objects,
    task: b.task,
  };
}
const named = (l: Layer, name: string) => l.objects.filter((o) => o.name === name);
const kidsOf = (l: Layer, o: Obj) => l.objects.filter((x) => x.parent === o.id);
const block = (l: Layer, role: string) =>
  liveBlocks(l).find((b) => b.role === role)?.obj as Obj | undefined;

describe('12 dạng trình bày', () => {
  it('đủ 12 dạng, id không trùng, đủ ô điền có nội dung mẫu', () => {
    expect(INFO_FORMS.map((f) => f.label)).toEqual([
      'Hội thoại',
      'Bảng từ vựng',
      'Bảng ngữ pháp',
      'Sơ đồ tư duy',
      'Dòng thời gian',
      'Các bước',
      'Bài đọc có chú giải',
      'Hồ sơ nhân vật',
      'So sánh hai bên',
      'Bài mẫu có đánh dấu',
      'Phát âm',
      'Bài hát / Chant',
    ]);
    expect(new Set(INFO_FORMS.map((f) => f.id)).size).toBe(12);
    for (const f of INFO_FORMS) {
      expect(f.fields[0].id, f.id).toBe('title');
      expect(
        f.tags.some((t) => t.value === 'Trình bày'),
        f.id,
      ).toBe(true);
      for (const x of f.fields)
        if (x.kind === 'text' || x.kind === 'lines')
          expect(x.sample, `${f.id}.${x.id}`).not.toBe('');
    }
  });

  for (const f of INFO_FORMS)
    it(`${f.label}: khối, bố cục, không chấm điểm, course hợp lệ`, () => {
      const layer = layerOf(f.id);
      expect(hasBlocks(layer)).toBe(true);
      expect(layer.task!.layout!.active).toBe(f.layout);
      expect(block(layer, 'content') ?? block(layer, 'passage'), f.id).toBeTruthy();
      // Tiêu đề lấy từ ô Tiêu đề.
      expect(layer.objects[1].text).toBe(infoSamples(f).title);
      // Không có đối tượng chấm điểm.
      expect(layer.objects.some((o) => o.type === 'quizCard' || o.type === 'freequiz')).toBe(false);
      for (const l of layoutsFor(layer)) setTaskLayout(layer, l.id);
      setTaskLayout(layer, f.layout);
      const course = newCourse('Kiểm', '16:9', DEFAULT_THEME);
      course.scenes[0].slides[0].layers.push(lesson, layer);
      const v = validateCourse(course);
      expect(v.ok ? [] : v.errors, f.id).toEqual([]);
    });

  it('Hội thoại: mỗi dòng một lượt; người nói thứ hai canh phải; câu nói có giọng máy đọc', () => {
    const l = layerOf('dialogue', { lines: 'An: Hi!\nBình: Hello <b>An</b>.\nAn: Bye.' });
    const rows = kidsOf(l, block(l, 'content')!);
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.layout?.justify)).toEqual(['start', 'end', 'start']);
    const said = named(l, 'Câu nói');
    // Chữ người dùng nhập được thoát ký tự HTML.
    expect(said.map((o) => o.text)).toEqual(['Hi!', 'Hello &lt;b&gt;An&lt;/b&gt;.', 'Bye.']);
    expect(said[0].audios).toEqual([{ tts: 'Hi!' }]);
  });

  it('Bảng từ vựng: lưới Flashcard; mặt trước từ, bấm lật ra phiên âm và nghĩa', () => {
    const l = layerOf('vocab', { words: 'cat /kæt/ = con mèo\ndog = con chó\nbird' });
    const grid = block(l, 'content')!;
    expect(grid.layout).toMatchObject({ mode: 'grid', cols: 3, rows: 1 });
    const cards = kidsOf(l, grid);
    expect(cards.map((o) => o.type)).toEqual(['contentCard', 'contentCard', 'contentCard']);
    const faces = cards.map((o) => {
      const f = (o.card as any).flash;
      return [f.front.text, f.back.text];
    });
    expect(faces).toEqual([
      ['cat', '/kæt/ · con mèo'],
      ['dog', 'con chó'],
      ['bird', 'bird'],
    ]);
    expect(cards[0].audios).toEqual([{ tts: 'cat' }]);
  });

  it('Bảng ngữ pháp: công thức tô màu từng phần; ô Lưu ý', () => {
    const l = layerOf('grammar');
    const f = named(l, 'Công thức')[0].text as string;
    expect(f).toContain('data-color="token:color.primary"');
    expect(f).toContain('data-color="token:color.secondary"');
    expect(block(l, 'extra')?.name).toBe('Lưu ý');
  });

  it('Sơ đồ tư duy, So sánh hai bên: dựng từ card có sẵn với nội dung điền', () => {
    const m = block(layerOf('mindmap', { center: 'Food', items: 'rice\nbread' }), 'content')!;
    expect(m.type).toBe('contentCard');
    expect((m.card as any).diagram.nodes).toEqual({ center: 'Food', items: ['rice', 'bread'] });
    const c = block(layerOf('compare', { a: 'A\nx\ny', b: 'B\nz' }), 'content')!;
    expect((c.card as any).compare.cols.map((x: any) => [x.title, x.items])).toEqual([
      ['A', ['x', 'y']],
      ['B', ['z']],
    ]);
  });

  it('Các bước: card Flow hiện dần; thêm từ nối First / Then / Finally, giữ từ nối có sẵn', () => {
    const l = layerOf('steps', { items: 'Wash your hands.\nNext, cut the bread.\nEat it.' });
    const d = (block(l, 'content')!.card as any).diagram;
    expect(d).toMatchObject({ kind: 'flow', step: true });
    expect(d.nodes).toEqual([
      { stage: 'First', text: 'Wash your hands.' },
      { stage: 'Next', text: 'Cut the bread.' },
      { stage: 'Finally', text: 'Eat it.' },
    ]);
  });

  it('Dòng thời gian, Sơ đồ tư duy: hiện dần khi bấm', () => {
    const d = (
      block(layerOf('timeline', { items: '2014 = Born.\n2020 = School.' }), 'content')!.card as any
    ).diagram;
    expect(d).toMatchObject({ kind: 'flow', step: true });
    expect(d.nodes).toEqual([
      { stage: '2014', text: 'Born.' },
      { stage: '2020', text: 'School.' },
    ]);
    expect((block(layerOf('mindmap'), 'content')!.card as any).diagram.step).toBe(true);
  });

  it('Bài đọc có chú giải: từ khó gạch chân, nghĩa vào Icon Note', () => {
    const l = layerOf('glossed-reading', { text: 'I live in a [village = làng].' });
    expect(block(l, 'passage')?.text).toBe('I live in a <u><b>village</b></u>.');
    expect((block(l, 'extra')?.config as any).note.body).toBe('<b>village</b>: làng');
  });

  it('Phát âm: chữ mang âm tô màu; giọng máy đọc từ không có ngoặc', () => {
    const l = layerOf('sounds', { a: '/ɪ/\nsh[i]p', b: '/iː/\nsh[ee]p' });
    const ship = named(l, 'ship')[0];
    expect(ship.text).toContain('<span data-color="token:color.primary">i</span>');
    expect(ship.audios).toEqual([{ tts: 'ship' }]);
  });

  it('Bài mẫu có đánh dấu: từ nối tô nổi đúng từ, không dính trong từ khác', () => {
    const l = layerOf('model-text', {
      open: 'Firstly, also.',
      body: 'Also, I like it because it is fun.',
      end: '',
      links: 'Also, because',
    });
    const paras = named(l, 'Đoạn').map((o) => o.text);
    expect(paras).toHaveLength(2);
    expect(paras[1]).toBe('<b><u>Also</u></b>, I like it <b><u>because</u></b> it is fun.');
  });
});
