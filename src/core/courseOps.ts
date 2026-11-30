// Hàm thuần đọc / dựng dữ liệu course. Không sửa course trực tiếp: mọi thay đổi đi qua store.edit.
import { autoBorder } from './autoStyle';
import { newId } from './ids';
import { kindRoom, layerKind } from './layerKinds';
import { FORMAT_VERSION } from './types';
import type {
  Box,
  Course,
  Layer,
  LayerKind,
  Obj,
  ObjStyle,
  ObjType,
  Ratio,
  Scene,
  Slide,
  Theme,
  Trigger,
} from './types';

export const RATIOS: Ratio[] = ['16:9', '4:3', '9:16', '3:4'];

/** Khung logic theo tỉ lệ; cạnh ngắn = 1080 (SPEC §2.1). */
export function frameFor(ratio: Ratio): Course['frame'] {
  const size: Record<Ratio, [number, number]> = {
    '16:9': [1920, 1080],
    '9:16': [1080, 1920],
    '4:3': [1440, 1080],
    '3:4': [1080, 1440],
  };
  const [w, h] = size[ratio];
  return { ratio, w, h };
}

export function newLayer(base: boolean, name?: string): Layer {
  return {
    id: newId('ly'),
    name: name ?? (base ? 'Base layer' : 'Layer'),
    base,
    kind: 'normal',
    owner: null,
    props: { hideOthers: false, blockBelow: true, closeButton: !base, pauseBase: false },
    bg: base
      ? { color: 'token:color.paper', opacity: 1, image: null }
      : { color: 'token:color.overlay', opacity: 0.8, image: null },
    box: null,
    media: null,
    objects: [],
  };
}

export function newSlide(name: string): Slide {
  return {
    id: newId('sl'),
    name,
    settings: { onRevisit: 'reset', transition: 'none', tools: {} },
    vars: [],
    layers: [newLayer(true)],
    triggers: [],
    trash: [],
  };
}

export function newScene(name: string): Scene {
  return { id: newId('sc'), name, slides: [newSlide('Slide 1')] };
}

export function newCourse(title: string, ratio: Ratio, theme: Theme): Course {
  return {
    formatVersion: FORMAT_VERSION,
    id: newId('c'),
    title,
    frame: frameFor(ratio),
    theme: structuredClone(theme),
    library: {},
    scenes: [newScene('Scene 1')],
    templates: [],
    status: 'draft',
    rev: 1,
    doneAt: null,
    from: null,
  };
}

export function allSlides(course: Course): Slide[] {
  return course.scenes.flatMap((s) => s.slides);
}

export function findSlide(course: Course, slideId: string) {
  for (let si = 0; si < course.scenes.length; si++) {
    const scene = course.scenes[si];
    const li = scene.slides.findIndex((s) => s.id === slideId);
    if (li >= 0) return { scene, slide: scene.slides[li], sceneIndex: si, slideIndex: li };
  }
  return null;
}

export function findLayer(slide: Slide, layerId: string): Layer | null {
  return slide.layers.find((l) => l.id === layerId) ?? null;
}

export function baseLayer(slide: Slide): Layer {
  return slide.layers.find((l) => l.base) ?? slide.layers[0];
}

export function findObj(layer: Layer, id: string): Obj | null {
  return layer.objects.find((o) => o.id === id) ?? null;
}

/** Con trực tiếp của một Block (hoặc đối tượng đặt thẳng trên layer khi parentId = null), theo thứ tự. */
export function childrenOf(layer: Layer, parentId: string | null): Obj[] {
  return layer.objects
    .map((o, i) => ({ o, i }))
    .filter(({ o }) => (o.parent ?? null) === parentId)
    .sort((a, b) => (a.o.order ?? 0) - (b.o.order ?? 0) || a.i - b.i)
    .map(({ o }) => o);
}

/**
 * Hình đang ở chế độ Block (SPEC §3, bản 2.1, `config.blockMode`): khung của Hình nhận thêm hình, text,
 * icon khác làm con tự do (`parent` = id Hình, `free: true`).
 */
export const isFrameImage = (o: Obj | null | undefined): boolean =>
  !!o && o.type === 'image' && o.config?.blockMode === true;

