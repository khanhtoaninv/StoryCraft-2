import { revealSection } from '../ui/fields';
// Lệnh soạn Layer Bài học và Task (SPEC §6.5–6.8). Mọi thay đổi dữ liệu gọi store.edit (§1.4).
import {
  childrenOf,
  deleteImpact,
  findLayer,
  findObj,
  lessonOf,
  lessonRootBox,
  syncTaskRoots,
  makeObject,
  newLayer,
  newTask,
  ownedLayersOf,
  removeLayerTree,
  rootBlockOf,
  rootsOnly,
  tasksOf,
  withDescendants,
} from '../core/courseOps';
import { isQuestionPart } from '../core/cardParts';
import { newId } from '../core/ids';
import { draftLayer, draftSlide } from '../core/store';
import {
  applyRootLayout,
  lastPaneOf,
  rootLayoutChangesTree,
  rootPreset,
  rootPresetOf,
  swapRootPanes,
  taskObjectCount,
  type RootPreset,
} from '../core/taskLayout';
import {
  initBlocks,
  setImgSize,
  setTaskLayout,
  toggleCaption,
  type ImgSize,
} from '../core/taskBlocks';
import type {
  Asset,
  Box,
  Course,
  Layer,
  LessonData,
  LessonShell,
  Obj,
  Slide,
  TaskData,
  Template,
  TemplateTag,
} from '../core/types';
import { writeSlot } from '../core/templateSlots';
import {
  MAX_SHARED,
  roleLabel,
  SHARED_ROLES,
  sharedTasksOf,
  withEvidence,
  withKeywords,
  withRole,
  type SharedMode,
} from '../core/sharedTask';
import { makeCard } from '../lecture/card/model';
import { isExam, type QuizData } from '../lecture/card/quiz';
import { makeQuiz } from '../lecture/card/quizModel';
import type { MenuItem } from '../ui/fields';
import { confirmDialog, toast, type DialogField } from '../ui/overlay';
import { allTemplates, filledCopies, templateCopies } from './commands';
import { buildInfo, INFO, INFO_FORMS, infoForm, infoSamples } from './infoForms';
import { askSaveTemplate, fileAsset, fillTemplate } from './slotFill';
import { buildForm, TASK_FORMS, taskForm } from './taskForms';
import { saveMyTemplate } from './templateLib';
import { store } from './ctx';
import { typeOf } from '../core/typeScale';
import { normalizeLayer } from './normalizeLogic';
import { infoEditStore } from './infoEdit';

const slideId = () => store.getState().slideId;
const editSlide = (label: string, fn: (sl: Slide, d: Course) => void, merge?: string) => {
  const id = slideId();
  return store.edit(label, (d) => fn(draftSlide(d, id), d), { merge });
};

// ---------- Mẫu Task (SPEC §6.6) ----------

export type TaskTemplateId =
  'free' | 'reading' | 'listening' | 'tf' | 'cloze' | 'match' | 'score' | 'picture';
/** Mẫu hệ thống: chỉ ghép từ đối tượng và card đã có. */
export const TASK_TEMPLATES: { id: TaskTemplateId; label: string; hint: string }[] = [
  { id: 'free', label: 'Tự do', hint: 'Text tiêu đề' },
  { id: 'reading', label: 'Reading', hint: 'Content Card + Quiz Card dạng Chọn' },
  { id: 'listening', label: 'Listening', hint: 'Audio + Quiz Card dạng Chọn' },
  { id: 'tf', label: 'True / False', hint: 'Quiz Card dạng Đúng / Sai' },
  { id: 'cloze', label: 'Điền chỗ trống', hint: 'Quiz Card dạng Điền' },
  { id: 'match', label: 'Nối cặp', hint: 'Quiz Card dạng Ghép' },
  { id: 'score', label: 'Quiz tính điểm', hint: 'Quiz Card bật Điểm và lượt thử (Task Quiz)' },
  {
    id: 'picture',
    label: 'Ảnh + câu hỏi',
    hint: 'Hình, đề, Quiz Card dạng Chọn; đổi bố cục được (Ảnh trên / trái / phải)',
  },
];

const SYS = 'sys:';
const MINE = 'tpl:';
/** Dạng Task phổ thông (mốc 10 đợt 7): khóa `form:<id>`. */
export const FORM = 'form:';
/**
 * Các mục của menu "+ Task": mẫu hệ thống, 12 dạng trình bày (mốc 10 đợt 8), 20 dạng phổ thông, rồi "Mẫu của
 * tôi" (khóa `sys:<id>` / `info:<id>` / `form:<id>` / `tpl:<id>`).
 */
export function taskTemplateItems(): MenuItem[] {
  return [
    ...TASK_TEMPLATES.map((t) => ({
      id: SYS + t.id,
      label: t.label,
      hint: t.hint,
      group: 'Mẫu hệ thống',
    })),
    ...INFO_FORMS.map((f) => ({
      id: INFO + f.id,
      label: f.label,
      hint: f.hint,
      group: 'Dạng trình bày',
    })),
    ...TASK_FORMS.map((f) => ({
      id: FORM + f.id,
      label: `${f.n}. ${f.label}`,
      hint: f.hint,
      group: 'Dạng phổ thông',
    })),
    ...allTemplates('task').map((t) => ({ id: MINE + t.id, label: t.name, group: 'Mẫu của tôi' })),
  ];
}

/** Đối tượng trong luồng của `host` (cỡ do Block dàn). */
function part(type: Obj['type'], name: string, host: Obj, order: number, extra: Partial<Obj>): Obj {
  return {
    id: newId('o'),
    type,
    name,
    x: 0,
    y: 0,
    w: 600,
    h: 400,
    rot: 0,
    hidden: false,
    locked: false,
    group: null,
    parent: host.id,
    order,
    sizing: { w: 'fill', h: 'fill' },
    ...extra,
  };
}

