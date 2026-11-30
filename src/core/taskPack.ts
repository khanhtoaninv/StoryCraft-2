// Xuất / nhập Task và mẫu Layer Bài học (mốc 10 đợt 11; SPEC §11.2, `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 4.4,
// 10 đợt 11). Hàm thuần, không đụng DOM, không gọi store.
//
// - Gói Task (`.task.json`): layer Task kèm cây của nó (layer phụ), Task chung nó trỏ tới theo vai trò, trigger có
//   nguồn trong gói và tài nguyên dùng tới.
// - Gói mẫu (`.mau.json`): danh sách Mẫu của tôi, mỗi mẫu kèm tài nguyên.
// - Mẫu Layer Bài học (`Template.kind = "lesson"`): Layer Bài học + mọi Task (kể cả Task chung) + trigger.
// Khi nhập / chèn: kiểm `formatVersion` và cấu trúc (qua `validateCourse` trên một course tạm), đổi mọi id, gộp
// tài nguyên trùng nội dung (theo băm), Task chung trùng vai trò với bài đích thì dùng Task chung đang có.
import { bringAssets, pickAssets, remapRefs } from './assetHash';
import { findLayer, layerTree, tasksOf } from './courseOps';
import { newId } from './ids';
import { linkRole, MAX_SHARED, sharedTasksOf, targetObj } from './sharedTask';
import {
  FORMAT_VERSION,
  type Asset,
  type Course,
  type Layer,
  type Slide,
  type Template,
  type Trigger,
} from './types';
import { validateCourse } from './validate';

export const TASK_FILE = 'task';
export const TEMPLATES_FILE = 'templates';

/** Một nhóm layer (Task + layer phụ) kèm trigger, chưa gắn vào slide nào. */
export interface LayerPack {
  layers: Layer[];
  triggers: Trigger[];
}

export interface TaskFile extends LayerPack {
  storycraft: typeof TASK_FILE;
  formatVersion: number;
  name: string;
  assets: Record<string, Asset>;
}
export interface TemplatesFile {
  storycraft: typeof TEMPLATES_FILE;
  formatVersion: number;
  templates: Template[];
}

const clone = <T>(v: T): T => structuredClone(v);

/** Trigger có nguồn trong `ids`; đích phải trống hoặc cũng nằm trong `ids` (trỏ ra ngoài thì bỏ, tránh treo). */
function triggersWithin(slide: Slide, ids: Set<string>): Trigger[] {
  return slide.triggers
    .filter((t) => !!t.source && ids.has(t.source) && (!t.target || ids.has(t.target)))
    .map(clone);
}
const idsOf = (layers: Layer[]) =>
  new Set(layers.flatMap((l) => [l.id, ...l.objects.map((o) => o.id)]));

/**
 * Gói các Task `taskIds` của một slide: mỗi Task kèm cây của nó; Task thường trỏ Task chung theo vai trò thì gói
 * thêm Task chung đó (T8 của kế hoạch). Thứ tự theo slide.
 */
export function packTasks(slide: Slide, taskIds: string[]): LayerPack {
  const want = new Set<string>();
  for (const id of taskIds) {
    const t = findLayer(slide, id);
    if (!t || t.kind !== 'task') continue;
    want.add(id);
    const role = linkRole(t);
    if (role && t.parent) {
      const sh = sharedTasksOf(slide, t.parent).find((s) => s.task?.shared?.role === role);
      if (sh) want.add(sh.id);
    }
  }
  const inPack = new Set<string>();
  for (const id of want) for (const l of layerTree(slide, id)) inPack.add(l.id);
  const layers = slide.layers.filter((l) => inPack.has(l.id)).map(clone);
  return { layers, triggers: triggersWithin(slide, idsOf(layers)) };
}

/** Tệp `.task.json` của một Task (kèm tài nguyên dùng tới). */
export function exportTaskFile(course: Course, slide: Slide, taskId: string): TaskFile | null {
  const task = findLayer(slide, taskId);
  if (!task || task.kind !== 'task') return null;
  const pack = packTasks(slide, [taskId]);
  return {
    storycraft: TASK_FILE,
    formatVersion: FORMAT_VERSION,
    name: task.name,
    ...pack,
    assets: pickAssets(course.library, pack.layers),
  };
}

