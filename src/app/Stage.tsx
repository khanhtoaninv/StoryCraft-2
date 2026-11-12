// Màn thao tác (SPEC §8.4): chọn, kéo, đổi cỡ, xoay, bắt dính, khung chọn, thả vào Block.
// Thao tác kéo chỉ đổi trạng thái tạm; nhả chuột mới ghi dữ liệu qua store.edit (một bước hoàn tác).
/* eslint-disable react-hooks/refs -- ref khung chỉ được đọc trong hàm xử lý sự kiện con trỏ, không đọc lúc vẽ */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type {
  CSSProperties,
  DragEvent as ReactDragEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import { ancestorIds, childrenOf, descendantIds, findObj } from '../core/courseOps';
import type { Layer, Obj } from '../core/types';
import { gapOf, paddingOf } from '../lecture/ObjectView';
import { LayerView, rootObjects } from '../lecture/SlideView';
import { unit } from '../lecture/theme';
import { IconButton } from '../ui/IconButton';
import {
  clickSelect,
  enterObject,
  insertBlockTemplate,
  insertImageFile,
  insertObject,
  moveToBlock,
  setLayout,
  setProps,
  setText,
  targetFor,
  type BlockTemplate,
} from './commands';
import { store, useEditor } from './ctx';
import { contains, geom, intersects, measure, union, type Rect } from './geom';
import './stage.css';

const SNAP_PX = 6;
const DRAG_START_PX = 3;
export const INSERT_MIME = 'application/x-storycraft-insert';

type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
const HANDLES: Record<Handle, [number, number]> = {
  nw: [-1, -1],
  n: [0, -1],
  ne: [1, -1],
  e: [1, 0],
  se: [1, 1],
  s: [0, 1],
  sw: [-1, 1],
  w: [-1, 0],
};

interface Guide {
  axis: 'x' | 'y';
  at: number;
}
interface DropInfo {
  blockId: string;
  index: number;
  /** Vạch chỉ chỗ thả (đơn vị logic). */
  line: Rect | null;
}
type Drag =
  | {
      kind: 'move';
      ids: string[];
      ghost: boolean;
      dx: number;
      dy: number;
      guides: Guide[];
      drop: DropInfo | null;
    }
  | { kind: 'resize'; id: string; box: Rect; guides: Guide[] }
  | { kind: 'rotate'; id: string; rot: number }
  | { kind: 'marquee'; x0: number; y0: number; x1: number; y1: number };

const isFree = (o: Obj) => !o.parent || !!o.free;
const rectOf = (o: Obj): Rect => geom.get(o.id) ?? { x: o.x, y: o.y, w: o.w, h: o.h };

/** Các đường bắt dính: mép / tâm khung và mép / tâm đối tượng khác cùng cấp. */
function snapLines(layer: Layer, exclude: Set<string>, frame: { w: number; h: number }) {
  const xs = [0, frame.w / 2, frame.w];
  const ys = [0, frame.h / 2, frame.h];
  for (const o of rootObjects(layer)) {
    if (exclude.has(o.id) || o.hidden) continue;
    const r = rectOf(o);
    xs.push(r.x, r.x + r.w / 2, r.x + r.w);
    ys.push(r.y, r.y + r.h / 2, r.y + r.h);
  }
  return { xs, ys };
}
function nearest(values: number[], lines: number[], tol: number) {
  let best: { d: number; line: number } | null = null;
  for (const v of values) {
    for (const line of lines) {
      const d = line - v;
      if (Math.abs(d) <= tol && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, line };
    }
  }
  return best;
}

/** Block sâu nhất dưới con trỏ có thể nhận thả (không nằm trong cây đang kéo). */
function findDrop(
  layer: Layer,
  x: number,
  y: number,
  dragged: Set<string>,
  theme: Parameters<typeof gapOf>[0],
  u: number,
): DropInfo | null {
  const visible = new Set<string>();
  const walk = (o: Obj) => {
    visible.add(o.id);
    childrenOf(layer, o.id).forEach(walk);
  };
  rootObjects(layer).forEach(walk);
  let best: { o: Obj; depth: number } | null = null;
  for (const o of layer.objects) {
    if (o.type !== 'block' || !visible.has(o.id) || dragged.has(o.id) || o.locked || o.hidden)
      continue;
    const r = geom.get(o.id);
    if (!r || !contains(r, x, y)) continue;
    const depth = ancestorIds(layer, o.id).length;
    if (!best || depth >= best.depth) best = { o, depth };
  }
  if (!best) return null;
  const block = best.o;
  const br = geom.get(block.id)!;
  const kids = childrenOf(layer, block.id).filter((k) => !k.free && !dragged.has(k.id));
  const rects = kids.map(rectOf);
  const layout = block.layout!;
  const row = layout.mode === 'grid' ? true : (layout.dir ?? 'row') === 'row';
  const [pt, pr, pb, pl] = paddingOf(theme, layout, u);
  const gap = gapOf(theme, layout, u);
  let index = kids.length;
  if (layout.mode === 'grid' || layout.wrap) {
    // Dàn nhiều hàng: chèn trước con gần con trỏ nhất nếu con trỏ ở nửa đầu của nó.
    let bestI = -1;
    let bestD = Infinity;
    rects.forEach((r, i) => {
      const d = Math.hypot(r.x + r.w / 2 - x, r.y + r.h / 2 - y);
      if (d < bestD) {
        bestD = d;
        bestI = i;
      }
    });
    if (bestI >= 0) index = x < rects[bestI].x + rects[bestI].w / 2 ? bestI : bestI + 1;
  } else {
    const p = row ? x : y;
    index = rects.findIndex((r) => p < (row ? r.x + r.w / 2 : r.y + r.h / 2));
    if (index < 0) index = kids.length;
  }
  let line: Rect | null;
  const t = 4;
  if (rects.length) {
    const prev = rects[index - 1];
    const next = rects[index];
    const ref = next ?? prev;
    if (row) {
      const at =
        prev && next && Math.abs(prev.y - next.y) < 1
          ? (prev.x + prev.w + next.x) / 2
          : next
            ? next.x - gap / 2
            : prev.x + prev.w + gap / 2;
      line = { x: at - t / 2, y: ref.y, w: t, h: ref.h };
    } else {
      const at =
        prev && next
          ? (prev.y + prev.h + next.y) / 2
          : next
            ? next.y - gap / 2
            : prev.y + prev.h + gap / 2;
      line = { x: ref.x, y: at - t / 2, w: ref.w, h: t };
    }
  } else {
    line = row
      ? { x: br.x + pl, y: br.y + pt, w: t, h: Math.max(t, br.h - pt - pb) }
      : { x: br.x + pl, y: br.y + pt, w: Math.max(t, br.w - pl - pr), h: t };
  }
  return { blockId: block.id, index, line };
}

export function Stage() {
  const course = useEditor((s) => s.course)!;
  const slideId = useEditor((s) => s.slideId);
  const layerId = useEditor((s) => s.layerId);
  const sel = useEditor((s) => s.sel);
  const scope = useEditor((s) => s.scope);
  const editing = useEditor((s) => s.editing);
  const hiddenLayers = useEditor((s) => s.hiddenLayers);
  const lockedLayers = useEditor((s) => s.lockedLayers);
  const slide = store.slide;
  const layer = store.layer;
  const frame = course.frame;
  const u = unit(frame);
  void slideId;

  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(0.5);
  const [zoom, setZoom] = useState<number | null>(null); // null = vừa khung
  const scale = zoom ?? fit;
  const [drag, setDrag] = useState<Drag | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  useSyncExternalStore(geom.subscribe, geom.version);

  // Tỉ lệ "vừa khung" theo kích thước vùng chứa.
  useLayoutEffect(() => {
    const el = stageRef.current!;
    const update = () => {
      const pad = 48;
      setFit(
        Math.max(
          0.05,
          Math.min((el.clientWidth - pad) / frame.w, (el.clientHeight - pad) / frame.h),
        ),
      );
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [frame.w, frame.h]);

  // Đo lại hình học sau mỗi lần vẽ và khi phông chữ / ảnh tải xong.
  useLayoutEffect(() => {
    if (frameRef.current) measure(frameRef.current);
  });
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const again = () => measure(el);
    const ro = new ResizeObserver(again);
    el.querySelectorAll('[data-oid]').forEach((n) => ro.observe(n));
    void document.fonts?.ready.then(again);
    return () => ro.disconnect();
  });

  // Vào chế độ sửa chữ: đặt con trỏ và chọn hết chữ.
  useEffect(() => {
    if (!editing) return;
    const el = frameRef.current?.querySelector<HTMLElement>(`[data-text-of="${editing}"]`);
    if (!el) return;
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    const s = window.getSelection();
    s?.removeAllRanges();
    s?.addRange(range);
  }, [editing]);

  const toLogical = useCallback(
    (clientX: number, clientY: number) => {
      const r = frameRef.current!.getBoundingClientRect();
      return { x: (clientX - r.left) / scale, y: (clientY - r.top) / scale };
    },
    [scale],
  );

  const locked = !!lockedLayers[layerId] || course.status === 'done';

  // ----- Bắt đầu thao tác -----
  const track = (move: (ev: PointerEvent) => void, up: (ev: PointerEvent) => void) => {
    const onMove = (ev: PointerEvent) => move(ev);
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      up(ev);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startMove = (e: ReactPointerEvent) => {
    const st = store.getState();
    const lay = store.layer;
    const ids = st.sel.filter((id) => !findObj(lay, id)?.locked);
    if (!ids.length) return;
    const objs = ids.map((id) => findObj(lay, id)!);
    const ghost = objs.some((o) => !isFree(o));
    const start = toLogical(e.clientX, e.clientY);
    const sx = e.clientX;
    const sy = e.clientY;
    const dragged = new Set(ids.flatMap((id) => [id, ...descendantIds(lay, id)]));
    const box0 = union(objs.map(rectOf))!;
    const lines = snapLines(lay, dragged, frame);
    const sameParent = objs[0].parent ?? null;
    let moved = false;
    let last: Extract<Drag, { kind: 'move' }> | null = null;
    track(
      (ev) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < DRAG_START_PX) return;
        moved = true;
        const p = toLogical(ev.clientX, ev.clientY);
        let dx = p.x - start.x;
        let dy = p.y - start.y;
        const guides: Guide[] = [];
        const drop = findDrop(lay, p.x, p.y, dragged, course.theme, u);
        const stays = !ghost && drop?.blockId === sameParent;
        if (!ghost && (!drop || stays)) {
          const tol = SNAP_PX / scale;
          const hx = nearest(
            [box0.x + dx, box0.x + box0.w / 2 + dx, box0.x + box0.w + dx],
            lines.xs,
            tol,
          );
          const hy = nearest(
            [box0.y + dy, box0.y + box0.h / 2 + dy, box0.y + box0.h + dy],
            lines.ys,
            tol,
          );
          if (hx) {
            dx += hx.d;
            guides.push({ axis: 'x', at: hx.line });
          }
          if (hy) {
            dy += hy.d;
            guides.push({ axis: 'y', at: hy.line });
          }
        }
        last = { kind: 'move', ids, ghost, dx, dy, guides, drop: stays ? null : drop };
        setDrag(last);
      },
      (ev) => {
        setDrag(null);
        if (!moved || !last) return;
        const { dx, dy, drop } = last;
        const pos = new Map(objs.map((o) => [o.id, { x: rectOf(o).x + dx, y: rectOf(o).y + dy }]));
        if (drop)
          return moveToBlock(ids, {
            blockId: drop.blockId,
            index: drop.index,
            free: ev.altKey,
            pos,
          });
        const p = toLogical(ev.clientX, ev.clientY);
        const parentRect = sameParent ? geom.get(sameParent) : null;
        if (ghost || (parentRect && !contains(parentRect, p.x, p.y))) {
          return moveToBlock(ids, { blockId: null, index: 0, pos });
        }
        const set = new Set(ids);
        store.edit('Dời', (d) => {
          for (const sc of d.scenes)
            for (const sl of sc.slides)
              for (const l of sl.layers) {
                if (l.id !== lay.id) continue;
                for (const o of l.objects) {
                  if (set.has(o.id)) {
                    o.x = Math.round(o.x + dx);
                    o.y = Math.round(o.y + dy);
                  }
                }
              }
        });
      },
    );
  };

  const startResize = (e: ReactPointerEvent, id: string, handle: Handle) => {
    e.stopPropagation();
    e.preventDefault();
    const lay = store.layer;
    const o = findObj(lay, id)!;
    const r0 = rectOf(o);
    const free = isFree(o);
    const rot = free ? ((o.rot ?? 0) * Math.PI) / 180 : 0;
    const [hx, hy] = HANDLES[handle];
    const start = toLogical(e.clientX, e.clientY);
    const lines = snapLines(lay, new Set([id, ...descendantIds(lay, id)]), frame);
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    let last: Rect = r0;
    track(
      (ev) => {
        const p = toLogical(ev.clientX, ev.clientY);
        const gx = p.x - start.x;
        const gy = p.y - start.y;
        const lx = gx * cos + gy * sin;
        const ly = -gx * sin + gy * cos;
        let w = Math.max(8, r0.w + hx * lx);
        let h = Math.max(8, r0.h + hy * ly);
        if (ev.shiftKey && r0.w > 0 && r0.h > 0) {
          const k =
            hx !== 0 && (hy === 0 || Math.abs(w / r0.w - 1) > Math.abs(h / r0.h - 1))
              ? w / r0.w
              : h / r0.h;
          w = Math.max(8, r0.w * k);
          h = Math.max(8, r0.h * k);
        }
        const guides: Guide[] = [];
        if (free && rot === 0 && !ev.shiftKey && !o.parent) {
          const tol = SNAP_PX / scale;
          if (hx !== 0) {
            const edge = hx > 0 ? r0.x + w : r0.x + r0.w - w;
            const s = nearest([edge], lines.xs, tol);
            if (s) {
              w += hx > 0 ? s.d : -s.d;
              guides.push({ axis: 'x', at: s.line });
            }
          }
          if (hy !== 0) {
            const edge = hy > 0 ? r0.y + h : r0.y + r0.h - h;
            const s = nearest([edge], lines.ys, tol);
            if (s) {
              h += hy > 0 ? s.d : -s.d;
              guides.push({ axis: 'y', at: s.line });
            }
          }
        }
        // Giữ điểm neo đối diện đứng yên (tính trong hệ trục đã xoay).
        const sx = (hx * (w - r0.w)) / 2;
        const sy = (hy * (h - r0.h)) / 2;
        const cx = r0.x + r0.w / 2 + sx * cos - sy * sin;
        const cy = r0.y + r0.h / 2 + sx * sin + sy * cos;
        last = { x: cx - w / 2, y: cy - h / 2, w, h };
        setDrag({ kind: 'resize', id, box: last, guides });
      },
      () => {
        setDrag(null);
        if (last === r0) return;
        const patch: Partial<Obj> = { w: Math.round(last.w), h: Math.round(last.h) };
        if (free) {
          patch.x = Math.round(o.x + (last.x - r0.x));
          patch.y = Math.round(o.y + (last.y - r0.y));
        } else {
          patch.sizing = {
            ...(o.sizing ?? {}),
            w: hx !== 0 ? 'fixed' : (o.sizing?.w ?? 'fixed'),
            h: hy !== 0 ? 'fixed' : (o.sizing?.h ?? 'fixed'),
          };
        }
        if (o.type === 'text' && o.style?.fit && o.style.fit !== 'fixed') {
          patch.style = { ...o.style, fit: 'fixed' };
        }
        setProps([id], patch);
      },
    );
  };

  const startRotate = (e: ReactPointerEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    const o = findObj(store.layer, id)!;
    const r = rectOf(o);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    let rot = o.rot ?? 0;
    track(
      (ev) => {
        const p = toLogical(ev.clientX, ev.clientY);
        let a = (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90;
        if (ev.shiftKey) a = Math.round(a / 15) * 15;
        a = ((Math.round(a) + 540) % 360) - 180;
        rot = a;
        setDrag({ kind: 'rotate', id, rot });
      },
      () => {
        setDrag(null);
        if (rot !== (o.rot ?? 0)) setProps([id], { rot });
      },
    );
  };

  /** Tay nắm khoảng cách / lề của Block: kéo để đổi giá trị (gộp thành một bước hoàn tác). */
  const startSpacing = (
    e: ReactPointerEvent,
    id: string,
    what: 'gap' | 'padding',
    axis: 'x' | 'y',
    start: number,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const p0 = toLogical(e.clientX, e.clientY);
    store.breakMerge();
    track(
      (ev) => {
        const p = toLogical(ev.clientX, ev.clientY);
        const v = Math.max(0, Math.round(start + (axis === 'x' ? p.x - p0.x : p.y - p0.y)));
        setLayout(id, { [what]: v }, `${what}:${id}`);
      },
      () => store.breakMerge(),
    );
  };

  const startMarquee = (e: ReactPointerEvent, additive: boolean) => {
    const start = toLogical(e.clientX, e.clientY);
    const before = store.getState().sel;
    const sc = store.getState().scope;
    let box: Rect | null = null;
    track(
      (ev) => {
        const p = toLogical(ev.clientX, ev.clientY);
        if (!box && Math.hypot(p.x - start.x, p.y - start.y) * scale < DRAG_START_PX) return;
        box = {
          x: Math.min(start.x, p.x),
          y: Math.min(start.y, p.y),
          w: Math.abs(p.x - start.x),
          h: Math.abs(p.y - start.y),
        };
        setDrag({ kind: 'marquee', x0: start.x, y0: start.y, x1: p.x, y1: p.y });
      },
      () => {
        setDrag(null);
        if (!box) {
          if (!additive) store.select([], { scope: null, groupScope: null });
          return;
        }
        const lay = store.layer;
        const pool = sc ? childrenOf(lay, sc) : rootObjects(lay);
        const hit = pool.filter((o) => !o.locked && intersects(rectOf(o), box!)).map((o) => o.id);
        const groups = new Set(hit.map((id) => findObj(lay, id)?.group).filter(Boolean));
        const all = pool
          .filter((o) => hit.includes(o.id) || (o.group && groups.has(o.group)))
          .map((o) => o.id);
        store.select(additive ? [...new Set([...before, ...all])] : all, {
          scope: sc,
          groupScope: null,
        });
      },
    );
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = e.target as HTMLElement;
    if (el.closest('[data-chrome]')) return;
    const st = store.getState();
    if (st.editing) {
      if (el.closest(`[data-oid="${st.editing}"]`)) return; // đang gõ trong chữ
      (document.activeElement as HTMLElement | null)?.blur();
    }
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    const hit = el.closest<HTMLElement>(`[data-layer="${layerId}"] [data-oid]`);
    if (!hit || locked) {
      if (!locked) startMarquee(e, additive);
      else if (!additive) store.select([]);
      return;
    }
    e.preventDefault();
    const id = hit.dataset.oid!;
    const target = targetFor(store.layer, id, st.scope);
    if (additive || !st.sel.includes(target)) clickSelect(id, additive);
    if (!additive) startMove(e);
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    const hit = (e.target as HTMLElement).closest<HTMLElement>(
      `[data-layer="${layerId}"] [data-oid]`,
    );
    if (hit && !locked && !store.getState().editing) enterObject(hit.dataset.oid!);
  };

  const onWheel = (e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) return; // cuộn thường: để trình duyệt cuộn vùng chứa
    const next = Math.min(4, Math.max(0.1, scale * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    setZoom(Math.round(next * 100) / 100);
  };
  // Chặn phóng to cả trang khi Ctrl + cuộn trên màn thao tác.
  useEffect(() => {
    const el = stageRef.current!;
    const stop = (ev: WheelEvent) => (ev.ctrlKey || ev.metaKey) && ev.preventDefault();
    el.addEventListener('wheel', stop, { passive: false });
    return () => el.removeEventListener('wheel', stop);
  }, []);

  const onDrop = (e: ReactDragEvent) => {
    e.preventDefault();
    if (locked) return;
    const at = toLogical(e.clientX, e.clientY);
    const kind = e.dataTransfer.getData(INSERT_MIME);
    if (kind.startsWith('block:')) insertBlockTemplate(kind.slice(6) as BlockTemplate, at);
    else if (kind) insertObject(kind as Parameters<typeof insertObject>[0], at);
    else {
      const file = [...e.dataTransfer.files].find((f) => f.type.startsWith('image/'));
      if (file) insertImageFile(file, at);
    }
  };

  // ----- Trạng thái tạm đưa vào lớp vẽ -----
  const offsets = useMemo(() => {
    if (drag?.kind !== 'move' || drag.ghost) return undefined;
    return new Map(drag.ids.map((id) => [id, { dx: drag.dx, dy: drag.dy }]));
  }, [drag]);
  const preview = useMemo(() => {
    if (drag?.kind === 'rotate') return new Map([[drag.id, { rot: drag.rot }]]);
    if (drag?.kind === 'resize') {
      const o = findObj(layer, drag.id);
      const r0 = o ? rectOf(o) : null;
      if (!o || !r0) return undefined;
      return new Map([
        [
          drag.id,
          {
            x: o.x + (drag.box.x - r0.x),
            y: o.y + (drag.box.y - r0.y),
            w: drag.box.w,
            h: drag.box.h,
          },
        ],
      ]);
    }
    return undefined;
  }, [drag, layer]);

  const base = slide.layers.find((l) => l.base)!;
  const inv = 1 / scale;
  const selObjs = sel.map((id) => findObj(layer, id)).filter((o): o is Obj => !!o);
  const single = selObjs.length === 1 ? selObjs[0] : null;

  const boxFor = (o: Obj): { r: Rect; rot: number } => {
    let r = rectOf(o);
    let rot = isFree(o) ? (o.rot ?? 0) : 0;
    if (drag?.kind === 'move' && drag.ids.includes(o.id))
      r = { ...r, x: r.x + drag.dx, y: r.y + drag.dy };
    if (drag?.kind === 'resize' && drag.id === o.id) r = drag.box;
    if (drag?.kind === 'rotate' && drag.id === o.id) rot = drag.rot;
    return { r, rot };
  };
  const boxStyle = (r: Rect, rot = 0): CSSProperties => ({
    left: r.x,
    top: r.y,
    width: r.w,
    height: r.h,
    transform: rot ? `rotate(${rot}deg)` : undefined,
  });

  // Block có con tràn ra ngoài (SPEC §2.9).
  const overflowing = layer.objects.filter((b) => {
    if (b.type !== 'block') return false;
    const br = geom.get(b.id);
    if (!br) return false;
    return childrenOf(layer, b.id).some((k) => {
      const r = geom.get(k.id);
      return (
        r &&
        (r.x < br.x - 1 ||
          r.y < br.y - 1 ||
          r.x + r.w > br.x + br.w + 1 ||
          r.y + r.h > br.y + br.h + 1)
      );
    });
  });

  const spacing = (() => {
    if (!single || single.type !== 'block' || single.locked || locked || drag) return null;
    const br = geom.get(single.id);
    const layout = single.layout!;
    if (!br) return null;
    const row = layout.mode === 'grid' || (layout.dir ?? 'row') === 'row';
    const [pt, , , pl] = paddingOf(course.theme, layout, u);
    const gap = gapOf(course.theme, layout, u);
    const kids = childrenOf(layer, single.id)
      .filter((k) => !k.free)
      .map(rectOf);
    const out: {
      key: string;
      what: 'gap' | 'padding';
      axis: 'x' | 'y';
      value: number;
      r: Rect;
      label: string;
    }[] = [];
    const t = 6 * inv;
    const len = 28 * inv;
    out.push({
      key: 'pad',
      what: 'padding',
      axis: 'x',
      value: pl,
      label: 'Lề trong',
      r: { x: br.x + pl - t, y: br.y + br.h / 2 - len / 2, w: t, h: len },
    });
    void pt;
    if (kids.length >= 2 && layout.mode !== 'grid') {
      const [a, b] = kids;
      out.push(
        row
          ? {
              key: 'gap',
              what: 'gap',
              axis: 'x',
              value: gap,
              label: 'Khoảng cách',
              r: { x: (a.x + a.w + b.x) / 2 - t / 2, y: a.y + a.h / 2 - len / 2, w: t, h: len },
            }
          : {
              key: 'gap',
              what: 'gap',
              axis: 'y',
              value: gap,
              label: 'Khoảng cách',
              r: { x: a.x + a.w / 2 - len / 2, y: (a.y + a.h + b.y) / 2 - t / 2, w: len, h: t },
            },
      );
    }
    return out;
  })();

  const ghostBox =
    drag?.kind === 'move' && drag.ghost
      ? union(drag.ids.map((id) => geom.get(id)).filter((r): r is Rect => !!r))
      : null;
  const hoverObj = hover && !drag ? findObj(layer, hover) : null;

  return (
    <div className="stage-wrap">
      <div
        className="stage"
        data-testid="stage"
        ref={stageRef}
        onPointerDown={onPointerDown}
        onDoubleClick={onDoubleClick}
        onWheel={onWheel}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        onPointerMove={(e) => {
          if (drag) return;
          const b = (e.target as HTMLElement).closest<HTMLElement>(
            `[data-layer="${layerId}"] [data-type="block"]`,
          );
          const id = b?.dataset.oid ?? null;
          if (id !== hover) setHover(id);
        }}
        onPointerLeave={() => setHover(null)}
      >
        <div
          className="stage__sizer"
          data-testid="stage-frame"
          style={{ width: frame.w * scale, height: frame.h * scale, ['--inv' as string]: inv }}
        >
          <div
            className="lt-frame stage__canvas"
            data-lecture="frame"
            data-testid="canvas"
            ref={frameRef}
            style={{ width: frame.w, height: frame.h, transform: `scale(${scale})` }}
          >
            {!hiddenLayers[base.id] && (
              <LayerView
                layer={base}
                dim={base.id !== layerId}
                ctx={{ course, editingId: editing, onTextCommit: commitText, offsets, preview }}
              />
            )}
            {layer.id !== base.id && !hiddenLayers[layer.id] && (
              <LayerView
                layer={layer}
                ctx={{ course, editingId: editing, onTextCommit: commitText, offsets, preview }}
              />
            )}
          </div>

          <div
            className="stage__overlay"
            style={{ width: frame.w, height: frame.h, transform: `scale(${scale})` }}
          >
            {hoverObj && !sel.includes(hoverObj.id) && geom.get(hoverObj.id) && (
              <div className="ov-hover" style={boxStyle(geom.get(hoverObj.id)!)}>
                <span className="ov-tag">Block</span>
              </div>
            )}
            {scope && geom.get(scope) && (
              <div className="ov-scope" style={boxStyle(geom.get(scope)!)} />
            )}
            {overflowing.map((b) => {
              const r = geom.get(b.id)!;
              return (
                <div
                  key={b.id}
                  className="ov-warn"
                  data-testid="overflow-warn"
                  data-block={b.id}
                  title="Nội dung tràn ra ngoài Block"
                  style={{ left: r.x + r.w, top: r.y }}
                >
                  !
                </div>
              );
            })}
            {!editing &&
              selObjs.map((o) => {
                const { r, rot } = boxFor(o);
                const canResize = single === o && !o.locked && !locked && !(drag?.kind === 'move');
                return (
                  <div
                    key={o.id}
                    className="ov-sel"
                    data-testid="sel-box"
                    data-sel={o.id}
                    style={boxStyle(r, rot)}
                  >
                    {canResize &&
                      (Object.keys(HANDLES) as Handle[]).map((h) => (
                        <div
                          key={h}
                          className={`ov-handle ov-handle--${h}`}
                          data-chrome
                          data-handle={h}
                          data-testid={`handle-${h}`}
                          onPointerDown={(e) => startResize(e, o.id, h)}
                        />
                      ))}
                    {canResize && isFree(o) && (
                      <div
                        className="ov-rotate"
                        data-chrome
                        data-testid="handle-rotate"
                        title="Xoay (Shift: bước 15°)"
                        onPointerDown={(e) => startRotate(e, o.id)}
                      />
                    )}
                  </div>
                );
              })}
            {spacing?.map((h) => (
              <div
                key={h.key}
                className={`ov-space ov-space--${h.axis}`}
                data-chrome
                data-testid={`handle-${h.key}`}
                title={`${h.label}: ${Math.round(h.value)} (kéo để đổi)`}
                style={boxStyle(h.r)}
                onPointerDown={(e) => startSpacing(e, single!.id, h.what, h.axis, h.value)}
              />
            ))}
            {ghostBox && drag?.kind === 'move' && (
              <div
                className="ov-ghost"
                style={boxStyle({ ...ghostBox, x: ghostBox.x + drag.dx, y: ghostBox.y + drag.dy })}
              />
            )}
            {drag?.kind === 'move' && drag.drop && (
              <>
                {geom.get(drag.drop.blockId) && (
                  <div className="ov-droptarget" style={boxStyle(geom.get(drag.drop.blockId)!)} />
                )}
                {drag.drop.line && (
                  <div
                    className="ov-dropline"
                    data-testid="drop-line"
                    style={boxStyle(drag.drop.line)}
                  />
                )}
              </>
            )}
            {(drag?.kind === 'move' || drag?.kind === 'resize') &&
              drag.guides.map((g, i) => (
                <div
                  key={i}
                  className={`ov-guide ov-guide--${g.axis}`}
                  data-testid="snap-guide"
                  style={
                    g.axis === 'x'
                      ? { left: g.at, top: 0, height: frame.h }
                      : { top: g.at, left: 0, width: frame.w }
                  }
                />
              ))}
            {drag?.kind === 'marquee' && (
              <div
                className="ov-marquee"
                style={boxStyle({
                  x: Math.min(drag.x0, drag.x1),
                  y: Math.min(drag.y0, drag.y1),
                  w: Math.abs(drag.x1 - drag.x0),
                  h: Math.abs(drag.y1 - drag.y0),
                })}
              />
            )}
          </div>
        </div>
      </div>

      <div className="zoombar" data-chrome>
        <IconButton
          icon="minus"
          label="Thu nhỏ"
          onClick={() => setZoom(Math.max(0.1, Math.round((scale - 0.1) * 10) / 10))}
        />
        <span className="zoombar__pct" data-testid="zoom-pct">
          {Math.round(scale * 100)}%
        </span>
        <IconButton
          icon="plus"
          label="Phóng to"
          onClick={() => setZoom(Math.min(4, Math.round((scale + 0.1) * 10) / 10))}
        />
        <button type="button" className="ui-btn ui-btn--line" onClick={() => setZoom(null)}>
          Vừa khung
        </button>
      </div>
    </div>
  );
}

function commitText(id: string, text: string) {
  setText(id, text);
  if (store.getState().editing === id) store.ui({ editing: null });
}