/**
 * Mẫu "Ảnh + câu hỏi" (mốc 10 đợt 6): tiêu đề, Hình (ảnh toàn bài), đề, Quiz Card, giải thích; mỗi phần là
 * một khối nên đổi bố cục được (Ảnh trên / trái / phải / Không ảnh), bố cục đầu: Ảnh trái.
 */
function pictureTask(lesson: Layer, frame: Course['frame'], name: string): Built {
  const task = newTask(lesson, frame, name);
  const [root, title] = task.objects;
  const img = part('image', 'Ảnh', root, 1, { img: { items: [] } });
  const prompt = part('text', 'Đề', root, 2, {
    text: 'Look at the picture and answer.',
    sizing: { w: 'fill', h: 'hug' },
  });
  const quiz = part('quizCard', 'Quiz Card', root, 3, {
    quiz: makeQuiz('choice-abcd') as unknown as Record<string, unknown>,
  });
  const extra = part('text', 'Giải thích', root, 4, {
    text: 'Giải thích',
    sizing: { w: 'fill', h: 'hug' },
  });
  task.objects.push(img, prompt, quiz, extra);
  initBlocks(
    task,
    [
      { obj: title.id, role: 'title' },
      { obj: img.id, role: 'image' },
      { obj: prompt.id, role: 'prompt' },
      { obj: quiz.id, role: 'questions' },
      { obj: extra.id, role: 'extra' },
    ],
    'left',
  );
  return {
    objects: task.objects,
    name: 'Ảnh + câu hỏi',
    task: { blocks: task.task?.blocks, layout: task.task?.layout },
  };
}

/** Cây Block gốc của một mẫu hệ thống: Block gốc, Text tiêu đề, rồi các card của mẫu. */
function systemObjects(id: TaskTemplateId, lesson: Layer, frame: Course['frame'], name: string) {
  const [root, title] = newTask(lesson, frame, name).objects;
  const out: Obj[] = [root, title];
  const quiz = (preset: string, host: Obj, order: number) =>
    part('quizCard', 'Quiz Card', host, order, {
      quiz: makeQuiz(preset) as unknown as Record<string, unknown>,
    });
  if (id === 'reading' || id === 'listening') {
    // Hàng hai cột dưới tiêu đề: nội dung bên trái, câu hỏi bên phải.
    const row = part('block', 'Nội dung', root, 1, {
      clip: false,
      layout: {
        mode: 'flex',
        dir: 'row',
        wrap: false,
        gap: 20,
        padding: 5,
        justify: 'start',
        align: 'stretch',
      },
    });
    out.push(row);
    if (id === 'reading')
      out.push(
        part('contentCard', 'Content Card', row, 0, {
          card: makeCard('media-vertical') as unknown as Record<string, unknown>,
        }),
      );
    else {
      const audio: Obj = { ...makeObject('audio', frame), x: 0, y: 0, parent: row.id, order: 0 };
      out.push(audio);
    }
    out.push(quiz('choice-abcd', row, 1));
  } else if (id !== 'free') {
    const preset: Record<string, string> = {
      picture: 'choice-abcd',
      tf: 'tf-big',
      cloze: 'fill-cloze',
      match: 'match-pairs',
      score: 'choice-multi',
    };
    out.push(quiz(preset[id], root, 1));
  }
  return out;
}

interface Built {
  objects: Obj[];
  name: string;
  assets?: Record<string, Asset>;
  /** Khối và bố cục (Task dạng có khối, mốc 10 đợt 6); đồng hồ của dạng phổ thông (đợt 7). */
  task?: Partial<Pick<TaskData, 'blocks' | 'layout' | 'timer'>>;
  /** Thẻ gợi ý người soạn giữ lại (mốc 10 đợt 8). */
  tags?: TemplateTag[];
}

/** Giá trị ô thay (theo nhãn ô) và thẻ gợi ý từ ô "Tạo Task từ nội dung" (mốc 10 đợt 8). */
export interface ContentPrefill {
  values: Record<string, string>;
  tags: TemplateTag[];
}

/**
 * Thẻ gợi ý của Task tạo từ nội dung (mốc 10 đợt 8). Task không có chỗ lưu thẻ trong course nên thẻ nhớ trong
 * phiên soạn và đi theo khi "Lưu vào Mẫu của tôi".
 */
const taskTags = new Map<string, TemplateTag[]>();
export const suggestedTagsOf = (taskId: string) => taskTags.get(taskId) ?? [];
/** Đặt Block gốc của mẫu cá nhân phủ khung bài học, khóa, đứng đầu (SPEC §6.4 luật 6). */
function placeMine(objs: Obj[], lesson: Layer, frame: Course['frame']): Obj[] | null {
  const box: Box = lessonRootBox(lesson, frame);
  const root = objs.find((o) => !o.parent && o.type === 'block');
  if (!root) return null;
  Object.assign(root, { x: box.x, y: box.y, w: box.w, h: box.h, locked: true });
  return [root, ...objs.filter((o) => o !== root)];
}
const mineTemplate = (key: string) =>
  key.startsWith(MINE)
    ? (allTemplates('task').find((t) => t.id === key.slice(MINE.length) && t.objects?.length) ??
      null)
    : null;

