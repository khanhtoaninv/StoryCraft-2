// Bộ lệnh soạn thảo. Mọi thay đổi dữ liệu gọi store.edit (hàm chỉnh sửa trung tâm, SPEC §1.4).
import { bringAssets, findSameAsset, remapRefs, withHash } from '../core/assetHash';
import { syncedSizes, type TextSize } from '../core/autoStyle';
import { DEFAULT_TYPE, discasBase, ROOMS, typeOf } from '../core/typeScale';
import {
  ancestorIds,
  blockDepth,
  childrenOf,
  cloneObjects,
  cloneSlide,
  deleteImpact,
  deleteLayerImpact,
  descendantIds,
  findLayer,
  findObj,
  findSlide,
  insertLayerCopy,
  isFrameImage,
  makeObject,
  MAX_BLOCK_DEPTH,
  moveLayerIn,
  newLayer,
  newScene,
  newSlide,
  newTask,
  planLayerCopy,
  removeLayerTree,
  rescaleCourse,
  rootBlockOf,
  rootsOnly,
  tasksOf,
  typeName,
  withDescendants,
  type InsertKind,
} from '../core/courseOps';
import { QUESTION_LEVEL } from '../core/cardParts';
import { newId } from '../core/ids';
import { kindRoom, layerKind } from '../core/layerKinds';
import { draftLayer, draftSlide } from '../core/store';
import { lastPaneOf } from '../core/taskLayout';
import { addExtraBlocks, blockInsertHost, hasBlocks } from '../core/taskBlocks';
import { rootPanes } from '../core/taskLayout';
import { applySplitWeights, fillBlock } from '../core/blockSplit';
import { MAX_ITEMS } from '../core/types';
import type {
  Asset,
  BlockLayout,
  Course,
  ImageItem,
  ImageRatio,
  Layer,
  Obj,
  ObjStyle,
  Ratio,
  Slide,
  Template,
  TemplateSlot,
  Theme,
} from '../core/types';
import { applyPreset, cardPreset, makeCard, setPath, type CardData } from '../lecture/card/model';
import type { QuizData } from '../lecture/card/quiz';
import { applyQuizPreset, makeQuiz, quizPreset } from '../lecture/card/quizModel';
import {
  canBeAnswer,
  freeQuizUsing,
  newFQuestion,
  pruneFreeQuiz,
  refsFromSelection,
  type FQuestion,
  type FreeQuizConfig,
} from '../lecture/card/freeQuizLogic';
import { unit } from '../lecture/theme';
import { BLOCK_LOOK_KEYS, SYNC_KEYS, ownStyle } from '../lecture/style';
import { confirmDialog, toast } from '../ui/overlay';
import { readPref } from '../ui/prefs';
import { store } from './ctx';
import { myTemplates, removeMyTemplate, saveMyTemplate, updateMyTemplate } from './templateLib';
import { distinctTags, parseFreeTags } from '../core/templateTags';
import { askSaveTemplate, fillTemplate } from './slotFill';
import { remapSlots, writeSlot } from '../core/templateSlots';
import { ASSET_TRASH_DAYS, assetUsage, expiredAssets, unusedAssets } from '../core/assetUsage';
import { infoEditStore } from './infoEdit';
import { geom, union, type Rect } from './geom';
import { revealInPanel } from './reveal';
import { manualCount, normalizeLayer } from './normalizeLogic';

type Trashed = Obj & { trashLayer?: string };

const cur = () => {
  const s = store.getState();
  return { s, course: store.course, slide: store.slide, layer: store.layer };
};
const here = () => {
  const s = store.getState();
  return { slideId: s.slideId, layerId: s.layerId };
};
/** Sửa layer đang soạn. */
function editLayer(label: string, fn: (layer: Layer, draft: Course) => void, merge?: string) {
  const { slideId, layerId } = here();
  return store.edit(
    label,
    (d) => {
      const l = draftLayer(d, slideId, layerId);
      fn(l, d);
      pruneLayer(l);
    },
    { merge },
  );
}
/** FreeQuiz bỏ tham chiếu tới đối tượng / nhóm / ô trống đã mất (xóa, bỏ nhóm, sửa chữ). */
function pruneLayer(l: Layer) {
  for (const o of l.objects) if (o.type === 'freequiz') pruneFreeQuiz(o, l.objects);
}

/** Đánh lại `order` = 0, 1, 2… cho con của một Block. */
function renumber(layer: Layer, parentId: string) {
  childrenOf(layer, parentId).forEach((o, i) => {
    o.order = i;
  });
}
/** Xếp lại các đối tượng đặt thẳng trên layer theo thứ tự mới (thứ tự vẽ = thứ tự mảng). */
function reorderTop(layer: Layer, ordered: Obj[]) {
  const slots = layer.objects
    .map((o, i) => ((o.parent ?? null) === null ? i : -1))
    .filter((i) => i >= 0);
  slots.forEach((slot, k) => {
    layer.objects[slot] = ordered[k];
  });
}
const isFree = (o: Obj) => !o.parent || !!o.free;

// ---------- Chọn ----------

/** id Block gốc nếu layer là Task (SPEC §6.5); layer khác thì null. */
export function taskRootId(layer: Layer): string | null {
  return layer.kind === 'task' ? (rootBlockOf(layer)?.id ?? null) : null;
}
/** Cấp chứa đối tượng "ngoài cùng" của layer: Block gốc với Task, cấp layer (null) với layer khác. */
export const topScope = (layer: Layer): string | null => taskRootId(layer);

/** Đối tượng thực sự được chọn khi bấm vào `id`, theo cấp đang "vào trong" (SPEC §8.4). */
export function targetFor(layer: Layer, id: string, scope: string | null): string {
  const path = [id, ...ancestorIds(layer, id)];
  // Block gốc của Task là nền của Task, không phải một cấp chọn: bấm con của nó là chọn thẳng con.
  if (path.length > 1 && path[path.length - 1] === taskRootId(layer)) path.pop();
  if (scope) {
    const i = path.indexOf(scope);
    if (i > 0) return path[i - 1];
    if (i === 0) return scope;
  }
  return path[path.length - 1];
}

export function clickSelect(id: string, additive: boolean) {
  const { s, layer } = cur();
  const target = targetFor(layer, id, s.scope);
  const obj = findObj(layer, target);
  if (!obj) return;
  const parent = obj.parent ?? null;
  let ids = [target];
  let groupScope = s.groupScope;
  if (obj.group && obj.group !== s.groupScope) {
    ids = layer.objects.filter((o) => o.group === obj.group).map((o) => o.id);
    groupScope = null;
  } else if (!obj.group) groupScope = null;
  if (additive) {
    const has = ids.every((i) => s.sel.includes(i));
    ids = has
      ? s.sel.filter((i) => !ids.includes(i))
      : [...s.sel, ...ids.filter((i) => !s.sel.includes(i))];
  }
  store.select(ids, { scope: parent, groupScope });
}

/** Chọn thẳng một đối tượng (từ cây ở thanh bên): vào đúng cấp chứa nó. */
export function selectDirect(id: string, additive = false) {
  const { s, layer } = cur();
  const obj = findObj(layer, id);
  if (!obj) return;
  const ids = additive
    ? s.sel.includes(id)
      ? s.sel.filter((i) => i !== id)
      : [...s.sel, id]
    : [id];
  store.select(ids, { scope: obj.parent ?? null, groupScope: obj.group ?? null });
}

/** Bấm đúp: vào trong Block / nhóm, hoặc sửa chữ tại chỗ. */
export function enterObject(id: string) {
  const { s, layer } = cur();
  const target = targetFor(layer, id, s.scope);
  const obj = findObj(layer, target);
  if (!obj) return;
  if (obj.group && obj.group !== s.groupScope) {
    store.select([target], { scope: obj.parent ?? null, groupScope: obj.group });
    return;
  }
  if (obj.type === 'block') {
    const path = [id, ...ancestorIds(layer, id)];
    const i = path.indexOf(target);
    if (i > 0) store.select([path[i - 1]], { scope: target, groupScope: null });
    else store.select([], { scope: target, groupScope: null });
    return;
  }
  // Hình có con (chế độ Block, bản 2.1): bấm đúp vào một con thì chọn con đó.
  if (obj.type === 'image' && childrenOf(layer, obj.id).length) {
    const path = [id, ...ancestorIds(layer, id)];
    const i = path.indexOf(target);
    if (i > 0) return void store.select([path[i - 1]], { scope: target, groupScope: null });
  }
  if ((obj.type === 'text' || obj.type === 'button') && !obj.locked) {
    store.select([target], { editing: target });
    return;
  }
  // Bấm đúp Hình có ảnh: vào chế độ chỉnh khung ảnh (SPEC §8.4).
  if (obj.type === 'image' && !obj.locked) {
    const items = obj.img?.items ?? [];
    const item = items[Math.min(s.shown[target] ?? 0, items.length - 1)];
    if (item?.src) store.select([target], { cropping: target });
  }
}

/** Esc: lùi đúng một cấp (đang sửa chữ → phần của card → nhóm → Block cha → bỏ chọn). */
export function escapeLevel() {
  const { s, layer } = cur();
  // Đang soạn Lesson plan / Take note tại chỗ: Esc thoát chế độ soạn (SPEC §6.12).
  if (infoEditStore.get()) return infoEditStore.set(null);
  if (s.editing) return store.ui({ editing: null, editPath: null });
  if (s.cropping) return store.ui({ cropping: null });
  // Đang ở một phần của card / quiz (hoặc một đáp án của Quiz đối tượng): chỉ thoát phần, giữ chọn card.
  // Card chia cấp (SPEC §8.5.1): Đáp án → Câu → Quiz Card; Phần → Card.
  if (s.part && s.sel.length === 1) {
    const one = findObj(layer, s.sel[0]);
    const toQuestion = one?.type === 'quizCard' && s.part.startsWith('opt:');
    return store.ui({ part: toQuestion ? QUESTION_LEVEL : null });
  }
  if (s.groupScope) {
    const ids = layer.objects.filter((o) => o.group === s.groupScope).map((o) => o.id);
    return store.select(ids, { groupScope: null });
  }
  if (s.scope) {
    const block = findObj(layer, s.scope);
    // Ra khỏi Block gốc của Task = về cấp Task (không chọn Block gốc).
    if (block && block.id === taskRootId(layer)) return store.select([], { scope: null });
    return store.select(block ? [block.id] : [], { scope: block?.parent ?? null });
  }
  if (s.sel.length) store.select([]);
}

export function selectAll() {
  const { s, course, layer } = cur();
  const scope = s.scope ?? topScope(layer);
  const ids = childrenOf(layer, scope)
    .filter((o) => !o.locked)
    .filter((o) => !(o.type === 'backdrop' && o.w >= course.frame.w && o.h >= course.frame.h))
    .map((o) => o.id);
  store.select(ids, { scope, groupScope: null });
}

// ---------- Chèn ----------

/**
 * Chỗ nhận đối tượng chèn mới khi đang soạn một Task và không thả vào điểm cụ thể (SPEC §6.7): Block
 * đang chọn (hoặc Block đang "vào trong"), không thì màn cuối / Block gốc. Null = đặt tự do (layer
 * thường, hoặc Task đang bật "Chèn dạng tự do").
 */
function taskFlowHost(layer: Layer, s: { sel: string[]; scope: string | null }): Obj | null {
  if (layer.kind !== 'task' || readPref('task.insertFree', false)) return null;
  const one = s.sel.length === 1 ? findObj(layer, s.sel[0]) : null;
  if (one?.type === 'block') return one;
  // Đang chọn một đối tượng trong luồng của Task: đối tượng mới vào cùng màn, ngay sau nó (D7-10).
  const near = flowNeighbour(layer, s);
  if (near) return findObj(layer, near.parent!) ?? null;
  const scoped = s.scope ? findObj(layer, s.scope) : null;
  if (scoped?.type === 'block') return scoped;
  // Task có khối: đối tượng mới vào màn của khối "Thêm" thành một khối riêng (D7-10).
  return blockInsertHost(layer) ?? lastPaneOf(layer);
}
/** Đối tượng đang chọn (một, không phải Block, nằm trong luồng của một Block) để chèn ngay sau. */
function flowNeighbour(layer: Layer, s: { sel: string[] }): Obj | null {
  const one = s.sel.length === 1 ? findObj(layer, s.sel[0]) : null;
  if (!one || one.type === 'block' || !one.parent || one.free) return null;
  return findObj(layer, one.parent)?.type === 'block' ? one : null;
}
function addObjects(
  label: string,
  objs: Obj[],
  selectIds: string[],
  at?: unknown,
  assets?: Record<string, Asset>,
) {
  const { s, layer } = cur();
  const host = at ? null : taskFlowHost(layer, s);
  const near = host ? flowNeighbour(layer, s) : null;
  // Task có khối: đối tượng gốc mới đứng trong màn của khối là một khối "Thêm" (đổi bố cục vẫn giữ, D7-10).
  const panes = new Set([blockInsertHost(layer)?.id, ...(rootPanes(layer) ?? []).map((p) => p.id)]);
  const asBlocks = !!host && hasBlocks(layer) && panes.has(host.id);
  const tops: string[] = [];
  if (host) {
    let order = near
      ? (near.order ?? 0)
      : Math.max(-1, ...childrenOf(layer, host.id).map((o) => o.order ?? 0));
    for (const o of objs) {
      if (o.parent) continue;
      o.parent = host.id;
      o.order = ++order;
      o.x = 0;
      o.y = 0;
      tops.push(o.id);
      if (o.type === 'text') o.sizing = { w: 'fill', h: 'hug' };
      else if (asBlocks)
        // Khối riêng giữ chiều cao của mình, không ép các khối có sẵn (Quiz Card) thấp lại.
        o.sizing = { w: 'fill', h: 'fixed' };
      else if (['block', 'contentCard', 'quizCard'].includes(o.type))
        o.sizing = { w: 'fill', h: 'fill' };
    }
  }
  const shift = near ? tops.length : 0;
  const pivot = near?.order ?? 0;
  const ok = editLayer(label, (l, d) => {
    // Tài nguyên đi kèm mẫu cá nhân (mốc 10 đợt 1): thêm vào thư viện trong cùng bước hoàn tác.
    if (assets) Object.assign(d.library, assets);
    // Chèn sau đối tượng đang chọn: các đối tượng đứng sau nó trong cùng màn lùi xuống.
    if (shift && host)
      for (const o of l.objects)
        if (o.parent === host.id && !o.free && (o.order ?? 0) > pivot)
          o.order = (o.order ?? 0) + shift;
    for (const o of objs) l.objects.push(o);
    if (asBlocks) addExtraBlocks(l, tops);
  });
  if (ok) store.select(selectIds, { scope: host?.id ?? null, groupScope: null });
}

export function insertObject(
  kind: InsertKind,
  at?: { x: number; y: number },
  patch?: Partial<Obj>,
) {
  const { course } = cur();
  const obj = { ...makeObject(kind, course.frame, at?.x, at?.y), ...patch };
  // Thang chữ mới (SPEC §7.5): Text chèn vào course dùng thang vai trò mang vai trò Thân.
  if (obj.type === 'text' && typeOf(course.theme) && !obj.style?.role)
    obj.style = { ...(obj.style ?? {}), role: 'body' };
  addObjects(`Chèn ${obj.name}`, [obj], [obj.id], at);
  return obj.id;
}

export type BlockTemplate =
  'empty' | 'col1' | 'col2' | 'col3' | 'row2' | 'imageText' | 'grid2' | 'grid3' | 'list';
/**
 * Các dạng Block chèn được (đợt dùng thử B1-01): Trống, 1 / 2 / 3 cột, Lưới (mặc định 2 × 2, chỉnh số
 * hàng / cột trong Panel), Ảnh – Chữ, Danh sách. `row2`, `grid3` còn nhận để mẫu cũ vẫn chèn được
 * nhưng không còn trong thực đơn.
 */
export const BLOCK_TEMPLATES: { id: BlockTemplate; label: string }[] = [
  { id: 'empty', label: 'Trống' },
  { id: 'col1', label: '1 cột' },
  { id: 'col2', label: '2 cột' },
  { id: 'col3', label: '3 cột' },
  { id: 'grid2', label: 'Lưới' },
  { id: 'imageText', label: 'Ảnh – Chữ' },
  { id: 'list', label: 'Danh sách' },
];

/**
 * Khoảng cách và lề gốc của Block (nút "đặt lại" đưa về đây). Đợt dùng thử B1-02 / B2: mọi Block
 * (mẹ và con) lề 0, khoảng cách 20.
 */
export const BLOCK_SPACING: { gap: number; padding: number } = { gap: 20, padding: 5 };

/** Cỡ sẵn của Nút (đợt dùng thử A9): rộng × cao theo đơn vị logic ở khung 1080; cỡ chữ theo cùng mức. */
export const BUTTON_SIZES = {
  S: [240, 72],
  M: [360, 110],
  L: [480, 144],
  XL: [600, 180],
} as const;
/** Đặt cỡ S / M / L / XL cho Nút: đổi cả kích thước (quanh tâm) và cỡ chữ, một bước hoàn tác. */
export function setButtonSize(ids: string[], size: keyof typeof BUTTON_SIZES) {
  const { course } = cur();
  const u = Math.min(course.frame.w, course.frame.h) / 1080;
  const [bw, bh] = BUTTON_SIZES[size];
  const w = Math.round(bw * u);
  const h = Math.round(bh * u);
  const set = new Set(ids);
  const st = store.getState().stateView;
  if (st) return setStyle(ids, { size });
  return editLayer('Đổi cỡ nút', (l) => {
    for (const o of l.objects) {
      if (!set.has(o.id) || o.type !== 'button') continue;
      o.style = { ...(o.style ?? {}), size };
      // Trong dòng dàn trang mà đang lấp đầy / theo % thì cỡ do Block quyết: chỉ đổi cỡ chữ.
      const flow = !!o.parent && !o.free;
      const fixedW = !flow || ((o.sizing?.w ?? 'fixed') === 'fixed' && o.sizing?.wPct == null);
      const fixedH = !flow || ((o.sizing?.h ?? 'fixed') === 'fixed' && o.sizing?.hPct == null);
      if (o.locked) continue;
      if (fixedW) {
        if (!flow) o.x = Math.round(o.x + (o.w - w) / 2);
        o.w = w;
      }
      if (fixedH) {
        if (!flow) o.y = Math.round(o.y + (o.h - h) / 2);
        o.h = h;
      }
    }
  });
}