/** Mẫu Layer Bài học từ bài học đang có: layer bài học + mọi Task (kể cả Task chung, layer phụ) + trigger. */
export function lessonTemplateOf(slide: Slide, lessonId: string, name: string): Template | null {
  const lesson = findLayer(slide, lessonId);
  if (!lesson || lesson.kind !== 'lesson') return null;
  const tree = layerTree(slide, lessonId).map(clone);
  // Layer phụ của chính layer bài học không đi theo (chỉ Task và cây của Task).
  const pack = packTasks(
    slide,
    tasksOf(slide, lessonId).map((t) => t.id),
  );
  const keep = new Set([lessonId, ...pack.layers.map((l) => l.id)]);
  const layers = tree.filter((l) => keep.has(l.id));
  return {
    id: newId('tp'),
    name,
    kind: 'lesson',
    lesson: { layers, triggers: pack.triggers },
  };
}

/** Task (cấp một) của mẫu bài học, theo thứ tự. */
export function lessonTemplateTasks(tpl: Template): Layer[] {
  const layers = tpl.lesson?.layers ?? [];
  const lesson = layers.find((l) => l.kind === 'lesson');
  return layers.filter((l) => l.kind === 'task' && (!lesson || l.parent === lesson.id));
}

/** Gói con của mẫu bài học: các Task đã tích kèm cây của từng Task (Task chung theo vai trò đi kèm nếu cần). */
export function lessonTemplatePack(tpl: Template, taskIds: string[]): LayerPack {
  const layers = tpl.lesson?.layers ?? [];
  const slide: Slide = {
    id: 'tmp',
    name: '',
    layers,
    triggers: (tpl.lesson?.triggers as Trigger[] | undefined) ?? [],
  };
  // Chỉ Task đã tích: không tự thêm Task chung người dùng đã bỏ tích (liên kết vai trò vẫn còn, Task chung cùng
  // vai trò ở bài đích sẽ nhận).
  const inPack = new Set<string>();
  for (const id of taskIds) for (const l of layerTree(slide, id)) inPack.add(l.id);
  const out = layers.filter((l) => inPack.has(l.id)).map(clone);
  return { layers: out, triggers: triggersWithin(slide, idsOf(out)) };
}

// ---------- Đổi id ----------

const prefixOf = (id: string) => (id.includes('_') ? id.slice(0, id.indexOf('_')) : 'x');

/**
 * Đổi mọi id của gói (layer, đối tượng, trigger, nhóm) sang id mới, và mọi chỗ trỏ tới chúng (parent, owner,
 * nguồn / đích trigger, khối, liên kết `<id>` / `<id>#n` / `<id>:<câu>`, ô thay, FreeQuiz…). Không sửa bản gốc.
 */
export function renewIds(pack: LayerPack): { pack: LayerPack; map: Map<string, string> } {
  const map = new Map<string, string>();
  const add = (id: string | null | undefined) => {
    if (id && !map.has(id)) map.set(id, newId(prefixOf(id)));
  };
  for (const l of pack.layers) {
    add(l.id);
    for (const o of l.objects) {
      add(o.id);
      add(o.group ?? null);
    }
  }
  for (const t of pack.triggers) add(t.id);
  const swap = (s: string): string => {
    const hit = map.get(s);
    if (hit) return hit;
    const m = /^([^#:]+)([#:].*)$/.exec(s);
    if (m && map.has(m[1])) return map.get(m[1])! + m[2];
    return s;
  };
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return swap(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) out[k] = walk(x);
      return out;
    }
    return v;
  };
  return { pack: walk(pack) as LayerPack, map };
}

// ---------- Đặt gói vào một bài học ----------

export interface PlaceResult {
  /** Layer thêm vào slide (đã đổi id, `parent` trỏ bài đích), theo thứ tự chèn. */
  layers: Layer[];
  triggers: Trigger[];
  /** Tài nguyên cần thêm vào thư viện (đã gộp bản trùng). */
  assets: Record<string, Asset>;
  /** Id mới của các Task cấp một đã thêm. */
  taskIds: string[];
  /** Tên Task chung bỏ qua vì bài đích đã có Task chung cùng vai trò. */
  reused: string[];
  /** Tên Task chung thành Task thường vì bài đích đã đủ số Task chung tối đa. */
  demoted: string[];
}