/** Cây Block gốc dựng từ một mẫu (khóa `sys:` / `tpl:`), Block gốc khóa và phủ khung bài học. */
function templateObjectsRaw(
  key: string,
  lesson: Layer,
  frame: Course['frame'],
  name: string,
): Built | null {
  if (key.startsWith(MINE)) {
    const tpl = mineTemplate(key);
    if (!tpl) return null;
    // Mẫu cá nhân mang tài nguyên theo: thêm vào thư viện của course cùng bước sửa (mốc 10 đợt 1).
    const { objects, assets } = templateCopies(tpl, store.course.library);
    const placed = placeMine(objects, lesson, frame);
    return placed ? { objects: placed, name: tpl.name, assets } : null;
  }
  if (key.startsWith(INFO)) return infoObjects(key, lesson, frame, name);
  if (key.startsWith(FORM)) {
    const f = taskForm(key.slice(FORM.length));
    const built = f ? buildForm(f.id, lesson, frame, name) : null;
    if (!f || !built) return null;
    built.objects[0].slots = built.slots;
    return { objects: built.objects, name: f.label, task: built.task };
  }
  const id = key.slice(SYS.length) as TaskTemplateId;
  const spec = TASK_TEMPLATES.find((t) => t.id === id);
  if (!spec) return null;
  if (id === 'picture') return pictureTask(lesson, frame, name);
  return { objects: systemObjects(id, lesson, frame, name), name: spec.label };
}
/**
 * Như `templateObjects`, nhưng mẫu cá nhân có ô thay thì hỏi nội dung trước (hộp "Điền nội dung", mốc 10
 * đợt 2). `undefined` = người dùng thôi.
 */
async function templateObjectsFilledRaw(
  key: string,
  lesson: Layer,
  frame: Course['frame'],
  name: string,
  prefill?: ContentPrefill,
): Promise<Built | null | undefined> {
  if (key.startsWith(FORM)) return formFilled(key, lesson, frame, name, prefill);
  if (key.startsWith(INFO)) return infoFilled(key, lesson, frame, name);
  const tpl = mineTemplate(key);
  if (!tpl?.slots?.length) return templateObjects(key, lesson, frame, name);
  const built = await filledCopies(tpl, store.course.library);
  if (!built) return undefined;
  const placed = placeMine(built.objects, lesson, frame);
  return placed ? { objects: placed, name: tpl.name, assets: built.assets } : null;
}

/**
 * Mẫu chèn vào course dùng thang chữ mới (SPEC §7.5, mốc 10 đợt 18): chuẩn hóa chữ khi chèn (gán vai trò cho
 * Text chưa có, bỏ bậc S–XL cũ; giữ chỉnh cỡ tay). Course cũ giữ nguyên mẫu.
 */
function normalizeBuilt<T extends Built | null | undefined>(built: T): T {
  if (!built || !typeOf(store.course.theme)) return built;
  const probe = {
    id: 'tpl',
    name: built.name,
    base: false,
    kind: 'task',
    parent: 'x',
    objects: built.objects,
    task: { ...(built.task ?? {}) },
  } as Layer;
  normalizeLayer(probe, { reset: false });
  return built;
}
function templateObjects(key: string, lesson: Layer, frame: Course['frame'], name: string) {
  return normalizeBuilt(templateObjectsRaw(key, lesson, frame, name));
}
async function templateObjectsFilled(
  key: string,
  lesson: Layer,
  frame: Course['frame'],
  name: string,
  prefill?: ContentPrefill,
): Promise<Built | null | undefined> {
  return normalizeBuilt(await templateObjectsFilledRaw(key, lesson, frame, name, prefill));
}

/**
 * Dạng phổ thông (mốc 10 đợt 7): dựng cây mới rồi hỏi nội dung ở hộp "Điền nội dung" (ô thay của dạng). Giữ id
 * đối tượng (khối trỏ theo id); ô thay lưu ở Block gốc để Panel "Nội dung mẫu" sửa lại.
 */
async function formFilled(
  key: string,
  lesson: Layer,
  frame: Course['frame'],
  name: string,
  prefill?: ContentPrefill,
): Promise<Built | null | undefined> {
  const built = templateObjects(key, lesson, frame, name);
  if (!built) return null;
  const slots = built.objects[0].slots ?? [];
  // Mốc 10 đợt 8: giá trị ô thay do bộ nhận dạng sinh ra điền sẵn vào hộp; ô nội dung không khớp để trống
  // (giữ Tiêu đề, Đề và ô ảnh / âm của dạng).
  if (prefill) {
    for (const sl of slots) {
      if (!('obj' in sl.target) || sl.kind === 'image' || sl.kind === 'audio') continue;
      const v = prefill.values[sl.label];
      if (v !== undefined) writeSlot(built.objects, sl, v);
      else if (sl.label !== 'Tiêu đề' && sl.label !== 'Đề') writeSlot(built.objects, sl, '');
    }
  }
  const filled = await fillTemplate(
    { id: key, name: built.name, kind: 'task', objects: built.objects, slots },
    store.course.library,
    prefill
      ? {
          body: 'Nội dung đã điền từ chữ bạn dán; ô trống là phần chưa nhận ra. Bỏ tích thẻ không cần.',
          checks: prefill.tags.map((t) => ({ label: t.value, checked: true })),
        }
      : undefined,
  );
  if (!filled) return undefined;
  const objects = filled.tpl.objects ?? built.objects;
  const assets = Object.keys(filled.assets).length ? filled.assets : undefined;
  const tags = prefill?.tags.filter((_, i) => filled.checks?.[i] ?? true);
  return { ...built, objects, assets, ...(tags?.length ? { tags } : {}) };
}

