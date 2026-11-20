// 12 dạng trình bày thông tin (mốc 10 đợt 8; kế hoạch kiểm tay mốc 10, mục "Đề xuất: gom mẫu trùng và thêm
// mẫu trình bày thông tin", bảng B và mục D). Nhóm "Dạng trình bày" của "+ Task" và Thư viện mẫu, khóa
// `info:<id>`. Cách làm giống 20 dạng phổ thông (`taskForms.ts`): cây đối tượng có sẵn (Text có âm, Hình,
// Audio, Block, Content Card, Icon Note) chia khối có vai trò (đổi bố cục được), không chấm điểm, không thêm
// loại đối tượng mới. Khác 20 dạng: nội dung nhập theo dòng ("Tên: câu nói", "từ = nghĩa"…) nên số hàng / ô
// dựng theo nội dung: hộp "Điền nội dung" hỏi trước, rồi mới dựng cây (`buildInfo`).
//
// Mọi màu, cỡ lấy từ token theme. Chữ người dùng nhập được thoát ký tự HTML; chỉ app thêm thẻ định dạng.
import type {
  BlockLayout,
  Course,
  Layer,
  Obj,
  ObjStyle,
  Sizing,
  TaskData,
  TemplateSlot,
  TemplateTag,
} from '../core/types';
import { initBlocks } from '../core/taskBlocks';
import { makeCard } from '../lecture/card/model';
import { FormBuilder } from './taskForms';

/** Một ô của hộp "Điền nội dung". */
export interface InfoField {
  id: string;
  label: string;
  /** `lines` = ô nhiều dòng. */
  kind: 'text' | 'lines' | 'image' | 'audio';
  /** Nội dung mẫu (bấm "Bỏ qua" hoặc để nguyên thì dùng). Ô ảnh / âm: chuỗi rỗng. */
  sample: string;
  hint?: string;
}

/** Giá trị đã điền: id ô → chữ (ảnh / âm: "asset:<id>" hoặc rỗng). */
export type InfoValues = Record<string, string>;

export interface InfoForm {
  id: string;
  label: string;
  hint: string;
  tags: TemplateTag[];
  /** Bố cục đầu. */
  layout: string;
  fields: InfoField[];
  build: (b: FormBuilder, v: InfoValues) => void;
}

// ---------- Trợ giúp ----------

const tok = (name: string) => `token:color.${name}`;
const reEsc = (s: string) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lines = (s: string) =>
  s
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
/** Tách "trái <sep> phải" ở dấu phân cách đầu tiên; không có thì phải rỗng. */
function split2(line: string, sep: string): [string, string] {
  const i = line.indexOf(sep);
  return i < 0 ? [line.trim(), ''] : [line.slice(0, i).trim(), line.slice(i + sep.length).trim()];
}
/** Chữ có màu theo token (chỉ app dùng; `html` đã thoát). */
const colored = (html: string, color: string) => `<span data-color="${tok(color)}">${html}</span>`;
/** Màu nền / chữ xen kẽ theo token (người nói, cột, phần bài). */
const PAIRS: [string, string][] = [
  ['card', 'ink'],
  ['secondary', 'onSecondary'],
  ['accent', 'onAccent'],
  ['primary', 'onPrimary'],
];
const MARKS = ['primary', 'secondary', 'accent', 'success'];
/** Hiện dần (hiệu ứng vào lần lượt khi mở Task). */
const stagger = (i: number) => ({ fx: { enter: 'up', enterDelay: Math.round(i * 4) / 10 } });

const PROMPT: ObjStyle = { italic: true, color: tok('muted') };
const PANEL: ObjStyle = { fill: tok('card'), radius: 14 };

type Kids = Partial<Obj>;
const HUG = { w: 'fill', h: 'hug' } as const;
const FILL = { w: 'fill', h: 'fill' } as const;

