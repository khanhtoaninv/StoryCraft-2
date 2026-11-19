// Mục của Thư viện mẫu chung (mốc 10 đợt 3; `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 10 đợt 3, T3, T6, T14).
// Lớp bọc: 4 danh sách mẫu cũ trong mã (Task, Block, Content Card, Quiz Card) thành mẫu chỉ đọc "Mẫu có sẵn",
// chèn bằng đúng hàm hiện dùng; cùng với "Mẫu của tôi" (course + trên máy).
import { lessonOf } from '../core/courseOps';
import { contentText } from '../core/templateTags';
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
import { addTaskFromTemplate, TASK_TEMPLATES } from './taskOps';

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
  /** `card:<preset>` | `quiz:<preset>` | `block:<id>` | `sys:<task>` | `tpl:<template>`. */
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
}

const form = (value: string): TemplateTag => ({ group: 'form', value });
const skill = (value: string): TemplateTag => ({ group: 'skill', value });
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
  reading: [skill('Đọc'), form('Trắc nghiệm')],
  listening: [skill('Nghe'), form('Trắc nghiệm')],
  tf: [form('Đúng / Sai')],
  cloze: [form('Điền chỗ trống')],
  match: [form('Nối cặp')],
  score: [form('Trắc nghiệm')],
  picture: [form('Trắc nghiệm')],
};

let builtinCache: LibItem[] | null = null;
/** Mẫu có sẵn trong mã (57 mẫu cũ và mẫu Task "Ảnh + câu hỏi" của mốc 10 đợt 6), bọc thành mẫu chỉ đọc. */
function builtinItems(): LibItem[] {
  if (builtinCache) return builtinCache;
  const cardForm = new Map(CARD_FORMS.map((f) => [f.id, f.label]));
  const quizForm = new Map(QUIZ_FORMS.map((f) => [f.id, f.label]));
  builtinCache = [
    ...TASK_TEMPLATES.map<LibItem>((t) => ({
      key: `sys:${t.id}`,
      kind: 'task',
      name: t.label,
      mine: false,
      tags: TASK_TAGS[t.id] ?? [],
      text: t.hint,
      hint: t.hint,
    })),
    ...CARD_PRESETS.map<LibItem>((p) => ({
      key: `card:${p.id}`,
      kind: 'contentCard',
      name: p.name,
      mine: false,
      form: p.form,
      tags: [],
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
      tags: QUIZ_FORM_TAG[p.form] ? [form(QUIZ_FORM_TAG[p.form])] : [],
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
  return builtinCache;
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
  if (item.kind === 'task') {
    const lesson = currentLessonId();
    if (lesson) void addTaskFromTemplate(lesson, item.key);
    return;
  }
  if (prefix === 'card') insertCard(id, at);
  else if (prefix === 'quiz') insertQuiz(id, at);
  else if (prefix === 'block') insertBlockTemplate(id as BlockTemplate, at);
  else if (prefix === 'tpl') void insertTemplate(id, at);
}
