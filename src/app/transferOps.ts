// Lệnh xuất / nhập Task, Mẫu của tôi và mẫu Layer Bài học (mốc 10 đợt 11; SPEC §11.2, §11.4; kế hoạch mục 4.4).
// Phần tính toán ở src/core/taskPack.ts; tệp này hỏi người dùng, tải tệp và ghi qua store.edit (§1.4).
import { findLayer, lessonOf, newLesson, syncTaskRoots, tasksOf } from '../core/courseOps';
import { downloadText, safeFilename } from '../core/io';
import { usesTypeScale } from '../core/typeScale';
import {
  exportTaskFile,
  exportTemplatesFile,
  lessonTemplateOf,
  lessonTemplatePack,
  lessonTemplateTasks,
  placePack,
  readTaskFile,
  readTemplatesFile,
  type LayerPack,
} from '../core/taskPack';
import { draftSlide } from '../core/store';
import { withRole } from '../core/sharedTask';
import type { Asset, Course, Layer, Slide, Template } from '../core/types';
import { confirmDialog, toast } from '../ui/overlay';
import { allTemplates } from './commands';
import { store } from './ctx';
import { buildTaskLayer } from './taskOps';
import { saveMyTemplate } from './templateLib';

const json = (v: unknown) => JSON.stringify(v, null, 2);
const showErrors = (title: string, errors: string[]) =>
  void confirmDialog({
    title,
    body: 'Không có gì bị thay đổi.',
    items: errors,
    confirmLabel: 'Đóng',
  });

// ---------- Task ----------

/** Tải Task thành tệp `.task.json` (kèm Task chung theo vai trò, layer phụ, trigger, tài nguyên). */
export function exportTask(taskId: string): boolean {
  const file = exportTaskFile(store.course, store.slide, taskId);
  if (!file) return false;
  downloadText(`${safeFilename(file.name)}.task.json`, json(file));
  const extra = file.layers.filter((l) => l.kind === 'task').length - 1;
  toast(
    extra > 0
      ? `Đã xuất Task "${file.name}" kèm ${extra} Task chung.`
      : `Đã xuất Task "${file.name}".`,
  );
  return true;
}

export interface InsertSummary {
  taskIds: string[];
  reused: string[];
  demoted: string[];
}

/**
 * Chèn một gói Task vào bài học `lessonId` (cuối danh sách Task), một bước hoàn tác. Slide chưa có bài học và
 * `lessonSeed` có thì tạo bài học từ `lessonSeed` (mẫu Layer Bài học).
 */
function insertPack(
  label: string,
  lessonId: string | null,
  pack: LayerPack,
  assets: Record<string, Asset> | undefined,
  lessonSeed?: Layer,
): InsertSummary | null {
  const slideId = store.getState().slideId;
  const slide = store.slide;
  let lesson = lessonId ? findLayer(slide, lessonId) : null;
  let fresh: Layer | null = null;
  if (!lesson) {
    if (slide.layers.some((l) => l.kind === 'lesson')) return null;
    const base = newLesson(store.course.frame, undefined, usesTypeScale(store.course.theme));
    fresh = lessonSeed
      ? {
          ...structuredClone(lessonSeed),
          id: base.id,
          objects: [],
          owner: null,
          box: lessonSeed.box ?? base.box,
        }
      : base;
    // Đợt 20: bài học mới trong course có thang chữ luôn có header (kể cả bài học dựng từ mẫu cũ).
    if (base.lesson?.header) fresh.lesson = { title: '', ...fresh.lesson, header: true };
    lesson = fresh;
  }
  const host: Slide = fresh ? { ...slide, layers: [...slide.layers, fresh] } : slide;
  const res = placePack(host, lesson.id, pack, store.course.library, assets);
  if (!res.taskIds.length) return null;
  const lid = lesson.id;
  const ok = store.edit(label, (d: Course) => {
    Object.assign(d.library, res.assets);
    const sl = draftSlide(d, slideId);
    if (fresh) sl.layers.push(structuredClone(fresh));
    const sibs = tasksOf(sl, lid);
    const after = sibs.length ? sibs[sibs.length - 1].id : lid;
    sl.layers.splice(sl.layers.findIndex((l) => l.id === after) + 1, 0, ...res.layers);
    sl.triggers.push(...res.triggers);
    const ls = findLayer(sl, lid);
    if (ls) syncTaskRoots(sl, ls, d.frame);
  });
  if (!ok) return null;
  store.gotoLayer(res.taskIds[0]);
  return { taskIds: res.taskIds, reused: res.reused, demoted: res.demoted };
}

