// Lệnh soạn phần tương tác (mốc 5): trigger, biến, hiệu ứng, âm khi bấm, layer media.
// Mọi thay đổi dữ liệu gọi store.edit (hàm chỉnh sửa trung tâm, SPEC §1.4).
import { lessonOf, newLayer, newLayerOfKind, syncTaskRoots } from '../core/courseOps';
import { usesTypeScale } from '../core/typeScale';
import { newId } from '../core/ids';
import { kindRoom, layerKind } from '../core/layerKinds';
import { draftLayer, draftSlide } from '../core/store';
import type { Layer, LayerKind, Obj, Slide, Trigger } from '../core/types';
import { clampLessonBox } from '../lecture/lessonLayout';
import { confirmDialog, toast } from '../ui/overlay';
import { importAsset } from './commands';
import { store } from './ctx';

const here = () => {
  const s = store.getState();
  return { slideId: s.slideId, layerId: s.layerId };
};
const editSlide = (label: string, fn: (sl: Slide) => void, merge?: string) => {
  const { slideId } = here();
  return store.edit(label, (d) => fn(draftSlide(d, slideId)), { merge });
};

// ---------- Trigger ----------

export function addTrigger(t: Omit<Trigger, 'id'>): string | null {
  const id = newId('t');
  const ok = editSlide('Thêm trigger', (sl) => {
    sl.triggers.push({ conds: [], value: null, target: null, source: null, ...t, id });
  });
  return ok ? id : null;
}

export function updateTrigger(id: string, patch: Partial<Omit<Trigger, 'id'>>, merge?: string) {
  editSlide(
    'Sửa trigger',
    (sl) => {
      const t = sl.triggers.find((x) => x.id === id);
      if (t) Object.assign(t, patch);
    },
    merge ? `trigger:${id}:${merge}` : undefined,
  );
}

export async function deleteTrigger(id: string) {
  const r = await confirmDialog({
    title: 'Xóa trigger này?',
    body: 'Hoàn tác được bằng Ctrl Z.',
    confirmLabel: 'Xóa',
    danger: true,
  });
  if (!r.ok) return;
  editSlide('Xóa trigger', (sl) => {
    sl.triggers = sl.triggers.filter((t) => t.id !== id);
  });
}

/** Tạo layer từ đối tượng (SPEC §2.3.2): layer có `owner`, kèm trigger "bấm đối tượng thì hiện layer". */
export function createOwnedLayer(objId: string) {
  const obj = store.layer.objects.find((o) => o.id === objId);
  if (!obj) return;
  const layer = newLayer(false, `Layer của ${obj.name}`);
  layer.owner = objId;
  // Tạo từ đối tượng trong Task: khung nổi mặc định bằng khung bài học lúc tạo (đợt D–L 2).
  const lessonBox = store.layer.kind === 'task' ? lessonOf(store.slide, store.layer)?.box : null;
  if (lessonBox) layer.box = { ...lessonBox };
  const ok = editSlide('Tạo layer từ đối tượng', (sl) => {
    sl.layers.push(layer);
    sl.triggers.push({
      id: newId('t'),
      event: 'click',
      source: objId,
      action: 'showLayer',
      target: layer.id,
      value: null,
      conds: [],
    });
  });
  if (ok) store.gotoLayer(layer.id);
}

/** Bật / tắt "bấm thì phóng to ảnh" (một trigger click → zoomObj trên chính đối tượng). */
export function setZoomOnClick(objId: string, on: boolean) {
  editSlide('Phóng to khi bấm', (sl) => {
    const mine = (t: Trigger) =>
      t.event === 'click' && t.source === objId && t.action === 'zoomObj' && !t.target;
    if (!on) sl.triggers = sl.triggers.filter((t) => !mine(t));
    else if (!sl.triggers.some(mine))
      sl.triggers.push({
        id: newId('t'),
        event: 'click',
        source: objId,
        action: 'zoomObj',
        target: null,
        value: null,
        conds: [],
      });
  });
}