function mkBlock(name: string, layout: Partial<BlockLayout>, extra: Partial<Obj> = {}): Obj {
  return {
    id: newId('o'),
    type: 'block',
    name,
    x: 0,
    y: 0,
    w: 400,
    h: 300,
    rot: 0,
    hidden: false,
    locked: false,
    group: null,
    clip: false,
    layout: {
      mode: 'flex',
      dir: 'column',
      wrap: false,
      ...BLOCK_SPACING,
      justify: 'start',
      align: 'stretch',
      ...layout,
    },
    ...extra,
  };
}
const child = (o: Obj, parent: Obj, order: number, sizing: Obj['sizing']): Obj => ({
  ...o,
  parent: parent.id,
  order,
  sizing,
});

export function insertBlockTemplate(tpl: BlockTemplate, at?: { x: number; y: number }) {
  const { course } = cur();
  const f = course.frame;
  const w = Math.round(f.w * 0.62);
  const h = Math.round(f.h * 0.55);
  const pos = {
    x: Math.round((at?.x ?? f.w / 2) - w / 2),
    y: Math.round((at?.y ?? f.h / 2) - h / 2),
    w,
    h,
  };
  const fill = { w: 'fill', h: 'fill' } as const;
  const mk = (kind: InsertKind, patch: Partial<Obj> = {}) => ({ ...makeObject(kind, f), ...patch });
  let root: Obj;
  const kids: Obj[] = [];
  if (tpl === 'empty') root = mkBlock('Block', { dir: 'column' }, pos);
  else if (tpl === 'col1' || tpl === 'col2' || tpl === 'col3') {
    // Cả ba mẫu cột cùng một cấu trúc: Block ngoài dàn ngang, mỗi cột là một Block con.
    root = mkBlock('Block', { dir: 'row' }, pos);
    const n = tpl === 'col1' ? 1 : tpl === 'col2' ? 2 : 3;
    for (let i = 0; i < n; i++)
      kids.push(child(mkBlock(`Cột ${i + 1}`, { dir: 'column' }), root, i, fill));
  } else if (tpl === 'row2') {
    // Bảng theo hàng: Block ngoài dàn dọc, mỗi hàng là một Block ngang. Thêm hàng = nhân đôi hàng.
    root = mkBlock('Các hàng', { dir: 'column' }, pos);
    const row = child(mkBlock('Hàng 1', { dir: 'row' }), root, 0, fill);
    kids.push(row);
    for (let i = 0; i < 2; i++)
      kids.push(child(mkBlock(`Ô ${i + 1}`, { dir: 'column' }), row, i, fill));
  } else if (tpl === 'imageText') {
    root = mkBlock('Các hàng', { dir: 'column' }, pos);
    const row = child(mkBlock('Hàng', { dir: 'row' }), root, 0, fill);
    const col = child(mkBlock('Nội dung', { dir: 'column' }), row, 1, fill);
    kids.push(
      row,
      child(mk('photo', { name: 'Hình', w: Math.round(w * 0.3) }), row, 0, {
        w: 'fixed',
        h: 'fill',
      }),
      col,
      child(mk('text', { name: 'Tiêu đề', text: 'Tiêu đề', style: { size: 'L' } }), col, 0, {
        w: 'fill',
        h: 'hug',
      }),
      child(mk('text', { name: 'Mô tả', text: 'Mô tả' }), col, 1, fill),
    );
  } else if (tpl === 'grid2' || tpl === 'grid3') {
    const cols = tpl === 'grid2' ? 2 : 3;
    root = mkBlock('Lưới', { mode: 'grid', cols, rows: 2 }, pos);
    for (let i = 0; i < cols * 2; i++)
      kids.push(child(mkBlock(`Ô ${i + 1}`, { dir: 'column' }), root, i, fill));
  } else {
    root = mkBlock('Danh sách', { dir: 'column' }, pos);
    for (let i = 0; i < 3; i++)
      kids.push(
        child(mk('text', { name: `Dòng ${i + 1}`, text: `Dòng ${i + 1}` }), root, i, {
          w: 'fill',
          h: 'hug',
        }),
      );
  }
  addObjects('Chèn Block', [root, ...kids], [root.id], at);
  return root.id;
}

/** Tên nút "thêm con" của Block theo cách dàn: thêm hàng (dọc), thêm cột (ngang), thêm ô (lưới). */
export function addChildLabel(block: Obj): string {
  const l = block.layout;
  if (l?.mode === 'grid') return 'Thêm ô';
  return (l?.dir ?? 'row') === 'column' ? 'Thêm hàng' : 'Thêm cột';
}
/**
 * Thêm một hàng / cột / ô vào cuối Block: nhân đôi con cuối cùng trong dòng dàn trang (giữ cấu trúc
 * bên trong); Block chưa có con thì thêm một Block con trống lấp đầy.
 */
export function addBlockChild(blockId: string) {
  const { layer } = cur();
  const block = findObj(layer, blockId);
  if (!block || block.type !== 'block') return;
  const flow = childrenOf(layer, blockId).filter((o) => !o.free);
  const last = flow[flow.length - 1];
  let added: Obj[];
  if (last) {
    const ids = new Set([last.id, ...descendantIds(layer, last.id)]);
    added = cloneObjects(layer.objects.filter((o) => ids.has(o.id)));
    const top = added.find((o) => o.parent === blockId)!;
    const m = /^(.*?)(\d+)$/.exec(last.name);
    if (m) top.name = `${m[1]}${Number(m[2]) + 1}`;
    top.order = (last.order ?? 0) + 0.5;
    top.group = null;
    delete top.groupName;
  } else {
    const l = block.layout!;
    const name = l.mode === 'grid' ? 'Ô 1' : (l.dir ?? 'row') === 'column' ? 'Hàng 1' : 'Cột 1';
    const dir = l.mode !== 'grid' && (l.dir ?? 'row') === 'column' ? 'row' : 'column';
    const kid = child(mkBlock(name, { dir }), block, 0, { w: 'fill', h: 'fill' });
    added = [kid];
  }
  const label = addChildLabel(block);
  const ok = editLayer(label, (l) => {
    l.objects.push(...added);
    renumber(l, blockId);
    // Lưới có số hàng cố định mà đã đầy: thêm một hàng lưới để ô mới có chỗ.
    const b = findObj(l, blockId)!;
    const lay = b.layout!;
    if (lay.mode === 'grid' && lay.rows) {
      const n = childrenOf(l, blockId).filter((o) => !o.free).length;
      const cols = lay.cols ?? 2;
      if (n > cols * lay.rows) lay.rows = Math.ceil(n / cols);
    }
  });
  if (ok) warnDepth(blockId);
  return ok;
}

/** Thêm ảnh vào thư viện và chèn Hình (dán ảnh / kéo tệp ảnh vào khung, SPEC §3). */
export function insertImageFile(file: File, at?: { x: number; y: number }) {
  const reader = new FileReader();
  reader.onload = () => {
    const { course } = cur();
    const asset = withHash({ name: file.name, type: 'image', src: String(reader.result) });
    // Trùng nội dung với ảnh đã có thì dùng lại (SPEC §11.6, mốc 10 đợt 1).
    const same = findSameAsset(course.library, asset.hash!);
    const assetId = same ?? newId('a');
    const obj = makeObject('image', course.frame, at?.x, at?.y);
    obj.name = 'Ảnh';
    obj.img = { items: [{ src: `asset:${assetId}` }] };
    const { slideId, layerId } = here();
    const ok = store.edit('Chèn ảnh', (d) => {
      if (!same) d.library[assetId] = asset;
      draftLayer(d, slideId, layerId).objects.push(obj);
    });
    if (ok) store.select([obj.id], { scope: null, groupScope: null });
  };
  reader.readAsDataURL(file);
}

// ---------- Sửa thuộc tính ----------

export function setProps(ids: string[], patch: Partial<Obj>, merge?: string) {
  const set = new Set(ids);
  return editLayer(
    'Sửa thuộc tính',
    (l) => {
      for (const o of l.objects) if (set.has(o.id)) Object.assign(o, patch);
    },
    merge,
  );
}

/** Các Text nằm trong một Block (mọi cấp) kèm cỡ đang dùng và cỡ đích theo luật vai trò. */
function blockTextSizes(blockId: string): { id: string; size: TextSize; want: TextSize }[] {
  const { layer } = cur();
  const course = store.course;
  // Course dùng thang vai trò (SPEC §7.5, đợt 15): chữ cùng vai trò luôn cùng cỡ, không còn luật đồng bộ
  // theo cỡ đang dùng.
  if (typeOf(course.theme)) return [];
  const lPx =
    ((course.theme.tokens.text?.L?.pct ?? 87) * Math.min(course.frame.w, course.frame.h)) / 1080;
  const texts = descendantIds(layer, blockId)
    .map((id) => findObj(layer, id))
    .filter((o): o is Obj => !!o && o.type === 'text');
  const sizes = texts.map((o) => (o.style?.size ?? 'M') as TextSize);
  const want = syncedSizes(sizes, lPx);
  return texts.map((o, i) => ({ id: o.id, size: sizes[i], want: want[i] }));
}
/** Số Text trong Block đang lệch cỡ so với các Text cùng vai trò (để cảnh báo ở Panel). */
export const textSizeMismatch = (blockId: string): number =>
  blockTextSizes(blockId).filter((t) => t.size !== t.want).length;
/** "Đồng bộ cỡ chữ trong Block": các Text cùng vai trò (tiêu đề / nội dung) về cùng một cỡ; một bước hoàn tác. */
export function syncTextSizes(blockId: string) {
  const off = blockTextSizes(blockId).filter((t) => t.size !== t.want);
  if (!off.length)
    return toast(
      typeOf(store.course.theme)
        ? 'Course dùng thang chữ theo vai trò: chữ cùng vai trò luôn cùng cỡ.'
        : 'Cỡ chữ trong Block đã đồng nhất.',
    );
  const want = new Map(off.map((t) => [t.id, t.want]));
  const ok = editLayer('Đồng bộ cỡ chữ', (l) => {
    for (const o of l.objects) {
      const size = want.get(o.id);
      if (size !== undefined) o.style = { ...(o.style ?? {}), size } as ObjStyle;
    }
  });
  if (ok) toast(`Đã đồng bộ cỡ chữ của ${off.length} Text.`);
}

/** Đặt (hoặc xóa, khi giá trị = undefined) phần chỉnh riêng. Xóa hết khóa thì bỏ luôn `style`. */
export function setStyle(ids: string[], patch: Partial<ObjStyle>, merge?: string) {
  const set = new Set(ids);
  const st = store.getState().stateView;
  const shown = store.getState().shown;
  return editLayer(
    'Sửa kiểu',
    (l) => {
      for (const o of l.objects) {
        if (!set.has(o.id)) continue;
        if (st) {
          // Đang sửa một trạng thái (Click / Selected / Disabled): chỉ lưu khác biệt so với Thường.
          const states = { ...(o.states ?? {}) };
          const diff: ObjStyle = { ...((states[st] as ObjStyle | null) ?? {}) };
          for (const [k, v] of Object.entries(patch)) {
            if (v === undefined) delete diff[k];
            else diff[k] = v;
          }
          if (Object.keys(diff).length) states[st] = diff;
          else delete states[st];
          if (Object.keys(states).length) o.states = states;
          else delete o.states;
          continue;
        }
        // Bản 7 (đồng bộ 10): Hình / Text đang hiện khối n > 1 thì nền, viền, bo, bóng… ghi vào kiểu riêng
        // của khối đó (`looks[n]`); khối 1 và các khóa chung ghi vào `style`.
        const n = LOOK_TYPES.has(o.type) ? (shown[o.id] ?? 0) : 0;
        const style: ObjStyle = { ...(o.style ?? {}) };
        const look: ObjStyle = { ...((n > 0 ? o.looks?.[n] : null) ?? {}) };
        for (const [k, v] of Object.entries(patch)) {
          const dst = n > 0 && (BLOCK_LOOK_KEYS as readonly string[]).includes(k) ? look : style;
          if (v === undefined) delete dst[k];
          else dst[k] = v;
        }
        if (Object.keys(style).length) o.style = style;
        else delete o.style;
        if (n > 0) setLook(o, n, look);
      }
    },
    merge,
  );
}

/** Loại đối tượng có kiểu riêng từng khối (bản 7). */
export const LOOK_TYPES = new Set(['image', 'text']);
/** Ghi kiểu riêng của khối n (rỗng = theo Khối 1); dọn mảng khi không còn kiểu riêng nào. */
function setLook(o: Obj, n: number, look: ObjStyle) {
  const looks = [...(o.looks ?? [])];
  while (looks.length <= n) looks.push(null);
  looks[n] = Object.keys(look).length ? look : null;
  while (looks.length && !looks[looks.length - 1]) looks.pop();
  if (looks.length) o.looks = looks;
  else delete o.looks;
}

/**
 * "Đồng bộ với Khối 1" (đồng bộ 10): khối n bỏ các chỉnh riêng về nền, viền, bo, bóng, độ đậm để theo lại
 * Khối 1. Ảnh của khối giữ nguyên.
 */
export function syncLookWithFirst(id: string, n: number) {
  if (n <= 0) return;
  return editLayer('Đồng bộ với Khối 1', (l) => {
    const o = findObj(l, id);
    if (!o) return;
    const look: ObjStyle = { ...(o.looks?.[n] ?? {}) };
    for (const k of SYNC_KEYS) delete look[k];
    setLook(o, n, look);
  });
}

/** Xóa / chèn kiểu riêng khi xóa khối thứ `index` (giữ kiểu đi đúng với khối). */
function dropLook(o: Obj, index: number) {
  if (!o.looks) return;
  const looks = o.looks.filter((_, i) => i !== index);
  // Khối 1 bị xóa: khối 2 thành khối 1, kiểu riêng của nó nhập vào kiểu chung.
  if (index === 0 && o.looks[1]) o.style = { ...(o.style ?? {}), ...o.looks[1] };
  if (index === 0) looks[0] = null;
  o.looks = looks;
  while (o.looks.length && !o.looks[o.looks.length - 1]) o.looks.pop();
  if (!o.looks.length) delete o.looks;
}

/** "↺ Về theme": xóa mọi chỉnh riêng (giữ căn riêng trong Block vì đó là bố cục, không phải kiểu). */
export async function resetToTheme(ids: string[]) {
  if (ids.length > 1) {
    const r = await confirmDialog({
      title: `Đưa ${ids.length} đối tượng về theme?`,
      body: 'Mọi chỉnh riêng về kiểu của các đối tượng này sẽ bị xóa.',
      confirmLabel: 'Về theme',
    });
    if (!r.ok) return;
  }
  const set = new Set(ids);
  editLayer('Về theme', (l) => {
    for (const o of l.objects) {
      if (!set.has(o.id) || !o.style) continue;
      const keep = o.style.alignSelf;
      if (keep) o.style = { alignSelf: keep };
      else delete o.style;
    }
  });
}

export function setLayout(id: string, patch: Partial<BlockLayout>, merge?: string) {
  return editLayer(
    'Sửa bố cục Block',
    (l) => {
      const o = findObj(l, id);
      if (o?.layout) Object.assign(o.layout, patch);
    },
    merge,
  );
}

/** Đặt trọng số của các rãnh sau khi kéo đường chia (gộp thành một bước hoàn tác khi kéo liên tục). */
export function setSplitWeights(blockId: string, axis: 'x' | 'y', next: number[]) {
  return editLayer(
    'Chia vùng Block',
    (l) => {
      const b = findObj(l, blockId);
      if (b) applySplitWeights(l, b, axis, next);
    },
    `split:${blockId}:${axis}`,
  );
}

/** "Phủ đầy": các con trong luồng lấp đầy Block mẹ, chia đều (để kéo đường chia được). */
export function fillBlockKids(blockId: string) {
  return editLayer('Phủ đầy Block', (l) => {
    const b = findObj(l, blockId);
    if (b) fillBlock(l, b);
  });
}

/** Số hàng thực của Block lưới: số hàng đã đặt, hoặc đủ để chứa các ô đang có. */
export function gridRows(layer: Layer, block: Obj): number {
  const lay = block.layout;
  const cols = Math.max(1, lay?.cols ?? 2);
  const n = childrenOf(layer, block.id).filter((o) => !o.free).length;
  return Math.max(1, lay?.rows || Math.ceil(n / cols));
}

/**
 * Đặt số cột / hàng của Block lưới và giữ cho số ô khớp với lưới: ô ở (hàng, cột) cũ giữ nguyên chỗ,
 * chỗ mới được thêm ô trống, ô nằm ngoài lưới mới bị bỏ (ô có nội dung thì hỏi, rồi vào Trash).
 */