/** Dạng trình bày (mốc 10 đợt 8) dựng theo nội dung `values` (vắng = nội dung mẫu). */
function infoObjects(
  key: string,
  lesson: Layer,
  frame: Course['frame'],
  name: string,
  values?: Record<string, string>,
): Built | null {
  const f = infoForm(key.slice(INFO.length));
  const built = f ? buildInfo(f.id, lesson, frame, name, values) : null;
  if (!f || !built) return null;
  built.objects[0].slots = built.slots;
  return { objects: built.objects, name: f.label, task: built.task };
}

const ACCEPT = { image: 'image/*', audio: 'audio/*' } as const;
/**
 * Dạng trình bày: hỏi nội dung trước (mỗi dòng một lượt lời / từ / mốc…), rồi dựng cây theo nội dung. "Bỏ qua"
 * = nội dung mẫu. Tệp ảnh / âm thành tài nguyên của course (trùng nội dung thì dùng lại).
 */
async function infoFilled(
  key: string,
  lesson: Layer,
  frame: Course['frame'],
  name: string,
): Promise<Built | null | undefined> {
  const f = infoForm(key.slice(INFO.length));
  if (!f) return null;
  const fields: DialogField[] = f.fields.map((x) =>
    x.kind === 'image' || x.kind === 'audio'
      ? { label: x.label, value: '', type: 'file', accept: ACCEPT[x.kind], hint: x.hint }
      : {
          label: x.label,
          value: x.sample,
          type: x.kind === 'lines' ? 'textarea' : 'text',
          hint: x.hint,
        },
  );
  const r = await confirmDialog({
    title: `Điền nội dung: ${f.label}`,
    body: 'Ô để nguyên giữ nội dung mẫu. Sửa lại sau ngay trên khung soạn.',
    fields,
    confirmLabel: 'Xong',
    extraLabel: 'Bỏ qua',
  });
  if (!r.ok) return undefined;
  if (r.extra) return infoObjects(key, lesson, frame, name);
  const values = infoSamples(f);
  const assets: Record<string, Asset> = {};
  for (let i = 0; i < f.fields.length; i++) {
    const x = f.fields[i];
    if (x.kind === 'image' || x.kind === 'audio')
      values[x.id] = (await fileAsset(r.files?.[i], x.kind, store.course.library, assets)) ?? '';
    else values[x.id] = r.values?.[i] ?? x.sample;
  }
  const built = infoObjects(key, lesson, frame, name, values);
  return built && Object.keys(assets).length ? { ...built, assets } : built;
}

/**
 * Task dựng từ một khóa mẫu (không hỏi nội dung, không ghi vào course): dùng cho mẫu Layer Bài học có sẵn (mốc 10
 * đợt 11). Trả kèm tài nguyên mẫu mang theo.
 */
export function buildTaskLayer(
  key: string,
  lesson: Layer,
  frame: Course['frame'],
  name: string,
  extra?: Partial<TaskData>,
): { task: Layer; assets?: Record<string, Asset> } | null {
  const built = templateObjects(key, lesson, frame, name);
  if (!built) return null;
  const task = newTask(lesson, frame, name);
  task.objects = built.objects;
  task.task = { ...task.task, ...(built.task ?? {}), ...(extra ?? {}) };
  return { task, assets: built.assets };
}

/** Task dựng thử từ một mẫu (không ghi vào course): để vẽ ảnh thu nhỏ ở bảng chọn mẫu. */
export function taskTemplatePreview(lessonId: string, key: string): Layer | null {
  const lesson = findLayer(store.slide, lessonId);
  if (!lesson || lesson.kind !== 'lesson') return null;
  const built = templateObjects(key, lesson, store.course.frame, 'Task');
  if (!built) return null;
  const task = newTask(lesson, store.course.frame, built.name);
  task.objects = built.objects;
  if (built.task) task.task = { ...task.task, ...built.task };
  return task;
}

/** Thêm Task vào cuối danh sách Task của bài học, dựng từ mẫu (mặc định mẫu Tự do). */
export async function addTaskFromTemplate(
  lessonId: string,
  key = `${SYS}free`,
  prefill?: ContentPrefill,
): Promise<string | null> {
  const lesson0 = findLayer(store.slide, lessonId);
  if (!lesson0 || lesson0.kind !== 'lesson') return null;
  const name0 = `Task ${tasksOf(store.slide, lessonId).length + 1}`;
  const built = await templateObjectsFilled(key, lesson0, store.course.frame, name0, prefill);
  if (!built) return null;
  // Đọc lại sau hộp điền (người dùng có thể đã sửa course trong lúc chờ).
  const slide = store.slide;
  const lesson = findLayer(slide, lessonId);
  if (!lesson || lesson.kind !== 'lesson') return null;
  const sibs = tasksOf(slide, lessonId);
  const name = `Task ${sibs.length + 1}`;
  const task = newTask(lesson, store.course.frame, name);
  task.objects = built.objects;
  if (built.task) task.task = { ...task.task, ...built.task };
  const after = sibs.length ? sibs[sibs.length - 1] : lesson;
  const ok = editSlide('Thêm Task', (sl, d) => {
    if (built.assets) Object.assign(d.library, built.assets);
    sl.layers.splice(sl.layers.findIndex((l) => l.id === after.id) + 1, 0, task);
  });
  if (!ok) return null;
  if (built.tags?.length) taskTags.set(task.id, built.tags);
  store.gotoLayer(task.id);
  return task.id;
}

/**
 * Áp mẫu vào Task đang có: thay toàn bộ nội dung; luôn hỏi, liệt kê số đối tượng và layer phụ sẽ mất.
 * Tên, đáp án, kiểu của Task giữ nguyên (SPEC §6.6).
 */