/**
 * Chuẩn bị gói để chèn vào bài học `lessonId` của `slide` (dữ liệu thường, không phải bản nháp): đổi id, gắn
 * `parent`, gộp tài nguyên với `library`. Task chung trùng vai trò với Task chung đã có thì bỏ (Task trỏ theo vai
 * trò vẫn chạy với Task chung đang có; bằng chứng trỏ vào bản bỏ đi thì gỡ). Quá 4 Task chung thì thành Task
 * thường.
 */
export function placePack(
  slide: Slide,
  lessonId: string,
  pack0: LayerPack,
  library: Record<string, Asset>,
  assets?: Record<string, Asset>,
): PlaceResult {
  const { pack } = renewIds(pack0);
  const srcLessons = new Set(
    pack.layers.filter((l) => l.kind === 'task' && l.parent).map((l) => l.parent!),
  );
  const have = sharedTasksOf(slide, lessonId);
  const haveRoles = new Set(have.map((s) => s.task?.shared?.role).filter(Boolean));
  let room = MAX_SHARED - have.length;
  const reused: string[] = [];
  const demoted: string[] = [];
  const drop = new Set<string>();
  for (const l of pack.layers) {
    if (l.kind !== 'task' || !l.parent || !srcLessons.has(l.parent)) continue;
    const sh = l.task?.shared;
    if (!sh) continue;
    if (sh.role && haveRoles.has(sh.role)) {
      reused.push(l.name);
      drop.add(l.id);
    } else if (room <= 0) {
      demoted.push(l.name);
      const t = { ...l.task };
      delete t.shared;
      l.task = t;
    } else {
      room -= 1;
      if (sh.role) haveRoles.add(sh.role);
    }
  }
  // Bỏ Task chung trùng vai trò kèm cây của nó.
  const dropSlide: Slide = { id: 'tmp', name: '', layers: pack.layers, triggers: [] };
  for (const id of [...drop]) for (const l of layerTree(dropSlide, id)) drop.add(l.id);
  let layers = pack.layers.filter((l) => !drop.has(l.id));
  const gone = new Set(
    pack.layers.filter((l) => drop.has(l.id)).flatMap((l) => [l.id, ...l.objects.map((o) => o.id)]),
  );
  layers = layers.map((l) => {
    if (l.kind === 'task' && l.parent && srcLessons.has(l.parent)) l = { ...l, parent: lessonId };
    if (gone.size && l.task?.links)
      l = {
        ...l,
        task: {
          ...l.task,
          links: l.task.links
            .map((x) =>
              x.q.startsWith('@')
                ? x
                : { ...x, target: x.target.filter((t) => !gone.has(targetObj(t))) },
            )
            .filter((x) => x.q.startsWith('@') || x.target.length),
        },
      };
    return l;
  });
  const triggers = pack.triggers.filter(
    (t) => !(t.source && gone.has(t.source)) && !(t.target && gone.has(t.target)),
  );
  const { add, map } = bringAssets(library, assets, layers);
  const placed = remapRefs(layers, map);
  return {
    layers: placed,
    triggers: remapRefs(triggers, map),
    assets: add,
    taskIds: placed.filter((l) => l.kind === 'task' && l.parent === lessonId).map((l) => l.id),
    reused,
    demoted,
  };
}

// ---------- Đọc tệp ----------

export type ReadResult<T> = { ok: true; value: T } | { ok: false; errors: string[] };

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Course tạm để kiểm cấu trúc của gói bằng đúng bộ kiểm course (schema + bất biến). */
function stubCourse(
  host: Course,
  extra: Partial<Course>,
  layers: Layer[],
  triggers: Trigger[],
): unknown {
  const parents = [
    ...new Set(layers.filter((l) => l.kind === 'task' && l.parent).map((l) => l.parent!)),
  ];
  const lessons: Layer[] = parents.map((id) => ({
    id,
    name: 'Bài học',
    base: false,
    kind: 'lesson',
    objects: [],
    lesson: { title: '' },
  }));
  return {
    formatVersion: FORMAT_VERSION,
    id: 'c_kiem',
    title: 'kiểm',
    frame: host.frame,
    theme: host.theme,
    library: {},
    ...extra,
    scenes: [
      {
        id: 'sc_kiem',
        name: 'kiểm',
        slides: [
          {
            id: 'sl_kiem',
            name: 'kiểm',
            layers: [
              { id: 'ly_kiem', name: 'Nền', base: true, kind: 'normal', objects: [] },
              ...lessons.slice(0, 1),
              ...layers,
            ],
            triggers,
          },
        ],
      },
    ],
  };
}