let gridAsking = false;
export async function setGridSize(id: string, cols: number, rows: number): Promise<boolean> {
  // Đang hỏi xác nhận bỏ ô thì không nhận lần đổi mới (kéo ô số gọi liên tiếp).
  if (gridAsking) return false;
  const { slide, layer } = cur();
  const block = findObj(layer, id);
  if (!block || block.type !== 'block' || block.layout?.mode !== 'grid') return false;
  const nc = Math.max(1, Math.min(12, Math.round(cols)));
  const nr = Math.max(1, Math.min(12, Math.round(rows)));
  const oldCols = Math.max(1, block.layout.cols ?? 2);
  const flow = childrenOf(layer, id).filter((o) => !o.free);
  // Ô cũ thứ i nằm ở (hàng, cột) = (i / cột cũ, i % cột cũ).
  const keep = new Map<string, number>();
  const drop: Obj[] = [];
  flow.forEach((o, i) => {
    const r = Math.floor(i / oldCols);
    const c = i % oldCols;
    if (r < nr && c < nc) keep.set(o.id, r * nc + c);
    else drop.push(o);
  });
  const dropIds = withDescendants(
    layer,
    drop.map((o) => o.id),
  );
  const impact = deleteImpact(slide, dropIds);
  const filled = drop.filter((o) => o.type !== 'block' || descendantIds(layer, o.id).length > 0);
  if (filled.length || impact.ownedLayers.length || impact.triggers.length) {
    gridAsking = true;
    const r = await confirmDialog({
      title: `Bỏ ${drop.length} ô nằm ngoài lưới ${nc} × ${nr}?`,
      body: `${filled.length} ô đang có nội dung. Các ô bị bỏ chuyển vào Trash của slide.`,
      items: [
        ...impact.ownedLayers.map((l) => `Layer "${l.name}" sẽ mất (do đối tượng trong ô sở hữu).`),
        ...(impact.triggers.length ? [`${impact.triggers.length} trigger trỏ tới sẽ bị gỡ.`] : []),
      ],
      confirmLabel: 'Bỏ ô',
      danger: true,
    }).finally(() => {
      gridAsking = false;
    });
    if (!r.ok) return false;
  }
  const used = new Set(keep.values());
  const fresh: Obj[] = [];
  for (let k = 0; k < nc * nr; k++) {
    if (used.has(k)) continue;
    const kid = child(mkBlock('Ô', { dir: 'column' }), block, k, { w: 'fill', h: 'fill' });
    fresh.push(kid);
  }
  const { slideId, layerId } = here();
  const set = new Set(dropIds);
  const layerIds = new Set(impact.ownedLayers.map((l) => l.id));
  const trigIds = new Set(impact.triggers.map((t) => t.id));
  return store.edit('Đổi lưới', (d) => {
    const sl = draftSlide(d, slideId);
    const l = findLayer(sl, layerId)!;
    const b = findObj(l, id);
    if (!b?.layout) return;
    b.layout.cols = nc;
    b.layout.rows = nr;
    delete b.layout.colW;
    delete b.layout.rowH;
    const removed = l.objects.filter((o) => set.has(o.id));
    if (removed.length) {
      l.objects = l.objects.filter((o) => !set.has(o.id));
      sl.trash ??= [];
      for (const o of removed) (sl.trash as Trashed[]).push({ ...o, trashLayer: layerId });
      sl.layers = sl.layers.filter((x) => !layerIds.has(x.id));
      sl.triggers = sl.triggers.filter((t) => !trigIds.has(t.id));
    }
    for (const o of l.objects) {
      const at = keep.get(o.id);
      if (at !== undefined) o.order = at;
    }
    l.objects.push(...fresh);
    renumber(l, id);
    // Đặt tên ô theo vị trí cho các ô mới.
    const freshIds = new Set(fresh.map((o) => o.id));
    childrenOf(l, id)
      .filter((o) => !o.free)
      .forEach((o, i) => {
        if (freshIds.has(o.id)) o.name = `Ô ${i + 1}`;
      });
  });
}
/** Thêm một hàng / một cột ô trống vào Block lưới. */
export function addGridLine(id: string, axis: 'row' | 'col') {
  const { layer } = cur();
  const block = findObj(layer, id);
  if (!block || block.layout?.mode !== 'grid') return;
  const cols = Math.max(1, block.layout.cols ?? 2);
  const rows = gridRows(layer, block);
  if ((axis === 'row' ? rows : cols) >= 12) return toast('Lưới tối đa 12 hàng / cột.', 'warn');
  return setGridSize(id, axis === 'col' ? cols + 1 : cols, axis === 'row' ? rows + 1 : rows);
}

/**
 * "+ Hàng" ở Block ngang / "+ Cột" ở Block dọc (đồng bộ 10, B1.6): Block thành lưới linh hoạt. Block ngang n
 * con → lưới n cột × 2 hàng (con cũ là hàng 1); Block dọc n con → lưới 2 cột × n hàng (con cũ là cột 1).
 * Ô mới là Block trống. Trả về false khi không chuyển được (không có con, quá 12).
 */
export function flexToGrid(id: string): boolean {
  const { layer } = cur();
  const block = findObj(layer, id);
  if (!block || block.type !== 'block' || block.layout?.mode === 'grid') return false;
  const flow = childrenOf(layer, id).filter((o) => !o.free);
  const n = flow.length;
  if (!n || n > 12) return false;
  const row = (block.layout?.dir ?? 'column') === 'row';
  const cols = row ? n : 2;
  const rows = row ? 2 : n;
  const at = new Map(flow.map((o, i) => [o.id, row ? i : i * 2]));
  const fresh: Obj[] = [];
  for (let k = 0; k < cols * rows; k++) {
    if ([...at.values()].includes(k)) continue;
    const kid = child(mkBlock('Ô', { dir: 'column' }), block, k, { w: 'fill', h: 'fill' });
    fresh.push(kid);
  }
  return editLayer(row ? 'Thêm hàng (thành lưới)' : 'Thêm cột (thành lưới)', (l) => {
    const b = findObj(l, id);
    if (!b?.layout) return;
    b.layout = { ...b.layout, mode: 'grid', cols, rows };
    for (const o of l.objects) {
      const k = at.get(o.id);
      if (k !== undefined) o.order = k;
    }
    l.objects.push(...fresh);
    renumber(l, id);
    const freshIds = new Set(fresh.map((o) => o.id));
    childrenOf(l, id)
      .filter((o) => !o.free)
      .forEach((o, i) => {
        if (freshIds.has(o.id)) o.name = `Ô ${i + 1}`;
      });
  });
}

/** Đặt nội dung đang hiện của Text / Nút (chuỗi chuẩn, có thể có định dạng trong dòng). */
export function setText(id: string, content: string) {
  const { s, layer } = cur();
  const o = findObj(layer, id);
  if (!o) return;
  const index = Array.isArray(o.text)
    ? Math.min(s.shown[id] ?? 0, Math.max(0, o.text.length - 1))
    : 0;
  const old = Array.isArray(o.text) ? (o.text[index] ?? '') : (o.text ?? '');
  if (content === old) return;
  editLayer(
    'Sửa chữ',
    (l) => {
      const d = findObj(l, id)!;
      if (Array.isArray(d.text)) d.text[index] = content;
      else d.text = content;
    },
    `text:${id}:${index}`,
  );
}

/** Chọn nội dung / hình đang hiện khi soạn (không đổi dữ liệu). */
export function showItem(id: string, index: number) {
  store.ui({ shown: { ...store.getState().shown, [id]: index }, cropping: null });
}

/** Thêm một nội dung cho Text / Nút (tối đa 12, SPEC §3). */
export function addTextContent(id: string) {
  const o = findObj(store.layer, id);
  if (!o) return;
  const list = Array.isArray(o.text) ? o.text : [o.text ?? ''];
  if (list.length >= MAX_ITEMS) return toast(`Tối đa ${MAX_ITEMS} nội dung.`, 'warn');
  if (setProps([id], { text: [...list, `Text ${list.length + 1}`] })) showItem(id, list.length);
}
export async function removeTextContent(id: string, index: number) {
  const o = findObj(store.layer, id);
  if (!o || !Array.isArray(o.text) || o.text.length < 2) return;
  const r = await confirmDialog({
    title: `Xóa Text ${index + 1}?`,
    body: 'Hoàn tác được bằng Ctrl Z.',
    confirmLabel: 'Xóa',
    danger: true,
  });
  if (!r.ok) return;
  const list = o.text.filter((_, i) => i !== index);
  const ok = editLayer('Xóa nội dung', (l) => {
    const d = findObj(l, id);
    if (!d) return;
    d.text = list.length === 1 ? list[0] : list;
    dropLook(d, index);
  });
  if (ok) showItem(id, Math.max(0, Math.min(index, list.length - 1)));
}

/** Sửa hình đang hiện (hoặc hình thứ `index`) của đối tượng Hình. */
export function setImageItem(
  id: string,
  patch: Partial<ImageItem>,
  index?: number,
  merge?: string,
) {
  const at = index ?? store.getState().shown[id] ?? 0;
  return editLayer(
    'Sửa hình',
    (l) => {
      const o = findObj(l, id);
      if (!o) return;
      const items: ImageItem[] = o.img?.items?.length ? o.img.items : [{}];
      const k = Math.min(at, items.length - 1);
      const next = { ...items[k], ...patch };
      for (const [key, v] of Object.entries(patch)) if (v === undefined) delete next[key];
      o.img = { ...(o.img ?? {}), items: items.map((it, i) => (i === k ? next : it)) };
    },
    merge,
  );
}
export function addImageItem(id: string) {
  const o = findObj(store.layer, id);
  if (!o) return;
  const items = o.img?.items ?? [];
  if (items.length >= MAX_ITEMS) return toast(`Tối đa ${MAX_ITEMS} hình.`, 'warn');
  // Khối mới: chưa có ảnh (tô màu nền), kiểu theo Khối 1 (bản 7).
  const base = items.length ? items : [{}];
  if (setProps([id], { img: { ...(o.img ?? {}), items: [...base, {}] } }))
    showItem(id, base.length);
}
export async function removeImageItem(id: string, index: number) {
  const o = findObj(store.layer, id);
  const items = o?.img?.items ?? [];
  if (!o || items.length < 2) return;
  const r = await confirmDialog({
    title: `Xóa Hình ${index + 1}?`,
    body: 'Hoàn tác được bằng Ctrl Z.',
    confirmLabel: 'Xóa',
    danger: true,
  });
  if (!r.ok) return;
  const next = items.filter((_, i) => i !== index);
  const ok = editLayer('Xóa hình', (l) => {
    const d = findObj(l, id);
    if (!d) return;
    d.img = { ...d.img, items: next };
    dropLook(d, index);
  });
  if (ok) showItem(id, Math.max(0, Math.min(index, next.length - 1)));
}

/**
 * Đổi dạng chung của Hình (bản 7: một dạng cho mọi hình). Từ chữ nhật sang tròn: Hình thành hình tròn có đường kính bằng cạnh
 * ngắn (sau đó co kéo tự do); tỉ lệ đang khóa khác 1:1 thì mở khóa.
 */
export function setImageShape(ids: string[], shape: 'rect' | 'circle') {
  const set = new Set(ids);
  editLayer('Đổi dạng hình', (l) => {
    for (const o of l.objects) {
      if (!set.has(o.id) || o.type !== 'image') continue;
      const was = o.img?.shape ?? 'rect';
      o.img = { ...(o.img ?? {}), shape };
      if (shape === 'rect') delete o.img.shape;
      if (shape !== 'circle' || was === 'circle') continue;
      const side = Math.max(1, Math.round(Math.min(o.w, o.h)));
      // Trong dòng dàn trang mà đang lấp đầy thì cỡ do Block quyết: không ép.
      if (o.parent && !o.free && (o.sizing?.w === 'fill' || o.sizing?.h === 'fill')) continue;
      o.x = Math.round(o.x + (o.w - side) / 2);
      o.y = Math.round(o.y + (o.h - side) / 2);
      o.w = side;
      o.h = side;
      if (o.img.ratio && o.img.ratio !== 'free' && o.img.ratio !== '1:1') o.img.ratio = 'free';
    }
  });
}

const RATIO: Record<Exclude<ImageRatio, 'free'>, number> = {
  '1:1': 1,
  '4:3': 4 / 3,
  '3:4': 3 / 4,
  '16:9': 16 / 9,
};
/** Tỉ lệ rộng / cao bị khóa của Hình (null = tự do). */
export function lockedRatio(o: Obj): number | null {
  const r = o.type === 'image' ? (o.img?.ratio as ImageRatio | undefined) : undefined;
  return r && r !== 'free' ? RATIO[r] : null;
}
/** Đặt tỉ lệ của Hình: giữ chiều rộng, tính lại chiều cao. */
export function setImageRatio(ids: string[], ratio: ImageRatio) {
  const set = new Set(ids);
  editLayer('Đổi tỉ lệ hình', (l) => {
    for (const o of l.objects) {
      if (!set.has(o.id) || o.type !== 'image') continue;
      o.img = { ...(o.img ?? {}), ratio };
      if (ratio !== 'free') o.h = Math.max(1, Math.round(o.w / RATIO[ratio]));
    }
  });
}

/** Đọc tệp thành tài nguyên trong thư viện của course rồi gọi `apply` với tham chiếu "asset:<id>". */
export function importAsset(
  file: File,
  type: Asset['type'],
  label: string,
  apply: (d: Course, ref: string) => void,
) {
  const reader = new FileReader();
  reader.onload = () => {
    const asset = withHash({
      name: file.name,
      type,
      src: String(reader.result),
      added: Date.now(),
    });
    // Trùng nội dung với tài nguyên đã có thì dùng lại (SPEC §11.6, mốc 10 đợt 1).
    const same = findSameAsset(store.course.library, asset.hash!);
    const assetId = same ?? newId('a');
    store.edit(label, (d) => {
      if (!same) d.library[assetId] = asset;
      apply(d, `asset:${assetId}`);
    });
  };
  reader.onerror = () => toast(`Không đọc được tệp "${file.name}".`, 'error');
  reader.readAsDataURL(file);
}

// ---------- Thư viện tài nguyên (SPEC §11.6, mốc 10 đợt 4) ----------

const ASSET_TYPE = (mime: string): Asset['type'] | null =>
  mime.startsWith('image/')
    ? 'image'
    : mime.startsWith('audio/')
      ? 'audio'
      : mime.startsWith('video/')
        ? 'video'
        : null;

/** Tải tệp lên thư viện của course (một bước hoàn tác); trùng nội dung với tài nguyên đã có thì không thêm. */
export async function uploadAssets(files: File[]) {
  const add: Record<string, Asset> = {};
  let same = 0;
  let bad = 0;
  for (const f of files) {
    const type = ASSET_TYPE(f.type);
    if (!type) {
      bad += 1;
      continue;
    }
    const src = await new Promise<string | null>((ok) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result));
      r.onerror = () => ok(null);
      r.readAsDataURL(f);
    });
    if (src === null) {
      bad += 1;
      continue;
    }
    const a = withHash({ name: f.name, type, src, added: Date.now() });
    if (findSameAsset({ ...store.course.library, ...add }, a.hash!)) {
      same += 1;
      continue;
    }
    add[newId('a')] = a;
  }
  const n = Object.keys(add).length;
  if (n)
    store.edit('Tải lên tài nguyên', (d) => {
      Object.assign(d.library, add);
    });
  const parts = [
    n ? `Đã thêm ${n} tài nguyên.` : '',
    same ? `${same} tệp trùng nội dung tài nguyên đã có, không thêm.` : '',
    bad ? `${bad} tệp không phải ảnh / âm / video hoặc không đọc được.` : '',
  ].filter(Boolean);
  if (parts.length) toast(parts.join(' '), bad ? 'warn' : 'info');
}

export async function renameAsset(id: string) {
  const a = store.course.library[id];
  if (!a) return;
  const r = await confirmDialog({
    title: 'Đổi tên tài nguyên',
    input: { label: 'Tên', value: a.name },
    confirmLabel: 'Đổi tên',
  });
  const name = r.value.trim();
  if (!r.ok || !name || name === a.name) return;
  store.edit('Đổi tên tài nguyên', (d) => {
    if (d.library[id]) d.library[id] = { ...d.library[id], name };
  });
}

/**
 * Đưa tài nguyên không còn dùng vào thùng rác tài nguyên (hỏi, liệt kê tên; D4-05, D4-06). Tài nguyên đang dùng
 * không bao giờ bị bỏ: bị loại khỏi danh sách trước khi hỏi. `all` = nút "Đưa mọi tài nguyên không dùng vào thùng
 * rác" (hỏi, nêu số). Thùng rác giữ 30 ngày, khôi phục được; quá hạn thì xóa hẳn.
 */
export async function deleteUnusedAssets(ids: string[], all = false) {
  const unused = new Set(unusedAssets(store.course));
  const gone = ids.filter((id) => unused.has(id) && store.course.library[id]);
  if (!gone.length) {
    toast('Tài nguyên đang được dùng, không xóa được.', 'warn');
    return;
  }
  const names = gone.map((id) => store.course.library[id].name);
  const r = await confirmDialog({
    title:
      gone.length > 1
        ? `Đưa ${gone.length} tài nguyên không dùng vào thùng rác?`
        : `Đưa tài nguyên "${names[0]}" vào thùng rác?`,
    body: `Tài nguyên không còn dùng ở đâu trong course. Thùng rác giữ ${ASSET_TRASH_DAYS} ngày, khôi phục được; quá hạn thì xóa hẳn.`,
    items: names,
    confirmLabel: 'Đưa vào thùng rác',
    danger: true,
  });
  if (!r.ok) return;
  const now = Date.now();
  if (
    store.edit(all ? 'Bỏ tài nguyên không dùng' : 'Bỏ tài nguyên', (d) => {
      for (const id of gone) if (d.library[id]) d.library[id] = { ...d.library[id], trashed: now };
    })
  )
    toast(`Đã đưa ${gone.length} tài nguyên vào thùng rác.`);
}