export async function applyTaskTemplate(taskId: string, key: string) {
  const slide = store.slide;
  const task = findLayer(slide, taskId);
  const lesson = task ? lessonOf(slide, task) : null;
  if (!task || task.kind !== 'task' || !lesson) return;
  const built = templateObjects(key, lesson, store.course.frame, task.name);
  if (!built) return;
  const owned = ownedLayersOf(slide, task);
  const impact = deleteImpact(
    slide,
    task.objects.map((o) => o.id),
  );
  const r = await confirmDialog({
    title: `Áp mẫu "${built.name}" vào Task "${task.name}"?`,
    body: 'Toàn bộ nội dung của Task được thay bằng mẫu. Tên, đáp án và kiểu của Task giữ nguyên. Hoàn tác được bằng Ctrl Z.',
    items: [
      `${taskObjectCount(task)} đối tượng của Task sẽ mất.`,
      ...owned.map((l) => `Layer phụ "${l.name}" sẽ mất.`),
      ...(impact.triggers.length ? [`${impact.triggers.length} trigger trỏ tới sẽ bị gỡ.`] : []),
    ],
    confirmLabel: 'Áp mẫu',
    danger: true,
  });
  if (!r.ok) return;
  // Mẫu có ô thay: hỏi nội dung sau khi người dùng đồng ý áp (mốc 10 đợt 2).
  const filled =
    mineTemplate(key)?.slots?.length || key.startsWith(FORM)
      ? await templateObjectsFilled(key, lesson, store.course.frame, task.name)
      : built;
  if (!filled) return;
  const gone = new Set(task.objects.map((o) => o.id));
  const ok = editSlide('Áp mẫu Task', (sl, d) => {
    if (filled.assets) Object.assign(d.library, filled.assets);
    for (const l of owned) removeLayerTree(sl, l.id);
    sl.triggers = sl.triggers.filter(
      (t) => !(t.source && gone.has(t.source)) && !(t.target && gone.has(t.target)),
    );
    const l = sl.layers.find((x) => x.id === taskId);
    if (l) {
      l.objects = filled.objects;
      // Khối, bố cục theo mẫu mới (mẫu không có khối thì bỏ khối cũ, T9).
      const t = { ...(l.task ?? {}) };
      delete t.blocks;
      delete t.layout;
      l.task = { ...t, ...(filled.task ?? {}) };
    }
  });
  if (ok) store.gotoLayer(taskId);
}

/** Lưu Task làm mẫu ("Mẫu của tôi", `Template.kind = "task"`, `objects` = cây Block gốc). */
export async function saveTaskTemplate(taskId: string) {
  const task = findLayer(store.slide, taskId);
  if (!task || task.kind !== 'task') return;
  const objects = (structuredClone(task.objects) as Obj[]).map((o) => {
    const c = { ...o, group: null };
    delete c.groupName;
    delete c.slots;
    return c;
  });
  const r = await askSaveTemplate({
    title: 'Lưu Task vào Mẫu của tôi',
    body: 'Layer phụ và trigger của Task không đi theo mẫu.',
    name: task.name,
    objects,
  });
  if (!r) return;
  const tags = suggestedTagsOf(taskId);
  const tpl: Template = {
    id: newId('tp'),
    name: r.name,
    kind: 'task',
    objects,
    ...(r.slots.length ? { slots: r.slots } : {}),
    ...(tags.length ? { tags } : {}),
  };
  if (
    store.edit('Lưu mẫu', (d) => {
      d.templates = [...(d.templates ?? []), tpl];
    })
  ) {
    const kept = await saveMyTemplate(tpl, store.course.library);
    toast(
      kept
        ? `Đã lưu mẫu Task "${tpl.name}".`
        : `Đã lưu mẫu Task "${tpl.name}" trong course; chưa ghi được vào Mẫu của tôi trên máy.`,
    );
  }
}

// ---------- Bố cục Block (SPEC §6.5; từ 0.7.32 áp được cho bất kỳ Block nào của Task) ----------

/** Áp mẫu bố cục vào Block gốc (hoặc Block `blockId`); mẫu làm đổi cây Block (thêm / bớt màn) thì hỏi trước. */
export async function setRootLayout(taskId: string, preset: RootPreset, blockId?: string) {
  const task = findLayer(store.slide, taskId);
  if (!task || task.kind !== 'task' || rootPresetOf(task, blockId) === preset) return;
  const count = blockId ? childrenOf(task, blockId).length : taskObjectCount(task);
  if (rootLayoutChangesTree(task, preset, blockId) && count > 0) {
    const r = await confirmDialog({
      title: `Đổi bố cục sang "${rootPreset(preset).label}"?`,
      body: `Cây Block ${blockId ? 'bên trong Block này' : 'của Task'} sẽ đổi (thêm hoặc bớt màn). Không đối tượng nào bị mất: nội dung được xếp lại vào các màn mới, đối tượng tự do giữ chỗ. Hoàn tác được bằng Ctrl Z.`,
      confirmLabel: 'Đổi bố cục',
    });
    if (!r.ok) return;
  }
  const id = slideId();
  const ok = store.edit('Đổi bố cục Task', (d) => {
    applyRootLayout(draftLayer(d, id, taskId), preset, blockId);
  });
  if (ok && !blockId && store.getState().layerId === taskId) store.select([], { scope: null });
}
export function swapPanes(taskId: string, blockId?: string) {
  const id = slideId();
  store.edit('Đổi bên', (d) => {
    swapRootPanes(draftLayer(d, id, taskId), blockId);
  });
}

// ---------- Dữ liệu bài học và Task ----------