export function descendantIds(layer: Layer, id: string): string[] {
  const out: string[] = [];
  const walk = (pid: string) => {
    for (const o of layer.objects) {
      if (o.parent === pid) {
        out.push(o.id);
        walk(o.id);
      }
    }
  };
  walk(id);
  return out;
}

/** Chuỗi Block tổ tiên, từ cha gần nhất ra ngoài. */
export function ancestorIds(layer: Layer, id: string): string[] {
  const out: string[] = [];
  let cur = findObj(layer, id);
  while (cur?.parent) {
    out.push(cur.parent);
    cur = findObj(layer, cur.parent);
  }
  return out;
}

/** Số cấp Block lồng sâu nhất tính từ một Block (chính nó = 1). */
export function blockDepth(layer: Layer, id: string): number {
  const kids = layer.objects.filter((o) => o.parent === id && o.type === 'block');
  return 1 + Math.max(0, ...kids.map((k) => blockDepth(layer, k.id)));
}
export const MAX_BLOCK_DEPTH = 6;

/** Mở rộng danh sách id: thêm mọi con cháu, bỏ trùng, giữ thứ tự trong layer. */
export function withDescendants(layer: Layer, ids: string[]): string[] {
  const set = new Set(ids);
  for (const id of ids) for (const d of descendantIds(layer, id)) set.add(d);
  return layer.objects.filter((o) => set.has(o.id)).map((o) => o.id);
}

/** Bỏ những id có tổ tiên cũng nằm trong danh sách (chỉ giữ gốc của từng cây). */
export function rootsOnly(layer: Layer, ids: string[]): string[] {
  const set = new Set(ids);
  return ids.filter((id) => !ancestorIds(layer, id).some((a) => set.has(a)));
}

/** Sao chép đối tượng (kèm con cháu đã có trong danh sách) với id mới; nối lại parent và group. */
export function cloneObjects(objs: Obj[]): Obj[] {
  const idMap = new Map(objs.map((o) => [o.id, newId('o')]));
  const groupMap = new Map<string, string>();
  return objs.map((o) => {
    const c = structuredClone(o) as Obj;
    c.id = idMap.get(o.id)!;
    if (c.parent) c.parent = idMap.get(c.parent) ?? c.parent;
    if (c.group) {
      if (!groupMap.has(c.group)) groupMap.set(c.group, newId('g'));
      c.group = groupMap.get(c.group)!;
    }
    // FreeQuiz trỏ tới đối tượng cùng bản sao thì trỏ sang bản sao (mốc 10 đợt 7: mẫu có FreeQuiz).
    if (c.type === 'freequiz' && c.config) remapObjRefs(c.config, idMap);
    return c;
  });
}
function remapObjRefs(v: unknown, idMap: Map<string, string>) {
  if (Array.isArray(v)) v.forEach((x) => remapObjRefs(x, idMap));
  else if (v && typeof v === 'object') {
    const r = v as Record<string, unknown>;
    if (typeof r.obj === 'string' && idMap.has(r.obj)) r.obj = idMap.get(r.obj);
    for (const x of Object.values(r)) if (x && typeof x === 'object') remapObjRefs(x, idMap);
  }
}

export interface DeleteImpact {
  ownedLayers: Layer[];
  triggers: Trigger[];
}
/** Hậu quả khi xóa các đối tượng: layer sở hữu sẽ mất, trigger trỏ tới (SPEC §8.8). */
export function deleteImpact(slide: Slide, ids: string[]): DeleteImpact {
  const set = new Set(ids);
  return {
    ownedLayers: slide.layers.filter((l) => l.owner && set.has(l.owner)),
    triggers: slide.triggers.filter(
      (t) => (t.source && set.has(t.source)) || (t.target && set.has(t.target)),
    ),
  };
}

const TYPE_NAMES: Record<ObjType, string> = {
  block: 'Block',
  text: 'Text',
  image: 'Hình',
  line: 'Line',
  backdrop: 'Nền',
  audio: 'Audio',
  video: 'Video',
  icon: 'Icon',
  button: 'Nút',
  hotspot: 'Hotspot',
  contentCard: 'Content Card',
  quizCard: 'Quiz Card',
  pickOne: 'Chọn một',
  pickMany: 'Chọn nhiều',
  dragDrop: 'Kéo thả',
  textEntry: 'Nhập chữ',
  hotspotQuiz: 'Vùng bấm',
  freequiz: 'FreeQuiz',
  audioBar: 'Thanh phát',
  stageVideo: 'Video trong khung',
  imageStage: 'Ảnh có icon trong khung',
  mapTour: 'Bản đồ tham quan',
  script: 'Script',
};
export const typeName = (t: ObjType) => TYPE_NAMES[t];