/** Trigger click của đối tượng chạy `action` trên chính nó (không đích): phóng to, hình kế tiếp, trình chiếu. */
export function hasSelfClick(slide: Slide, objId: string, action: string): boolean {
  return slide.triggers.some(
    (t) => t.event === 'click' && t.source === objId && t.action === action && !t.target,
  );
}

/** Bật / tắt một trigger click tự tác động lên chính đối tượng (quick menu › Trigger). */
export function toggleSelfClick(
  objId: string,
  action: string,
  label: string,
  value: unknown = null,
) {
  editSlide(label, (sl) => {
    const mine = (t: Trigger) =>
      t.event === 'click' && t.source === objId && t.action === action && !t.target;
    if (sl.triggers.some(mine)) sl.triggers = sl.triggers.filter((t) => !mine(t));
    else
      sl.triggers.push({
        id: newId('t'),
        event: 'click',
        source: objId,
        action,
        target: null,
        value,
        conds: [],
      });
  });
}

// ---------- Biến ----------

const VAR_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
type Var = NonNullable<Slide['vars']>[number];

export function addVar() {
  const names = new Set((store.slide.vars ?? []).map((v) => v.name));
  let i = 1;
  while (names.has(`bien${i}`)) i++;
  editSlide('Thêm biến', (sl) => {
    sl.vars = [...(sl.vars ?? []), { name: `bien${i}`, type: 'number', value: 0 }];
  });
}

const defaultFor = (type: Var['type']): Var['value'] =>
  type === 'number' ? 0 : type === 'bool' ? false : '';

export function updateVar(index: number, patch: Partial<Var>) {
  const vars = store.slide.vars ?? [];
  const cur = vars[index];
  if (!cur) return;
  if (patch.name !== undefined && patch.name !== cur.name) {
    if (!VAR_NAME.test(patch.name))
      return toast('Tên biến chỉ gồm chữ không dấu, số, gạch dưới; không bắt đầu bằng số.', 'warn');
    if (vars.some((v) => v.name === patch.name))
      return toast(`Đã có biến "${patch.name}".`, 'warn');
  }
  editSlide(
    'Sửa biến',
    (sl) => {
      const v = sl.vars![index];
      const old = v.name;
      Object.assign(v, patch);
      if (patch.type !== undefined && patch.value === undefined) v.value = defaultFor(patch.type);
      if (v.name !== old) {
        // Đổi tên: sửa luôn mọi trigger đang dùng biến này.
        for (const t of sl.triggers) {
          for (const c of t.conds ?? []) if (c.var === old) c.var = v.name;
          if (['setVar', 'addVar', 'toggleVar'].includes(t.action) && t.target === old)
            t.target = v.name;
          if (t.event === 'varChange' && t.source === old) t.source = v.name;
        }
      }
    },
    patch.value !== undefined ? `var:${index}` : undefined,
  );
}

export async function deleteVar(index: number) {
  const v = (store.slide.vars ?? [])[index];
  if (!v) return;
  const uses = (t: Trigger) =>
    (t.conds ?? []).some((c) => c.var === v.name) ||
    (['setVar', 'addVar', 'toggleVar'].includes(t.action) && t.target === v.name) ||
    (t.event === 'varChange' && t.source === v.name);
  const n = store.slide.triggers.filter(uses).length;
  const r = await confirmDialog({
    title: `Xóa biến "${v.name}"?`,
    body: 'Hoàn tác được bằng Ctrl Z.',
    items: n ? [`${n} trigger đang dùng biến này sẽ bị gỡ.`] : undefined,
    confirmLabel: 'Xóa',
    danger: true,
  });
  if (!r.ok) return;
  editSlide('Xóa biến', (sl) => {
    sl.vars = (sl.vars ?? []).filter((_, i) => i !== index);
    sl.triggers = sl.triggers.filter((t) => !uses(t));
  });
}

export function setSlideTool(flag: string, on: boolean) {
  editSlide('Sửa slide', (sl) => {
    sl.settings = { ...(sl.settings ?? {}), tools: { ...(sl.settings?.tools ?? {}), [flag]: on } };
  });
}

