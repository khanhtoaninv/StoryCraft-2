// Mục của Thư viện mẫu chung (mốc 10 đợt 3; `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 10 đợt 3, T3, T6, T14).
// Lớp bọc: 4 danh sách mẫu cũ trong mã (Task, Block, Content Card, Quiz Card) thành mẫu chỉ đọc "Mẫu có sẵn",
// chèn bằng đúng hàm hiện dùng; cùng với "Mẫu của tôi" (course + trên máy).
import { lessonOf } from '../core/courseOps';
import { contentText, matchesQuery } from '../core/templateTags';
import type { Template, TemplateTag } from '../core/types';
import { CARD_FORMS, CARD_PRESETS, makeCard } from '../lecture/card/model';
import { makeQuiz, QUIZ_FORMS, QUIZ_PRESETS } from '../lecture/card/quizModel';
import {
  allTemplates,
  BLOCK_TEMPLATES,
  insertBlockTemplate,
  insertCard,
  insertQuiz,
  insertTemplate,
  type BlockTemplate,
} from './commands';
import { store } from './ctx';
import { BUILTIN_TEMPLATES, insertBuiltin } from './builtinTemplates';
import { INFO, INFO_FORMS } from './infoForms';
import { TASK_FORMS } from './taskForms';
import { addTaskFromTemplate, TASK_TEMPLATES } from './taskOps';
import { BUILTIN_LESSONS, builtinLessonTemplate, insertLessonTemplate } from './transferOps';

export type LibKind =
  'all' | 'slide' | 'lesson' | 'task' | 'contentCard' | 'quizCard' | 'object' | 'block';
export const LIB_KINDS: { id: LibKind; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'slide', label: 'Slide' },
  { id: 'lesson', label: 'Bài học' },
  { id: 'task', label: 'Task' },
  { id: 'contentCard', label: 'Content Card' },
  { id: 'quizCard', label: 'Quiz Card' },
  { id: 'object', label: 'Đối tượng' },
  { id: 'block', label: 'Block' },
];

export interface LibItem {
  /**
   * `card:<preset>` | `quiz:<preset>` | `block:<id>` | `sys:<task>` | `form:<dạng phổ thông>` |
   * `info:<dạng trình bày>` |
   * `bt:<mẫu có sẵn mới>` | `lt:<mẫu bài học có sẵn>` | `tpl:<template>`.
   */
  key: string;
  kind: Exclude<LibKind, 'all'>;
  name: string;
  mine: boolean;
  /** Dạng card / quiz (thẻ con của loại Content Card / Quiz Card). */
  form?: string;
  tags: TemplateTag[];
  /** Nội dung để tìm. */
  text: string;
  /** Giá trị kéo thả vào màn thao tác; vắng = không kéo được (Task). */
  drag?: string;
  template?: Template;
  preset?: { id: string; size: [number, number] };
  hint?: string;
  /**
   * Gom mẫu (mốc 10 đợt 8): mẫu chỉ khác cách hiện so với mẫu đại diện thì ẩn khỏi Thư viện; chỉ hiện khi gõ
   * đúng tên nó vào ô tìm. Chuỗi là lời chỉ đường tới mẫu đại diện.
   */
  hidden?: string;
}

const PANEL = (rep: string) => `Đã gom vào mẫu "${rep}": chèn mẫu đó rồi đổi kiểu ở Panel (ô Mẫu).`;
/**
 * Mẫu có sẵn bị gom (kế hoạch kiểm tay mốc 10, mục "Đề xuất: gom mẫu trùng", bảng A): khóa → lời chỉ đường.
 * Định nghĩa mẫu vẫn giữ nên course cũ không đổi, Panel vẫn chọn lại được kiểu đó.
 */