/** Khôi phục tài nguyên từ thùng rác. */
export function restoreAssets(ids: string[]) {
  const ok = store.edit('Khôi phục tài nguyên', (d) => {
    for (const id of ids)
      if (d.library[id]?.trashed) {
        const a = { ...d.library[id] };
        delete a.trashed;
        d.library[id] = a;
      }
  });
  if (ok) toast(`Đã khôi phục ${ids.length} tài nguyên.`);
}

/** Xóa hẳn tài nguyên trong thùng rác (hỏi, liệt kê tên; hoàn tác được bằng Ctrl Z trong phiên). */
export async function purgeAssets(ids: string[]) {
  const gone = ids.filter((id) => store.course.library[id]?.trashed);
  if (!gone.length) return;
  const names = gone.map((id) => store.course.library[id].name);
  const r = await confirmDialog({
    title:
      gone.length > 1
        ? `Xóa hẳn ${gone.length} tài nguyên trong thùng rác?`
        : `Xóa hẳn tài nguyên "${names[0]}"?`,
    body: 'Xóa hẳn khỏi course. Hoàn tác được bằng Ctrl Z.',
    items: names,
    confirmLabel: 'Xóa hẳn',
    danger: true,
  });
  if (!r.ok) return;
  if (
    store.edit('Xóa hẳn tài nguyên', (d) => {
      for (const id of gone) delete d.library[id];
    })
  )
    toast(`Đã xóa hẳn ${gone.length} tài nguyên.`);
}

/** Xóa hẳn tài nguyên nằm trong thùng rác quá 30 ngày (chạy khi mở Thư viện tài nguyên). */
export function purgeExpiredAssets(now = Date.now()) {
  const gone = expiredAssets(store.course, now);
  if (!gone.length) return;
  if (
    store.edit('Dọn thùng rác tài nguyên', (d) => {
      for (const id of gone) delete d.library[id];
    })
  )
    toast(`Đã xóa hẳn ${gone.length} tài nguyên ở thùng rác quá ${ASSET_TRASH_DAYS} ngày.`);
}

/**
 * Đổi tệp của tài nguyên (D4-10): thay bằng tệp cùng loại, giữ id nên mọi chỗ dùng đổi theo. Hỏi, nêu số chỗ
 * dùng. Một bước hoàn tác.
 */
export async function replaceAssetFile(id: string, file: File) {
  const a = store.course.library[id];
  if (!a) return;
  if (ASSET_TYPE(file.type) !== a.type) {
    toast(`Tệp "${file.name}" không cùng loại với "${a.name}".`, 'warn');
    return;
  }
  const n = assetUsage(store.course).get(id)?.length ?? 0;
  const r = await confirmDialog({
    title: `Đổi tệp "${a.name}" thành "${file.name}"?`,
    body: n
      ? `Tệp đang dùng ở ${n} chỗ; mọi chỗ đó đổi theo tệp mới. Hoàn tác được bằng Ctrl Z.`
      : 'Tệp chưa dùng ở đâu. Hoàn tác được bằng Ctrl Z.',
    confirmLabel: 'Đổi tệp',
  });
  if (!r.ok) return;
  const src = await new Promise<string | null>((ok) => {
    const rd = new FileReader();
    rd.onload = () => ok(String(rd.result));
    rd.onerror = () => ok(null);
    rd.readAsDataURL(file);
  });
  if (src === null) {
    toast(`Không đọc được tệp "${file.name}".`, 'error');
    return;
  }
  const next = withHash({ name: file.name, type: a.type, src, added: Date.now() });
  if (
    store.edit('Đổi tệp tài nguyên', (d) => {
      // Script của tệp âm cũ không còn khớp tệp mới: bỏ.
      if (d.library[id]) d.library[id] = next;
    })
  )
    toast(`Đã đổi tệp; ${n} chỗ dùng đổi theo.`);
}

/** Đặt tên nhóm (lưu ở mọi thành viên của nhóm). */
export function renameGroup(groupId: string, name: string) {
  editLayer('Đổi tên nhóm', (l) => {
    for (const o of l.objects) {
      if (o.group !== groupId) continue;
      if (name) o.groupName = name;
      else delete o.groupName;
    }
  });
}

/** Co khung Text cho khít chữ theo một chiều (nhấp đúp tay nắm ở lề, SPEC §3). */
export function fitTextBox(id: string, axis: 'w' | 'h', size: number) {
  const o = findObj(store.layer, id);
  if (!o || !(size > 0)) return;
  const patch: Partial<Obj> = { [axis]: Math.ceil(size) };
  if (o.parent && !o.free)
    patch.sizing = { ...(o.sizing ?? {}), [axis]: 'fixed', [axis === 'w' ? 'wPct' : 'hPct']: null };
  setProps([id], patch);
}

/** Ghi kết quả đổi cỡ / xoay nhiều đối tượng cùng lúc (một bước hoàn tác). */
export function applyGeometry(
  label: string,
  next: Map<string, Partial<Pick<Obj, 'x' | 'y' | 'w' | 'h' | 'rot'>>>,
) {
  return editLayer(label, (l) => {
    for (const o of l.objects) {
      const g = next.get(o.id);
      if (!g) continue;
      for (const k of ['x', 'y', 'w', 'h', 'rot'] as const)
        if (g[k] !== undefined) o[k] = Math.round(g[k]!);
    }
  });
}

// ---------- Mẫu của tôi (Block) ----------

/** Lưu Block đang chọn (kèm con cháu) vào "Mẫu của tôi" của course (SPEC §2.9, §11.4). */
export async function saveBlockTemplate(id: string) {
  const layer = store.layer;
  const block = findObj(layer, id);
  if (!block || block.type !== 'block') return;
  const ids = new Set([id, ...descendantIds(layer, id)]);
  const objects = (structuredClone(layer.objects.filter((o) => ids.has(o.id))) as Obj[]).map(
    (o) => {
      const c = { ...o, task: null, group: null };
      delete c.groupName;
      delete c.slots;
      if (c.id === id) {
        c.parent = null;
        delete c.order;
        delete c.free;
        delete c.sizing;
      }
      return c;
    },
  );
  const r = await askSaveTemplate({ title: 'Lưu vào Mẫu của tôi', name: block.name, objects });
  if (!r) return;
  const tpl: Template = {
    id: newId('tp'),
    name: r.name,
    kind: 'block',
    objects,
    ...(r.slots.length ? { slots: r.slots } : {}),
  };
  if (
    store.edit('Lưu mẫu', (d) => {
      d.templates = [...(d.templates ?? []), tpl];
    })
  )
    toast(`Đã lưu mẫu "${tpl.name}".`);
}
/** Mẫu của tôi dùng được trong course đang mở: mẫu của course, rồi mẫu cá nhân chưa có trong course. */
export function allTemplates(kind?: Template['kind']): Template[] {
  const inCourse = store.course.templates ?? [];
  const ids = new Set(inCourse.map((t) => t.id));
  return [...inCourse, ...myTemplates().filter((t) => !ids.has(t.id))].filter(
    (t) => !kind || t.kind === kind,
  );
}
/**
 * Bản sao đối tượng của mẫu (id mới) và tài nguyên cần thêm vào course: mẫu cá nhân mang tài nguyên theo
 * (`Template.assets`); trùng băm với tài nguyên đã có thì dùng lại (mốc 10 đợt 1, SPEC §11.6).
 */
export function templateCopies(tpl: Template, library: Record<string, Asset>) {
  const src = tpl.objects ?? [];
  const { add, map } = bringAssets(library, tpl.assets, src);
  const objects = remapRefs(cloneObjects(src), map);
  // Ô thay đi theo đối tượng gốc của bản chèn (Panel "Nội dung mẫu", mốc 10 đợt 2, Q3).
  const idMap = new Map(src.map((o, i) => [o.id, objects[i].id]));
  const slots = remapSlots(
    (tpl.slots ?? []).filter((x) => 'obj' in x.target),
    idMap,
  );
  if (slots.length) {
    const root = objects.find((o) => !o.parent) ?? objects[0];
    root.slots = slots;
  }
  return { objects, assets: Object.keys(add).length ? add : undefined };
}
/**
 * Mẫu đã điền nội dung (hộp "Điền nội dung" khi mẫu có ô thay) kèm tài nguyên mới; null khi người dùng thôi.
 * Bản sao đối tượng và tài nguyên cần thêm vào course, để chèn trong một bước hoàn tác.
 */
export async function filledCopies(tpl: Template, library: Record<string, Asset>) {
  const filled = await fillTemplate(tpl, library);
  if (!filled) return null;
  const { objects, assets } = templateCopies(filled.tpl, library);
  const all = { ...filled.assets, ...(assets ?? {}) };
  return { objects, assets: Object.keys(all).length ? all : undefined };
}
export async function insertTemplate(templateId: string, at?: { x: number; y: number }) {
  const tpl = allTemplates().find((t) => t.id === templateId);
  if (tpl) await insertTemplateObjects(tpl, at);
}
/**
 * Chèn đối tượng của một mẫu vào layer đang mở (hỏi nội dung nếu mẫu có ô thay); dùng cho Mẫu của tôi và mẫu
 * đối tượng có sẵn (mốc 10 đợt 7).
 */
export async function insertTemplateObjects(tpl: Template, at?: { x: number; y: number }) {
  if (!tpl.objects?.length) return;
  const built = await filledCopies(tpl, cur().course.library);
  if (!built) return;
  const { course } = cur();
  const { objects: copies, assets } = built;
  const root = copies.find((o) => !o.parent) ?? copies[0];
  root.x = Math.round((at?.x ?? course.frame.w / 2) - root.w / 2);
  root.y = Math.round((at?.y ?? course.frame.h / 2) - root.h / 2);
  addObjects(`Chèn mẫu ${tpl.name}`, copies, [root.id], at, assets);
}
/** Chèn cây đối tượng đã dựng sẵn (mẫu có sẵn, mốc 10 đợt 7): đặt gốc giữa khung hoặc chỗ thả, một bước hoàn tác. */
export function insertBuiltObjects(
  name: string,
  objects: Obj[],
  assets?: Record<string, Asset>,
  at?: { x: number; y: number },
) {
  const { course } = cur();
  const root = objects.find((o) => !o.parent) ?? objects[0];
  if (!root) return;
  root.x = Math.round((at?.x ?? course.frame.w / 2) - root.w / 2);
  root.y = Math.round((at?.y ?? course.frame.h / 2) - root.h / 2);
  addObjects(`Chèn mẫu ${name}`, objects, [root.id], at, assets);
}
/** Sửa một ô thay của bản chèn mẫu (Panel "Nội dung mẫu", mốc 10 đợt 2, Q3). */
export function editSlot(slot: TemplateSlot, value: string) {
  return editLayer(`Sửa ${slot.label}`, (l) => {
    writeSlot(l.objects, slot, value);
  });
}
/** Gắn tệp ảnh / âm vào một ô thay của bản chèn mẫu (trùng nội dung thì dùng lại tài nguyên đang có). */
export function attachSlotFile(slot: TemplateSlot, file: File) {
  if (slot.kind !== 'image' && slot.kind !== 'audio') return;
  const { slideId, layerId } = here();
  importAsset(file, slot.kind, `Sửa ${slot.label}`, (d, ref) => {
    writeSlot(draftLayer(d, slideId, layerId).objects, slot, ref);
  });
}
/** Đổi tên / thẻ của Mẫu của tôi: trong course (một bước hoàn tác) và trên máy (mốc 10 đợt 3). */
export async function updateTemplate(
  templateId: string,
  patch: Partial<Pick<Template, 'name' | 'tags'>>,
  label: string,
) {
  if ((store.course.templates ?? []).some((t) => t.id === templateId))
    store.edit(label, (d) => {
      d.templates = (d.templates ?? []).map((t) => (t.id === templateId ? { ...t, ...patch } : t));
    });
  if (!(await updateMyTemplate(templateId, patch)))
    toast('Chưa ghi được vào Mẫu của tôi trên máy.', 'warn');
}
export async function renameTemplate(templateId: string) {
  const tpl = allTemplates().find((t) => t.id === templateId);
  if (!tpl) return;
  const r = await confirmDialog({
    title: 'Đổi tên mẫu',
    input: { label: 'Tên mẫu', value: tpl.name },
    confirmLabel: 'Đổi tên',
  });
  const name = r.value.trim();
  if (!r.ok || !name || name === tpl.name) return;
  await updateTemplate(templateId, { name }, 'Đổi tên mẫu');
}
/**
 * Gắn thẻ tự do cho mẫu: gõ cách nhau dấu phẩy, gợi ý thẻ đã có; thẻ trùng thẻ đã có (khác hoa thường) dùng
 * lại thẻ đó, không sinh thẻ mới (mục 8.4). Thẻ của các nhóm khác giữ nguyên.
 */
export async function tagTemplate(templateId: string) {
  const tpl = allTemplates().find((t) => t.id === templateId);
  if (!tpl) return;
  const existing = distinctTags(allTemplates().map((t) => t.tags)).filter(
    (t) => t.group === 'free',
  );
  const own = (tpl.tags ?? []).filter((t) => t.group === 'free');
  const r = await confirmDialog({
    title: `Gắn thẻ: ${tpl.name}`,
    body: existing.length
      ? `Thẻ đã có: ${existing.map((t) => t.value).join(', ')}.`
      : 'Ví dụ: tên sách, unit, chủ đề.',
    input: {
      label: 'Thẻ (cách nhau dấu phẩy)',
      value: own.map((t) => t.value).join(', '),
      options: existing.map((t) => t.value),
    },
    confirmLabel: 'Lưu',
  });
  if (!r.ok) return;
  const tags = [
    ...(tpl.tags ?? []).filter((t) => t.group !== 'free'),
    ...parseFreeTags(r.value, existing),
  ];
  await updateTemplate(templateId, { tags }, 'Gắn thẻ mẫu');
}
export async function deleteTemplate(templateId: string) {
  const tpl = allTemplates().find((t) => t.id === templateId);
  if (!tpl) return;
  const r = await confirmDialog({
    title: `Xóa mẫu "${tpl.name}"?`,
    body: 'Các Block đã chèn từ mẫu không bị ảnh hưởng.',
    confirmLabel: 'Xóa',
    danger: true,
  });
  if (!r.ok) return;
  if ((store.course.templates ?? []).some((t) => t.id === templateId))
    store.edit('Xóa mẫu', (d) => {
      d.templates = (d.templates ?? []).filter((t) => t.id !== templateId);
    });
  await removeMyTemplate(templateId);
}

// ---------- Content Card, Quiz Card, Quiz đối tượng (SPEC §4, §5) ----------

/** Sửa một đối tượng của layer đang soạn. */
export function editObj(id: string, label: string, fn: (o: Obj) => void, merge?: string) {
  return editLayer(
    label,
    (l) => {
      const o = findObj(l, id);
      if (o) fn(o);
    },
    merge,
  );
}
/** Sửa dữ liệu card (`card`) hoặc quiz (`quiz`) của đối tượng. */
export function editCard<T = Record<string, unknown>>(
  id: string,
  label: string,
  fn: (data: T, o: Obj) => void,
  merge?: string,
) {
  return editObj(
    id,
    label,
    (o) => {
      const data = o.type === 'quizCard' ? o.quiz : o.type === 'contentCard' ? o.card : o.config;
      if (data) fn(data as T, o);
    },
    merge,
  );
}
/** Đặt một giá trị theo đường dẫn trong dữ liệu card / quiz (sửa chữ tại chỗ, ô trên Panel). */
export function setCardPath(id: string, path: string, value: unknown, merge?: string) {
  return editCard(
    id,
    'Sửa card',
    (data) => setPath(data, path, value),
    merge ?? `card:${id}:${path}`,
  );
}

function placed(
  type: Obj['type'],
  name: string,
  size: [number, number],
  extra: Partial<Obj>,
  at?: { x: number; y: number },
): Obj {
  const { course } = cur();
  const u = unit(course.frame);
  const w = Math.round(Math.min(size[0] * u, course.frame.w * 0.9));
  const h = Math.round(Math.min(size[1] * u, course.frame.h * 0.9));
  return {
    id: newId('o'),
    type,
    name,
    x: Math.round((at?.x ?? course.frame.w / 2) - w / 2),
    y: Math.round((at?.y ?? course.frame.h / 2) - h / 2),
    w,
    h,
    rot: 0,
    hidden: false,
    locked: false,
    group: null,
    ...extra,
  };
}
export function insertCard(presetId: string, at?: { x: number; y: number }) {
  const p = cardPreset(presetId);
  if (!p) return null;
  const card = makeCard(p.id) as unknown as Record<string, unknown>;
  // Đợt 21: card mới trong course có thang chữ theo Cỡ chữ "Theo slide"; course cũ giữ Theo khung.
  if (typeOf(cur().course.theme)) card.textSize = 'slide';
  const obj = placed('contentCard', p.name, p.size, { card: card as never }, at);
  addObjects(`Chèn Content Card ${p.name}`, [obj], [obj.id], at);
  return obj.id;
}
export function insertQuiz(presetId: string, at?: { x: number; y: number }) {
  const p = quizPreset(presetId);
  if (!p) return null;
  const quiz = makeQuiz(p.id) as unknown as Record<string, unknown>;
  if (typeOf(cur().course.theme)) quiz.textSize = 'slide';
  const obj = placed('quizCard', 'Quiz Card', p.size, { quiz: quiz as never }, at);
  addObjects(`Chèn Quiz Card ${p.name}`, [obj], [obj.id], at);
  return obj.id;
}
/** Đổi mẫu (hoặc dạng) của card / quiz đang chọn; nội dung đã nhập được giữ. */
export function setCardPreset(id: string, presetId: string) {
  return editObj(id, 'Đổi mẫu', (o) => {
    if (o.type === 'contentCard' && o.card)
      o.card = applyPreset(o.card as unknown as CardData, presetId) as never;
    if (o.type === 'quizCard' && o.quiz)
      o.quiz = applyQuizPreset(o.quiz as unknown as QuizData, presetId) as never;
  });
}