/** Block dàn luồng. */
function flex(dir: 'row' | 'column', gap: number, extra: Partial<BlockLayout> = {}): Kids {
  return {
    clip: false,
    layout: {
      mode: 'flex',
      dir,
      wrap: false,
      gap,
      padding: 0,
      justify: 'start',
      align: 'stretch',
      ...extra,
    },
  };
}
/** Khối "Nội dung" của dạng (Block trong luồng của Block gốc). */
function content(b: FormBuilder, name: string, kids: Kids, sizing: Sizing = FILL): Obj {
  return b.add('block', name, 'content', { ...kids, sizing: { ...sizing } });
}
/** Text con. */
function text(b: FormBuilder, host: Obj, name: string, html: string, extra: Kids = {}): Obj {
  return b.inner(host, 'text', name, { text: html, sizing: { ...HUG }, ...extra });
}
/** Hình con chưa có ảnh (ô ảnh minh họa). */
function picture(b: FormBuilder, host: Obj, h: number, src = ''): Obj {
  return b.inner(host, 'image', 'Ảnh', {
    h: Math.round(h * b.u),
    img: { ratio: '4:3', items: [src ? { src } : {}] },
    // Ảnh co theo chỗ còn lại của ô (chữ đứng trước), không đẩy chữ ra ngoài.
    sizing: { w: 'fill', h: 'fill', minH: Math.round(60 * b.u) },
  });
}
/** Âm giọng máy đọc chữ (bấm nút nghe ở góc Text). */
const say = (plain: string) => ({ audios: [{ tts: plain }] });

/** Đề, tiêu đề, ảnh, âm chung. */
function head(b: FormBuilder, v: InfoValues, prompt: string, opts: { audio?: boolean } = {}) {
  b.title.text = esc(v.title || 'Task');
  const img = b.image();
  if (v.image) img.img = { ...img.img, items: [{ src: v.image }] };
  b.slot('Ảnh', img, 'img.items.0.src', 'image');
  const p = b.add('text', 'Đề', 'prompt', {
    text: esc(prompt),
    style: { ...PROMPT },
    sizing: { ...HUG },
  });
  b.slot('Đề', p, 'text');
  if (opts.audio) {
    const a = b.audio();
    if (v.audio) a.config = { ...a.config, src: v.audio };
  }
}

const TITLE: InfoField = { id: 'title', label: 'Tiêu đề', kind: 'text', sample: '' };
const IMAGE: InfoField = { id: 'image', label: 'Ảnh', kind: 'image', sample: '' };
const AUDIO: InfoField = {
  id: 'audio',
  label: 'Tệp âm cả bài',
  kind: 'audio',
  sample: '',
  hint: 'Không bắt buộc. Thêm Script cho tệp âm ở Thư viện tài nguyên để chữ chạy theo âm.',
};
const titled = (sample: string): InfoField => ({ ...TITLE, sample });

const tag = (group: TemplateTag['group'], value: string): TemplateTag => ({ group, value });
const PRESENT = tag('stage', 'Present');
const FORM = tag('form', 'Trình bày');

// ---------- 12 dạng ----------