const summaryText = (what: string, s: InsertSummary) =>
  [
    `Đã thêm ${s.taskIds.length} Task${what}.`,
    ...(s.reused.length
      ? [`Dùng Task chung cùng vai trò đang có thay cho: ${s.reused.join(', ')}.`]
      : []),
    ...(s.demoted.length
      ? [`Đã đủ 4 Task chung, thành Task thường: ${s.demoted.join(', ')}.`]
      : []),
  ].join(' ');

/** Nhập tệp `.task.json` vào bài học (cuối danh sách, đổi id, gộp tài nguyên trùng). */
export async function importTaskText(
  lessonId: string,
  text: string,
): Promise<InsertSummary | null> {
  const r = readTaskFile(text, store.course);
  if (!r.ok) {
    showErrors('Không nhập được Task', r.errors);
    return null;
  }
  const s = insertPack(`Nhập Task ${r.value.name}`, lessonId, r.value, r.value.assets);
  if (!s) {
    showErrors('Không nhập được Task', ['Không có Task nào để thêm vào bài học này.']);
    return null;
  }
  toast(summaryText(` từ tệp "${r.value.name}"`, s));
  return s;
}
export async function importTaskFile(lessonId: string, file: File) {
  return importTaskText(lessonId, await file.text());
}

// ---------- Mẫu Layer Bài học ----------

/** Lưu cả Layer Bài học (Task chung, các Task, trigger) vào Mẫu của tôi. */
export async function saveLessonTemplate(lessonId: string) {
  const lesson = findLayer(store.slide, lessonId);
  if (!lesson || lesson.kind !== 'lesson') return;
  const n = tasksOf(store.slide, lessonId).length;
  if (!n) {
    toast('Bài học chưa có Task để lưu làm mẫu.', 'warn');
    return;
  }
  const r = await confirmDialog({
    title: 'Lưu bài học vào Mẫu của tôi',
    body: `Mẫu gồm ${n} Task (kể cả Task chung), layer phụ và trigger của các Task. Lesson plan, khung chung đi theo khi chèn vào slide chưa có bài học.`,
    input: { label: 'Tên mẫu', value: lesson.lesson?.title || lesson.name },
    confirmLabel: 'Lưu mẫu',
  });
  const name = r.value.trim();
  if (!r.ok || !name) return;
  const tpl = lessonTemplateOf(store.slide, lessonId, name);
  if (!tpl) return;
  if (
    store.edit('Lưu mẫu bài học', (d) => {
      d.templates = [...(d.templates ?? []), tpl];
    })
  ) {
    const kept = await saveMyTemplate(tpl, store.course.library);
    toast(
      kept
        ? `Đã lưu mẫu bài học "${name}".`
        : `Đã lưu mẫu bài học "${name}" trong course; chưa ghi được vào Mẫu của tôi trên máy.`,
    );
  }
}

/** Mẫu Layer Bài học có sẵn (kế hoạch mục 4.4): khóa → tên, mô tả, cách dựng. */
export const BUILTIN_LESSONS: { id: string; name: string; hint: string }[] = [
  {
    id: 'reading',
    name: 'Reading',
    hint: 'Bài đọc (Task chung, ghim cạnh) + Warm up, Từ mới, Đọc lướt, Đọc chi tiết, Thảo luận',
  },
];