// ---------- Đối tượng: hiệu ứng, âm khi bấm, trạng thái ----------

function editObjs(label: string, ids: string[], fn: (o: Obj) => void, merge?: string) {
  const { slideId, layerId } = here();
  const set = new Set(ids);
  return store.edit(
    label,
    (d) => {
      for (const o of draftLayer(d, slideId, layerId).objects) if (set.has(o.id)) fn(o);
    },
    { merge },
  );
}

/** Đặt hiệu ứng (giá trị undefined = về mặc định). */
export function setFx(ids: string[], patch: Record<string, unknown>, merge?: string) {
  editObjs(
    'Sửa hiệu ứng',
    ids,
    (o) => {
      const fx = { ...(o.fx ?? {}) };
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined) delete fx[k];
        else fx[k] = v;
      }
      if (Object.keys(fx).length) o.fx = fx;
      else delete o.fx;
    },
    merge,
  );
}

export function setConfig(id: string, patch: Record<string, unknown>) {
  editObjs('Sửa thuộc tính', [id], (o) => {
    o.config = { ...(o.config ?? {}), ...patch };
  });
}

/** Số âm tối đa của đối tượng: bằng số hình / nội dung của nó (ít nhất 1). */
export function maxAudios(o: Obj): number {
  if (o.type === 'image') return Math.max(1, o.img?.items?.length ?? 1);
  return Array.isArray(o.text) ? Math.max(1, o.text.length) : 1;
}
/**
 * Thêm âm cho hình / nội dung đang hiện của đối tượng (tệp tải lên, vào thư viện của course).
 * Âm n đi với hình / nội dung n (bản 5: không còn âm dùng chung).
 */
export function addAudioFile(id: string, file: File) {
  setAudioFileAt(id, store.getState().shown[id] ?? 0, file);
}
/** Thay tệp của âm thứ `index`. */
export function setAudioFileAt(id: string, index: number, file: File) {
  const { slideId, layerId } = here();
  importAsset(file, 'audio', 'Đổi âm thanh', (d, ref) => {
    const o = draftLayer(d, slideId, layerId).objects.find((x) => x.id === id);
    if (!o) return;
    const list = [...(o.audios ?? [])];
    const at = Math.min(Math.max(index, 0), maxAudios(o) - 1);
    while (list.length < at) list.push(null);
    list[at] = ref;
    o.audios = list;
  });
}
/** Gỡ âm thứ `index` (có hỏi). Âm 1 còn âm phía sau thì để trống ô; các ô cuối trống thì bỏ. */
export async function removeAudioAt(id: string, index: number) {
  const r = await confirmDialog({
    title: `Gỡ âm ${index + 1}?`,
    body: 'Tệp vẫn còn trong thư viện của course.',
    confirmLabel: 'Gỡ',
    danger: true,
  });
  if (!r.ok) return;
  editObjs('Gỡ âm thanh', [id], (o) => {
    const list = [...(o.audios ?? [])];
    if (index >= list.length) return;
    list[index] = null;
    while (list.length && !list[list.length - 1]) list.pop();
    if (list.length) o.audios = list;
    else delete o.audios;
  });
}

/** Xóa phần chỉnh riêng của một trạng thái (có hỏi). */
export async function clearState(ids: string[], st: string) {
  const r = await confirmDialog({
    title: 'Xóa chỉnh riêng của trạng thái này?',
    body: 'Trạng thái sẽ giống trạng thái Thường. Hoàn tác được bằng Ctrl Z.',
    confirmLabel: 'Xóa',
    danger: true,
  });
  if (r.ok)
    editObjs('Xóa chỉnh riêng của trạng thái', ids, (o) => {
      if (!o.states) return;
      const states = { ...o.states };
      delete states[st];
      if (Object.keys(states).length) o.states = states;
      else delete o.states;
    });
}

// ---------- Layer media ----------