export function setLesson(layerId: string, patch: Partial<LessonData>, merge?: string) {
  editSlide(
    'Sửa bài học',
    (sl) => {
      const l = sl.layers.find((x) => x.id === layerId);
      if (l?.kind === 'lesson') l.lesson = { title: '', ...(l.lesson ?? {}), ...patch };
    },
    merge ? `lesson:${layerId}:${merge}` : undefined,
  );
}
/** Sửa khung chung; giá trị undefined = bỏ khóa (về theme). */
export function setShell(layerId: string, patch: Partial<LessonShell>, merge?: string) {
  editSlide(
    'Sửa khung chung',
    (sl) => {
      const l = sl.layers.find((x) => x.id === layerId);
      if (l?.kind !== 'lesson') return;
      const shell: Record<string, unknown> = { ...(l.lesson?.shell ?? {}) };
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined) delete shell[k];
        else shell[k] = v;
      }
      l.lesson = { title: '', ...(l.lesson ?? {}), shell: shell as LessonShell };
      // Lề / khoảng hở đổi thì Block gốc của mọi Task đổi theo trong cùng một bước hoàn tác.
      if ('pad' in patch || 'gap' in patch) syncTaskRoots(sl, l, store.course.frame);
    },
    merge ? `shell:${layerId}:${merge}` : undefined,
  );
}
export function setTask(layerId: string, patch: Partial<TaskData>, merge?: string) {
  editSlide(
    'Sửa Task',
    (sl) => {
      const l = sl.layers.find((x) => x.id === layerId);
      if (l?.kind === 'task') l.task = { ...(l.task ?? {}), ...patch };
    },
    merge ? `task:${layerId}:${merge}` : undefined,
  );
}
export function toggleTaskHidden(layerId: string) {
  const l = findLayer(store.slide, layerId);
  if (l?.kind === 'task') setTask(layerId, { hidden: !l.task?.hidden });
}

/** "Loại theo nội dung" của Task, hiện ở cây và Panel (SPEC §6.7). */
export function taskType(task: Layer): string {
  const quizzes = task.objects.filter((o) => o.type === 'quizCard');
  const scored = quizzes.some((o) => {
    const q = o.quiz as unknown as QuizData | undefined;
    return !!q && isExam(q) && !!q.parts?.score;
  });
  if (scored) return 'Quiz tính điểm';
  const quizObj = ['pickOne', 'pickMany', 'dragDrop', 'textEntry', 'hotspotQuiz', 'freequiz'];
  if (quizzes.length || task.objects.some((o) => quizObj.includes(o.type))) return 'Quiz';
  if (task.objects.some((o) => o.type === 'contentCard')) return 'Card';
  return 'Tự do';
}

// ---------- Đổi Task khi soạn (SPEC §6.7) ----------

/**
 * Sang một layer của cây bài học, giữ ngữ cảnh: đối tượng cùng loại, cùng tên và phần của card đang
 * chọn. Layer mới không có đối tượng tương ứng thì chọn cả Task và báo ngắn.
 */
export function gotoTask(layerId: string) {
  if (store.getState().layerId === layerId) return;
  const from =
    store.getState().sel.length === 1 ? findObj(store.layer, store.getState().sel[0]) : null;
  const st = store.getState();
  const atQuestion = from?.type === 'quizCard' && isQuestionPart(st.part);
  const n = from ? (st.shown[from.id] ?? 0) : 0;
  if (!store.gotoLayer(layerId, { carry: true }) && from)
    toast(`Task này không có "${from.name}" tương ứng: đang chọn cả Task.`);
  // Giữ cấp Câu n (SPEC §8.5.1): Quiz Card ở Task mới không có câu đó thì về cấp Quiz Card.
  else if (atQuestion && store.getState().sel.length === 1 && !store.getState().part)
    toast(`Quiz Card ở Task này không có câu ${n + 1}: đang ở cấp Quiz Card.`);
}
/** Alt + ↑ / ↓: Task trước / sau của bài học đang soạn. Trả về false nếu không ở trong bài học. */
export function stepTask(dir: -1 | 1): boolean {
  const slide = store.slide;
  const layer = store.layer;
  const lesson = lessonOf(slide, layer);
  if (!lesson) return false;
  const tasks = tasksOf(slide, lesson.id);
  if (!tasks.length) return true;
  const i = tasks.findIndex((t) => t.id === layer.id);
  const next = i < 0 ? (dir > 0 ? 0 : tasks.length - 1) : i + dir;
  if (next < 0 || next >= tasks.length) return true;
  gotoTask(tasks[next].id);
  return true;
}

/**
 * "Chuyển sang Task…": đưa các đối tượng đang chọn (kèm con cháu) sang Task khác của cùng bài học.
 * Đối tượng trong luồng vào Block cuối của Task đích, đối tượng tự do vào Block gốc; trigger giữ
 * nguyên vì cùng slide (SPEC §6.7).
 */
export function moveToTask(ids: string[], taskId: string) {
  const { layerId } = store.getState();
  const from = store.layer;
  const to = findLayer(store.slide, taskId);
  const fromRoot = rootBlockOf(from);
  if (!to || to.kind !== 'task' || to.id === from.id) return;
  const roots = rootsOnly(from, ids).filter((id) => id !== fromRoot?.id);
  if (!roots.length) return;
  const moving = new Set(withDescendants(from, roots));
  const id = slideId();
  const ok = store.edit('Chuyển sang Task', (d) => {
    const src = draftLayer(d, id, layerId);
    const dst = draftLayer(d, id, taskId);
    const root = rootBlockOf(dst);
    const pane = lastPaneOf(dst);
    if (!root || !pane) return;
    let order = Math.max(-1, ...childrenOf(dst, pane.id).map((o) => o.order ?? 0));
    const moved = src.objects.filter((o) => moving.has(o.id));
    src.objects = src.objects.filter((o) => !moving.has(o.id));
    for (const o of moved) {
      if (roots.includes(o.id)) {
        const free = !o.parent || !!o.free;
        o.parent = free ? root.id : pane.id;
        if (free) o.free = true;
        else o.order = ++order;
        o.group = null;
        delete o.groupName;
      }
      dst.objects.push(o);
    }
  });
  if (ok) {
    store.gotoLayer(taskId);
    store.select(roots, { scope: findObj(store.layer, roots[0])?.parent ?? null });
    toast(`Đã chuyển sang Task "${to.name}".`);
  }
}