export type InsertKind =
  | 'text'
  | 'image'
  | 'circle'
  | 'photo'
  | 'line'
  | 'backdrop'
  | 'audio'
  | 'video'
  | 'icon'
  | 'note'
  | 'button'
  | 'hotspot';

/** Kiểu đầu tiên của khối nút mới: màu viền và màu bóng là Auto (suy từ nền của chính khối). */
const BTN_STYLE: ObjStyle = { borderColor: 'auto', shadowColor: 'auto' };

/** Dựng đối tượng mới với cỡ mặc định của loại, tâm tại (cx, cy) (mặc định giữa khung). */
export function makeObject(
  kind: InsertKind,
  frame: Course['frame'],
  cx?: number,
  cy?: number,
): Obj {
  const u = Math.min(frame.w, frame.h) / 1080;
  const spec: Record<InsertKind, { type: ObjType; w: number; h: number; extra?: Partial<Obj> }> = {
    text: { type: 'text', w: 600, h: 120, extra: { text: 'Text' } },
    // Hình mới: tỉ lệ khung 4:3 (đợt dùng thử A2); Hình Tròn giữ 1:1.
    image: {
      type: 'image',
      w: 400,
      h: 300,
      extra: { img: { ratio: '4:3', items: [{}] } },
    },
    circle: {
      type: 'image',
      w: 300,
      h: 300,
      extra: { name: 'Tròn', img: { ratio: '1:1', shape: 'circle', items: [{}] } },
    },
    // Bản 7: không còn ảnh mẫu; "Ảnh" là Hình chưa có ảnh (thanh công cụ không còn nút này).
    photo: { type: 'image', w: 400, h: 300, extra: { img: { ratio: '4:3', items: [{}] } } },
    // Line mới: dày 1 (đợt dùng thử A3; thang 1–9).
    line: { type: 'line', w: 400, h: 24, extra: { style: { strokeW: 1 } } },
    backdrop: { type: 'backdrop', w: frame.w / u, h: frame.h / u },
    // Nút Audio / Video / Icon / Icon Note mới: cỡ S (đợt dùng thử 0.3): vuông 64, Video 114 × 64.
    // 0.10.32: khối nút mới luôn có viền, bóng (theme / công thức), màu viền + bóng là Auto, bấm có hiệu ứng.
    audio: { type: 'audio', w: 64, h: 64, extra: { config: { src: null }, style: BTN_STYLE } },
    video: { type: 'video', w: 114, h: 64, extra: { config: { src: null }, style: BTN_STYLE } },
    icon: {
      type: 'icon',
      w: 64,
      h: 64,
      extra: { config: { icon: 'star', shape: 'circle' }, style: BTN_STYLE },
    },
    // Icon Note (nhóm Nút, SPEC §3): Icon tròn biểu tượng ghi chú, bấm mở khung Note.
    note: {
      type: 'icon',
      w: 64,
      h: 64,
      extra: {
        name: 'Note',
        style: BTN_STYLE,
        config: {
          icon: 'note',
          shape: 'circle',
          note: { title: 'Ghi chú', body: '', view: 'popup' },
        },
      },
    },
    button: {
      type: 'button',
      w: 360,
      h: 110,
      extra: {
        text: 'Button',
        style: {
          ...BTN_STYLE,
          color: 'auto',
          borderW: autoBorder(Math.round(110 * u)),
          shadow: 'soft',
        },
      },
    },
    hotspot: { type: 'hotspot', w: 300, h: 200, extra: { config: { shape: 'rect' } } },
  };
  const s = spec[kind];
  const w = Math.round(s.w * u);
  const h = Math.round(s.h * u);
  return {
    id: newId('o'),
    type: s.type,
    name: typeName(s.type),
    x: Math.round((cx ?? frame.w / 2) - w / 2),
    y: Math.round((cy ?? frame.h / 2) - h / 2),
    w,
    h,
    rot: 0,
    hidden: false,
    locked: false,
    group: null,
    ...s.extra,
  };
}