/**
 * Thêm layer phụ theo kiểu (SPEC §2.3.1); tên, `media` mặc định và giới hạn đọc từ sổ đăng ký kiểu
 * layer. Kiểu có layer cha (Task) không tạo ở cấp slide; kiểu đã đủ số tối đa trên slide thì báo.
 */
export function addLayerOfKind(kind: LayerKind) {
  const spec = layerKind(kind);
  if (spec.parent) return;
  if (kindRoom(store.slide.layers, kind) < 1)
    return toast(`Slide này đã có layer ${spec.label} (tối đa ${spec.max}).`, 'warn');
  const layer = newLayerOfKind(
    kind,
    store.course.frame,
    store.slide.layers.length,
    usesTypeScale(store.course.theme),
  );
  if (
    editSlide('Thêm layer', (sl) => {
      sl.layers.push(layer);
    })
  )
    store.gotoLayer(layer.id);
}

export function setLayerMedia(layerId: string, patch: Record<string, unknown>, merge?: string) {
  const { slideId } = here();
  store.edit(
    'Sửa media của layer',
    (d) => {
      const l = draftLayer(d, slideId, layerId);
      l.media = { ...(l.media ?? {}), ...patch };
    },
    { merge },
  );
}

export function setLayerMediaFile(layerId: string, type: 'audio' | 'video', file: File) {
  const { slideId } = here();
  importAsset(file, type, 'Đổi tệp media của layer', (d, ref) => {
    const l = draftLayer(d, slideId, layerId);
    l.media = { ...(l.media ?? {}), src: ref };
  });
}

export const MAX_GALLERY = 24;
export function addGalleryImage(layerId: string, file: File) {
  const { slideId } = here();
  importAsset(file, 'image', 'Thêm ảnh vào layer', (d, ref) => {
    const l = draftLayer(d, slideId, layerId);
    const items = ((l.media?.items as string[] | undefined) ?? []).slice(0, MAX_GALLERY - 1);
    l.media = { ...(l.media ?? {}), items: [...items, ref] };
  });
}
export async function removeGalleryImage(layerId: string, index: number) {
  const r = await confirmDialog({
    title: `Gỡ ảnh ${index + 1} khỏi layer?`,
    body: 'Tệp vẫn còn trong thư viện của course. Hoàn tác được bằng Ctrl Z.',
    confirmLabel: 'Gỡ',
    danger: true,
  });
  if (!r.ok) return;
  const { slideId } = here();
  store.edit('Gỡ ảnh khỏi layer', (d) => {
    const l = draftLayer(d, slideId, layerId);
    const items = ((l.media?.items as string[] | undefined) ?? []).filter((_, i) => i !== index);
    l.media = { ...(l.media ?? {}), items };
  });
}

export function setLayerBox(layerId: string, box: Layer['box'], merge?: string) {
  const { slideId } = here();
  store.edit(
    'Sửa khung nội dung của layer',
    (d) => {
      const l = draftLayer(d, slideId, layerId);
      const prev = l.box ?? null;
      const mode = layerKind(l.kind).box;
      // Layer thường: dời khung thì đối tượng đặt thẳng trên layer dời theo.
      if (mode === 'clip' && prev && box && (prev.x !== box.x || prev.y !== box.y)) {
        for (const o of l.objects) {
          if (o.parent) continue;
          o.x += box.x - prev.x;
          o.y += box.y - prev.y;
        }
      }
      // Layer bài học: khung chỉ đặt được trong vùng an toàn, chừa lề cho menu (SPEC §6.11 bản 1.9).
      l.box = mode === 'frame' && box ? clampLessonBox(box, d.frame) : box;
      // Layer bài học: Block gốc của mọi Task theo khung mới, trong cùng bước hoàn tác (SPEC §6.5).
      if (mode === 'frame') syncTaskRoots(draftSlide(d, slideId), l, d.frame);
    },
    { merge },
  );
}

// ---------- Xem trước ----------

export function openPreview() {
  store.breakMerge();
  store.ui({ preview: true, editing: null, cropping: null });
}
export function closePreview() {
  store.ui({ preview: false });
}