const versionError = (v: unknown) =>
  `formatVersion = ${JSON.stringify(v)} không được hỗ trợ (cần ${FORMAT_VERSION}).`;

/** Từ bản 11 chỉ thêm loại đối tượng: tệp xuất từ bản 10 trở đi đọc được nguyên. */
const readable = (v: unknown) => typeof v === 'number' && v >= 10 && v <= FORMAT_VERSION;

/** Đọc tệp `.task.json`: kiểm loại tệp, `formatVersion`, cấu trúc; lỗi thì không ghi gì. */
export function readTaskFile(text: string, host: Course): ReadResult<TaskFile> {
  const data = parse(text) as Partial<TaskFile> | undefined;
  if (!data || typeof data !== 'object' || data.storycraft !== TASK_FILE)
    return { ok: false, errors: ['Tệp không phải tệp Task của StoryCraft (.task.json).'] };
  if (!readable(data.formatVersion))
    return { ok: false, errors: [versionError(data.formatVersion)] };
  if (!Array.isArray(data.layers) || !Array.isArray(data.triggers))
    return { ok: false, errors: ['Tệp Task thiếu danh sách layer hoặc trigger.'] };
  const tasks = data.layers.filter((l) => l?.kind === 'task');
  if (!tasks.length) return { ok: false, errors: ['Tệp Task không có Task nào.'] };
  if (new Set(tasks.map((l) => l.parent)).size > 1)
    return { ok: false, errors: ['Các Task trong tệp phải cùng một bài học.'] };
  const v = validateCourse(
    stubCourse(
      host,
      { library: data.assets ?? {} },
      data.layers as Layer[],
      data.triggers as Trigger[],
    ),
  );
  if (!v.ok) return v;
  return {
    ok: true,
    value: {
      storycraft: TASK_FILE,
      formatVersion: FORMAT_VERSION,
      name: typeof data.name === 'string' ? data.name : 'Task',
      layers: data.layers as Layer[],
      triggers: data.triggers as Trigger[],
      assets: (data.assets ?? {}) as Record<string, Asset>,
    },
  };
}

/** Tệp `.mau.json` của các mẫu (mỗi mẫu kèm tài nguyên của nó). */
export function exportTemplatesFile(
  templates: Template[],
  library: Record<string, Asset>,
): TemplatesFile {
  return {
    storycraft: TEMPLATES_FILE,
    formatVersion: FORMAT_VERSION,
    templates: templates.map((t) => {
      const own = { ...(t.assets ?? {}), ...pickAssets(library, [t.objects, t.slide, t.lesson]) };
      const out = clone({ ...t });
      delete out.assets;
      return Object.keys(own).length ? { ...out, assets: own } : out;
    }),
  };
}

/** Đọc tệp `.mau.json`: kiểm loại tệp, `formatVersion`, cấu trúc từng mẫu; trả mẫu đã đổi id. */
export function readTemplatesFile(text: string, host: Course): ReadResult<Template[]> {
  const data = parse(text) as Partial<TemplatesFile> | undefined;
  if (!data || typeof data !== 'object' || data.storycraft !== TEMPLATES_FILE)
    return { ok: false, errors: ['Tệp không phải tệp mẫu của StoryCraft (.mau.json).'] };
  if (!readable(data.formatVersion))
    return { ok: false, errors: [versionError(data.formatVersion)] };
  if (!Array.isArray(data.templates) || !data.templates.length)
    return { ok: false, errors: ['Tệp mẫu không có mẫu nào.'] };
  const v = validateCourse(stubCourse(host, { templates: data.templates as Template[] }, [], []));
  if (!v.ok) return v;
  return {
    ok: true,
    value: (data.templates as Template[]).map((t) => ({ ...clone(t), id: newId('tp') })),
  };
}
