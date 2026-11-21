// Sửa Task bằng code, thẻ "Nội dung" (mốc 10 đợt 13; SPEC §12.3). Hàm thuần.
// Code là JSON của layer Task (tên, dữ liệu Task, media, đối tượng). Áp dụng: kiểm JSON, cấu trúc theo hợp đồng
// dữ liệu (schema + bất biến, như khi nhập tệp), tài nguyên `asset:` phải có trong thư viện. Lỗi thì báo dòng /
// khóa sai và không áp dụng.
import { assetRefs } from './assetHash';
import type { Course, Layer } from './types';
import { validateCourse } from './validate';

/** Phần của layer Task sửa được bằng code (id, kiểu, bài học cha cố định). */
export interface TaskCode {
  name: string;
  task?: Layer['task'];
  media?: Layer['media'];
  objects: Layer['objects'];
}

export function taskCodeText(task: Layer): string {
  const code: TaskCode = {
    name: task.name,
    ...(task.task ? { task: task.task } : {}),
    ...(task.media !== undefined ? { media: task.media } : {}),
    objects: task.objects,
  };
  return JSON.stringify(code, null, 2);
}

export type CodeResult = { ok: true; code: TaskCode } | { ok: false; errors: string[] };

const KEYS = new Set(['name', 'task', 'media', 'objects']);

/** Dòng (từ 1) của vị trí `pos` trong chữ. */
const lineOf = (text: string, pos: number) => text.slice(0, pos).split('\n').length;

/** Lỗi đọc JSON kèm dòng (theo vị trí trình duyệt báo, nếu có). */
function jsonError(text: string, e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  const pos = /position (\d+)/.exec(msg);
  const lc = /line (\d+) column (\d+)/.exec(msg);
  const line = lc ? Number(lc[1]) : pos ? lineOf(text, Number(pos[1])) : null;
  return line ? `Dòng ${line}: JSON không hợp lệ (${msg}).` : `JSON không hợp lệ (${msg}).`;
}

/** Đường dẫn lỗi của bộ kiểm course → khóa trong code ("objects[2].w"). */
function keyOf(path: string, prefix: string): string {
  const rest = path.startsWith(prefix) ? path.slice(prefix.length) : path;
  return (
    rest
      .split('/')
      .filter(Boolean)
      .map((p, i) => (/^\d+$/.test(p) ? `[${p}]` : i ? `.${p}` : p))
      .join('') || '(gốc)'
  );
}

/**
 * Kiểm code của Task `taskId` trên slide `slideId`: đúng JSON, chỉ các khóa cho phép, course sau khi thay vẫn hợp
 * lệ, mọi `asset:` có trong thư viện.
 */
export function checkTaskCode(
  course: Course,
  slideId: string,
  taskId: string,
  text: string,
): CodeResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { ok: false, errors: [jsonError(text, e)] };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data))
    return {
      ok: false,
      errors: ['Code phải là một đối tượng JSON { name, task, media, objects }.'],
    };
  const obj = data as Record<string, unknown>;
  const extra = Object.keys(obj).filter((k) => !KEYS.has(k));
  if (extra.length)
    return {
      ok: false,
      errors: extra.map(
        (k) => `Khóa "${k}" không sửa được bằng code (chỉ name, task, media, objects).`,
      ),
    };
  if (typeof obj.name !== 'string' || !obj.name.trim())
    return { ok: false, errors: ['Khóa "name": cần tên Task (chữ).'] };
  if (!Array.isArray(obj.objects))
    return { ok: false, errors: ['Khóa "objects": cần danh sách đối tượng.'] };
  const missing = [...assetRefs(obj)].filter((id) => !course.library[id]);
  if (missing.length)
    return {
      ok: false,
      errors: missing.map((id) => `Tài nguyên "asset:${id}" không có trong thư viện của course.`),
    };
  const code = obj as unknown as TaskCode;
  // Course thử: thay layer Task rồi chạy đúng bộ kiểm course.
  const trial = structuredClone(course);
  let prefix = '';
  trial.scenes.forEach((sc, a) =>
    sc.slides.forEach((sl, b) => {
      if (sl.id !== slideId) return;
      const i = sl.layers.findIndex((l) => l.id === taskId);
      if (i < 0) return;
      prefix = `/scenes/${a}/slides/${b}/layers/${i}`;
      const l = sl.layers[i];
      l.name = code.name;
      l.objects = structuredClone(code.objects);
      if (code.task === undefined) delete l.task;
      else l.task = structuredClone(code.task);
      if (code.media === undefined) delete l.media;
      else l.media = structuredClone(code.media);
    }),
  );
  if (!prefix) return { ok: false, errors: ['Không thấy Task trong slide.'] };
  const v = validateCourse(trial);
  if (!v.ok)
    return {
      ok: false,
      errors: v.errors.map((e) => {
        const m = /^(\/[^:]*): (.*)$/.exec(e);
        return m ? `Khóa "${keyOf(m[1], prefix)}": ${m[2]}` : e;
      }),
    };
  return { ok: true, code };
}
