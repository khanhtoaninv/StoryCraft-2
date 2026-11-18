// Mẫu bố cục của Block trong Task (SPEC §6.5; từ 0.7.32 áp được cho bất kỳ Block nào, không chỉ Block gốc). Không lưu "số màn" thành trường dữ liệu: mẫu
// đang áp được suy ra từ cây Block (các Block con trong luồng của Block gốc = các màn).
import { childrenOf, descendantIds, rootBlockOf } from './courseOps';
import { newId } from './ids';
import type { BlockLayout, Layer, Obj, Sizing } from './types';

export type RootPreset =
  'one' | 'two-30' | 'two-40' | 'two-50' | 'two-60' | 'two-70' | 'rows3' | 'grid4';

interface PresetSpec {
  id: RootPreset;
  label: string;
  /** Số màn (Block con trong luồng của Block gốc); 1 = không có Block màn. */
  panes: number;
  layout: Partial<BlockLayout>;
  /** Trọng số lấp đầy của từng màn theo chiều chính. */
  grow: number[];
  names: string[];
}

const two = (left: number): PresetSpec => ({
  id: `two-${left}` as RootPreset,
  label: `2 màn ${left}/${100 - left}`,
  panes: 2,
  layout: { mode: 'flex', dir: 'row', wrap: false },
  grow: [left / 10, (100 - left) / 10],
  names: ['Màn trái', 'Màn phải'],
});

export const ROOT_PRESETS: PresetSpec[] = [
  {
    id: 'one',
    label: '1 màn',
    panes: 1,
    layout: { mode: 'flex', dir: 'column', wrap: false },
    grow: [1],
    names: [],
  },
  two(30),
  two(40),
  two(50),
  two(60),
  two(70),
  {
    id: 'rows3',
    label: '3 hàng',
    panes: 3,
    layout: { mode: 'flex', dir: 'column', wrap: false },
    grow: [1, 1, 1],
    names: ['Hàng 1', 'Hàng 2', 'Hàng 3'],
  },
  {
    id: 'grid4',
    label: 'Lưới 2×2',
    panes: 4,
    layout: { mode: 'grid', cols: 2, rows: 2 },
    grow: [1, 1, 1, 1],
    names: ['Ô 1', 'Ô 2', 'Ô 3', 'Ô 4'],
  },
];
export const rootPreset = (id: RootPreset) => ROOT_PRESETS.find((p) => p.id === id)!;

const flowKids = (layer: Layer, id: string) => childrenOf(layer, id).filter((o) => !o.free);

/** Block đích của mẫu bố cục: Block có id `blockId` trong layer, không có thì Block gốc. */
function targetBlock(layer: Layer, blockId?: string): Obj | null {
  if (!blockId) return rootBlockOf(layer);
  return layer.objects.find((o) => o.id === blockId && o.type === 'block') ?? null;
}

/** Các màn của Task: Block con trong luồng của Block gốc, khi có từ 2 và tất cả đều là Block. */
export function rootPanes(layer: Layer, blockId?: string): Obj[] | null {
  const root = targetBlock(layer, blockId);
  if (!root) return null;
  const kids = flowKids(layer, root.id);
  return kids.length >= 2 && kids.every((o) => o.type === 'block') ? kids : null;
}

/** Mẫu bố cục đang áp (suy từ cây Block); null = bố cục tự dựng không khớp mẫu nào. */
export function rootPresetOf(layer: Layer, blockId?: string): RootPreset | null {
  const root = targetBlock(layer, blockId);
  if (!root) return null;
  const panes = rootPanes(layer, blockId);
  const lay = root.layout;
  if (!panes) return 'one';
  if (lay?.mode === 'grid') return panes.length === 4 && (lay.cols ?? 2) === 2 ? 'grid4' : null;
  const dir = lay?.dir ?? 'row';
  if (dir === 'column') return panes.length === 3 ? 'rows3' : null;
  if (panes.length !== 2) return null;
  const [a, b] = panes.map((p) => p.sizing?.grow ?? 1);
  const left = Math.round((a / (a + b)) * 10) * 10;
  return [30, 40, 50, 60, 70].includes(left) ? (`two-${left}` as RootPreset) : null;
}

