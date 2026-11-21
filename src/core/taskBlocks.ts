// Khối và bố cục khôi phục được của Task (mốc 10 đợt 6; kế hoạch mốc 10 mục 5.2–5.3). Task có `task.blocks`
// (khối có id cố định trỏ tới đối tượng thật) đổi bố cục được: bố cục chỉ xếp khối vào các màn của Block gốc.
// Rời một bố cục thì cách xếp của nó (màn, chỗ, ẩn / hiện, cỡ) được chụp lại vào `task.layout.byLayout`;
// quay lại thì dựng đúng như cũ. Nội dung nằm ở đối tượng nên sửa ở bố cục nào cũng thấy ở mọi bố cục.
// Khối không có chỗ ở bố cục mới thì ẩn, không xóa. Hàm thuần, sửa thẳng bản nháp layer.
import { childrenOf, rootBlockOf } from './courseOps';
import { newId } from './ids';
import { applyRootLayout, rootPanes, type RootPreset } from './taskLayout';
import type { BlockLayout, Layer, Obj, Sizing, TaskData } from './types';

/** Vai trò của khối. */
export type BlockRole =
  | 'title'
  | 'image'
  | 'caption'
  | 'prompt'
  | 'audio'
  | 'passage'
  | 'content'
  | 'questions'
  | 'extra';
export const ROLE_LABEL: Record<BlockRole, string> = {
  title: 'Tiêu đề',
  image: 'Ảnh toàn bài',
  caption: 'Chú thích ảnh',
  prompt: 'Đề',
  // Mốc 10 đợt 7: âm của bài nghe; bài đọc / khung từ / đoạn văn dùng chung cho mọi câu.
  audio: 'Âm thanh',
  passage: 'Bài đọc',
  // Mốc 10 đợt 8: phần trình bày của dạng trình bày thông tin (hội thoại, bảng từ, sơ đồ…).
  content: 'Nội dung',
  questions: 'Câu hỏi',
  extra: 'Giải thích',
};

export interface TaskLayoutDef {
  id: string;
  label: string;
  /** Mẫu bố cục của Block gốc (số màn, tỉ lệ). */
  root: RootPreset;
  /** Vai trò xếp vào từng màn, theo thứ tự. Vai trò không có ở đây thì khối ẩn. */
  panes: BlockRole[][];
}
const TEXT: BlockRole[] = ['title', 'prompt', 'audio', 'passage', 'content', 'questions', 'extra'];
export const TASK_LAYOUTS: TaskLayoutDef[] = [
  {
    id: 'top',
    label: 'Ảnh trên',
    root: 'one',
    panes: [
      ['title', 'image', 'caption', 'prompt', 'audio', 'passage', 'content', 'questions', 'extra'],
    ],
  },
  { id: 'left', label: 'Ảnh trái', root: 'two-40', panes: [['image', 'caption'], TEXT] },
  { id: 'right', label: 'Ảnh phải', root: 'two-60', panes: [TEXT, ['image', 'caption']] },
  { id: 'text', label: 'Không ảnh', root: 'one', panes: [TEXT] },
  // Mốc 10 đợt 7: bài đọc một bên, câu hỏi một bên (chỉ Task có khối Bài đọc).
  {
    id: 'read',
    label: 'Bài đọc trái',
    root: 'two-50',
    panes: [['passage'], ['title', 'prompt', 'audio', 'content', 'questions', 'extra']],
  },
];
/** Bố cục dùng được cho Task: "Bài đọc trái" chỉ khi Task có khối Bài đọc. */
export function layoutsFor(layer: Layer): TaskLayoutDef[] {
  const roles = new Set(liveBlocks(layer).map((b) => b.role));
  return TASK_LAYOUTS.filter((l) => l.id !== 'read' || roles.has('passage'));
}
export const taskLayoutDef = (id: string) =>
  TASK_LAYOUTS.find((l) => l.id === id) ?? TASK_LAYOUTS[0];

/** Cỡ ảnh toàn bài. */
export type ImgSize = 'S' | 'M' | 'L';
export const IMG_SIZES: { id: ImgSize; label: string }[] = [
  { id: 'S', label: 'Nhỏ' },
  { id: 'M', label: 'Vừa' },
  { id: 'L', label: 'Lớn' },
];
/** Bề rộng màn ảnh (phần 10) ở bố cục hai màn; chiều cao ảnh (đơn vị logic) ở bố cục một màn. */
const IMG_GROW: Record<ImgSize, number> = { S: 3, M: 4, L: 5 };
const IMG_H: Record<ImgSize, number> = { S: 220, M: 340, L: 460 };