export const HIDDEN_ITEMS: Record<string, string> = {
  'sys:reading': 'Dùng các dạng phổ thông 3–6 (có khối Bài đọc).',
  'sys:listening': 'Dùng dạng phổ thông 17 hoặc 18.',
  'sys:tf': 'Dùng dạng phổ thông 3.',
  'sys:cloze': 'Dùng dạng phổ thông 7.',
  'sys:match': 'Dùng dạng phổ thông 10.',
  'sys:score': 'Chèn Quiz Card rồi bật phần "Điểm và lượt thử" ở Panel.',
  'sys:picture': 'Dùng dạng phổ thông 1 (có khối ảnh, đổi bố cục được).',
  ...Object.fromEntries(
    [
      'choice-tiles',
      'choice-picture',
      'choice-listen',
      'choice-many',
      'choice-hint',
      'choice-multi',
      'choice-all',
    ].map((id) => [`quiz:${id}`, PANEL('Trắc nghiệm A B C D')]),
  ),
  ...Object.fromEntries(
    ['match-topbottom', 'match-link', 'match-label'].map((id) => [
      `quiz:${id}`,
      PANEL('Ghép cặp hai cột'),
    ]),
  ),
  ...Object.fromEntries(
    ['fill-cloze', 'fill-line-inline', 'fill-line-below'].map((id) => [
      `quiz:${id}`,
      PANEL('Gõ đáp án'),
    ]),
  ),
  'quiz:tf-big': PANEL('Danh sách T / F'),
  'card:media-horizontal': PANEL('Ảnh trên'),
  'card:media-cover': PANEL('Ảnh trên'),
  'card:compare-plain': PANEL('Hai cột'),
  'card:compare-img': PANEL('Hai cột'),
  ...Object.fromEntries(
    ['flash-vertical', 'flash-fade', 'flash-text-img', 'flash-img-video'].map((id) => [
      `card:${id}`,
      PANEL('Chữ hai mặt'),
    ]),
  ),
};

const form = (value: string): TemplateTag => ({ group: 'form', value });
const skill = (value: string): TemplateTag => ({ group: 'skill', value });
const stage = (value: string): TemplateTag => ({ group: 'stage', value });
const PRACTICE = stage('Practice');
/** Thẻ cố định của mẫu có sẵn (T14): dạng bài theo dạng Quiz Card; Task theo kỹ năng và dạng bài. */
const QUIZ_FORM_TAG: Record<string, string> = {
  choice: 'Trắc nghiệm',
  match: 'Nối cặp',
  fill: 'Điền chỗ trống',
  tf: 'Đúng / Sai',
  underline: 'Gạch chân',
};
const TASK_TAGS: Record<string, TemplateTag[]> = {
  free: [],
  reading: [skill('Đọc'), form('Trắc nghiệm'), PRACTICE],
  listening: [skill('Nghe'), form('Trắc nghiệm'), PRACTICE],
  tf: [form('Đúng / Sai'), PRACTICE],
  cloze: [form('Điền chỗ trống'), PRACTICE],
  match: [form('Nối cặp'), PRACTICE],
  score: [form('Trắc nghiệm'), stage('Wrap up')],
  picture: [form('Trắc nghiệm'), PRACTICE],
};

let builtinCache: LibItem[] | null = null;
/**
 * Mẫu có sẵn trong mã, bọc thành mẫu chỉ đọc: 57 mẫu cũ, mẫu Task "Ảnh + câu hỏi" (mốc 10 đợt 6), 20 dạng Task
 * phổ thông và 8 mẫu slide / đối tượng / FreeQuiz (đợt 7), 12 dạng trình bày (đợt 8), 1 mẫu bài học (đợt 11). 29
 * mẫu bị gom (`HIDDEN_ITEMS`) không hiện, trừ khi tìm đúng tên: Thư viện hiện 70 mẫu có sẵn.
 */