/**
 * "Tách Task tại đây" (đợt 25, SPEC §7.5): Task còn tràn ở mật độ Rất gọn thì chuyển khối cuối cùng trong
 * luồng của màn cuối sang một Task mới ngay sau Task này (cùng bài học), trong một bước hoàn tác. Task chỉ
 * còn một khối trong luồng thì không tách.
 */
export function splitTask(taskId: string) {
  const { course, slide } = { course: store.course, slide: store.slide };
  const from = findLayer(slide, taskId);
  if (!from || from.kind !== 'task') return;
  const lesson = lessonOf(slide, from);
  const pane = lastPaneOf(from);
  if (!lesson || !pane) return;
  const flow = childrenOf(from, pane.id)
    .filter((o) => !o.free)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (flow.length < 2) return toast('Task chỉ còn một khối, chưa tách được.', 'warn');
  const last = flow[flow.length - 1];
  const moving = new Set(withDescendants(from, [last.id]));
  const id = slideId();
  const ok = store.edit('Tách Task', (d) => {
    const src = draftLayer(d, id, taskId);
    const sl = draftSlide(d, id);
    const task = newTask(lesson, course.frame, `${from.name} (tiếp)`);
    const dst = lastPaneOf(task);
    if (!dst) return;
    const moved = src.objects.filter((o) => moving.has(o.id));
    src.objects = src.objects.filter((o) => !moving.has(o.id));
    // Task mới bắt đầu bằng khối đã tách, không giữ Text tiêu đề mẫu.
    const rootId = rootBlockOf(task)?.id;
    task.objects = task.objects.filter((o) => o.id === rootId || o.id === dst.id);
    let order = 0;
    for (const o of moved) {
      if (o.id === last.id) {
        o.parent = dst.id;
        o.order = order++;
        o.free = false;
      }
      task.objects.push(o);
    }
    sl.layers.splice(sl.layers.findIndex((l) => l.id === taskId) + 1, 0, task);
  });
  if (ok) toast('Đã tách khối cuối sang Task mới ngay sau.');
}

/**
 * "+ Layer phụ kèm nút mở" của Task (SPEC §6.8): thêm một Nút vào Task, một layer phụ do nút đó sở
 * hữu và trigger "bấm nút thì hiện layer", trong một bước hoàn tác. Khi dạy layer phụ hiện như khung
 * nổi trong khung bài học (SPEC §6.11).
 */
export function addTaskSubLayer(taskId: string) {
  const slide = store.slide;
  const task = findLayer(slide, taskId);
  const host = task?.kind === 'task' ? lastPaneOf(task) : null;
  if (!task || !host) return;
  const n = ownedLayersOf(slide, task).length + 1;
  const btn: Obj = {
    ...makeObject('button', store.course.frame),
    name: `Mở layer phụ ${n}`,
    text: 'Mở',
    x: 0,
    y: 0,
    parent: host.id,
    order: Math.max(-1, ...childrenOf(task, host.id).map((o) => o.order ?? 0)) + 1,
  };
  const sub = newLayer(false, `Layer phụ ${n} (${task.name})`);
  sub.owner = btn.id;
  // Khung nổi của Task mặc định bằng khung bài học lúc tạo (không co theo khi khung bài học đổi sau này).
  const frameBox = lessonOf(slide, task)?.box;
  if (frameBox) sub.box = { ...frameBox };
  const ok = editSlide('Thêm layer phụ của Task', (sl) => {
    sl.layers.find((l) => l.id === taskId)?.objects.push(btn);
    sl.layers.push(sub);
    sl.triggers.push({
      id: newId('t'),
      event: 'click',
      source: btn.id,
      action: 'showLayer',
      target: sub.id,
      value: null,
      conds: [],
    });
  });
  if (ok) {
    store.gotoLayer(taskId);
    store.select([btn.id], { scope: host.id });
  }
}

/** Task thông tin đang soạn ở Panel của layer bài học (Lesson plan / Take note). */
export type InfoTab = 'plan' | 'note';
let infoTab: InfoTab = 'plan';
const infoSubs = new Set<() => void>();
export const infoTabStore = {
  get: () => infoTab,
  subscribe: (fn: () => void) => {
    infoSubs.add(fn);
    return () => void infoSubs.delete(fn);
  },
  set: (which: InfoTab) => {
    infoTab = which;
    infoSubs.forEach((fn) => fn());
  },
};
/**
 * Mở trình soạn một Task thông tin: chọn layer bài học, đưa Panel tới mục đó và chuyển khung bài học
 * trên màn thao tác sang soạn tại chỗ (SPEC §6.12 bản 1.9).
 */
export function openInfo(lessonId: string, which: InfoTab) {
  store.gotoLayer(lessonId);
  store.select([], { scope: null });
  infoTabStore.set(which);
  infoEditStore.set(lessonId);
  revealSection('Task thông tin');
}

// ---------- Khối và bố cục (mốc 10 đợt 6) ----------