/** Dựng mẫu bài học có sẵn theo khung của course đang mở (không ghi vào course). */
export function builtinLessonTemplate(id: string): Template | null {
  if (id !== 'reading') return null;
  const frame = store.course.frame;
  const lesson =
    lessonOf(store.slide, store.layer) ??
    newLesson(frame, 'Reading', usesTypeScale(store.course.theme));
  const seed: Layer = { ...structuredClone(lesson), objects: [] };
  const role = { links: withRole(undefined, 'reading') };
  const spec: [string, string, Parameters<typeof buildTaskLayer>[4]][] = [
    ['sys:free', 'Bài đọc', { shared: { mode: 'pin', role: 'reading' } }],
    ['sys:free', 'Warm up', { mark: { kind: 'icon', icon: 'warmup' } }],
    ['info:vocab', 'Từ mới', undefined],
    ['form:headings', 'Đọc lướt', role],
    ['form:tf-ng', 'Đọc chi tiết', role],
    ['form:speaking', 'Thảo luận', { ...role, mark: { kind: 'icon', icon: 'extend' } }],
  ];
  const layers: Layer[] = [seed];
  let assets: Record<string, Asset> = {};
  for (const [key, name, extra] of spec) {
    const b = buildTaskLayer(key, seed, frame, name, extra);
    if (!b) continue;
    b.task.name = name;
    layers.push(b.task);
    if (b.assets) assets = { ...assets, ...b.assets };
  }
  return {
    id: `lt:${id}`,
    name: 'Reading',
    kind: 'lesson',
    lesson: { layers, triggers: [] },
    ...(Object.keys(assets).length ? { assets } : {}),
  };
}

/**
 * Chèn mẫu Layer Bài học: hỏi danh sách Task có ô tích (Task bỏ tích không chèn), rồi thêm vào bài học đang mở;
 * slide chưa có bài học thì tạo bài học theo mẫu. Một bước hoàn tác.
 */
export async function insertLessonTemplate(tpl: Template): Promise<InsertSummary | null> {
  const tasks = lessonTemplateTasks(tpl);
  if (!tasks.length) return null;
  const current =
    lessonOf(store.slide, store.layer) ??
    store.slide.layers.find((l) => l.kind === 'lesson') ??
    null;
  const r = await confirmDialog({
    title: `Chèn mẫu bài học "${tpl.name}"`,
    body: current
      ? 'Các Task đã tích được thêm vào cuối bài học đang mở.'
      : 'Slide chưa có bài học: tạo bài học theo mẫu với các Task đã tích.',
    checks: tasks.map((t) => ({
      label: t.task?.shared ? `${t.name} (Task chung)` : t.name,
      checked: true,
    })),
    checksLabel: 'Task giữ lại',
    confirmLabel: 'Chèn',
  });
  if (!r.ok) return null;
  const ids = tasks.filter((_, i) => r.checks?.[i] !== false).map((t) => t.id);
  if (!ids.length) {
    toast('Chưa tích Task nào.', 'warn');
    return null;
  }
  const pack = lessonTemplatePack(tpl, ids);
  const seed = tpl.lesson?.layers.find((l) => l.kind === 'lesson');
  const s = insertPack(`Chèn mẫu bài học ${tpl.name}`, current?.id ?? null, pack, tpl.assets, seed);
  if (s) toast(summaryText(` từ mẫu "${tpl.name}"`, s));
  return s;
}

// ---------- Mẫu của tôi ----------

/** Tải mọi Mẫu của tôi (course + trên máy) thành tệp `.mau.json`, mỗi mẫu kèm tài nguyên. */
export function exportMyTemplates(): boolean {
  const list = allTemplates();
  if (!list.length) {
    toast('Chưa có Mẫu của tôi để xuất.', 'warn');
    return false;
  }
  downloadText('mau-cua-toi.mau.json', json(exportTemplatesFile(list, store.course.library)));
  toast(`Đã xuất ${list.length} mẫu.`);
  return true;
}

/** Nhập tệp `.mau.json` vào Mẫu của tôi trên máy (id mới; tài nguyên đi theo mẫu, gộp khi chèn). */
export async function importTemplatesText(text: string): Promise<number> {
  const r = readTemplatesFile(text, store.course);
  if (!r.ok) {
    showErrors('Không nhập được mẫu', r.errors);
    return 0;
  }
  let n = 0;
  for (const t of r.value) if (await saveMyTemplate(t, t.assets ?? {})) n += 1;
  toast(
    n === r.value.length
      ? `Đã nhập ${n} mẫu vào Mẫu của tôi.`
      : `Đã nhập ${r.value.length} mẫu; ${r.value.length - n} mẫu chưa ghi được xuống máy.`,
    n === r.value.length ? 'info' : 'warn',
  );
  return r.value.length;
}
export async function importTemplatesFile(file: File) {
  return importTemplatesText(await file.text());
}