/** Đổi tỉ lệ khung: co giãn mọi tọa độ đặt tay theo tỉ lệ (SPEC §2.1). Sửa trực tiếp bản nháp. */
export function rescaleCourse(draft: Course, ratio: Ratio): void {
  const next = frameFor(ratio);
  const sx = next.w / draft.frame.w;
  const sy = next.h / draft.frame.h;
  const scaleObj = (o: Obj) => {
    o.x = Math.round(o.x * sx);
    o.y = Math.round(o.y * sy);
    o.w = Math.round(o.w * sx);
    o.h = Math.round(o.h * sy);
  };
  for (const slide of allSlides(draft)) {
    for (const layer of slide.layers) {
      layer.objects.forEach(scaleObj);
      if (layer.box) {
        layer.box = {
          x: Math.round(layer.box.x * sx),
          y: Math.round(layer.box.y * sy),
          w: Math.round(layer.box.w * sx),
          h: Math.round(layer.box.h * sy),
        };
      }
    }
    slide.trash?.forEach(scaleObj);
  }
  draft.frame = next;
}

// ---------- Layer Bài học và Task (SPEC §6) ----------

/** Khung nội dung mặc định của bài học: chừa chỗ cho menu hai bên và tên bài (SPEC §6.3). */
export function defaultLessonBox(frame: Course['frame']): Box {
  // Đợt D–L 2: lề 30, cột menu 80, hở 30 mỗi bên (140); trên / dưới 30. Số đo theo cạnh ngắn 1080
  // (cùng nguồn với src/lecture/lessonLayout.ts; kiểm ở lessonLayout.test.ts).
  const u = Math.min(frame.w, frame.h) / 1080;
  const mx = Math.round(140 * u);
  const my = Math.round(30 * u);
  return { x: mx, y: my, w: frame.w - mx * 2, h: frame.h - my * 2 };
}

/** Dải trên của khung nội dung dành cho menu Task (cách mép trên 20 + nút 68), khung tham chiếu 1080. */
export const TASK_MENU_RESERVE = 88;
/** Lề trong và khoảng hở mặc định của khung bài học (đồng bộ 10, D2.2), khung tham chiếu 1080. */
export const LESSON_PAD = 20;
export const LESSON_GAP = 20;
/**
 * Hình học của Block gốc trong khung nội dung `box` (đồng bộ 10, D2.2): khung bài học giữ nguyên, nội dung
 * đặt trong khung cách 4 cạnh một lề `pad` (mặc định 20; menu Task nổi đè lên góc phải trên). Khung quá
 * nhỏ thì không chừa.
 */
export function taskRootBox(box: Box, frame: Course['frame'], pad = LESSON_PAD): Box {
  const p = Math.round((Math.max(0, pad) * Math.min(frame.w, frame.h)) / 1080);
  if (box.w - 2 * p < p || box.h - 2 * p < p) return { ...box };
  return { x: box.x + p, y: box.y + p, w: box.w - 2 * p, h: box.h - 2 * p };
}
/**
 * Chiều cao header của khung bài học (đợt 20, khung tham chiếu 1080): hai lần khoảng từ mép trên khung tới tâm
 * menu Task (cách mép 20, nút 56), = 96. Chỉ bài học có `lesson.header` (course mới).
 */
export const LESSON_HEADER = (20 + 56 / 2) * 2;
/**
 * Khung Block gốc của Task trong bài học `lesson` (theo lề của bài học). Bài học có header: Block gốc bắt đầu
 * dưới header, cách thêm một lề.
 */
export function lessonRootBox(lesson: Layer, frame: Course['frame']): Box {
  const box = lesson.box ?? { x: 0, y: 0, w: frame.w, h: frame.h };
  const pad = lesson.lesson?.shell?.pad ?? LESSON_PAD;
  if (!lesson.lesson?.header) return taskRootBox(box, frame, pad);
  const hh = Math.round((LESSON_HEADER * Math.min(frame.w, frame.h)) / 1080);
  if (box.h - hh < hh) return taskRootBox(box, frame, pad);
  return taskRootBox({ ...box, y: box.y + hh, h: box.h - hh }, frame, pad);
}