/** Đổi bố cục của Task có khối: một bước hoàn tác. */
export function changeTaskLayout(layerId: string, id: string) {
  editSlide('Đổi bố cục', (sl) => {
    const l = sl.layers.find((x) => x.id === layerId);
    if (l) setTaskLayout(l, id);
  });
}
export function changeImgSize(layerId: string, size: ImgSize) {
  editSlide('Cỡ ảnh', (sl) => {
    const l = sl.layers.find((x) => x.id === layerId);
    if (l) setImgSize(l, size);
  });
}
export function toggleTaskCaption(layerId: string) {
  editSlide('Chú thích ảnh', (sl) => {
    const l = sl.layers.find((x) => x.id === layerId);
    if (l) toggleCaption(l, () => makeObject('text', store.course.frame));
  });
}

// ---------- Task chung, ký hiệu, liên kết (mốc 10 đợt 9–10; kế hoạch mục 4.1–4.3) ----------

/** Đặt / bỏ một khóa của `TaskData` (vắng mặt = hành vi cũ, nên bỏ hẳn khóa thay vì ghi `undefined`). */
export function setTaskKey<K extends keyof TaskData>(
  layerId: string,
  key: K,
  value: TaskData[K] | undefined,
  label = 'Sửa Task',
  merge?: string,
) {
  return editSlide(
    label,
    (sl) => {
      const l = sl.layers.find((x) => x.id === layerId);
      if (l?.kind !== 'task') return;
      const t: TaskData = { ...(l.task ?? {}) };
      if (value === undefined) delete t[key];
      else t[key] = value;
      l.task = t;
    },
    merge ? `task:${layerId}:${merge}` : undefined,
  );
}

/** Chế độ mặc định của Task chung mới: Ghim cạnh trên khung ngang, Khung nổi trên khung dọc (T12). */
const defaultSharedMode = (): SharedMode =>
  store.course.frame.w >= store.course.frame.h * 1.2 ? 'pin' : 'float';

/** Bật / tắt Task chung; mỗi bài học tối đa 4 Task chung (Q6). */
export function toggleShared(taskId: string, on: boolean) {
  const t = findLayer(store.slide, taskId);
  if (t?.kind !== 'task') return;
  if (!on) return setTaskKey(taskId, 'shared', undefined, 'Bỏ Task chung');
  const others = sharedTasksOf(store.slide, t.parent ?? '').filter((x) => x.id !== taskId);
  if (others.length >= MAX_SHARED) {
    toast(`Một bài học có tối đa ${MAX_SHARED} Task chung.`, 'warn');
    return false;
  }
  const used = new Set(others.map((x) => x.task?.shared?.role));
  const role = SHARED_ROLES.find((r) => !used.has(r.id))?.id;
  return setTaskKey(
    taskId,
    'shared',
    { mode: defaultSharedMode(), ...(role ? { role } : {}) },
    'Đặt Task chung',
  );
}
export function setSharedOpts(taskId: string, patch: { mode?: SharedMode; role?: string | null }) {
  const t = findLayer(store.slide, taskId);
  const cur = t?.task?.shared;
  if (!cur) return;
  const next: NonNullable<TaskData['shared']> = { ...cur };
  if (patch.mode) next.mode = patch.mode;
  if (patch.role === null) delete next.role;
  else if (patch.role) next.role = patch.role;
  setTaskKey(taskId, 'shared', next, 'Sửa Task chung');
}

/** Tạo Task chung trống cho vai trò `role`, đặt đầu danh sách Task của bài học (mục 4.1, T8). */
export function addSharedTask(lessonId: string, role: string): string | null {
  const slide = store.slide;
  const lesson = findLayer(slide, lessonId);
  if (!lesson || lesson.kind !== 'lesson') return null;
  if (sharedTasksOf(slide, lessonId).length >= MAX_SHARED) {
    toast(`Một bài học có tối đa ${MAX_SHARED} Task chung.`, 'warn');
    return null;
  }
  const task = newTask(lesson, store.course.frame, roleLabel(role));
  task.task = { ...(task.task ?? {}), shared: { mode: defaultSharedMode(), role } };
  const first = tasksOf(slide, lessonId)[0];
  const ok = editSlide('Thêm Task chung', (sl) => {
    const at = sl.layers.findIndex((l) => l.id === (first ?? lesson).id);
    sl.layers.splice(first ? at : at + 1, 0, task);
  });
  return ok ? task.id : null;
}

/** Ký hiệu của Task ở menu (vắng mặt = số tự đánh). */
export function setMark(taskId: string, mark: TaskData['mark'] | undefined) {
  setTaskKey(taskId, 'mark', mark, 'Đổi ký hiệu Task', 'mark');
}

/** Vai trò Task chung mà Task trỏ tới (T8); null = bỏ. */
export function setLinkRole(taskId: string, role: string | null) {
  const t = findLayer(store.slide, taskId);
  if (t?.kind !== 'task') return;
  const links = withRole(t.task?.links, role);
  setTaskKey(taskId, 'links', links.length ? links : undefined, 'Liên kết Task chung');
}
/** Bằng chứng của câu `q` (thuộc Task `taskId`) trỏ vào Task chung; `target` rỗng = bỏ. */
export function setEvidenceOf(taskId: string, q: string, target: string[]) {
  const t = findLayer(store.slide, taskId);
  if (t?.kind !== 'task') return;
  const links = withEvidence(t.task?.links, q, target);
  setTaskKey(taskId, 'links', links.length ? links : undefined, 'Gán bằng chứng');
}
/** Từ khóa của Task chung (nút "Tô từ khóa" khi dạy). */
export function setKeywordList(sharedId: string, words: string[]) {
  const t = findLayer(store.slide, sharedId);
  if (t?.kind !== 'task') return;
  const links = withKeywords(t.task?.links, words);
  setTaskKey(sharedId, 'links', links.length ? links : undefined, 'Sửa từ khóa', 'keywords');
}
