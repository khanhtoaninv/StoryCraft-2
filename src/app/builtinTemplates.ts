// Mẫu có sẵn mới của mốc 10 đợt 7 (`docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 10 đợt 7, Q1): 3 mẫu slide, 3 mẫu đối
// tượng có khối nổi (Hình chế độ Block kèm con tự do), 2 mẫu FreeQuiz (Chọn một, Sắp xếp). Dựng mới mỗi lần
// chèn (id mới), có ô thay để hỏi nội dung. Màu, cỡ lấy từ token theme.
import { newSlide } from '../core/courseOps';
import { newId } from '../core/ids';
import type { Course, Obj, ObjStyle, TemplateSlot, TemplateTag } from '../core/types';
import type { FreeQuizConfig } from '../lecture/card/freeQuizLogic';
import { toast } from '../ui/overlay';
import { insertBuiltObjects } from './commands';
import { store } from './ctx';
import { fillTemplate } from './slotFill';

export interface BuiltinTemplate {
  id: string;
  kind: 'slide' | 'object';
  name: string;
  hint: string;
  tags: TemplateTag[];
  build: (frame: Course['frame']) => { objects: Obj[]; slots: TemplateSlot[] };
}

const stage = (value: string): TemplateTag => ({ group: 'stage', value });
const form = (value: string): TemplateTag => ({ group: 'form', value });

const H1: ObjStyle = { size: 'XL', bold: true, color: 'token:color.primary', align: 'center' };
const H2: ObjStyle = { size: 'L', bold: true, color: 'token:color.primary' };
const SUB: ObjStyle = { size: 'L', color: 'token:color.muted', align: 'center' };
const CARD: ObjStyle = { fill: 'token:color.card', radius: 16 };
const LABEL: ObjStyle = {
  fill: 'token:color.card',
  radius: 10,
  bold: true,
  align: 'center',
  valign: 'middle',
};
const DOT: ObjStyle = {
  fill: 'token:color.primary',
  color: 'token:color.onPrimary',
  radius: 999,
  bold: true,
  align: 'center',
  valign: 'middle',
};

/** Bộ dựng nhỏ: đối tượng ở tọa độ khung, ô thay. */
function kit(frame: Course['frame']) {
  const u = Math.min(frame.w, frame.h) / 1080;
  const objects: Obj[] = [];
  const slots: TemplateSlot[] = [];
  const px = (v: number) => Math.round(v * u);
  const obj = (
    type: Obj['type'],
    name: string,
    box: [number, number, number, number],
    extra: Partial<Obj> = {},
  ): Obj => {
    const o: Obj = {
      id: newId('o'),
      type,
      name,
      x: Math.round(box[0]),
      y: Math.round(box[1]),
      w: Math.round(box[2]),
      h: Math.round(box[3]),
      rot: 0,
      hidden: false,
      locked: false,
      group: null,
      ...extra,
    };
    objects.push(o);
    return o;
  };
  const slot = (label: string, o: Obj, field: string, kind: TemplateSlot['kind'] = 'text') =>
    slots.push({ id: `s${slots.length + 1}`, label, kind, target: { obj: o.id, field } });
  return { u, px, obj, slot, objects, slots };
}

/** Hình chế độ Block giữa khung, cỡ 4:3. */
function frameImage(k: ReturnType<typeof kit>, frame: Course['frame']) {
  const w = k.px(800);
  const h = k.px(600);
  const img = k.obj('image', 'Hình', [(frame.w - w) / 2, (frame.h - h) / 2, w, h], {
    img: { ratio: '4:3', items: [{}] },
    config: { blockMode: true },
  });
  k.slot('Ảnh', img, 'img.items.0.src', 'image');
  return { img, w, h };
}
/** Con tự do của Hình (tọa độ theo Hình). */
const onImage = (img: Obj, order: number): Partial<Obj> => ({
  parent: img.id,
  free: true,
  order,
});