/** Cách xếp đã chụp của một bố cục. */
interface Arrangement {
  /** Bố cục của Block gốc. */
  root?: BlockLayout;
  /** Các màn (Block con trong luồng của Block gốc, không phải khối), chép nguyên. */
  frame: Obj[];
  /** Chỗ của mọi đối tượng khác: cha, thứ tự, ẩn, cỡ. */
  place: Record<string, Place>;
  /** Thứ tự đối tượng trong layer (để quay lại đúng y hệt). */
  ids: string[];
}
interface Place {
  parent: string | null;
  order?: number;
  hidden?: boolean;
  sizing?: Sizing;
  box: [number, number, number, number];
}
interface LayoutOpts {
  img?: ImgSize;
  /** Id các màn do bố cục dựng. */
  panes?: string[];
  arr?: Arrangement;
}

type ByLayout = NonNullable<TaskData['layout']>['byLayout'];
const clone = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));

/** Khối còn trỏ tới đối tượng có thật. */
export function liveBlocks(layer: Layer): { id: string; role: BlockRole; obj: Obj }[] {
  return (layer.task?.blocks ?? []).flatMap((b) => {
    const obj = layer.objects.find((o) => o.id === b.obj);
    return obj ? [{ id: b.id, role: b.role as BlockRole, obj }] : [];
  });
}
/** Task đổi bố cục được (có khối và bố cục; T9: Task cũ / Task tự do không có). */
export const hasBlocks = (layer: Layer | null | undefined): boolean =>
  layer?.kind === 'task' && !!layer.task?.layout && liveBlocks(layer).length > 0;
export const activeLayout = (layer: Layer): string => layer.task?.layout?.active ?? 'top';
const optsOf = (layer: Layer, id: string): LayoutOpts =>
  (layer.task?.layout?.byLayout?.[id] ?? {}) as LayoutOpts;
export const imgSizeOf = (layer: Layer): ImgSize => optsOf(layer, activeLayout(layer)).img ?? 'M';

/**
 * Mức cỡ ảnh đúng với cỡ thật đang có (D6-03): người soạn kéo tay chia vùng / kéo cỡ ảnh thì cỡ không còn
 * khớp mức nào, trả về null (Panel không đánh dấu mức nào, ghi "đang chỉnh tay").
 */
export function imgSizeNow(layer: Layer): ImgSize | null {
  const panes = rootPanes(layer);
  const def = taskLayoutDef(activeLayout(layer));
  const img = liveBlocks(layer).find((b) => b.role === 'image')?.obj;
  if (panes && panes.length === 2) {
    const i = def.panes.findIndex((p) => p.includes('image'));
    if (i < 0) return imgSizeOf(layer);
    const g = panes.map((p) => p.sizing?.grow ?? 1);
    const share = (10 * g[i]) / (g[0] + g[1] || 1);
    return IMG_SIZES.find((s) => Math.abs(IMG_GROW[s.id] - share) < 0.05)?.id ?? null;
  }
  if (!img) return imgSizeOf(layer);
  if (img.sizing?.h === 'fixed' || !img.sizing)
    return IMG_SIZES.find((s) => Math.abs(IMG_H[s.id] - img.h) < 1)?.id ?? null;
  return null;
}

/** Khối đang ẩn ở bố cục hiện tại. */
export const hiddenBlocks = (layer: Layer) => liveBlocks(layer).filter((b) => b.obj.hidden);

/** Màn do bố cục dựng (id lưu ở `byLayout[đang dùng].panes`); Block người soạn tự thêm không tính. */
function frameOf(layer: Layer, root: Obj): Obj[] {
  const ids = new Set(optsOf(layer, activeLayout(layer)).panes ?? []);
  return childrenOf(layer, root.id).filter((o) => ids.has(o.id));
}

function capture(layer: Layer, root: Obj): Arrangement {
  const frame = frameOf(layer, root);
  const skip = new Set([root.id, ...frame.map((o) => o.id)]);
  const place: Arrangement['place'] = {};
  for (const o of layer.objects) {
    if (skip.has(o.id)) continue;
    place[o.id] = {
      parent: o.parent ?? null,
      ...(o.order !== undefined ? { order: o.order } : {}),
      ...(o.hidden !== undefined ? { hidden: o.hidden } : {}),
      ...(o.sizing ? { sizing: clone(o.sizing) } : {}),
      box: [o.x, o.y, o.w, o.h],
    };
  }
  return {
    root: clone(root.layout),
    frame: clone(frame),
    place,
    ids: layer.objects.map((o) => o.id),
  };
}