/** Layer phụ mới theo kiểu (kiểu cấp slide): tên, `media` mặc định đọc từ sổ đăng ký kiểu layer. */
export function newLayerOfKind(
  kind: LayerKind,
  frame: Course['frame'],
  n: number,
  header = false,
): Layer {
  if (kind === 'lesson') return newLesson(frame, undefined, header);
  const spec = layerKind(kind);
  const layer = newLayer(false, kind === 'normal' ? `Layer ${n}` : `${spec.label} ${n}`);
  layer.kind = kind;
  if (spec.media) layer.media = structuredClone(spec.media);
  return layer;
}

/**
 * Layer Bài học mới, chưa có Task (SPEC §6.3). `header` = course có thang chữ (course mới, đợt 20): bài học có
 * header chung cho Task, Task chung, Lesson plan, Take note.
 */
export function newLesson(frame: Course['frame'], title = 'Bài học', header = false): Layer {
  return {
    id: newId('ly'),
    name: 'Bài học',
    base: false,
    kind: 'lesson',
    owner: null,
    props: { hideOthers: false, blockBelow: true, pauseBase: false },
    bg: { color: 'token:color.overlay', opacity: 0.8, image: null },
    box: defaultLessonBox(frame),
    media: null,
    objects: [],
    lesson: header ? { title, header: true } : { title },
  };
}

/** Block gốc của Task: khóa vị trí, nằm trong khung nội dung của bài học trừ lề (`taskRootBox`). */
export function newRootBlock(box: Box, id = newId('o')): Obj {
  return {
    id,
    type: 'block',
    name: 'Block gốc',
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    rot: 0,
    hidden: false,
    locked: true,
    group: null,
    clip: false,
    layout: {
      mode: 'flex',
      dir: 'column',
      wrap: false,
      // Đợt dùng thử B1-02 / B2, 0.10.2: mọi Block (kể cả Block gốc của Task mới) lề 5, khoảng cách 20.
      gap: 20,
      padding: 5,
      justify: 'start',
      align: 'stretch',
    },
  };
}

/** Task tự do mới của một bài học: Block gốc kèm một Text tiêu đề (SPEC §6.5). */
export function newTask(lesson: Layer, frame: Course['frame'], name = 'Task mới'): Layer {
  const root = newRootBlock(lessonRootBox(lesson, frame));
  if (root.layout) root.layout.gap = lesson.lesson?.shell?.gap ?? LESSON_GAP;
  const title: Obj = {
    ...makeObject('text', frame),
    name: 'Tiêu đề',
    text: name,
    x: 0,
    y: 0,
    parent: root.id,
    order: 0,
    sizing: { w: 'fill', h: 'hug' },
  };
  return {
    id: newId('ly'),
    name,
    base: false,
    kind: 'task',
    parent: lesson.id,
    media: { onRevisit: 'reset' },
    objects: [root, title],
    task: { showAnswer: false, look: { bg: null, border: null }, hidden: false },
  };
}

/**
 * Layer Bài học liên quan: không truyền `layer` thì là bài học của slide (mỗi slide tối đa một);
 * truyền layer Task thì là bài học cha; truyền chính layer bài học thì trả về nó.
 */
export function lessonOf(slide: Slide, layer?: Layer | null): Layer | null {
  if (!layer) return slide.layers.find((l) => l.kind === 'lesson') ?? null;
  if (layer.kind === 'lesson') return layer;
  if (layer.kind !== 'task' || !layer.parent) return null;
  return slide.layers.find((l) => l.id === layer.parent && l.kind === 'lesson') ?? null;
}

/** Các Task của một bài học, theo thứ tự trong `slide.layers` (= thứ tự trên menu số). */
export function tasksOf(slide: Slide, lessonId: string): Layer[] {
  return slide.layers.filter((l) => l.kind === 'task' && l.parent === lessonId);
}

/** Khung nội dung đang áp cho layer: Task lấy khung của bài học cha; không có khung thì cả khung slide. */
export function boxOf(slide: Slide, layer: Layer, frame: Course['frame']): Box {
  const owner = layerKind(layer.kind).box === 'parent' ? lessonOf(slide, layer) : layer;
  return owner?.box ?? { x: 0, y: 0, w: frame.w, h: frame.h };
}