export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  {
    id: 'slide-cover',
    kind: 'slide',
    name: 'Bìa bài học',
    hint: 'Ảnh tròn, tên bài, phụ đề',
    tags: [stage('Warm up')],
    build: (frame) => {
      const k = kit(frame);
      const d = k.px(320);
      const img = k.obj('image', 'Ảnh bìa', [(frame.w - d) / 2, frame.h * 0.14, d, d], {
        img: { ratio: '1:1', shape: 'circle', items: [{}] },
      });
      const top = frame.h * 0.14 + d + k.px(48);
      const title = k.obj('text', 'Tên bài', [frame.w * 0.1, top, frame.w * 0.8, k.px(130)], {
        text: 'Unit 1 · My Family',
        style: { ...H1, valign: 'middle' },
      });
      const sub = k.obj(
        'text',
        'Phụ đề',
        [frame.w * 0.15, top + k.px(140), frame.w * 0.7, k.px(70)],
        {
          text: 'Lesson 1 · Vocabulary',
          style: { ...SUB },
        },
      );
      k.slot('Tên bài', title, 'text');
      k.slot('Phụ đề', sub, 'text');
      k.slot('Ảnh bìa', img, 'img.items.0.src', 'image');
      return k;
    },
  },
  {
    id: 'slide-goals',
    kind: 'slide',
    name: 'Mục tiêu bài học',
    hint: 'Tiêu đề + danh sách mục tiêu trên nền card',
    tags: [stage('Warm up')],
    build: (frame) => {
      const k = kit(frame);
      const x = frame.w * 0.1;
      const w = frame.w * 0.8;
      const title = k.obj('text', 'Tiêu đề', [x, frame.h * 0.1, w, k.px(110)], {
        text: 'Today we will…',
        style: { ...H2, size: 'XL' },
      });
      const list = k.obj('text', 'Mục tiêu', [x, frame.h * 0.1 + k.px(150), w, frame.h * 0.55], {
        text: '<p>✔ learn six new words about food</p><p>✔ talk about what we like to eat</p><p>✔ read a short text about healthy snacks</p>',
        style: { ...CARD, size: 'L' },
      });
      k.slot('Tiêu đề', title, 'text');
      k.slot('Mục tiêu (mỗi dòng một ý)', list, 'text');
      return k;
    },
  },
  {
    id: 'slide-recap',
    kind: 'slide',
    name: 'Tổng kết bài',
    hint: 'Ôn lại ý chính và bài tập về nhà',
    tags: [stage('Wrap up'), stage('Recap')],
    build: (frame) => {
      const k = kit(frame);
      const x = frame.w * 0.1;
      const w = frame.w * 0.8;
      const title = k.obj('text', 'Tiêu đề', [x, frame.h * 0.1, w, k.px(110)], {
        text: 'What did we learn today?',
        style: { ...H2, size: 'XL' },
      });
      const list = k.obj('text', 'Ý chính', [x, frame.h * 0.1 + k.px(150), w, frame.h * 0.42], {
        text: '<p>• New words: apple, banana, carrot, milk</p><p>• I like … / I don’t like …</p>',
        style: { ...CARD, size: 'L' },
      });
      const hw = k.obj('text', 'Bài về nhà', [x, frame.h * 0.78, w, k.px(80)], {
        text: 'Homework: Draw your favourite snack and write two sentences.',
        style: { italic: true, color: 'token:color.muted' },
      });
      k.slot('Tiêu đề', title, 'text');
      k.slot('Ý chính (mỗi dòng một ý)', list, 'text');
      k.slot('Bài về nhà', hw, 'text');
      return k;
    },
  },
  {
    id: 'obj-labels',
    kind: 'object',
    name: 'Ảnh có nhãn nổi',
    hint: 'Hình chế độ Block, 3 nhãn chữ đặt trên ảnh',
    tags: [form('Gắn nhãn')],
    build: (frame) => {
      const k = kit(frame);
      const { img, w, h } = frameImage(k, frame);
      const lw = k.px(220);
      const lh = k.px(64);
      [
        ['sun', 0.62, 0.08],
        ['tree', 0.08, 0.42],
        ['house', 0.55, 0.74],
      ].forEach(([text, fx, fy], i) => {
        const t = k.obj('text', `Nhãn ${i + 1}`, [w * +fx, h * +fy, lw, lh], {
          ...onImage(img, i),
          text: String(text),
          style: { ...LABEL },
        });
        k.slot(`Nhãn ${i + 1}`, t, 'text');
      });
      return k;
    },
  },
  {
    id: 'obj-caption',
    kind: 'object',
    name: 'Ảnh có khung chữ nổi',
    hint: 'Hình chế độ Block, khung chữ nổi ở cạnh dưới',
    tags: [stage('Present')],
    build: (frame) => {
      const k = kit(frame);
      const { img, w, h } = frameImage(k, frame);
      const t = k.obj('text', 'Khung chữ', [w * 0.05, h * 0.72, w * 0.9, h * 0.22], {
        ...onImage(img, 0),
        text: 'Look at the picture. What can you see?',
        style: { ...CARD, radius: 14, valign: 'middle', align: 'center' },
      });
      k.slot('Khung chữ', t, 'text');
      return k;
    },
  },
  {
    id: 'obj-numbers',
    kind: 'object',
    name: 'Ảnh có số đánh dấu',
    hint: 'Hình chế độ Block, số 1–3 tròn đặt lên các chỗ cần hỏi',
    tags: [form('Gắn nhãn')],
    build: (frame) => {
      const k = kit(frame);
      const { img, w, h } = frameImage(k, frame);
      const d = k.px(72);
      [
        [0.2, 0.25],
        [0.65, 0.3],
        [0.45, 0.7],
      ].forEach(([fx, fy], i) =>
        k.obj('text', `Số ${i + 1}`, [w * fx, h * fy, d, d], {
          ...onImage(img, i),
          text: String(i + 1),
          style: { ...DOT },
        }),
      );
      return k;
    },
  },
  {
    id: 'fq-pick',
    kind: 'object',
    name: 'FreeQuiz Chọn một',
    hint: 'Câu hỏi + 3 đáp án là Text; bấm chọn rồi Submit',
    tags: [form('Trắc nghiệm'), stage('Practice')],
    build: (frame) => {
      const k = kit(frame);
      const w = k.px(900);
      const block = k.obj('block', 'FreeQuiz Chọn một', [0, 0, w, k.px(560)], {
        clip: false,
        layout: {
          mode: 'flex',
          dir: 'column',
          wrap: false,
          gap: 20,
          padding: 20,
          justify: 'start',
          align: 'stretch',
        },
      });
      const flow = (order: number, sizing: Obj['sizing']): Partial<Obj> => ({
        parent: block.id,
        order,
        sizing,
      });
      const q = k.obj('text', 'Câu hỏi', [0, 0, w, k.px(90)], {
        ...flow(0, { w: 'fill', h: 'hug' }),
        text: 'Which word is a colour?',
        style: { size: 'L', bold: true },
      });
      k.slot('Câu hỏi', q, 'text');
      const opts = ['green', 'table', 'happy'].map((text, i) => {
        const o = k.obj('text', `Đáp án ${String.fromCharCode(65 + i)}`, [0, 0, w, k.px(80)], {
          ...flow(i + 1, { w: 'fill', h: 'hug' }),
          text,
          style: { ...LABEL, align: 'left' },
        });
        k.slot(`Đáp án ${String.fromCharCode(65 + i)}${i === 0 ? ' (đúng)' : ''}`, o, 'text');
        return o;
      });
      const config: FreeQuizConfig = {
        submit: 'page',
        retry: true,
        hideAnswer: true,
        questions: [
          {
            id: newId('fq'),
            kind: 'pickOne',
            shuffle: true,
            tries: 2,
            points: 1,
            options: opts.map((o) => ({ obj: o.id })),
            correct: [0],
          },
        ],
      };
      k.obj('freequiz', 'FreeQuiz', [0, 0, k.px(240), k.px(60)], {
        ...flow(4, { w: 'fixed', h: 'fixed' }),
        config: config as unknown as Record<string, unknown>,
        style: { alignSelf: 'end' },
      });
      return k;
    },
  },
  {
    id: 'fq-order',
    kind: 'object',
    name: 'FreeQuiz Sắp xếp',
    hint: 'Một câu đúng; khi dạy app xáo từ thành thẻ',
    tags: [form('Sắp xếp'), stage('Practice')],
    build: (frame) => {
      const k = kit(frame);
      const w = k.px(900);
      const block = k.obj('block', 'FreeQuiz Sắp xếp', [0, 0, w, k.px(420)], {
        clip: false,
        layout: {
          mode: 'flex',
          dir: 'column',
          wrap: false,
          gap: 20,
          padding: 20,
          justify: 'start',
          align: 'stretch',
        },
      });
      const lead = k.obj('text', 'Đề', [0, 0, w, k.px(70)], {
        parent: block.id,
        order: 0,
        sizing: { w: 'fill', h: 'hug' },
        text: 'Put the words in order.',
        style: { italic: true, color: 'token:color.muted' },
      });
      const t = k.obj('text', 'Câu đúng', [0, 0, w, k.px(190)], {
        parent: block.id,
        order: 1,
        sizing: { w: 'fill', h: 'fixed' },
        text: 'We are going to the zoo.',
      });
      k.slot('Đề', lead, 'text');
      k.slot('Câu đúng', t, 'text');
      const config: FreeQuizConfig = {
        submit: 'page',
        retry: true,
        hideAnswer: true,
        questions: [
          {
            id: newId('fq'),
            kind: 'order',
            unit: 'word',
            shuffle: true,
            tries: 2,
            points: 1,
            items: [{ obj: t.id }],
          },
        ],
      };
      k.obj('freequiz', 'FreeQuiz', [0, 0, k.px(240), k.px(60)], {
        parent: block.id,
        order: 2,
        sizing: { w: 'fixed', h: 'fixed' },
        config: config as unknown as Record<string, unknown>,
        style: { alignSelf: 'end' },
      });
      return k;
    },
  },
];