/** Bỏ các màn của bố cục đang có; đối tượng trong màn chuyển về Block gốc (giữ thứ tự). */
function clearFrame(layer: Layer, root: Obj) {
  const frame = frameOf(layer, root);
  if (!frame.length) return;
  let n = Math.max(
    -1,
    ...childrenOf(layer, root.id)
      .filter((o) => !o.free)
      .map((o) => o.order ?? 0),
  );
  for (const pane of frame)
    for (const k of childrenOf(layer, pane.id)) {
      k.parent = root.id;
      if (!k.free) k.order = ++n;
    }
  const gone = new Set(frame.map((o) => o.id));
  layer.objects = layer.objects.filter((o) => !gone.has(o.id));
}

function restore(layer: Layer, root: Obj, arr: Arrangement) {
  clearFrame(layer, root);
  layer.objects.push(...clone(arr.frame).map((p) => ({ ...p, parent: root.id })));
  if (arr.root) root.layout = clone(arr.root);
  const ids = new Set(layer.objects.map((o) => o.id));
  for (const o of layer.objects) {
    const p = arr.place[o.id];
    if (!p) continue;
    o.parent = p.parent && ids.has(p.parent) ? p.parent : root.id;
    if (p.order !== undefined) o.order = p.order;
    else delete o.order;
    if (p.hidden !== undefined) o.hidden = p.hidden;
    else delete o.hidden;
    if (p.sizing) o.sizing = clone(p.sizing);
    else delete o.sizing;
    [o.x, o.y, o.w, o.h] = p.box;
  }
  // Đối tượng thêm sau khi rời bố cục này mà cha đã mất: về Block gốc.
  for (const o of layer.objects) if (o.parent && !ids.has(o.parent)) o.parent = root.id;
  const at = new Map(arr.ids.map((id, i) => [id, i]));
  layer.objects.sort((a, b) => (at.get(a.id) ?? 1e9) - (at.get(b.id) ?? 1e9));
}

/** Đặt cỡ ảnh toàn bài trên cách xếp hiện tại (không dựng lại). */
function applyImgSize(layer: Layer, def: TaskLayoutDef, size: ImgSize) {
  const panes = rootPanes(layer);
  const img = liveBlocks(layer).find((b) => b.role === 'image')?.obj;
  if (panes && panes.length === 2) {
    const imgPane = def.panes.findIndex((p) => p.includes('image'));
    const g = IMG_GROW[size];
    panes.forEach((p, i) => {
      p.sizing = { ...(p.sizing ?? {}), grow: i === imgPane ? g : 10 - g };
    });
    if (img) img.sizing = { w: 'fill', h: 'fill' };
  } else if (img) img.sizing = { w: 'fill', h: 'fixed' };
  if (img && !panes) img.h = IMG_H[size];
}

/** Dựng bố cục lần đầu; trả về id các màn đã dựng. */
function generate(layer: Layer, root: Obj, def: TaskLayoutDef, size: ImgSize): string[] {
  clearFrame(layer, root);
  applyRootLayout(layer, def.root);
  const panes = rootPanes(layer) ?? [root];
  const blocks = liveBlocks(layer);
  const placed = new Set<string>();
  def.panes.forEach((roles, pi) => {
    const pane = panes[Math.min(pi, panes.length - 1)];
    let n = 0;
    for (const role of roles)
      for (const b of blocks.filter((x) => x.role === role)) {
        b.obj.parent = pane.id;
        b.obj.order = n++;
        b.obj.hidden = false;
        placed.add(b.obj.id);
      }
    // Đối tượng khác trong luồng của màn này xếp sau các khối, giữ thứ tự cũ.
    const rest = childrenOf(layer, pane.id).filter((o) => !o.free && !placed.has(o.id));
    for (const o of rest) o.order = n++;
  });
  for (const b of blocks) if (!placed.has(b.obj.id)) b.obj.hidden = true;
  applyImgSize(layer, def, size);
  return panes.filter((p) => p !== root).map((p) => p.id);
}