/** Block gốc của Task: đối tượng cấp ngoài cùng đầu tiên, phải là Block (SPEC §6.4). */
export function rootBlockOf(layer: Layer): Obj | null {
  const first = layer.objects.find((o) => (o.parent ?? null) === null);
  return first?.type === 'block' ? first : null;
}

/**
 * Block có nút phóng to khi dạy (đợt 23, sửa 0.10.24): mọi Block cấp 2, tức Block con trực tiếp của Block gốc của
 * Task. Block gốc (cấp 1) và Block cấp 3 trở xuống không có nút. Block tắt "Cho phóng to" (`config.zoom === false`)
 * thì bỏ (trừ khi `all`). Theo thứ tự trên trang.
 */
export function zoomBlocksOf(layer: Layer, all = false): Obj[] {
  if (layer.kind !== 'task') return [];
  const root = rootBlockOf(layer);
  if (!root) return [];
  return childrenOf(layer, root.id).filter(
    (o) => o.type === 'block' && (all || o.config?.zoom !== false),
  );
}

/** Layer sở hữu trực tiếp của một layer: layer có `owner` là đối tượng nằm trong layer đó. */
export function ownedLayersOf(slide: Slide, layer: Layer): Layer[] {
  const ids = new Set(layer.objects.map((o) => o.id));
  return slide.layers.filter((l) => !!l.owner && ids.has(l.owner));
}

/**
 * Cây layer đi cùng một layer, theo thứ tự trong slide: chính nó, các Task con (nếu là bài học) và
 * mọi layer sở hữu của các đối tượng trong cây (nhiều cấp). Nhân đôi và xóa layer chạy trên cây này.
 */
export function layerTree(slide: Slide, layerId: string): Layer[] {
  const root = findLayer(slide, layerId);
  if (!root) return [];
  const inTree = new Set([root.id]);
  const objIds = new Set(root.objects.map((o) => o.id));
  let grew = true;
  while (grew) {
    grew = false;
    for (const l of slide.layers) {
      if (inTree.has(l.id) || l.base) continue;
      const child = (l.parent && inTree.has(l.parent)) || (l.owner && objIds.has(l.owner));
      if (!child) continue;
      inTree.add(l.id);
      l.objects.forEach((o) => objIds.add(o.id));
      grew = true;
    }
  }
  return slide.layers.filter((l) => inTree.has(l.id));
}

/**
 * Đưa Block gốc của mọi Task về đúng khung nội dung của bài học, trừ dải menu Task (SPEC §6.5). Sửa trực tiếp bản nháp;
 * gọi trong cùng lần sửa khung để cả hai nằm trong một bước hoàn tác.
 */
export function syncTaskRoots(slide: Slide, lesson: Layer, frame: Course['frame']): void {
  const box = lessonRootBox(lesson, frame);
  const gap = lesson.lesson?.shell?.gap;
  for (const task of tasksOf(slide, lesson.id)) {
    const root = rootBlockOf(task);
    if (!root) continue;
    // Khoảng hở chỉnh ở khung bài học áp cho Block gốc của mọi Task (đồng bộ 10, D2.2).
    if (gap !== undefined && root.layout && root.layout.gap !== gap) root.layout.gap = gap;
    if (root.x !== box.x) root.x = box.x;
    if (root.y !== box.y) root.y = box.y;
    if (root.w !== box.w) root.w = box.w;
    if (root.h !== box.h) root.h = box.h;
  }
}

/**
 * Giữ luật "mọi đối tượng của Task nằm trong Block gốc" (SPEC §6.4 luật 6): đối tượng bị đặt thẳng
 * lên layer Task (chèn, dán, kéo ra khỏi Block…) được đưa vào Block gốc ở dạng "Tự do trong Block",
 * giữ nguyên vị trí trên màn thao tác. Sửa trực tiếp bản nháp; trả về true nếu có đổi.
 */
export function adoptStrays(layer: Layer): boolean {
  if (layer.kind !== 'task') return false;
  const root = rootBlockOf(layer);
  if (!root) return false;
  let order = Math.max(-1, ...childrenOf(layer, root.id).map((o) => o.order ?? 0));
  let changed = false;
  for (const o of layer.objects) {
    if (o.id === root.id || (o.parent ?? null) !== null) continue;
    o.parent = root.id;
    o.free = true;
    o.order = ++order;
    o.x = Math.round(o.x - root.x);
    o.y = Math.round(o.y - root.y);
    delete o.sizing;
    changed = true;
  }
  return changed;
}