export type QuizObjType = 'pickOne' | 'pickMany' | 'dragDrop' | 'textEntry' | 'hotspotQuiz';
const QUIZ_OBJ: Record<QuizObjType, { size: [number, number]; config: Record<string, unknown> }> = {
  pickOne: {
    // Đợt dùng thử C3: đáp án mặc định Ảnh + Text (ảnh 4:3 trên, chữ dưới), khoảng cách 20.
    size: [760, 330],
    config: {
      options: ['🍎', '🍌', '🍇'],
      answer: [0],
      tries: 2,
      cols: 3,
      points: 1,
      gap: 20,
      qContent: { text: true, audio: false },
      optContent: { media: 'img', text: true },
    },
  },
  pickMany: {
    size: [760, 330],
    config: {
      options: ['🍎', '🚗', '🍌'],
      answer: [0, 2],
      tries: 2,
      cols: 3,
      points: 1,
      gap: 20,
      qContent: { text: true, audio: false },
      optContent: { media: 'img', text: true },
    },
  },
  dragDrop: {
    size: [820, 380],
    config: {
      pairs: [
        { item: '🍎', target: 'apple' },
        { item: '🍌', target: 'banana' },
      ],
      points: 1,
      gap: 20,
    },
  },
  textEntry: {
    size: [620, 260],
    config: {
      prompt: '🍎 = ?',
      answers: ['apple'],
      caseSensitive: false,
      tries: 3,
      points: 1,
      gap: 20,
    },
  },
  hotspotQuiz: {
    size: [720, 170],
    config: { zones: [], correct: [], tries: 2, points: 1, gap: 20, prompt: 'Bấm vào vùng đúng' },
  },
};
// ---------- FreeQuiz (phiên 19) ----------

/**
 * Chèn FreeQuiz. Đang chọn đối tượng làm đáp án được (Cách 2): tạo sẵn một câu Chọn một chứa các
 * đối tượng đó (mỗi nhóm một đáp án, thứ tự theo vị trí), chưa có đáp án đúng; đặt FreeQuiz (Submit theo
 * câu) ngay dưới phải vùng chọn. Không thì một FreeQuiz chưa có câu (Cách 1, thêm câu ở Panel).
 */
export function insertFreeQuiz(at?: { x: number; y: number }, fromSelection = true) {
  const { s, layer } = cur();
  const picked = fromSelection
    ? s.sel.map((id) => findObj(layer, id)).filter((o): o is Obj => !!o && canBeAnswer(o))
    : [];
  // Chọn cả nhóm (vùng chọn có mọi thành viên) thì nhóm là một đáp án; đang ở trong nhóm thì tính lẻ.
  const members = picked;
  const refs = refsFromSelection(
    s.groupScope ? members.map((o) => ({ ...o, group: null })) : members,
  );
  const q = refs.length ? { ...newFQuestion('pickOne', newId('fq')), options: refs } : null;
  const config: FreeQuizConfig = {
    submit: 'question',
    retry: true,
    hideAnswer: true,
    questions: q ? [q] : [],
  };
  const box = refs.length ? union(members.map((o) => geom.get(o.id) ?? o)) : null;
  const pos = at ?? (box ? { x: box.x + box.w - 120, y: box.y + box.h + 60 } : undefined);
  const obj = placed('freequiz', typeName('freequiz'), [240, 60], { config: config as never }, pos);
  addObjects(`Chèn ${obj.name}`, [obj], [obj.id], at ?? (box ? pos : undefined));
  revealInPanel('Câu hỏi', '[data-testid="freequiz-questions"]');
  return obj.id;
}
/**
 * Bật / tắt chế độ Block của Hình (`config.blockMode`, SPEC §3 bản 2.1). Tắt thì các con đã thêm giữ nguyên
 * (vẫn là con, vẫn hiện); chỉ không thả thêm được con mới.
 */
export function setBlockMode(id: string, on: boolean) {
  return editObj(id, on ? 'Bật chế độ Block' : 'Tắt chế độ Block', (o) => {
    if (o.type !== 'image') return;
    const c = { ...(o.config ?? {}) };
    if (on) c.blockMode = true;
    else delete c.blockMode;
    o.config = Object.keys(c).length ? c : undefined;
  });
}

/** Sửa `config` của một FreeQuiz. */
export function editFreeQuiz(
  id: string,
  label: string,
  fn: (c: FreeQuizConfig) => void,
  merge?: string,
) {
  return editObj(
    id,
    label,
    (o) => {
      if (o.type !== 'freequiz') return;
      const c = (o.config ?? {}) as unknown as FreeQuizConfig;
      if (!Array.isArray(c.questions)) c.questions = [];
      if (c.submit !== 'page') c.submit = 'question';
      fn(c);
      o.config = c as never;
    },
    merge,
  );
}
/** Sửa một câu của FreeQuiz. */
export function editFQuestion(
  id: string,
  qid: string,
  label: string,
  fn: (q: FQuestion) => void,
  merge?: string,
) {
  return editFreeQuiz(
    id,
    label,
    (c) => {
      const q = c.questions.find((x) => x.id === qid);
      if (q) fn(q);
    },
    merge,
  );
}
/** Kéo nút Submit của một câu (Submit theo câu): độ lệch so với chỗ mặc định. */
export function setFreeQuizBtn(id: string, qid: string, off: { x: number; y: number }) {
  editFQuestion(id, qid, 'Dời nút Submit', (q) => {
    q.btn = off.x || off.y ? off : null;
  });
}

export function insertQuizObj(type: QuizObjType, at?: { x: number; y: number }) {
  const spec = QUIZ_OBJ[type];
  const obj = placed(type, typeName(type), spec.size, { config: structuredClone(spec.config) }, at);
  addObjects(`Chèn ${obj.name}`, [obj], [obj.id], at);
  return obj.id;
}

/** Lưu card / quiz đang chọn vào "Mẫu của tôi": trong course và trong thư viện cá nhân trên máy (SPEC §11.4). */
export async function saveCardTemplate(id: string) {
  const o = findObj(store.layer, id);
  if (!o || (o.type !== 'contentCard' && o.type !== 'quizCard')) return;
  const copy = { ...(structuredClone(o) as Obj), group: null, parent: null };
  delete copy.groupName;
  delete copy.order;
  delete copy.free;
  delete copy.sizing;
  delete copy.slots;
  const r = await askSaveTemplate({ title: 'Lưu vào Mẫu của tôi', name: o.name, objects: [copy] });
  if (!r) return;
  const tpl: Template = {
    id: newId('tp'),
    name: r.name,
    kind: o.type,
    objects: [copy],
    ...(r.slots.length ? { slots: r.slots } : {}),
  };
  if (
    store.edit('Lưu mẫu', (d) => {
      d.templates = [...(d.templates ?? []), tpl];
    })
  ) {
    const kept = await saveMyTemplate(tpl, store.course.library);
    toast(
      kept
        ? `Đã lưu mẫu "${tpl.name}".`
        : `Đã lưu mẫu "${tpl.name}" trong course; chưa ghi được vào Mẫu của tôi trên máy.`,
    );
  }
}

export function nudge(dx: number, dy: number) {
  const { s, layer } = cur();
  const ids = s.sel.filter((id) => {
    const o = findObj(layer, id);
    return o && isFree(o) && !o.locked;
  });
  if (!ids.length) return;
  const set = new Set(ids);
  editLayer(
    'Dời',
    (l) => {
      for (const o of l.objects) {
        if (set.has(o.id)) {
          o.x += dx;
          o.y += dy;
        }
      }
    },
    `nudge:${ids.join(',')}`,
  );
}

// ---------- Xóa, Trash ----------

let skipDeleteConfirm = false;
/** Đặt lại ô "Không nhắc lại" (dùng cho kiểm tự động). */
export const resetDeleteConfirm = () => {
  skipDeleteConfirm = false;
};

/** Xóa đối tượng đang chọn vào Trash, hỏi theo quy tắc SPEC §8.8. `silent` = cắt (Ctrl X). */
export async function deleteSelection(silent = false): Promise<boolean> {
  const { s, slide, layer } = cur();
  if (!s.sel.length) return false;
  const ids = withDescendants(layer, s.sel);
  const roots = rootsOnly(layer, s.sel);
  const impact = deleteImpact(slide, ids);
  // Đối tượng đang là đáp án của FreeQuiz: luôn hỏi (phiên 19), rồi gỡ khỏi câu.
  const usedBy = freeQuizUsing(layer.objects, new Set(ids));
  const hasImpact =
    impact.ownedLayers.length > 0 || impact.triggers.length > 0 || usedBy.length > 0;
  const first = findObj(layer, roots[0])!;
  const what = roots.length === 1 ? `"${first.name}"` : `${roots.length} đối tượng`;
  if (hasImpact) {
    const r = await confirmDialog({
      title: `${silent ? 'Cắt' : 'Xóa'} ${what}?`,
      body: 'Việc này kéo theo:',
      items: [
        ...impact.ownedLayers.map((l) => `Layer "${l.name}" sẽ mất (do đối tượng này sở hữu).`),
        ...(impact.triggers.length ? [`${impact.triggers.length} trigger trỏ tới sẽ bị gỡ.`] : []),
        ...usedBy.map((f) => `Đáp án của "${f.name}" sẽ bị gỡ khỏi câu.`),
      ],
      checkbox: { label: 'Không nhắc lại', disabled: true },
      confirmLabel: silent ? 'Cắt' : 'Xóa',
      danger: true,
    });
    if (!r.ok) return false;
  } else if (!silent && !skipDeleteConfirm) {
    const r = await confirmDialog({
      title: `Xóa ${what}?`,
      body: `${roots.length === 1 ? typeName(first.type) : 'Các đối tượng'} sẽ chuyển vào Trash của slide.`,
      checkbox: { label: 'Không nhắc lại' },
      confirmLabel: 'Xóa',
      danger: true,
    });
    if (!r.ok) return false;
    if (r.checked) skipDeleteConfirm = true;
  }
  const { slideId, layerId } = here();
  const set = new Set(ids);
  const layerIds = new Set(impact.ownedLayers.map((l) => l.id));
  const trigIds = new Set(impact.triggers.map((t) => t.id));
  return store.edit(silent ? 'Cắt' : 'Xóa đối tượng', (d) => {
    const sl = draftSlide(d, slideId);
    const l = findLayer(sl, layerId)!;
    const removed = l.objects.filter((o) => set.has(o.id));
    l.objects = l.objects.filter((o) => !set.has(o.id));
    sl.trash ??= [];
    for (const o of removed) (sl.trash as Trashed[]).push({ ...o, trashLayer: layerId });
    sl.layers = sl.layers.filter((x) => !layerIds.has(x.id));
    sl.triggers = sl.triggers.filter((t) => !trigIds.has(t.id));
    const parents = new Set(
      removed.map((o) => o.parent).filter((p): p is string => !!p && !set.has(p)),
    );
    parents.forEach((p) => renumber(l, p));
    pruneLayer(l);
  });
}

/** Gốc trong Trash: đối tượng không có cha cũng nằm trong Trash. */
export function trashRoots(trash: Obj[]): Obj[] {
  const ids = new Set(trash.map((o) => o.id));
  return trash.filter((o) => !o.parent || !ids.has(o.parent));
}
function trashSubtree(trash: Obj[], rootId: string): Set<string> {
  const out = new Set([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const o of trash) {
      if (o.parent && out.has(o.parent) && !out.has(o.id)) {
        out.add(o.id);
        grew = true;
      }
    }
  }
  return out;
}

/** Khôi phục về layer cũ (hoặc layer đang chọn nếu layer cũ đã mất). */
export function restoreFromTrash(rootId: string) {
  const { slideId, layerId } = here();
  let target = layerId;
  const ok = store.edit('Khôi phục', (d) => {
    const sl = draftSlide(d, slideId);
    const trash = (sl.trash ?? []) as Trashed[];
    const ids = trashSubtree(trash, rootId);
    const root = trash.find((o) => o.id === rootId);
    if (!root) return;
    const l = findLayer(sl, root.trashLayer ?? '') ?? findLayer(sl, layerId)!;
    target = l.id;
    for (const o of trash.filter((x) => ids.has(x.id))) {
      const { trashLayer: _drop, ...clean } = o;
      void _drop;
      const obj = clean as Obj;
      if (obj.id === rootId && obj.parent && !findObj(l, obj.parent)) {
        obj.parent = null;
        delete obj.order;
        delete obj.free;
      }
      l.objects.push(obj);
    }
    sl.trash = trash.filter((x) => !ids.has(x.id));
  });
  if (ok) {
    if (target !== layerId) store.gotoLayer(target);
    store.select([rootId], {
      scope: findObj(store.layer, rootId)?.parent ?? null,
      groupScope: null,
    });
  }
}

/** Gốc trong Trash thuộc một layer; đối tượng của layer đã mất thì tính cho layer nền. */
export function trashOfLayer(slide: Slide, layerId: string): Obj[] {
  const alive = new Set(slide.layers.map((l) => l.id));
  const base = slide.layers.find((l) => l.base)?.id;
  return trashRoots(slide.trash ?? []).filter((o) => {
    const from = (o as Trashed).trashLayer;
    return from === layerId || (layerId === base && (!from || !alive.has(from)));
  });
}

/** "Xóa hẳn" trong Trash: luôn hỏi. Nhận một gốc, hoặc danh sách gốc (xóa hẳn mọi thứ đang hiện). */
export async function purgeFromTrash(rootId: string | string[]) {
  const { slide } = cur();
  const trash = slide.trash ?? [];
  const roots = (Array.isArray(rootId) ? rootId : [rootId]).filter((id) =>
    trash.some((o) => o.id === id),
  );
  if (!roots.length) return;
  const name = Array.isArray(rootId) ? null : trash.find((o) => o.id === rootId)?.name;
  const r = await confirmDialog({
    title: name ? `Xóa hẳn "${name}"?` : `Xóa hẳn ${roots.length} mục trong Trash?`,
    body: 'Không khôi phục lại được từ Trash (vẫn hoàn tác được bằng Ctrl Z).',
    confirmLabel: 'Xóa hẳn',
    danger: true,
  });
  if (!r.ok) return;
  const { slideId } = here();
  store.edit('Xóa hẳn', (d) => {
    const sl = draftSlide(d, slideId);
    const ids = new Set<string>();
    for (const root of roots) trashSubtree(sl.trash ?? [], root).forEach((id) => ids.add(id));
    sl.trash = (sl.trash ?? []).filter((o) => !ids.has(o.id));
  });
}

/** Khóa / mở khóa một đối tượng (nút trên hàng của cây Layer). */
export function toggleLock(id: string) {
  const o = findObj(store.layer, id);
  if (o) setProps([id], { locked: !o.locked });
}
/** Xóa một đối tượng từ hàng của cây Layer: chọn nó rồi xóa theo quy tắc hỏi của SPEC §8.8. */
export function deleteObject(id: string) {
  selectDirect(id);
  return deleteSelection();
}

// ---------- Sao chép, cắt, dán, nhân bản ----------

interface Clip {
  objs: Obj[];
  roots: string[];
  slideId: string;
  layerId: string;
  cut: boolean;
  pastes: number;
}
let clip: Clip | null = null;

/**
 * Dấu ghi vào bảng tạm của hệ điều hành mỗi lần Ctrl C / X (SPEC §8.6). Nhờ vậy một ảnh cũ còn trong
 * bảng tạm bị ghi đè và không chen vào Ctrl V thành Hình; lúc dán, thấy đúng dấu này thì dán đối tượng
 * đã chép. Ảnh chép sau đó từ ngoài app thay dấu này nên vẫn được chèn thành Hình.
 */
