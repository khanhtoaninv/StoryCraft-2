// Hàm thuần đọc / dựng dữ liệu course. Không sửa course trực tiếp: mọi thay đổi đi qua store.edit.
import { newId } from './ids';
import type { Course, Layer, Obj, ObjType, Ratio, Scene, Slide, Theme, Trigger } from './types';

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
    formatVersion: 3,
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
    return c;
  });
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
  hotspotQuiz: 'Quiz vùng bấm',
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

/** Dựng đối tượng mới cỡ M, tâm tại (cx, cy) (mặc định giữa khung). */
export function makeObject(
  kind: InsertKind,
  frame: Course['frame'],
  cx?: number,
  cy?: number,
): Obj {
  const u = Math.min(frame.w, frame.h) / 1080;
  const spec: Record<InsertKind, { type: ObjType; w: number; h: number; extra?: Partial<Obj> }> = {
    text: { type: 'text', w: 600, h: 120, extra: { text: 'Text' } },
    image: {
      type: 'image',
      w: 400,
      h: 300,
      extra: { img: { items: [{ kind: 'color', shape: 'rect' }] } },
    },
    circle: {
      type: 'image',
      w: 300,
      h: 300,
      extra: { name: 'Tròn', img: { items: [{ kind: 'color', shape: 'circle' }] } },
    },
    photo: {
      type: 'image',
      w: 400,
      h: 300,
      extra: { name: 'Ảnh', img: { items: [{ kind: 'sample', shape: 'rect' }] } },
    },
    line: { type: 'line', w: 400, h: 24 },
    backdrop: { type: 'backdrop', w: frame.w / u, h: frame.h / u },
    // Nút Audio / Video mới: cỡ M (SPEC §3: Audio tròn 96, Video 171 × 96 cao bằng icon).
    audio: { type: 'audio', w: 96, h: 96, extra: { config: { src: null } } },
    video: { type: 'video', w: 171, h: 96, extra: { config: { src: null } } },
    // Icon mới: trong hình tròn nền sáng, cỡ M (xem ICON_SIZES ở app).
    icon: { type: 'icon', w: 96, h: 96, extra: { config: { icon: 'star', shape: 'circle' } } },
    // Icon Note (nhóm Nút, SPEC §3): Icon tròn biểu tượng ghi chú, bấm mở khung Note.
    note: {
      type: 'icon',
      w: 96,
      h: 96,
      extra: {
        name: 'Note',
        config: {
          icon: 'note',
          shape: 'circle',
          note: { title: 'Ghi chú', body: '', view: 'popup' },
        },
      },
    },
    button: { type: 'button', w: 360, h: 110, extra: { text: 'Button' } },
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