/** Đổi bố cục của Task có khối (một bước hoàn tác do lời gọi bọc trong `edit`). Trả về true nếu có đổi. */
export function setTaskLayout(layer: Layer, id: string): boolean {
  const root = rootBlockOf(layer);
  const task = layer.task;
  if (!root || !task || !hasBlocks(layer) || !TASK_LAYOUTS.some((l) => l.id === id)) return false;
  const cur = activeLayout(layer);
  if (cur === id) return false;
  const by = { ...(task.layout?.byLayout ?? {}) } as Record<string, LayoutOpts>;
  by[cur] = { ...(by[cur] ?? {}), arr: capture(layer, root) };
  const saved = by[id]?.arr;
  if (saved) restore(layer, root, saved);
  const panes = saved
    ? saved.frame.map((p) => p.id)
    : generate(layer, root, taskLayoutDef(id), by[id]?.img ?? 'M');
  by[id] = { ...(by[id] ?? {}), panes };
  task.layout = { active: id, byLayout: by as unknown as ByLayout };
  return true;
}

/** Đặt cỡ ảnh toàn bài của bố cục đang dùng. */
export function setImgSize(layer: Layer, size: ImgSize): boolean {
  const task = layer.task;
  if (!task?.layout || !hasBlocks(layer)) return false;
  const id = activeLayout(layer);
  applyImgSize(layer, taskLayoutDef(id), size);
  const by = { ...task.layout.byLayout } as Record<string, LayoutOpts>;
  by[id] = { ...(by[id] ?? {}), img: size };
  task.layout = { active: id, byLayout: by as unknown as ByLayout };
  return true;
}

/**
 * Bật / tắt chú thích ảnh: chưa có thì thêm Text "Chú thích" ngay sau ảnh (khối vai trò `caption`); có rồi thì
 * ẩn / hiện (không xóa).
 */
export function toggleCaption(layer: Layer, makeText: () => Obj): boolean {
  const task = layer.task;
  if (!task || !hasBlocks(layer)) return false;
  const blocks = liveBlocks(layer);
  const cap = blocks.find((b) => b.role === 'caption');
  if (cap) {
    cap.obj.hidden = !cap.obj.hidden;
    return true;
  }
  const img = blocks.find((b) => b.role === 'image')?.obj;
  if (!img) return false;
  const text: Obj = {
    ...makeText(),
    name: 'Chú thích',
    text: 'Chú thích ảnh',
    parent: img.parent ?? null,
    order: (img.order ?? 0) + 0.5,
    sizing: { w: 'fill', h: 'hug' },
  };
  layer.objects.splice(layer.objects.indexOf(img) + 1, 0, text);
  // Đánh lại thứ tự liền nhau trong màn của ảnh.
  childrenOf(layer, img.parent ?? null)
    .filter((o) => !o.free)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .forEach((o, i) => {
      o.order = i;
    });
  task.blocks = [...(task.blocks ?? []), { id: newId('bk'), role: 'caption', obj: text.id }];
  return true;
}

/** Khối khởi đầu của Task dạng phổ thông: gắn vai trò cho đối tượng và dựng bố cục đầu. */
/**
 * Màn nhận đối tượng thêm vào Task có khối khi người soạn không chọn Block nào (D7-10): màn chứa vai trò
 * "Thêm" của bố cục đang dùng (không có thì màn chứa câu hỏi), không phải cuối Block gốc.
 */
export function blockInsertHost(layer: Layer): Obj | null {
  if (!hasBlocks(layer)) return null;
  const root = rootBlockOf(layer);
  if (!root) return null;
  const def = taskLayoutDef(activeLayout(layer));
  const panes = rootPanes(layer) ?? [root];
  let i = def.panes.findIndex((p) => p.includes('extra'));
  if (i < 0) i = def.panes.findIndex((p) => p.includes('questions'));
  return panes[Math.max(0, Math.min(i, panes.length - 1))] ?? root;
}
/** Ghi đối tượng mới thành khối riêng (vai trò "Thêm") để đổi bố cục vẫn giữ chỗ (D7-10). */
export function addExtraBlocks(layer: Layer, ids: string[]) {
  const task = layer.task;
  if (!task?.blocks || !ids.length) return;
  task.blocks = [...task.blocks, ...ids.map((obj) => ({ id: newId('bk'), role: 'extra', obj }))];
}

export function initBlocks(layer: Layer, roles: { obj: string; role: BlockRole }[], first = 'top') {
  const root = rootBlockOf(layer);
  if (!root) return;
  layer.task = {
    ...(layer.task ?? {}),
    blocks: roles.map((r) => ({ id: newId('bk'), role: r.role, obj: r.obj })),
    layout: { active: first, byLayout: {} },
  };
  const panes = generate(layer, root, taskLayoutDef(first), 'M');
  layer.task.layout = { active: first, byLayout: { [first]: { panes } } };
}