let clipMark = '';
export const clipboardMark = () => clipMark;
function markSystemClipboard() {
  clipMark = `storycraft:objects:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  try {
    void navigator.clipboard?.writeText(clipMark).catch(() => undefined);
  } catch {
    // Trình duyệt không cho ghi bảng tạm: giữ cách cũ.
  }
}

export function copySelection(cut = false): boolean {
  const { s, layer } = cur();
  if (!s.sel.length) return false;
  const ids = new Set(withDescendants(layer, s.sel));
  clip = {
    objs: structuredClone(layer.objects.filter((o) => ids.has(o.id))) as Obj[],
    roots: rootsOnly(layer, s.sel),
    slideId: s.slideId,
    layerId: s.layerId,
    cut,
    pastes: 0,
  };
  markSystemClipboard();
  return true;
}
export async function cutSelection() {
  if (copySelection(true)) await deleteSelection(true);
}

export function paste() {
  if (!clip) return;
  const { s, layer } = cur();
  const samePlace = clip.slideId === s.slideId && clip.layerId === s.layerId;
  // Dán lần đầu đúng vị trí cũ (cắt, hoặc dán sang slide / layer khác); các lần sau lệch dần.
  const step = clip.cut || !samePlace ? clip.pastes : clip.pastes + 1;
  clip.pastes++;
  const rootSet = new Set(clip.roots);
  const copies = cloneObjects(clip.objs);
  // Luật đích của Dán (SPEC §8.6): một Block đang chọn → vào cuối Block; một đối tượng đang chọn →
  // ngay sau nó; không chọn gì → về cha cũ. Bản gốc đang chọn (vừa chép xong) thì coi như không chọn.
  const picked = s.sel.length === 1 ? findObj(layer, s.sel[0]) : null;
  const target = picked && !(samePlace && !clip.cut && rootSet.has(picked.id)) ? picked : null;
  const into = target?.type === 'block' || isFrameImage(target) ? target : null;
  const after = target && !into ? target : null;
  const newRoots: string[] = [];
  clip.objs.forEach((src, i) => {
    const c = copies[i];
    if (!rootSet.has(src.id)) return;
    newRoots.push(c.id);
    const parentHere = src.parent && findObj(layer, src.parent);
    if (into) {
      // Đang chọn một Block: dán vào cuối dòng dàn trang của Block đó.
      c.parent = into.id;
      c.rot = 0;
      c.order = 1e6 + i;
      if (into.type === 'image') {
        // Dán vào khung Hình (chế độ Block): con tự do, lệch dần để không chồng khít.
        c.free = true;
        c.x = 20 * (i + 1);
        c.y = 20 * (i + 1);
      } else {
        delete c.free;
        c.sizing ??= { w: 'fill', h: 'fixed' };
      }
    } else if (after) {
      // Đang chọn một đối tượng: dán ngay sau nó, cùng cha.
      if (after.parent) {
        c.parent = after.parent;
        c.order = (after.order ?? 0) + 0.5 + i * 1e-3;
        if (after.free) c.free = true;
        else {
          delete c.free;
          c.sizing ??= { w: 'fill', h: 'fixed' };
        }
      } else {
        c.parent = null;
        delete c.order;
        delete c.free;
      }
    } else if (!parentHere) {
      c.parent = null;
      delete c.order;
      delete c.free;
    } else c.order = (c.order ?? 0) + 0.5;
    if (isFree(c)) {
      c.x += 20 * step;
      c.y += 20 * step;
    }
  });
  const ok = editLayer('Dán', (l) => {
    l.objects.push(...copies);
    new Set(copies.map((c) => c.parent).filter((p): p is string => !!p && !!findObj(l, p))).forEach(
      (p) => renumber(l, p),
    );
    for (const c of l.objects)
      if (c.order !== undefined && !Number.isInteger(c.order)) c.order = Math.round(c.order);
  });
  if (ok)
    store.select(newRoots, {
      scope: findObj(store.layer, newRoots[0])?.parent ?? null,
      groupScope: null,
    });
}

/**
 * Nhân đôi các đối tượng đang chọn. `offset` = độ lệch của bản sao so với bản gốc (Alt + kéo);
 * mặc định lệch 20. Con trong dòng dàn trang của Block: bản sao nằm ngay sau bản gốc.
 */
export function duplicateSelection(offset?: { dx: number; dy: number }) {
  const { s, layer } = cur();
  if (!s.sel.length) return;
  const roots = rootsOnly(layer, s.sel);
  const ids = new Set(withDescendants(layer, roots));
  const src = layer.objects.filter((o) => ids.has(o.id));
  const copies = cloneObjects(src);
  const rootSet = new Set(roots);
  const newRoots: string[] = [];
  src.forEach((o, i) => {
    if (!rootSet.has(o.id)) return;
    const c = copies[i];
    newRoots.push(c.id);
    if (isFree(c)) {
      c.x += Math.round(offset?.dx ?? 20);
      c.y += Math.round(offset?.dy ?? 20);
    } else c.order = (o.order ?? 0) + 0.5;
  });
  const ok = editLayer('Nhân bản', (l) => {
    l.objects.push(...copies);
    new Set(copies.map((c) => c.parent).filter((p): p is string => !!p)).forEach((p) =>
      renumber(l, p),
    );
  });
  if (ok) store.select(newRoots, { scope: s.scope, groupScope: null });
}

// ---------- Nhóm, căn, thứ tự ----------

export function groupSelection() {
  const { s, layer } = cur();
  const roots = rootsOnly(layer, s.sel);
  if (roots.length < 2) return;
  const parents = new Set(roots.map((id) => findObj(layer, id)?.parent ?? null));
  if (parents.size > 1) return toast('Chỉ nhóm được các đối tượng cùng cấp.', 'warn');
  const g = newId('g');
  setProps(roots, { group: g });
  store.select(roots, { groupScope: null });
}
export function ungroupSelection() {
  const { s, layer } = cur();
  const groups = new Set(s.sel.map((id) => findObj(layer, id)?.group).filter(Boolean));
  if (!groups.size) return;
  const ids = layer.objects.filter((o) => o.group && groups.has(o.group)).map((o) => o.id);
  // Nhóm đang là đáp án của FreeQuiz thì đáp án mất theo (editLayer gỡ tham chiếu; Ctrl Z khôi phục).
  editLayer('Bỏ nhóm', (l) => {
    for (const o of l.objects) {
      if (!ids.includes(o.id)) continue;
      o.group = null;
      delete o.groupName;
    }
  });
  store.select(ids, { groupScope: null });
}

export type AlignMode = 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom';
const movable = () => {
  const { s, layer } = cur();
  return s.sel
    .map((id) => findObj(layer, id))
    .filter((o): o is Obj => !!o && isFree(o) && !o.locked)
    .map((o) => ({ o, r: geom.get(o.id) ?? { x: o.x, y: o.y, w: o.w, h: o.h } }));
};

export function alignSelection(mode: AlignMode) {
  const items = movable();
  if (!items.length) return;
  const { course } = cur();
  const box: Rect =
    items.length > 1
      ? union(items.map((i) => i.r))!
      : { x: 0, y: 0, w: course.frame.w, h: course.frame.h };
  const delta = new Map<string, { dx: number; dy: number }>();
  for (const { o, r } of items) {
    let dx = 0;
    let dy = 0;
    if (mode === 'left') dx = box.x - r.x;
    if (mode === 'hcenter') dx = box.x + box.w / 2 - (r.x + r.w / 2);
    if (mode === 'right') dx = box.x + box.w - (r.x + r.w);
    if (mode === 'top') dy = box.y - r.y;
    if (mode === 'vcenter') dy = box.y + box.h / 2 - (r.y + r.h / 2);
    if (mode === 'bottom') dy = box.y + box.h - (r.y + r.h);
    delta.set(o.id, { dx: Math.round(dx), dy: Math.round(dy) });
  }
  editLayer('Căn', (l) => {
    for (const o of l.objects) {
      const d = delta.get(o.id);
      if (d) {
        o.x += d.dx;
        o.y += d.dy;
      }
    }
  });
}

/** Chia đều khoảng cách (từ 3 đối tượng). */
export function distributeSelection(axis: 'h' | 'v') {
  const items = movable();
  if (items.length < 3) return;
  const pos = axis === 'h' ? 'x' : 'y';
  const size = axis === 'h' ? 'w' : 'h';
  items.sort((a, b) => a.r[pos] - b.r[pos]);
  const first = items[0].r;
  const last = items[items.length - 1].r;
  const total = items.reduce((sum, i) => sum + i.r[size], 0);
  const gap = (last[pos] + last[size] - first[pos] - total) / (items.length - 1);
  const delta = new Map<string, number>();
  let at = first[pos];
  for (const { o, r } of items) {
    delta.set(o.id, Math.round(at - r[pos]));
    at += r[size] + gap;
  }
  editLayer('Chia đều', (l) => {
    for (const o of l.objects) {
      const d = delta.get(o.id);
      if (d !== undefined) o[pos] += d;
    }
  });
}

/**
 * Đồng cỡ: các đối tượng chọn sau lấy rộng, cao của đối tượng chọn đầu tiên (một bước hoàn tác).
 * Con trong dòng dàn trang của Block chuyển sang cỡ cố định để giữ đúng cỡ vừa đặt.
 */
export function matchSize() {
  const { s, layer } = cur();
  const objs = s.sel.map((id) => findObj(layer, id)).filter((o): o is Obj => !!o);
  if (objs.length < 2) return;
  const first = geom.get(objs[0].id) ?? objs[0];
  const w = Math.round(first.w);
  const h = Math.round(first.h);
  const rest = new Set(
    objs
      .slice(1)
      .filter((o) => !o.locked)
      .map((o) => o.id),
  );
  if (!rest.size) return;
  editLayer('Đồng cỡ', (l) => {
    for (const o of l.objects) {
      if (!rest.has(o.id)) continue;
      o.w = w;
      o.h = h;
      if (o.parent && !o.free && o.sizing)
        o.sizing = { ...o.sizing, w: 'fixed', h: 'fixed', wPct: null, hPct: null };
    }
  });
}

/** Các khóa kiểu mà "Đồng dạng" chép: hình dạng (bo), viền, bóng và màu (đợt dùng thử B3 / B4). */
const LOOK_KEYS = [
  'radius',
  'borderW',
  'borderColor',
  'shadow',
  'shadowColor',
  'fill',
  'color',
] as const;
/**
 * Đồng dạng: các đối tượng chọn sau lấy hình dạng (bo góc, dạng chữ nhật / tròn của Hình), viền, bóng
 * và màu của đối tượng chọn đầu tiên. Khóa nào đối tượng mẫu đang theo theme thì đối tượng kia cũng
 * về theme ở khóa đó. Card và Quiz tự vẽ theo `look` nên bỏ qua.
 */
export function matchLook() {
  const { s, layer } = cur();
  const objs = s.sel.map((id) => findObj(layer, id)).filter((o): o is Obj => !!o);
  if (objs.length < 2) return;
  const first = objs[0];
  const skip = (o: Obj) =>
    o.locked || o.type === 'contentCard' || o.type === 'quizCard' || o.type in QUIZ_OBJ;
  const rest = new Set(
    objs
      .slice(1)
      .filter((o) => !skip(o))
      .map((o) => o.id),
  );
  if (!rest.size) return;
  const shown = store.getState().shown;
  // Kiểu của khối đang hiện ở đối tượng nguồn (bản 7: kiểu riêng từng khối).
  const srcStyle = ownStyle(first, shown[first.id] ?? 0);
  const circle =
    first.type === 'image'
      ? first.img?.shape === 'circle'
      : first.type === 'hotspot' || first.type === 'icon'
        ? first.config?.shape === 'circle'
        : null;
  editLayer('Đồng dạng', (l) => {
    for (const o of l.objects) {
      if (!rest.has(o.id)) continue;
      const style: ObjStyle = { ...(o.style ?? {}) };
      for (const k of LOOK_KEYS) {
        const v = srcStyle?.[k];
        if (v === undefined) delete style[k];
        else (style as Record<string, unknown>)[k] = v;
      }
      // Đích nhận một kiểu cho mọi khối: bỏ kiểu riêng từng khối (bản 7).
      delete o.looks;
      if (o.type === 'image' && circle !== null) {
        o.img = { ...(o.img ?? {}), shape: circle ? 'circle' : 'rect' };
      } else if ((o.type === 'hotspot' || o.type === 'icon') && circle !== null) {
        o.config = {
          ...(o.config ?? {}),
          shape: circle ? 'circle' : o.type === 'icon' ? undefined : 'rect',
        };
      }
      if (Object.keys(style).length) o.style = style;
      else delete o.style;
    }
  });
}
export type OrderMove = 'top' | 'up' | 'down' | 'bottom';
export function reorderSelection(move: OrderMove) {
  const { s, layer } = cur();
  const roots = rootsOnly(layer, s.sel);
  if (!roots.length) return;
  const parent = findObj(layer, roots[0])?.parent ?? null;
  const set = new Set(roots);
  editLayer('Đổi thứ tự', (l) => {
    let list = childrenOf(l, parent);
    const picked = list.filter((o) => set.has(o.id));
    if (move === 'top') list = [...list.filter((o) => !set.has(o.id)), ...picked];
    else if (move === 'bottom') list = [...picked, ...list.filter((o) => !set.has(o.id))];
    else {
      const dir = move === 'up' ? 1 : -1;
      const idx = dir === 1 ? [...list.keys()].reverse() : [...list.keys()];
      for (const i of idx) {
        const j = i + dir;
        if (set.has(list[i].id) && j >= 0 && j < list.length && !set.has(list[j].id)) {
          [list[i], list[j]] = [list[j], list[i]];
        }
      }
    }
    if (parent)
      list.forEach((o, i) => {
        o.order = i;
      });
    else reorderTop(l, list);
  });
}

/**
 * Kéo thả trong cây ở thanh bên: đặt `id` ngay trước `beforeId` (cùng cấp). `after` = đặt ngay sau
 * (cấp layer hiện đảo thứ tự vẽ nên "phía trên hàng đích" nghĩa là sau nó trong mảng).
 */
export function moveObjectBefore(id: string, beforeId: string, after = false) {
  const { layer } = cur();
  const a = findObj(layer, id);
  const b = findObj(layer, beforeId);
  if (!a || !b || a.id === b.id || (a.parent ?? null) !== (b.parent ?? null)) return;
  editLayer('Đổi thứ tự', (l) => {
    const list = childrenOf(l, a.parent ?? null).filter((o) => o.id !== id);
    const moving = findObj(l, id)!;
    list.splice(list.findIndex((o) => o.id === beforeId) + (after ? 1 : 0), 0, moving);
    if (a.parent)
      list.forEach((o, i) => {
        o.order = i;
      });
    else reorderTop(l, list);
  });
}

// ---------- Block ----------

function warnDepth(blockId: string) {
  const layer = store.layer;
  const top = [blockId, ...ancestorIds(layer, blockId)].pop()!;
  if (blockDepth(layer, top) > MAX_BLOCK_DEPTH) {
    toast(`Block lồng quá ${MAX_BLOCK_DEPTH} cấp: nên gộp bớt để dễ soạn.`, 'warn');
  }
}

export interface DropSpec {
  /** Block đích; null = thả ra layer. */
  blockId: string | null;
  /** Vị trí chèn giữa các con trong dòng dàn trang. */
  index: number;
  /** Đặt "tự do" trong Block (bật ở quick menu hoặc Panel). */
  free?: boolean;
  /** Vị trí (đơn vị logic, theo khung) của góc trên trái từng đối tượng sau khi thả tự do. */
  pos?: Map<string, { x: number; y: number }>;
}

/** Chuyển đối tượng vào / ra / trong Block (kéo thả trên màn thao tác, SPEC §8.4). */
export function moveToBlock(ids: string[], drop: DropSpec) {
  const { layer } = cur();
  const roots = rootsOnly(layer, ids).filter(
    (id) =>
      id !== drop.blockId && !(drop.blockId && descendantIds(layer, id).includes(drop.blockId)),
  );
  if (!roots.length) return;
  const sizes = new Map(roots.map((id) => [id, geom.get(id)]));
  const blockRect = drop.blockId ? geom.get(drop.blockId) : null;
  const ok = editLayer(drop.blockId ? 'Đưa vào Block' : 'Đưa ra khỏi Block', (l) => {
    const block = drop.blockId ? findObj(l, drop.blockId) : null;
    const oldParents = new Set<string>();
    const siblings = block
      ? childrenOf(l, block.id).filter((o) => !o.free && !roots.includes(o.id))
      : [];
    const moved: Obj[] = [];
    for (const id of roots) {
      const o = findObj(l, id)!;
      if (o.parent) oldParents.add(o.parent);
      const m = sizes.get(id);
      if (m) {
        o.w = Math.round(m.w);
        o.h = Math.round(m.h);
      }
      const p = drop.pos?.get(id);
      if (!block) {
        o.parent = null;
        delete o.order;
        delete o.free;
        delete o.sizing;
        if (p) {
          o.x = Math.round(p.x);
          o.y = Math.round(p.y);
        }
        continue;
      }
      o.parent = block.id;
      if (drop.free) {
        o.free = true;
        if (p && blockRect) {
          o.x = Math.round(p.x - blockRect.x);
          o.y = Math.round(p.y - blockRect.y);
        }
        o.order = childrenOf(l, block.id).length;
      } else {
        delete o.free;
        // Mới vào Block: mặc định lấp đầy theo chiều ngang (đổi được ở Panel / quick menu).
        o.sizing ??= { w: 'fill', h: 'fixed' };
        // Cao hơn Block thì lấp đầy chiều cao để vừa Block (không tràn ra ngoài).
        if (blockRect && o.h > blockRect.h) o.sizing = { ...o.sizing, h: 'fill', hPct: null };
        o.rot = 0;
        moved.push(o);
      }
    }
    if (block && moved.length) {
      const at = Math.max(0, Math.min(drop.index, siblings.length));
      const flow = [...siblings.slice(0, at), ...moved, ...siblings.slice(at)];
      const freeKids = childrenOf(l, block.id).filter((o) => o.free);
      [...flow, ...freeKids].forEach((o, i) => {
        o.order = i;
      });
    }
    oldParents.forEach((p) => p !== block?.id && findObj(l, p) && renumber(l, p));
    if (!block) {
      // Đưa các đối tượng vừa ra lên trên cùng của layer.
      const top = childrenOf(l, null);
      reorderTop(l, [
        ...top.filter((o) => !roots.includes(o.id)),
        ...top.filter((o) => roots.includes(o.id)),
      ]);
    }
  });
  if (ok) {
    store.select(roots, { scope: drop.blockId, groupScope: null });
    if (drop.blockId) warnDepth(drop.blockId);
  }
}

/**
 * Kéo thả trên cây ở thanh bên (SPEC §8.2): đưa `ids` tới trước / sau hàng `targetId`, hoặc vào trong
 * nếu hàng đích là Block. Khác cha thì chuyển cha; Block gốc của Task không dời và không có "trước / sau".
 */
export function dropInTree(ids: string[], targetId: string, where: 'before' | 'after' | 'inside') {
  const { layer } = cur();
  const target = findObj(layer, targetId);
  if (!target) return;
  const rootId = taskRootId(layer);
  const roots = rootsOnly(layer, ids).filter(
    (id) => id !== targetId && id !== rootId && !descendantIds(layer, id).includes(targetId),
  );
  if (!roots.length) return;
  if (targetId === rootId) where = 'inside';
  if (where === 'inside') {
    if (target.type !== 'block') return;
    return moveToBlock(roots, { blockId: targetId, index: 9999 });
  }
  const parent = target.parent ?? null;
  const sameParent = roots.every((id) => (findObj(layer, id)?.parent ?? null) === parent);
  if (!parent) {
    // Cấp layer: hàng trên ở thanh bên = nằm trên ở màn thao tác (thứ tự mảng đảo lại).
    if (sameParent && roots.length === 1)
      return moveObjectBefore(roots[0], targetId, where === 'before');
    return moveToBlock(roots, { blockId: null, index: 0 });
  }
  if (sameParent && roots.length === 1 && !findObj(layer, roots[0])?.free && !target.free)
    return moveObjectBefore(roots[0], targetId, where === 'after');
  const flow = childrenOf(layer, parent).filter((o) => !o.free && !roots.includes(o.id));
  const at = flow.findIndex((o) => o.id === targetId);
  moveToBlock(roots, {
    blockId: parent,
    index: at < 0 ? 9999 : at + (where === 'after' ? 1 : 0),
  });
}

/** Bật / tắt "Tự do trong Block" cho các đối tượng đang nằm trong Block (giữ đúng chỗ đang hiển thị). */
export function setFreeInBlock(ids: string[], free: boolean) {
  const { layer } = cur();
  for (const id of ids) {
    const o = findObj(layer, id);
    if (!o?.parent || !!o.free === free) continue;
    if (!free) {
      moveToBlock([id], { blockId: o.parent, index: 9999 });
      continue;
    }
    const m = geom.get(id);
    const p = geom.get(o.parent);
    if (!m || !p) continue;
    setProps([id], {
      free: true,
      x: Math.round(m.x - p.x),
      y: Math.round(m.y - p.y),
      w: Math.round(m.w),
      h: Math.round(m.h),
    });
  }
  store.select(ids, { scope: findObj(store.layer, ids[0])?.parent ?? null, groupScope: null });
}

/** Cho đối tượng trong dòng dàn trang của Block lấp đầy theo một chiều. */
export function fillInBlock(ids: string[], axis: 'w' | 'h') {
  const set = new Set(ids);
  return editLayer('Lấp đầy trong Block', (l) => {
    for (const o of l.objects) {
      if (!set.has(o.id) || !o.parent || o.free) continue;
      o.sizing = {
        ...(o.sizing ?? {}),
        [axis]: 'fill',
        [axis === 'w' ? 'wPct' : 'hPct']: null,
      };
    }
  });
}

/** Bốn cạnh lề của Block có đang liên kết không (mặc định bật khi bốn cạnh bằng nhau). */
export function padLinked(block: Obj): boolean {
  return store.getState().padLink[block.id] ?? !Array.isArray(block.layout?.padding);
}
export function setPadLinked(id: string, on: boolean) {
  store.ui({ padLink: { ...store.getState().padLink, [id]: on } });
}

/** Đưa khoảng cách và lề của Block về thông số gốc. */
export function resetBlockSpacing(id: string) {
  return setLayout(id, { ...BLOCK_SPACING });
}

/** Ctrl Alt G: gói các đối tượng đang chọn vào một Block mới. */
export function wrapInBlock() {
  const { s, layer } = cur();
  const roots = rootsOnly(layer, s.sel);
  if (!roots.length) return;
  const objs = roots.map((id) => findObj(layer, id)!);
  const parent = objs[0].parent ?? null;
  if (objs.some((o) => (o.parent ?? null) !== parent))
    return toast('Chỉ gói được các đối tượng cùng cấp.', 'warn');
  const rects = objs.map((o) => geom.get(o.id) ?? { x: o.x, y: o.y, w: o.w, h: o.h });
  const box = union(rects)!;
  const spreadX = Math.max(...rects.map((r) => r.x)) - Math.min(...rects.map((r) => r.x));
  const spreadY = Math.max(...rects.map((r) => r.y)) - Math.min(...rects.map((r) => r.y));
  const dir = spreadX > spreadY ? 'row' : 'column';
  const sorted = objs
    .map((o, i) => ({ o, r: rects[i] }))
    .sort((a, b) => (dir === 'row' ? a.r.x - b.r.x : a.r.y - b.r.y));
  // Khoảng cách giữa các con = khoảng trống trung bình đang có, để gói xong các con không xô lệch.
  const gaps = sorted
    .slice(1)
    .map((it, i) =>
      dir === 'row'
        ? it.r.x - (sorted[i].r.x + sorted[i].r.w)
        : it.r.y - (sorted[i].r.y + sorted[i].r.h),
    );
  const gap = gaps.length
    ? Math.max(0, Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length))
    : 0;
  const block = mkBlock(
    'Block',
    { dir, padding: 0, gap, align: 'start' },
    { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.w), h: Math.round(box.h) },
  );
  const parentRect = parent ? geom.get(parent) : null;
  const first = objs.reduce((m, o) => Math.min(m, o.order ?? 0), Infinity);
  const ok = editLayer('Gói vào Block', (l) => {
    if (parent) {
      block.parent = parent;
      if (objs.every((o) => o.free)) {
        block.free = true;
        block.x = Math.round(box.x - (parentRect?.x ?? 0));
        block.y = Math.round(box.y - (parentRect?.y ?? 0));
      } else block.sizing = { w: 'fixed', h: 'fixed' };
      block.order = first - 0.5;
    }
    const firstIndex = l.objects.findIndex((o) => roots.includes(o.id));
    l.objects.splice(firstIndex, 0, block);
    sorted.forEach(({ o, r }, i) => {
      const d = findObj(l, o.id)!;
      d.parent = block.id;
      d.order = i;
      delete d.free;
      d.group = null;
      delete d.groupName;
      d.rot = 0;
      d.w = Math.round(r.w);
      d.h = Math.round(r.h);
      d.sizing = { w: 'fixed', h: 'fixed' };
    });
    if (parent) renumber(l, parent);
  });
  if (ok) {
    store.select([block.id], { scope: parent, groupScope: null });
    warnDepth(block.id);
  }
}

/** "Bỏ Block": giữ con, đặt tự do đúng chỗ đang hiển thị. */
export function unwrapBlock(id: string) {
  const { layer } = cur();
  const block = findObj(layer, id);
  if (!block || block.type !== 'block') return;
  const kids = childrenOf(layer, id);
  const rects = new Map(kids.map((k) => [k.id, geom.get(k.id)]));
  const gp = block.parent ?? null;
  const gpRect = gp ? geom.get(gp) : null;
  const ok = editLayer('Bỏ Block', (l) => {
    for (const k of kids) {
      const d = findObj(l, k.id)!;
      const r = rects.get(k.id);
      d.parent = gp;
      delete d.sizing;
      if (r) {
        d.x = Math.round(r.x - (gpRect?.x ?? 0));
        d.y = Math.round(r.y - (gpRect?.y ?? 0));
        d.w = Math.round(r.w);
        d.h = Math.round(r.h);
      }
      if (gp) {
        d.free = true;
        d.order = 1000 + (k.order ?? 0);
      } else {
        delete d.free;
        delete d.order;
      }
    }
    l.objects = l.objects.filter((o) => o.id !== id);
    if (gp) renumber(l, gp);
  });
  if (ok)
    store.select(
      kids.map((k) => k.id),
      { scope: gp, groupScope: null },
    );
}

// ---------- Scene, slide, layer ----------

export function addScene() {
  const scene = newScene(`Scene ${store.course.scenes.length + 1}`);
  if (
    store.edit('Thêm scene', (d) => {
      d.scenes.push(scene);
    })
  )
    store.gotoSlide(scene.slides[0].id);
}
export function addSlide(sceneId?: string) {
  const { s, course } = cur();
  const f = findSlide(course, s.slideId)!;
  const target = sceneId ?? f.scene.id;
  const count = course.scenes.reduce((n, sc) => n + sc.slides.length, 0);
  const slide = newSlide(`Slide ${count + 1}`);
  const ok = store.edit('Thêm slide', (d) => {
    const sc = d.scenes.find((x) => x.id === target)!;
    const at = target === f.scene.id ? f.slideIndex + 1 : sc.slides.length;
    sc.slides.splice(at, 0, slide);
  });
  if (ok) store.gotoSlide(slide.id);
}

export function duplicateSlide(slideId: string) {
  const f = findSlide(store.course, slideId);
  if (!f) return;
  const copy = cloneSlide(f.slide);
  const ok = store.edit('Nhân đôi slide', (d) => {
    d.scenes[f.sceneIndex].slides.splice(f.slideIndex + 1, 0, copy);
  });
  if (ok) store.gotoSlide(copy.id);
}
export function duplicateScene(sceneId: string) {
  const i = store.course.scenes.findIndex((s) => s.id === sceneId);
  if (i < 0) return;
  const src = store.course.scenes[i];
  const copy = {
    id: newId('sc'),
    name: `${src.name} (bản sao)`,
    slides: src.slides.map(cloneSlide),
  };
  copy.slides.forEach((s, k) => {
    s.name = src.slides[k].name;
  });
  if (
    store.edit('Nhân đôi scene', (d) => {
      d.scenes.splice(i + 1, 0, copy);
    })
  )
    store.gotoSlide(copy.slides[0].id);
}

export async function deleteSlide(slideId: string) {
  const f = findSlide(store.course, slideId);
  if (!f) return;
  if (f.scene.slides.length === 1)
    return toast('Scene phải có ít nhất một slide. Hãy xóa scene nếu muốn bỏ cả hai.', 'warn');
  const n = f.slide.layers.reduce((k, l) => k + l.objects.length, 0);
  const r = await confirmDialog({
    title: `Xóa slide "${f.slide.name}"?`,
    body: `Slide có ${f.slide.layers.length} layer và ${n} đối tượng. Hoàn tác được bằng Ctrl Z.`,
    confirmLabel: 'Xóa',
    danger: true,
  });
  if (!r.ok) return;
  store.edit('Xóa slide', (d) => {
    d.scenes[f.sceneIndex].slides.splice(f.slideIndex, 1);
  });
}
export async function deleteScene(sceneId: string) {
  const course = store.course;
  const sc = course.scenes.find((s) => s.id === sceneId);
  if (!sc) return;
  if (course.scenes.length === 1) return toast('Course phải có ít nhất một scene.', 'warn');
  const r = await confirmDialog({
    title: `Xóa scene "${sc.name}"?`,
    body: `${sc.slides.length} slide trong scene sẽ mất. Hoàn tác được bằng Ctrl Z.`,
    confirmLabel: 'Xóa',
    danger: true,
  });
  if (!r.ok) return;
  store.edit('Xóa scene', (d) => {
    d.scenes = d.scenes.filter((s) => s.id !== sceneId);
  });
}

export function renameScene(id: string, name: string) {
  store.edit('Đổi tên scene', (d) => {
    const s = d.scenes.find((x) => x.id === id);
    if (s) s.name = name;
  });
}
export function renameSlide(id: string, name: string) {
  store.edit('Đổi tên slide', (d) => {
    draftSlide(d, id).name = name;
  });
}
export function renameLayer(id: string, name: string) {
  const { slideId } = here();
  store.edit('Đổi tên layer', (d) => {
    draftLayer(d, slideId, id).name = name;
  });
}
export function renameObject(id: string, name: string) {
  setProps([id], { name });
}
export function renameCourse(title: string) {
  store.edit('Đổi tên course', (d) => {
    d.title = title;
  });
}

/** Kéo thả slide: đặt vào scene đích tại vị trí `index`. */
export function moveSlide(slideId: string, toSceneId: string, index: number) {
  const f = findSlide(store.course, slideId);
  if (!f) return;
  if (f.scene.slides.length === 1 && f.scene.id !== toSceneId)
    return toast('Scene phải có ít nhất một slide.', 'warn');
  store.edit('Chuyển slide', (d) => {
    const from = d.scenes[f.sceneIndex];
    const [slide] = from.slides.splice(f.slideIndex, 1);
    const to = d.scenes.find((s) => s.id === toSceneId)!;
    const at = from === to && index > f.slideIndex ? index - 1 : index;
    to.slides.splice(Math.max(0, Math.min(at, to.slides.length)), 0, slide);
  });
}

export function addLayer() {
  const { slideId } = here();
  const layer = newLayer(false, `Layer ${store.slide.layers.length}`);
  if (
    store.edit('Thêm layer', (d) => {
      draftSlide(d, slideId).layers.push(layer);
    })
  )
    store.gotoLayer(layer.id);
}
/**
 * Nhân đôi layer kèm cây của nó: Task con, layer sở hữu và trigger có nguồn trong cây (SPEC §6.7).
 * Bản sao của Task đứng ngay sau bản gốc. Kiểu đã đủ số tối đa trên slide (Layer Bài học) thì không cho.
 */
export function duplicateLayer(layerId: string) {
  const { slideId } = here();
  const src = findLayer(store.slide, layerId);
  if (!src) return;
  if (kindRoom(store.slide.layers, src.kind) < 1)
    return toast(
      `Mỗi slide chỉ có ${layerKind(src.kind).max} layer ${layerKind(src.kind).label}. Hãy dùng "Nhân đôi slide".`,
      'warn',
    );
  const plan = planLayerCopy(store.slide, layerId);
  if (!plan) return;
  if (store.edit('Nhân đôi layer', (d) => insertLayerCopy(draftSlide(d, slideId), plan)))
    store.gotoLayer(plan.rootId);
}
/** Xóa layer: luôn hỏi, liệt kê Task, layer phụ, trigger sẽ mất; xóa cả cây trong một bước hoàn tác. */
export async function deleteLayer(layerId: string) {
  const { slideId } = here();
  const layer = findLayer(store.slide, layerId);
  if (!layer) return;
  if (layer.base) return toast('Không xóa được layer nền.', 'warn');
  const impact = deleteLayerImpact(store.slide, layerId);
  const what = layer.kind === 'task' ? 'Task' : 'layer';
  const items = [
    ...(impact.tasks.length ? [`${impact.tasks.length} Task của bài học sẽ mất.`] : []),
    ...impact.owned.map((l) => `Layer phụ "${l.name}" sẽ mất (do đối tượng ở đây sở hữu).`),
    ...(impact.triggers.length ? [`${impact.triggers.length} trigger trỏ tới sẽ bị gỡ.`] : []),
  ];
  const r = await confirmDialog({
    title: `Xóa ${what} "${layer.name}"?`,
    body: `${impact.layers.length > 1 ? `${impact.layers.length} layer sẽ mất, có` : 'Layer có'} ${impact.objects} đối tượng. Hoàn tác được bằng Ctrl Z.`,
    items: items.length ? items : undefined,
    confirmLabel: 'Xóa',
    danger: true,
  });
  if (!r.ok) return;
  const wasHere = impact.layers.some((l) => l.id === store.getState().layerId);
  const ok = store.edit(`Xóa ${what}`, (d) => {
    removeLayerTree(draftSlide(d, slideId), layerId);
  });
  // Xóa Task đang soạn: ở lại trong bài học (không nhảy về layer nền).
  if (ok && wasHere && layer.kind === 'task' && layer.parent) store.gotoLayer(layer.parent);
}
/**
 * Kéo thả layer phụ tới vị trí `index` (layer nền luôn ở đầu mảng = dưới cùng). Task chỉ đổi thứ tự
 * trong cùng bài học; layer bài học dời thì các Task đi theo.
 */
export function moveLayer(layerId: string, index: number) {
  const { slideId } = here();
  let ok = true;
  store.edit('Đổi thứ tự layer', (d) => {
    ok = moveLayerIn(draftSlide(d, slideId), layerId, index);
  });
  if (!ok && findLayer(store.slide, layerId)?.kind === 'task')
    toast('Task chỉ đổi thứ tự trong cùng bài học.', 'warn');
}
/** Thêm một Task tự do vào cuối danh sách Task của bài học (SPEC §6.5, §6.7). */
export function addTask(lessonId: string, name?: string) {
  const { slideId } = here();
  const { course, slide } = cur();
  const lesson = findLayer(slide, lessonId);
  if (!lesson || lesson.kind !== 'lesson') return;
  const sibs = tasksOf(slide, lessonId);
  const task = newTask(lesson, course.frame, name ?? `Task ${sibs.length + 1}`);
  const after = sibs.length ? sibs[sibs.length - 1] : lesson;
  if (
    store.edit('Thêm Task', (d) => {
      const sl = draftSlide(d, slideId);
      sl.layers.splice(sl.layers.findIndex((l) => l.id === after.id) + 1, 0, task);
    })
  )
    store.gotoLayer(task.id);
}
export function setLayerProps(layerId: string, fn: (l: Layer) => void, merge?: string) {
  const { slideId } = here();
  store.edit('Sửa layer', (d) => fn(draftLayer(d, slideId, layerId)), { merge });
}
/** Mật độ chữ chọn tay của layer (SPEC §7.5, mốc 10 đợt 17); null = về tự động. */
export function setLayerDensity(layerId: string, d: Layer['density'] | null) {
  setLayerProps(layerId, (l) => {
    if (d) l.density = d;
    else delete l.density;
  });
}
/** Đợt 25: bật / tắt "Cho cuộn khi dạy" của layer (mặc định tắt). */
export function setLayerScroll(layerId: string, on: boolean) {
  setLayerProps(layerId, (l) => {
    if (on) l.scroll = true;
    else delete l.scroll;
  });
}
export function setSlideSettings(patch: NonNullable<Course['scenes'][0]['slides'][0]['settings']>) {
  const { slideId } = here();
  store.edit('Sửa slide', (d) => {
    const sl = draftSlide(d, slideId);
    sl.settings = { ...(sl.settings ?? {}), ...patch };
  });
}

// ---------- Course ----------

export async function changeRatio(ratio: Ratio) {
  if (store.course.frame.ratio === ratio) return;
  const r = await confirmDialog({
    title: `Đổi tỉ lệ khung sang ${ratio}?`,
    body: 'Mọi tọa độ và kích thước đặt tay sẽ co giãn theo tỉ lệ; Block tự dàn lại. Hoàn tác được bằng Ctrl Z.',
    confirmLabel: 'Đổi',
  });
  if (r.ok) store.edit('Đổi tỉ lệ khung', (d) => rescaleCourse(d, ratio));
}

export function applyTheme(theme: Theme) {
  return store.edit('Đổi theme', (d) => {
    const base = typeOf(d.theme)?.base;
    d.theme = structuredClone(theme);
    keepTypeBase(d.theme, base);
  });
}

/** Cỡ chữ gốc là lựa chọn của course (SPEC §7.5): đổi theme vẫn giữ cỡ gốc đã chọn. */
function keepTypeBase(theme: Theme, base: number | undefined) {
  const t = theme.tokens.type as { base?: number } | undefined;
  if (base && t && typeof t === 'object') t.base = base;
}

/**
 * Đổi cỡ chữ gốc của course (SPEC §7.5, mốc 10 đợt 14): 32 / 40 / 48 / 56. Course cũ (theme chưa có
 * `type`) thì thêm thang mặc định, từ đó dùng thang chữ mới. Một bước hoàn tác.
 */
export function setTypeBase(base: number) {
  return store.edit('Đổi cỡ chữ gốc', (d) => {
    const cur = typeOf(d.theme) ?? DEFAULT_TYPE;
    d.theme.tokens.type = { ...structuredClone(cur), base };
  });
}

/** Đợt 24: bật / tắt "Chiếu xa" (Thân, Lệnh, Phụ 500 và Nhấn 700; mặc định tắt, độ đậm 400). */
export function setTypeFar(far: boolean) {
  return store.edit(far ? 'Bật chữ chiếu xa' : 'Tắt chữ chiếu xa', (d) => {
    const cur = typeOf(d.theme) ?? DEFAULT_TYPE;
    d.theme.tokens.type = { ...structuredClone(cur), far };
  });
}

/** Gợi ý cỡ gốc theo phòng học (AVIXA DISCAS; chỉ gợi ý, người soạn quyết). */
export async function suggestTypeBase() {
  const r = await confirmDialog({
    title: 'Gợi ý cỡ chữ gốc theo phòng học',
    body: `Theo AVIXA DISCAS: chiều cao chữ hoa ≥ khoảng cách người xa nhất ÷ 200. Phòng mẫu: ${ROOMS.map((x) => `${x.label} → cỡ gốc ${discasBase(x.diag, x.far).base}`).join('; ')}.`,
    fields: [
      { label: 'Đường chéo màn (inch)', value: '75' },
      { label: 'Hàng cuối cách màn (m)', value: '7' },
    ],
    confirmLabel: 'Tính',
    cancelLabel: 'Thôi',
  });
  if (!r.ok) return;
  const [diag, far] = (r.values ?? []).map((v) => Number(v.replace(',', '.')));
  if (!(diag > 0) || !(far > 0)) return toast('Cần nhập số dương cho cả hai ô.', 'warn');
  const { need, base } = discasBase(diag, far);
  const more =
    need > base ? ' Phòng này cần chữ lớn hơn mức 56: nên dùng màn lớn hơn hoặc ngồi gần hơn.' : '';
  const ok = await confirmDialog({
    title: `Gợi ý cỡ gốc ${base}`,
    body: `Màn ${diag}″, hàng cuối ${far} m: chữ thân cần khoảng ${need} px (ở khung 1080).${more}`,
    confirmLabel: `Dùng cỡ gốc ${base}`,
    cancelLabel: 'Để sau',
  });
  if (ok.ok && setTypeBase(base)) toast(`Đã đặt cỡ chữ gốc ${base}.`);
}

/**
 * Đổi theme do người dùng chọn (SPEC §7.3, đợt D–L 5): course có đối tượng chỉnh riêng thì hỏi giữ
 * chỉnh riêng (mặc định) hay đưa tất cả về theme; cả hai cách đều là một bước hoàn tác. Không có chỉnh
 * riêng thì đổi thẳng. Trả về true nếu đã đổi.
 */
export async function changeTheme(theme: Theme): Promise<boolean> {
  const n = overrideCount('course');
  let reset = false;
  if (n) {
    const r = await confirmDialog({
      title: `Đổi sang theme "${theme.name}"?`,
      body: `Có ${n} đối tượng đang chỉnh riêng (màu, viền, bo góc, bóng, cỡ chữ…). Giữ chỉnh riêng: các đối tượng đó không đổi theo theme mới. Đưa tất cả về theme: xóa mọi chỉnh riêng để cả course theo theme mới. Hoàn tác được bằng Ctrl Z.`,
      confirmLabel: 'Giữ chỉnh riêng',
      extraLabel: 'Đưa tất cả về theme',
      cancelLabel: 'Thôi',
    });
    if (!r.ok && !r.extra) return false;
    reset = !!r.extra;
  }
  return store.edit('Đổi theme', (d) => {
    const base = typeOf(d.theme)?.base;
    d.theme = structuredClone(theme);
    keepTypeBase(d.theme, base);
    if (reset)
      for (const sc of d.scenes)
        for (const sl of sc.slides) for (const l of sl.layers) l.objects.forEach(clearOverride);
  });
}

/**
 * Đổi bộ màu chủ đạo của course (đồng bộ 10, C1 / K4): ghi đè token màu của theme course. Có đối tượng
 * chỉnh riêng thì hỏi như khi đổi theme (giữ chỉnh riêng / đưa cả course về theo bộ màu).
 */
export async function changePalette(
  name: string,
  colors: Record<string, string>,
): Promise<boolean> {
  const n = overrideCount('course');
  let reset = false;
  if (n) {
    const r = await confirmDialog({
      title: `Đổi sang bộ màu "${name}"?`,
      body: `Có ${n} đối tượng đang chỉnh riêng. Giữ chỉnh riêng: các đối tượng đó không đổi màu. Đưa cả course về theo bộ màu: xóa mọi chỉnh riêng để cả course theo bộ màu mới. Hoàn tác được bằng Ctrl Z.`,
      confirmLabel: 'Giữ chỉnh riêng',
      extraLabel: 'Đưa cả course về theo bộ màu',
      cancelLabel: 'Thôi',
    });
    if (!r.ok && !r.extra) return false;
    reset = !!r.extra;
  }
  return store.edit('Đổi bộ màu', (d) => {
    d.theme.tokens.color = { ...d.theme.tokens.color, ...colors };
    (d.theme as { palette?: string }).palette = name;
    if (reset)
      for (const sc of d.scenes)
        for (const sl of sc.slides) for (const l of sl.layers) l.objects.forEach(clearOverride);
  });
}

// ---------- Chỉnh riêng so với theme (SPEC §7.3) ----------

/** Khóa `look` của card là chỉnh riêng về kiểu (không tính khung cắt ảnh, kiểu đánh dấu…). */
const LOOK_OVERRIDES = [
  'fill',
  'ink',
  'accent',
  'radius',
  'border',
  'shadow',
  'pad',
  'gap',
  'lineColor',
  'shadowColor',
];
/** Đối tượng có chỉnh riêng về kiểu (căn riêng trong Block là bố cục nên không tính). */
function hasOverride(o: Obj): boolean {
  if (o.style && Object.keys(o.style).some((k) => k !== 'alignSelf' && k !== 'role')) return true;
  const look = ((o.card ?? o.quiz) as { look?: Record<string, unknown> } | undefined)?.look;
  return !!look && LOOK_OVERRIDES.some((k) => look[k] !== undefined);
}
function clearOverride(o: Obj) {
  if (o.style) {
    // Vai trò chữ (SPEC §7.5) là nghĩa của chữ, không phải chỉnh riêng: "Về theme" giữ lại.
    const { alignSelf, role } = o.style;
    const keep = { ...(alignSelf ? { alignSelf } : {}), ...(role ? { role } : {}) };
    if (Object.keys(keep).length) o.style = keep;
    else delete o.style;
  }
  const data = (o.card ?? o.quiz) as { look?: Record<string, unknown> } | undefined;
  if (data?.look) for (const k of LOOK_OVERRIDES) delete data.look[k];
}
/** Số đối tượng có chỉnh riêng: của slide đang mở, hoặc của cả course. */
export function overrideCount(scope: 'slide' | 'course'): number {
  const slides = scope === 'slide' ? [store.slide] : store.course.scenes.flatMap((sc) => sc.slides);
  return slides.reduce(
    (n, sl) => n + sl.layers.reduce((k, l) => k + l.objects.filter(hasOverride).length, 0),
    0,
  );
}
/** "Về theme" cho cả slide đang mở hoặc cả course: xóa mọi chỉnh riêng về kiểu (có hỏi). */
export async function resetScopeToTheme(scope: 'slide' | 'course') {
  const n = overrideCount(scope);
  if (!n) return toast('Không có đối tượng nào chỉnh riêng.');
  const where = scope === 'slide' ? 'slide này' : 'cả course';
  const r = await confirmDialog({
    title: `Đưa ${n} đối tượng của ${where} về theme?`,
    body: 'Mọi chỉnh riêng về kiểu (màu, viền, bo góc, bóng, cỡ chữ…) sẽ bị xóa. Hoàn tác được bằng Ctrl Z.',
    confirmLabel: 'Về theme',
    danger: true,
  });
  if (!r.ok) return;
  const { slideId } = here();
  store.edit('Về theme', (d) => {
    const slides =
      scope === 'slide' ? [draftSlide(d, slideId)] : d.scenes.flatMap((sc) => sc.slides);
    for (const sl of slides) for (const l of sl.layers) for (const o of l.objects) clearOverride(o);
  });
}

// ---------- Quick menu (SPEC §8.4.1) ----------

/** Có đối tượng trong bộ nhớ sao chép (để bật Dán / Dán kiểu). */
export const hasClip = (): boolean => !!clip?.objs.length;

/** Phần giao diện được "Dán kiểu" chép sang (không gồm nội dung, vị trí, kích thước, trigger, âm). */
export function styleOf(o: Obj): Pick<Obj, 'style' | 'states' | 'fx'> {
  return {
    style: o.style ? structuredClone(o.style) : undefined,
    states: o.states ? structuredClone(o.states) : undefined,
    fx: o.fx ? structuredClone(o.fx) : undefined,
  };
}

/**
 * Dán kiểu (Ctrl Alt V): các đối tượng đang chọn nhận `style`, `states`, `fx` của đối tượng đầu tiên
 * trong bộ nhớ sao chép. Căn riêng trong Block (`alignSelf`) của đích giữ nguyên vì đó là bố cục.
 */
export function pasteStyle(): boolean {
  const { s } = cur();
  const src = clip?.objs.find((o) => clip!.roots.includes(o.id)) ?? clip?.objs[0];
  if (!src || !s.sel.length) return false;
  const look = styleOf(src);
  const set = new Set(s.sel);
  return editLayer('Dán kiểu', (l) => {
    for (const o of l.objects) {
      if (!set.has(o.id) || o.locked) continue;
      const keep = o.style?.alignSelf;
      const style: ObjStyle = { ...(look.style ?? {}) };
      if (keep) style.alignSelf = keep;
      else delete style.alignSelf;
      if (Object.keys(style).length) o.style = style;
      else delete o.style;
      if (look.states) o.states = structuredClone(look.states);
      else delete o.states;
      if (look.fx) o.fx = structuredClone(look.fx);
      else delete o.fx;
    }
  });
}

/** Căn giữa đối tượng đang chọn theo khung slide (ngang / dọc). Con trong dòng dàn trang của Block bỏ qua. */
export function centerInFrame(axis: 'h' | 'v') {
  const { s, course, layer } = cur();
  const next = new Map<string, { x?: number; y?: number }>();
  for (const id of rootsOnly(layer, s.sel)) {
    const o = findObj(layer, id);
    if (!o || o.locked || o.parent) continue;
    if (axis === 'h') next.set(id, { x: (course.frame.w - o.w) / 2 });
    else next.set(id, { y: (course.frame.h - o.h) / 2 });
  }
  if (next.size) applyGeometry('Căn giữa trong khung', next);
}

/**
 * "Ra khỏi Block" lùi một cấp (như Figma): Block đang chứa nằm trong Block khác thì đưa lên Block đó,
 * vào dòng dàn trang ngay sau Block cũ; không có Block cha thì đặt lên layer đúng chỗ đang hiển thị.
 */
export function leaveBlock(ids: string[]) {
  const { layer } = cur();
  const first = findObj(layer, ids[0]);
  const parent = first?.parent ? findObj(layer, first.parent) : null;
  if (parent?.parent) {
    const flow = childrenOf(layer, parent.parent).filter((c) => !c.free && !ids.includes(c.id));
    const at = flow.findIndex((c) => c.id === parent.id);
    moveToBlock(ids, { blockId: parent.parent, index: at >= 0 ? at + 1 : flow.length });
    return;
  }
  const pos = new Map<string, { x: number; y: number }>();
  for (const id of ids) {
    const m = geom.get(id);
    if (m) pos.set(id, { x: m.x, y: m.y });
  }
  moveToBlock(ids, { blockId: null, index: 0, pos });
}

/** Đổi vị trí của con trong dòng dàn trang của Block: lên trước / ra sau một bậc. */
export function moveInFlow(id: string, dir: -1 | 1) {
  const { layer } = cur();
  const o = findObj(layer, id);
  if (!o?.parent || o.free) return;
  const flow = childrenOf(layer, o.parent).filter((c) => !c.free);
  const i = flow.findIndex((c) => c.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= flow.length) return;
  moveObjectBefore(id, flow[j].id, dir > 0);
}

/** Bật / tắt "Ẩn lúc bắt đầu" (`hidden`) của các đối tượng. */
export function toggleHidden(ids: string[]) {
  const objs = ids.map((id) => findObj(store.layer, id)).filter((o): o is Obj => !!o);
  const all = objs.length > 0 && objs.every((o) => o.hidden);
  return setProps(ids, { hidden: !all });
}

/** Phủ kín khung (tấm Nền). */
export function coverFrame(id: string) {
  const { course } = cur();
  applyGeometry(
    'Phủ kín khung',
    new Map([[id, { x: 0, y: 0, w: course.frame.w, h: course.frame.h, rot: 0 }]]),
  );
}

/** Thêm trigger "khi bấm" cho đối tượng: hành động hiện layer (`layerId`), mặc định layer phụ đầu tiên. */
export function addClickTrigger(objId: string, layerId?: string | null) {
  const target = layerId ?? store.slide.layers.find((l) => !l.base)?.id ?? null;
  const id = newId('t');
  const ok = store.edit('Thêm trigger', (d) => {
    const sl = draftSlide(d, store.getState().slideId);
    sl.triggers.push({
      id,
      event: 'click',
      source: objId,
      action: 'showLayer',
      target,
      value: null,
      conds: [],
    });
  });
  // Như Storyline: thêm xong thì mở chi tiết trigger (Panel › Trigger, cuộn tới trigger mới).
  if (ok) revealInPanel('Trigger', `[data-trigger="${id}"]`);
  return ok ? id : null;
}

// ---------- Chuẩn hóa chữ (SPEC §8.5, mốc 10 đợt 18) ----------

/** Phạm vi của "Chuẩn hóa chữ". */
export type NormalizeScope =
  | { kind: 'objects'; ids: string[] }
  | { kind: 'layer'; layerId: string }
  | { kind: 'lesson'; lessonId: string }
  | { kind: 'course' };

/** Các layer (theo slide) thuộc phạm vi. */
function scopeLayers(c: Course, slideId: string, scope: NormalizeScope): [string, Layer][] {
  const out: [string, Layer][] = [];
  for (const sc of c.scenes)
    for (const sl of sc.slides)
      for (const l of sl.layers) {
        const hit =
          scope.kind === 'course' ||
          (sl.id === slideId &&
            (scope.kind === 'objects'
              ? l.id === store.getState().layerId
              : scope.kind === 'layer'
                ? l.id === scope.layerId
                : l.id === scope.lessonId || l.parent === scope.lessonId));
        if (hit) out.push([sl.id, l]);
      }
  return out;
}

/**
 * "Chuẩn hóa chữ": gán vai trò theo luật (kế hoạch Q4), bỏ bậc S–XL cũ, thêm thang `type` vào theme nếu course
 * chưa có. Có chỉnh cỡ tay thì hỏi "Giữ chỉnh tay" / "Đưa tất cả về chuẩn". Một bước hoàn tác; báo số chữ đã đổi.
 */
export async function normalizeText(scope: NormalizeScope): Promise<number> {
  const { slideId } = here();
  const only = scope.kind === 'objects' ? new Set(scope.ids) : undefined;
  const layers = scopeLayers(store.course, slideId, scope);
  const manual = layers.reduce((n, [, l]) => n + manualCount(l, only), 0);
  let reset = false;
  if (manual) {
    const r = await confirmDialog({
      title: 'Chuẩn hóa chữ',
      body: `Có ${manual} chữ đang chỉnh cỡ tay. Giữ chỉnh tay: các chữ đó giữ cỡ riêng, chỉ gán vai trò cho chữ chưa có. Đưa tất cả về chuẩn: gán lại vai trò cho mọi chữ và bỏ cỡ riêng. Hoàn tác được bằng Ctrl Z.`,
      confirmLabel: 'Giữ chỉnh tay',
      extraLabel: 'Đưa tất cả về chuẩn',
      cancelLabel: 'Thôi',
    });
    if (!r.ok && !r.extra) return 0;
    reset = !!r.extra;
  }
  let n = 0;
  const added = !typeOf(store.course.theme);
  store.edit('Chuẩn hóa chữ', (d) => {
    if (!typeOf(d.theme)) d.theme.tokens.type = structuredClone(DEFAULT_TYPE);
    for (const [sid, l0] of scopeLayers(d, slideId, scope))
      n += normalizeLayer(draftLayer(d, sid, l0.id), { reset, only });
  });
  toast(
    n || added
      ? `Đã chuẩn hóa ${n} chữ${added ? ', course dùng thang chữ mới' : ''}.`
      : 'Chữ đã theo chuẩn, không có gì để đổi.',
  );
  return n;
}