/** Sao chép một slide với id mới; nối lại `parent`, `owner` của layer và nguồn / đích của trigger. */
export function cloneSlide(src: Slide): Slide {
  const c = structuredClone(src) as Slide;
  c.id = newId('sl');
  c.name = `${src.name} (bản sao)`;
  const map = new Map<string, string>();
  for (const l of c.layers) {
    map.set(l.id, (l.id = newId('ly')));
    const copies = cloneObjects(l.objects);
    l.objects.forEach((o, i) => map.set(o.id, copies[i].id));
    l.objects = copies;
  }
  for (const l of c.layers) {
    if (l.owner) l.owner = map.get(l.owner) ?? null;
    if (l.parent) l.parent = map.get(l.parent) ?? l.parent;
  }
  for (const t of c.triggers) {
    t.id = newId('t');
    if (t.source) t.source = map.get(t.source) ?? t.source;
    if (t.target) t.target = map.get(t.target) ?? t.target;
  }
  c.trash = [];
  return c;
}

export interface LayerTreeCopy {
  /** Bản sao của layer gốc đứng đầu, rồi các layer đi kèm theo thứ tự trong slide. */
  layers: Layer[];
  /** Bản sao các trigger có nguồn trong cây (nguồn và đích trỏ lại đúng bản sao). */
  triggers: Trigger[];
  rootId: string;
}
/**
 * Sao chép một layer kèm cây của nó (Task con, layer sở hữu) và các trigger có nguồn trong cây
 * (SPEC §6.7). id mới; `parent`, `owner`, nguồn và đích trỏ lại bản sao. Layer gốc của bản sao
 * không còn `owner` (đối tượng sở hữu nằm ngoài cây). `slide` phải là dữ liệu thường (không phải bản
 * nháp immer).
 */
export function cloneLayerTree(slide: Slide, layerId: string): LayerTreeCopy | null {
  const tree = layerTree(slide, layerId);
  const src = tree.find((l) => l.id === layerId);
  if (!src) return null;
  const map = new Map<string, string>();
  const copies = tree.map((l) => {
    const c = structuredClone(l) as Layer;
    c.id = newId('ly');
    map.set(l.id, c.id);
    c.base = false;
    c.objects = cloneObjects(c.objects);
    l.objects.forEach((o, i) => map.set(o.id, c.objects[i].id));
    return c;
  });
  for (const c of copies) {
    if (c.owner) c.owner = map.get(c.owner) ?? null;
    if (c.parent) c.parent = map.get(c.parent) ?? c.parent;
  }
  const root = copies[tree.indexOf(src)];
  root.name = `${src.name} (bản sao)`;
  if ('owner' in root) root.owner = null;
  const triggers = slide.triggers
    .filter((t) => !!t.source && map.has(t.source))
    .map((t) => ({
      ...structuredClone(t),
      id: newId('t'),
      source: map.get(t.source!)!,
      target: t.target ? (map.get(t.target) ?? t.target) : t.target,
    }));
  return { layers: [root, ...copies.filter((c) => c !== root)], triggers, rootId: root.id };
}

export interface LayerCopyPlan extends LayerTreeCopy {
  /** Vị trí chèn trong `slide.layers`. */
  at: number;
}
/**
 * Tính bản sao khi nhân đôi một layer: bản sao của Task đứng ngay sau bản gốc; layer khác đứng trên
 * cùng. Null nếu không nhân đôi được (không thấy layer, hoặc kiểu đã đủ số tối đa trên slide, ví dụ
 * Layer Bài học). `slide` phải là dữ liệu thường (không phải bản nháp immer) vì có sao chép sâu.
 */
export function planLayerCopy(slide: Slide, layerId: string): LayerCopyPlan | null {
  const src = findLayer(slide, layerId);
  if (!src || kindRoom(slide.layers, src.kind) < 1) return null;
  const copy = cloneLayerTree(slide, layerId);
  if (!copy) return null;
  const at = src.kind === 'task' ? slide.layers.indexOf(src) + 1 : slide.layers.length;
  return { ...copy, at };
}
/** Đặt bản sao đã tính vào slide (sửa trực tiếp bản nháp). */
export function insertLayerCopy(slide: Slide, plan: LayerCopyPlan): void {
  slide.layers.splice(plan.at, 0, ...plan.layers);
  slide.triggers.push(...plan.triggers);
}