/** Áp mẫu có làm đổi cây Block không (thêm / bớt màn): khi có thì trình soạn hỏi trước. */
export function rootLayoutChangesTree(layer: Layer, preset: RootPreset, blockId?: string): boolean {
  const now = rootPanes(layer, blockId)?.length ?? 1;
  return now !== rootPreset(preset).panes;
}

function newPane(name: string): Obj {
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
      gap: 20,
      padding: 0,
      justify: 'start',
      align: 'stretch',
    },
  };
}

/**
 * Áp mẫu bố cục vào Block gốc của Task (sửa trực tiếp bản nháp). Chỉ xếp lại đối tượng trong luồng:
 * đối tượng tự do của Block gốc giữ chỗ; không đối tượng nào bị xóa (bớt màn thì nội dung của màn
 * thừa dồn vào màn cuối còn lại; về 1 màn thì nội dung các màn nối nhau trong Block gốc).
 */
export function applyRootLayout(layer: Layer, preset: RootPreset, blockId?: string): boolean {
  const root = targetBlock(layer, blockId);
  if (!root) return false;
  const spec = rootPreset(preset);
  const panes = rootPanes(layer, blockId);
  const keepLayout = {
    gap: root.layout?.gap ?? 20,
    padding: root.layout?.padding ?? 0,
    justify: root.layout?.justify ?? 'start',
    align: 'stretch' as const,
  };
  const drop = new Set<string>();
  /** Chuyển con của `from` sang `to`, nối vào cuối luồng. */
  const pour = (from: Obj, to: Obj) => {
    let order = Math.max(-1, ...flowKids(layer, to.id).map((o) => o.order ?? 0));
    for (const k of childrenOf(layer, from.id)) {
      k.parent = to.id;
      if (!k.free) k.order = ++order;
    }
    drop.add(from.id);
  };

  if (spec.panes === 1) {
    if (panes) {
      // Tạm đẩy các màn ra khỏi luồng để nội dung nối đúng thứ tự màn.
      panes.forEach((p) => {
        p.order = -1;
      });
      panes.forEach((p) => pour(p, root));
    }
  } else {
    const keep = panes ? panes.slice(0, spec.panes) : [];
    const loose = panes ? [] : flowKids(layer, root.id);
    while (keep.length < spec.panes) {
      const pane = newPane(spec.names[keep.length]);
      pane.parent = root.id;
      layer.objects.push(pane);
      keep.push(pane);
    }
    // Từ 1 màn: nội dung trong luồng vào màn đầu, giữ thứ tự.
    loose.forEach((k, i) => {
      k.parent = keep[0].id;
      k.order = i;
    });
    panes?.slice(spec.panes).forEach((p) => pour(p, keep[keep.length - 1]));
    keep.forEach((p, i) => {
      p.order = i;
      delete p.free;
      const sizing: Sizing = { w: 'fill', h: 'fill' };
      if (spec.layout.mode !== 'grid') sizing.grow = spec.grow[i];
      p.sizing = sizing;
    });
  }
  if (drop.size) layer.objects = layer.objects.filter((o) => !drop.has(o.id));
  root.layout = { ...keepLayout, ...spec.layout } as BlockLayout;
  return true;
}

/** "⇄ Đổi bên": đổi chỗ hai màn (kèm bề rộng của chúng). Chỉ khi Task đang có đúng 2 màn. */
export function swapRootPanes(layer: Layer, blockId?: string): boolean {
  const panes = rootPanes(layer, blockId);
  if (!panes || panes.length !== 2) return false;
  const [a, b] = panes;
  a.order = 1;
  b.order = 0;
  return true;
}

/** Block nhận đối tượng chuyển tới Task: màn cuối (nếu Task chia màn), không thì Block gốc. */
export function lastPaneOf(layer: Layer): Obj | null {
  const panes = rootPanes(layer);
  return panes ? panes[panes.length - 1] : rootBlockOf(layer);
}

/** Số đối tượng của Task không kể Block gốc (để báo trong hộp thoại hỏi). */
export function taskObjectCount(layer: Layer): number {
  const root = rootBlockOf(layer);
  return root ? descendantIds(layer, root.id).length : layer.objects.length;
}