export const INFO_FORMS: InfoForm[] = [
  {
    id: 'dialogue',
    label: 'Hội thoại',
    hint: 'Lượt lời xen trái / phải, bấm nghe từng câu',
    tags: [FORM, tag('skill', 'Nghe'), tag('skill', 'Nói'), PRESENT],
    layout: 'text',
    fields: [
      titled('Conversation'),
      {
        id: 'lines',
        label: 'Lời thoại',
        kind: 'lines',
        sample:
          "Mai: Hello, Tom. How are you?\nTom: I'm fine, thank you. And you?\nMai: I'm fine, thanks. Let's go to school.\nTom: OK. Let's go!",
        hint: 'Mỗi dòng một lượt lời: Tên: câu nói. Tối đa 4 người nói.',
      },
      AUDIO,
    ],
    build: (b, v) => {
      head(b, v, 'Listen and read.', { audio: true });
      const box = content(b, 'Hội thoại', flex('column', 14));
      const who: string[] = [];
      lines(v.lines).forEach((ln, i) => {
        const [name0, said0] = split2(ln, ':');
        const [name, said] = said0 ? [name0, said0] : ['', name0];
        if (!who.includes(name)) who.push(name);
        const k = Math.max(0, who.indexOf(name)) % PAIRS.length;
        const right = k % 2 === 1;
        const [bg, fg] = PAIRS[k];
        const row = b.inner(box, 'block', `Lượt ${i + 1}`, {
          ...flex('row', 12, { align: 'start', justify: right ? 'end' : 'start' }),
          sizing: { ...HUG },
          ...stagger(i),
        });
        const s = Math.round(56 * b.u);
        const avatar = () =>
          b.inner(row, 'image', `Ảnh ${name || 'người nói'}`, {
            w: s,
            h: s,
            img: { ratio: '1:1', shape: 'circle', items: [{ text: esc(name.slice(0, 1)) }] },
            style: { fill: tok(PAIRS[(k + 3) % PAIRS.length][0]), bold: true },
            sizing: { w: 'fixed', h: 'fixed' },
          });
        if (!right) avatar();
        // Bong bóng: Block bo góc (app chưa có đối tượng bong bóng có đuôi).
        const bubble = b.inner(row, 'block', 'Bong bóng', {
          ...flex('row', 10, { padding: 10, align: 'center' }),
          style: { fill: tok(bg), radius: 18, borderW: 2, borderColor: tok('line') },
          sizing: { w: 'fill', h: 'hug', max: Math.round(1300 * b.u) },
        });
        if (name)
          text(b, bubble, 'Tên', `${esc(name)}:`, {
            style: { bold: true, color: tok(fg), fit: 'width' },
            sizing: { w: 'hug', h: 'hug' },
          });
        text(b, bubble, 'Câu nói', esc(said), { style: { color: tok(fg) }, ...say(said) });
        if (right) avatar();
      });
    },
  },
  {
    id: 'vocab',
    label: 'Bảng từ vựng',
    hint: 'Lưới ô: ảnh, từ, phiên âm, nghĩa; bấm nghe',
    tags: [FORM, tag('skill', 'Từ vựng'), PRESENT],
    layout: 'text',
    fields: [
      titled('Vocabulary'),
      {
        id: 'words',
        label: 'Các từ',
        kind: 'lines',
        sample:
          'cat /kæt/ = con mèo\ndog /dɒɡ/ = con chó\nbird /bɜːd/ = con chim\nfish /fɪʃ/ = con cá\nrabbit /ˈræbɪt/ = con thỏ\nhorse /hɔːs/ = con ngựa',
        hint: 'Mỗi dòng một từ: từ /phiên âm/ = nghĩa (phiên âm, nghĩa không bắt buộc). 4–8 từ là vừa.',
      },
    ],
    build: (b, v) => {
      head(b, v, 'Look, listen and repeat.');
      const words = lines(v.words).slice(0, 12);
      const cols = words.length <= 4 ? Math.max(1, words.length) : words.length <= 6 ? 3 : 4;
      const grid = content(b, 'Bảng từ', {
        clip: false,
        layout: {
          mode: 'grid',
          cols,
          rows: Math.ceil(words.length / cols),
          gap: 16,
          padding: 0,
        },
      });
      words.forEach((ln, i) => {
        const [left, meaning] = split2(ln, '=');
        const m = /^(.*?)\s*(\/[^/]+\/)?\s*$/.exec(left);
        const word = (m?.[1] ?? left).trim();
        const ipa = m?.[2] ?? '';
        const cell = b.inner(grid, 'block', `Ô ${word}`, {
          ...flex('column', 2, { padding: 8, align: 'stretch' }),
          style: { ...PANEL },
          sizing: { ...FILL },
          ...stagger(i),
        });
        picture(b, cell, 150);
        text(b, cell, 'Từ', esc(word), {
          style: { bold: true, align: 'center', color: tok('primary') },
          ...say(word),
        });
        if (ipa)
          text(b, cell, 'Phiên âm', esc(ipa), {
            style: { size: 'S', align: 'center', color: tok('muted') },
          });
        if (meaning)
          text(b, cell, 'Nghĩa', esc(meaning), {
            style: { size: 'S', italic: true, align: 'center' },
          });
      });
    },
  },
  {
    id: 'grammar',
    label: 'Bảng ngữ pháp',
    hint: 'Công thức Khẳng định / Phủ định / Nghi vấn + ví dụ, ô Lưu ý',
    tags: [FORM, tag('skill', 'Ngữ pháp'), PRESENT],
    layout: 'text',
    fields: [
      titled('Present simple'),
      {
        id: 'rows',
        label: 'Các hàng',
        kind: 'lines',
        sample:
          "Khẳng định: S + V(s/es) | She plays football.\nPhủ định: S + don't / doesn't + V | She doesn't play football.\nNghi vấn: Do / Does + S + V? | Does she play football?",
        hint: 'Mỗi dòng một hàng: Tên hàng: công thức | ví dụ. Các phần của công thức cách nhau dấu +.',
      },
      {
        id: 'note',
        label: 'Lưu ý',
        kind: 'lines',
        sample: "Dùng does / doesn't với he, she, it. Động từ thêm s / es ở câu khẳng định.",
      },
    ],
    build: (b, v) => {
      head(b, v, 'Look at the grammar box.');
      const box = content(b, 'Bảng ngữ pháp', flex('column', 8), HUG);
      lines(v.rows).forEach((ln, i) => {
        const [label, rest] = split2(ln, ':');
        const [formula, example] = split2(rest || label, '|');
        const row = b.inner(box, 'block', label || `Hàng ${i + 1}`, {
          ...flex('row', 16, { padding: 8, align: 'center' }),
          style: { ...PANEL },
          sizing: { ...HUG },
          ...stagger(i),
        });
        if (rest)
          text(b, row, 'Tên hàng', esc(label), {
            w: Math.round(300 * b.u),
            style: { size: 'S', bold: true, color: tok('primary') },
            sizing: { w: 'fixed', h: 'hug' },
          });
        const parts = formula.split('+').map((p, j) => colored(esc(p.trim()), MARKS[j % 3]));
        const col = b.inner(row, 'block', 'Công thức và ví dụ', {
          ...flex('column', 4),
          sizing: { ...HUG },
        });
        text(b, col, 'Công thức', `<b>${parts.join(' + ')}</b>`, { style: { size: 'S' } });
        if (example)
          text(b, col, 'Ví dụ', esc(example), {
            style: { size: 'S', italic: true },
            ...say(example),
          });
      });
      if (v.note.trim()) {
        const note = b.add('text', 'Lưu ý', 'extra', {
          text: `<b>${colored('Lưu ý:', 'accent')}</b> ${esc(v.note.trim())}`,
          style: { ...PANEL, borderW: 3, borderColor: tok('accent') },
          sizing: { ...HUG },
        });
        b.slot('Lưu ý', note, 'text');
      }
    },
  },
  {
    id: 'mindmap',
    label: 'Sơ đồ tư duy',
    hint: 'Chủ đề ở giữa, các nhánh xung quanh',
    tags: [FORM, tag('skill', 'Từ vựng'), tag('stage', 'Warm up'), PRESENT],
    layout: 'text',
    fields: [
      titled('Mind map'),
      { id: 'center', label: 'Chủ đề', kind: 'text', sample: 'Animals' },
      {
        id: 'items',
        label: 'Các nhánh',
        kind: 'lines',
        sample: 'dog\ncat\nbird\nfish\nrabbit',
        hint: 'Mỗi dòng một nhánh, 4–6 nhánh là vừa.',
      },
    ],
    build: (b, v) => {
      head(b, v, 'Look and say.');
      const card = makeCard('diagram-spider') as unknown as Record<string, unknown>;
      card.diagram = {
        kind: 'spider',
        nodes: { center: v.center.trim() || 'Topic', items: lines(v.items).slice(0, 8) },
      };
      card.text = { ...(card.text as object), title: v.center.trim() || 'Topic' };
      card.scale = 2.4;
      b.add('contentCard', 'Sơ đồ tư duy', 'content', { card, fx: { enter: 'zoom' } });
    },
  },
  {
    id: 'timeline',
    label: 'Dòng thời gian',
    hint: 'Các mốc: thời điểm, ảnh, một câu; hiện dần',
    tags: [FORM, tag('skill', 'Đọc'), PRESENT],
    layout: 'text',
    fields: [
      titled("Lan's story"),
      {
        id: 'items',
        label: 'Các mốc',
        kind: 'lines',
        sample:
          '2014 = Lan was born in Hue.\n2020 = She started primary school.\n2022 = Her family moved to Ha Noi.\n2025 = She won an English contest.',
        hint: 'Mỗi dòng một mốc: thời điểm = câu. 3–6 mốc là vừa.',
      },
    ],
    build: (b, v) => {
      head(b, v, 'Read and look.');
      const row = content(b, 'Dòng thời gian', flex('row', 16));
      lines(v.items)
        .slice(0, 8)
        .forEach((ln, i) => {
          const [when, what] = split2(ln, '=');
          const cell = b.inner(row, 'block', `Mốc ${when}`, {
            ...flex('column', 6, { padding: 8 }),
            style: { ...PANEL, borderW: 3, borderColor: tok(MARKS[i % MARKS.length]) },
            sizing: { ...FILL },
            ...stagger(i),
          });
          text(b, cell, 'Thời điểm', `<span data-tag="box">${esc(when)}</span>`, {
            style: { size: 'L', bold: true, align: 'center', color: tok(MARKS[i % MARKS.length]) },
          });
          picture(b, cell, 150);
          text(b, cell, 'Câu', esc(what), { style: { size: 'S' }, ...say(what) });
        });
    },
  },
  {
    id: 'steps',
    label: 'Các bước',
    hint: 'Bước có số, ảnh, chữ; First / Then / Finally tô nổi',
    tags: [FORM, tag('skill', 'Đọc'), PRESENT],
    layout: 'text',
    fields: [
      titled('How to make a sandwich'),
      {
        id: 'items',
        label: 'Các bước',
        kind: 'lines',
        sample:
          'Wash your hands.\nPut some cheese on the bread.\nAdd some tomato.\nEat your sandwich!',
        hint: 'Mỗi dòng một bước. Dòng chưa có từ nối thì app thêm First / Then / Next / Finally.',
      },
    ],
    build: (b, v) => {
      head(b, v, 'Read and follow the steps.');
      const row = content(b, 'Các bước', flex('row', 16));
      const all = lines(v.items).slice(0, 8);
      const LINK = /^(first|then|next|after that|finally|last)\b,?\s*/i;
      all.forEach((ln, i) => {
        const auto = i === 0 ? 'First' : i === all.length - 1 ? 'Finally' : i % 2 ? 'Then' : 'Next';
        const m = LINK.exec(ln);
        const link = m ? m[0].trim().replace(/,$/, '') : auto;
        const rest = m ? ln.slice(m[0].length) : ln.charAt(0).toLowerCase() + ln.slice(1);
        const cell = b.inner(row, 'block', `Bước ${i + 1}`, {
          ...flex('column', 6, { padding: 8 }),
          style: { ...PANEL },
          sizing: { ...FILL },
          ...stagger(i),
        });
        text(b, cell, 'Số bước', `<span data-tag="box">${i + 1}</span>`, {
          style: { size: 'L', bold: true, align: 'center' },
        });
        picture(b, cell, 150);
        text(b, cell, 'Chữ', `<b>${colored(esc(link), 'primary')}</b>, ${esc(rest)}`, {
          style: { size: 'S' },
          ...say(`${link}, ${rest}`),
        });
      });
    },
  },
  {
    id: 'glossed-reading',
    label: 'Bài đọc có chú giải',
    hint: 'Bài đọc, từ khó gạch chân, bấm xem nghĩa',
    tags: [FORM, tag('skill', 'Đọc'), PRESENT],
    layout: 'read',
    fields: [
      titled("Nam's village"),
      {
        id: 'text',
        label: 'Bài đọc',
        kind: 'lines',
        sample:
          'Nam lives in a small [village = làng] near the sea. Every morning, he helps his father [catch = bắt] fish. In the afternoon, he goes to school by bike. Nam loves his [peaceful = yên bình] village.',
        hint: 'Từ khó viết trong ngoặc vuông: [từ = nghĩa]. Mỗi đoạn một dòng.',
      },
      AUDIO,
    ],
    build: (b, v) => {
      head(b, v, 'Read and listen. Look at the underlined words.', { audio: true });
      const gloss: string[] = [];
      const html = esc(v.text.trim()).replace(
        /\[([^\]=]+)=([^\]]*)\]/g,
        (_, w: string, m: string) => {
          gloss.push(`<b>${w.trim()}</b>: ${m.trim()}`);
          return `<u><b>${w.trim()}</b></u>`;
        },
      );
      b.add('text', 'Bài đọc', 'passage', {
        text: html,
        style: { ...PANEL },
        sizing: { ...HUG },
      });
      if (gloss.length) {
        const s = Math.round(72 * b.u);
        b.add('icon', 'Từ khó', 'extra', {
          w: s,
          h: s,
          config: {
            icon: 'note',
            shape: 'circle',
            note: { title: 'Từ khó', body: gloss.join('\n'), view: 'popup' },
          },
          sizing: { w: 'fixed', h: 'fixed' },
        });
      }
    },
  },
  {
    id: 'fact-file',
    label: 'Hồ sơ nhân vật',
    hint: 'Ảnh lớn + các dòng Name, Age, From, Likes…',
    tags: [FORM, tag('skill', 'Đọc'), PRESENT],
    layout: 'left',
    fields: [
      titled('Fact file'),
      IMAGE,
      {
        id: 'rows',
        label: 'Các dòng',
        kind: 'lines',
        sample: 'Name: Lan\nAge: 11\nFrom: Da Nang\nLikes: badminton, English\nDislikes: spiders',
        hint: 'Mỗi dòng: Nhãn: nội dung.',
      },
    ],
    build: (b, v) => {
      head(b, v, 'Read the fact file.');
      const box = content(b, 'Hồ sơ', {
        ...flex('column', 10, { padding: 16 }),
        style: { ...PANEL },
      });
      lines(v.rows).forEach((ln, i) => {
        const [label, value] = split2(ln, ':');
        const row = b.inner(box, 'block', label, {
          ...flex('row', 12, { align: 'center' }),
          sizing: { ...HUG },
          ...stagger(i),
        });
        text(b, row, 'Nhãn', `${esc(label)}:`, {
          w: Math.round(260 * b.u),
          style: { bold: true, color: tok('primary') },
          sizing: { w: 'fixed', h: 'hug' },
        });
        text(b, row, 'Nội dung', esc(value), say(`${label}: ${value}`));
      });
    },
  },
  {
    id: 'compare',
    label: 'So sánh hai bên',
    hint: 'Hai cột có ảnh đầu cột, các dòng đối chiếu',
    tags: [FORM, tag('skill', 'Ngữ pháp'), PRESENT],
    layout: 'text',
    fields: [
      titled('Elephants and mice'),
      {
        id: 'a',
        label: 'Cột 1',
        kind: 'lines',
        sample: 'Elephant\nbig\nheavy\nslow',
        hint: 'Dòng đầu là tên cột, mỗi dòng sau một ý.',
      },
      { id: 'b', label: 'Cột 2', kind: 'lines', sample: 'Mouse\nsmall\nlight\nfast' },
    ],
    build: (b, v) => {
      head(b, v, 'Look and compare.');
      const card = makeCard('compare-img') as unknown as Record<string, unknown>;
      const col = (s: string) => {
        const [t = '', ...items] = lines(s);
        return { title: t, img: null, items };
      };
      card.compare = { ...(card.compare as object), cols: [col(v.a), col(v.b)], showImg: true };
      card.text = { ...(card.text as object), title: v.title || 'So sánh' };
      card.scale = 2.4;
      const o = b.add('contentCard', 'So sánh', 'content', { card });
      for (const i of [0, 1]) {
        b.slot(`Cột ${i + 1} · tiêu đề`, o, `card.compare.cols.${i}.title`);
        b.slot(`Cột ${i + 1} · các ý`, o, `card.compare.cols.${i}.items`, 'answers');
      }
    },
  },
  {
    id: 'model-text',
    label: 'Bài mẫu có đánh dấu',
    hint: 'Đoạn văn mẫu chia Mở – Thân – Kết bằng màu, từ nối tô nổi',
    tags: [FORM, tag('skill', 'Viết'), PRESENT],
    layout: 'text',
    fields: [
      titled('Model paragraph'),
      {
        id: 'open',
        label: 'Mở bài',
        kind: 'lines',
        sample: 'My best friend is Nam.',
      },
      {
        id: 'body',
        label: 'Thân bài',
        kind: 'lines',
        sample:
          'First, he is very kind. He always helps me with my homework. Also, he is funny because he tells great jokes.',
      },
      {
        id: 'end',
        label: 'Kết bài',
        kind: 'lines',
        sample: 'Finally, I am happy to have a friend like Nam.',
      },
      {
        id: 'links',
        label: 'Từ nối',
        kind: 'text',
        sample: 'First, Also, because, Finally',
        hint: 'Các từ nối cần tô nổi, cách nhau dấu phẩy.',
      },
    ],
    build: (b, v) => {
      head(b, v, 'Read the model paragraph. Look at the colours.');
      const links = v.links
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
        .sort((x, y) => y.length - x.length);
      const mark = (s: string) => {
        let html = esc(s.trim());
        for (const w of links) {
          const re = new RegExp(`(^|[^\\p{L}])(${reEsc(esc(w))})(?![\\p{L}])`, 'gu');
          html = html.replace(re, '$1<b><u>$2</u></b>');
        }
        return html;
      };
      const box = content(b, 'Bài mẫu', flex('column', 12), HUG);
      (
        [
          ['Mở bài', v.open, 'primary'],
          ['Thân bài', v.body, 'secondary'],
          ['Kết bài', v.end, 'accent'],
        ] as const
      ).forEach(([label, body, color], i) => {
        if (!body.trim()) return;
        const row = b.inner(box, 'block', label, {
          ...flex('row', 14, { align: 'start' }),
          sizing: { ...HUG },
          ...stagger(i),
        });
        text(b, row, 'Ghi chú', `<b>${esc(label)}</b>`, {
          w: Math.round(220 * b.u),
          style: { size: 'S', color: tok(color) },
          sizing: { w: 'fixed', h: 'hug' },
        });
        text(b, row, 'Đoạn', mark(body), {
          style: { ...PANEL, borderW: 4, borderColor: tok(color) },
        });
      });
    },
  },
  {
    id: 'sounds',
    label: 'Phát âm',
    hint: 'Hai cột âm, mỗi cột vài từ, bấm nghe; chữ mang âm tô màu',
    tags: [FORM, tag('skill', 'Phát âm'), PRESENT],
    layout: 'text',
    fields: [
      titled('Sounds /ɪ/ and /iː/'),
      {
        id: 'a',
        label: 'Cột 1',
        kind: 'lines',
        sample: '/ɪ/\nsh[i]p\ns[i]t\nb[i]n\nl[i]ve',
        hint: 'Dòng đầu là âm, mỗi dòng sau một từ; chữ mang âm viết trong ngoặc vuông: sh[i]p.',
      },
      { id: 'b', label: 'Cột 2', kind: 'lines', sample: '/iː/\nsh[ee]p\ns[ea]t\nb[ea]n\nl[ea]ve' },
    ],
    build: (b, v) => {
      head(b, v, 'Listen and repeat.');
      const row = content(b, 'Hai cột âm', flex('row', 20));
      [v.a, v.b].forEach((s, c) => {
        const [sound = '', ...words] = lines(s);
        const color = MARKS[c];
        const col = b.inner(row, 'block', `Âm ${sound}`, {
          ...flex('column', 4, { padding: 10 }),
          style: { ...PANEL, borderW: 3, borderColor: tok(color) },
          sizing: { ...FILL },
          ...stagger(c),
        });
        text(b, col, 'Âm', esc(sound), {
          style: { size: 'L', bold: true, align: 'center', color: tok(color) },
        });
        for (const w of words) {
          const plain = w.replace(/[[\]]/g, '');
          const html = esc(w).replace(
            /\[([^\]]+)\]/g,
            (_, x: string) => `<b>${colored(x, color)}</b>`,
          );
          text(b, col, plain, html, { style: { align: 'center' }, ...say(plain) });
        }
      });
    },
  },
  {
    id: 'song',
    label: 'Bài hát / Chant',
    hint: 'Lời chia dòng, ảnh minh họa, âm chạy chữ theo Script',
    tags: [FORM, tag('skill', 'Nghe'), tag('stage', 'Warm up'), PRESENT],
    layout: 'left',
    fields: [
      titled('Hello song'),
      IMAGE,
      {
        id: 'lyrics',
        label: 'Lời',
        kind: 'lines',
        sample:
          'Hello, hello, how are you?\nI am fine, and how are you?\nHello, hello, nice to meet you.\nNice to meet you, too!',
        hint: 'Mỗi dòng một câu hát.',
      },
      AUDIO,
    ],
    build: (b, v) => {
      head(b, v, 'Listen and sing.', { audio: true });
      const t = b.add('text', 'Lời', 'content', {
        text: lines(v.lyrics).map(esc).join('\n'),
        style: { ...PANEL, align: 'center' },
        sizing: { ...HUG },
      });
      b.slot('Lời', t, 'text');
    },
  },
];

export const INFO = 'info:';
export const infoForm = (id: string) => INFO_FORMS.find((f) => f.id === id) ?? null;
/** Giá trị mẫu của mọi ô. */
export const infoSamples = (f: InfoForm): InfoValues =>
  Object.fromEntries(f.fields.map((x) => [x.id, x.sample]));

/** Kết quả dựng một dạng trình bày: cây đối tượng, khối / bố cục của Task, ô thay (Panel "Nội dung mẫu"). */
export interface BuiltInfo {
  objects: Obj[];
  task: Partial<TaskData>;
  slots: TemplateSlot[];
}
export function buildInfo(
  id: string,
  lesson: Layer,
  frame: Course['frame'],
  name: string,
  values?: InfoValues,
): BuiltInfo | null {
  const f = infoForm(id);
  if (!f) return null;
  const v = { ...infoSamples(f), ...(values ?? {}) };
  const b = new FormBuilder(lesson, frame, name);
  f.build(b, v);
  initBlocks(b.task, b.roles, f.layout);
  const t = b.task.task ?? {};
  return { objects: b.task.objects, task: { blocks: t.blocks, layout: t.layout }, slots: b.slots };
}