export interface LayerImpact {
  /** Mọi layer sẽ mất: layer bị xóa và cây của nó. */
  layers: Layer[];
  /** Task con sẽ mất (khi xóa layer bài học). */
  tasks: Layer[];
  /** Layer phụ (layer sở hữu) sẽ mất. */
  owned: Layer[];
  /** Tổng số đối tượng trong các layer sẽ mất. */
  objects: number;
  /** Trigger có nguồn hoặc đích nằm trong các layer sẽ mất. */
  triggers: Trigger[];
}
/** Hậu quả khi xóa một layer (SPEC §6.7, §8.8): không để lại Task mồ côi, layer mồ côi, trigger treo. */
export function deleteLayerImpact(slide: Slide, layerId: string): LayerImpact {
  const layers = layerTree(slide, layerId);
  const ids = new Set(layers.flatMap((l) => [l.id, ...l.objects.map((o) => o.id)]));
  const rest = layers.filter((l) => l.id !== layerId);
  const child = (l: Layer) => l.kind === 'task' && l.parent === layerId;
  return {
    layers,
    tasks: rest.filter(child),
    owned: rest.filter((l) => !child(l)),
    objects: layers.reduce((n, l) => n + l.objects.length, 0),
    triggers: slide.triggers.filter(
      (t) => (!!t.source && ids.has(t.source)) || (!!t.target && ids.has(t.target)),
    ),
  };
}

/** Xóa một layer kèm cây của nó và các trigger liên quan (sửa trực tiếp bản nháp). Layer nền không xóa. */
export function removeLayerTree(slide: Slide, layerId: string): boolean {
  const layer = findLayer(slide, layerId);
  if (!layer || layer.base) return false;
  const impact = deleteLayerImpact(slide, layerId);
  const gone = new Set(impact.layers.map((l) => l.id));
  const trig = new Set(impact.triggers.map((t) => t.id));
  slide.layers = slide.layers.filter((l) => !gone.has(l.id));
  slide.triggers = slide.triggers.filter((t) => !trig.has(t.id));
  return true;
}

/**
 * Dời một layer tới trước vị trí `index` của `slide.layers` (sửa trực tiếp bản nháp). Layer nền đứng
 * yên ở đầu mảng. Task chỉ đổi thứ tự giữa các Task cùng bài học: thả ra ngoài thì từ chối (false).
 * Dời layer bài học thì các Task con đi theo, đứng ngay sau nó. Layer khác không chen được vào giữa
 * một bài học và các Task của nó (thả vào đó thì đứng sau Task cuối).
 */
export function moveLayerIn(slide: Slide, layerId: string, index: number): boolean {
  const layers = slide.layers;
  const from = layers.findIndex((l) => l.id === layerId);
  if (from < 0 || layers[from].base) return false;
  const layer = layers[from];
  if (layer.kind === 'task') {
    const sibs = layers
      .map((l, i) => ({ l, i }))
      .filter(({ l }) => l.kind === 'task' && l.parent === layer.parent);
    const first = sibs[0].i;
    const last = sibs[sibs.length - 1].i;
    if (index < first || index > last + 1) return false;
    const order = sibs.map(({ l }) => l).filter((l) => l !== layer);
    order.splice(sibs.filter(({ l, i }) => l !== layer && i < index).length, 0, layer);
    sibs.forEach(({ i }, k) => {
      layers[i] = order[k];
    });
    return true;
  }
  const kids = layer.kind === 'lesson' ? tasksOf(slide, layer.id) : [];
  const moving = new Set<Layer>([layer, ...kids]);
  const rest = layers.filter((l) => !moving.has(l));
  let at = Math.max(
    1,
    Math.min(layers.slice(0, index).filter((l) => !moving.has(l)).length, rest.length),
  );
  // Không chen vào giữa một bài học và các Task của nó: lùi xuống sau Task cuối.
  while (at < rest.length && rest[at].kind === 'task') at++;
  rest.splice(at, 0, layer, ...kids);
  slide.layers = rest;
  return true;
}