export const builtinTemplate = (id: string) => BUILTIN_TEMPLATES.find((t) => t.id === id) ?? null;

/** Hỏi nội dung (ô thay) cho cây vừa dựng; null = người dùng thôi. Ô thay lưu ở đối tượng đầu để sửa lại. */
async function filled(t: BuiltinTemplate) {
  const { objects, slots } = t.build(store.course.frame);
  const r = await fillTemplate(
    { id: t.id, name: t.name, kind: t.kind, objects, slots },
    store.course.library,
  );
  if (!r) return null;
  const objs = r.tpl.objects ?? objects;
  if (slots.length) objs[0].slots = slots;
  return { objects: objs, assets: Object.keys(r.assets).length ? r.assets : undefined };
}

/** Chèn mẫu có sẵn: đối tượng vào layer đang mở; slide thành slide mới ngay sau slide đang mở. */
export async function insertBuiltin(id: string, at?: { x: number; y: number }) {
  const t = builtinTemplate(id);
  if (!t) return;
  const r = await filled(t);
  if (!r) return;
  if (t.kind === 'object') {
    insertBuiltObjects(t.name, r.objects, r.assets, at);
    return;
  }
  const slide = newSlide(t.name);
  slide.layers[0].objects = r.objects;
  const cur = store.getState().slideId;
  const ok = store.edit(`Thêm slide từ mẫu ${t.name}`, (d) => {
    if (r.assets) Object.assign(d.library, r.assets);
    const sc = d.scenes.find((s) => s.slides.some((x) => x.id === cur)) ?? d.scenes[0];
    const at = sc.slides.findIndex((x) => x.id === cur);
    sc.slides.splice(at + 1, 0, slide);
  });
  if (ok) {
    store.gotoSlide(slide.id);
    toast(`Đã thêm slide "${t.name}".`);
  }
}