function builtinItems(): LibItem[] {
  if (builtinCache) return builtinCache;
  const cardForm = new Map(CARD_FORMS.map((f) => [f.id, f.label]));
  const quizForm = new Map(QUIZ_FORMS.map((f) => [f.id, f.label]));
  builtinCache = [
    // Mốc 10 đợt 11: mẫu Layer Bài học có sẵn (khóa `lt:<id>`).
    ...BUILTIN_LESSONS.map<LibItem>((t) => ({
      key: `lt:${t.id}`,
      kind: 'lesson',
      name: t.name,
      mine: false,
      tags: [skill('Đọc')],
      text: t.hint,
      hint: t.hint,
    })),
    ...TASK_TEMPLATES.map<LibItem>((t) => ({
      key: `sys:${t.id}`,
      kind: 'task',
      name: t.label,
      mine: false,
      tags: TASK_TAGS[t.id] ?? [],
      text: t.hint,
      hint: t.hint,
    })),
    // Mốc 10 đợt 8: 12 dạng trình bày thông tin (đặt trước 20 dạng phổ thông).
    ...INFO_FORMS.map<LibItem>((f) => ({
      key: INFO + f.id,
      kind: 'task',
      name: f.label,
      mine: false,
      tags: f.tags,
      text: `${f.hint} ${f.fields.map((x) => x.sample).join(' ')}`,
      hint: `Dạng trình bày. ${f.hint}`,
    })),
    ...TASK_FORMS.map<LibItem>((f) => ({
      key: `form:${f.id}`,
      kind: 'task',
      name: f.label,
      mine: false,
      tags: f.tags,
      text: `${f.hint} ${f.signature.text}`,
      hint: `${f.n}. ${f.hint}`,
    })),
    ...BUILTIN_TEMPLATES.map<LibItem>((t) => ({
      key: `bt:${t.id}`,
      kind: t.kind,
      name: t.name,
      mine: false,
      tags: t.tags,
      text: t.hint,
      hint: t.hint,
      drag: t.kind === 'object' ? `builtin:${t.id}` : undefined,
    })),
    ...CARD_PRESETS.map<LibItem>((p) => ({
      key: `card:${p.id}`,
      kind: 'contentCard',
      name: p.name,
      mine: false,
      form: p.form,
      // Đợt 7: Content Card mang thẻ hành trình Present (giới thiệu kiến thức).
      tags: [stage('Present')],
      text: `${cardForm.get(p.form) ?? ''} ${contentText(makeCard(p.id).text)}`,
      drag: `card:${p.id}`,
      preset: { id: p.id, size: p.size },
    })),
    ...QUIZ_PRESETS.map<LibItem>((p) => ({
      key: `quiz:${p.id}`,
      kind: 'quizCard',
      name: p.name,
      mine: false,
      form: p.form,
      tags: [
        ...(QUIZ_FORM_TAG[p.form] ? [form(QUIZ_FORM_TAG[p.form])] : []),
        ...(p.id === 'choice-listen' ? [skill('Nghe')] : []),
        PRACTICE,
      ],
      text: `${quizForm.get(p.form) ?? ''} ${contentText(makeQuiz(p.id).questions)}`,
      drag: `quiz:${p.id}`,
      preset: { id: p.id, size: p.size },
    })),
    ...BLOCK_TEMPLATES.map<LibItem>((t) => ({
      key: `block:${t.id}`,
      kind: 'block',
      name: t.label,
      mine: false,
      tags: [],
      text: '',
      drag: `block:${t.id}`,
    })),
  ];
  for (const it of builtinCache) if (HIDDEN_ITEMS[it.key]) it.hidden = HIDDEN_ITEMS[it.key];
  return builtinCache;
}

/** Mẫu bị gom chỉ hiện khi ô tìm gõ đúng tên nó (bỏ dấu, không phân biệt hoa thường). */
export function shownWhenHidden(item: LibItem, query: string): boolean {
  if (!item.hidden) return true;
  const q = query.trim();
  return q !== '' && matchesQuery(q, { name: item.name });
}

/** Mẫu của tôi (course + trên máy) thành mục thư viện. */
function mineItems(): LibItem[] {
  return allTemplates().map((t) => ({
    key: `tpl:${t.id}`,
    kind: t.kind,
    name: t.name,
    mine: true,
    tags: t.tags ?? [],
    text: contentText([t.objects, t.slide, t.lesson]),
    drag: ['task', 'slide', 'lesson'].includes(t.kind) ? undefined : `template:${t.id}`,
    template: t,
  }));
}

export const libraryItems = (): LibItem[] => [...builtinItems(), ...mineItems()];

/** Layer Bài học để thêm Task: bài học đang mở, hoặc bài học của Task đang mở; không có thì null. */
export function currentLessonId(): string | null {
  return lessonOf(store.slide, store.layer)?.id ?? null;
}

/** Chèn một mục (bấm, Enter): đúng hàm chèn hiện dùng cho từng loại. */
export function insertItem(item: LibItem, at?: { x: number; y: number }) {
  const [prefix, id] = [
    item.key.slice(0, item.key.indexOf(':')),
    item.key.slice(item.key.indexOf(':') + 1),
  ];
  if (item.kind === 'lesson') {
    const tpl =
      prefix === 'lt' ? builtinLessonTemplate(id) : allTemplates('lesson').find((t) => t.id === id);
    if (tpl) void insertLessonTemplate(tpl);
    return;
  }
  if (item.kind === 'task') {
    const lesson = currentLessonId();
    if (lesson) void addTaskFromTemplate(lesson, item.key);
    return;
  }
  if (prefix === 'card') insertCard(id, at);
  else if (prefix === 'quiz') insertQuiz(id, at);
  else if (prefix === 'block') insertBlockTemplate(id as BlockTemplate, at);
  else if (prefix === 'tpl') void insertTemplate(id, at);
  else if (prefix === 'bt') void insertBuiltin(id, at);
}
