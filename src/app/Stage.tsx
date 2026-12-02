// Màn thao tác (SPEC §8.4): chọn, kéo, đổi cỡ, xoay, bắt dính, khung chọn, thả vào Block,
// khung cắt ảnh, sửa chữ có định dạng tại chỗ.
// Thao tác kéo chỉ đổi trạng thái tạm; nhả chuột mới ghi dữ liệu qua store.edit (một bước hoàn tác).
/* eslint-disable react-hooks/refs -- ref khung chỉ được đọc trong hàm xử lý sự kiện con trỏ, không đọc lúc vẽ */
import { insertBuiltin } from './builtinTemplates';
import { panelHint } from './panelHint';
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
import {
  ancestorIds,
  childrenOf,
  descendantIds,
  findObj,
  isFrameImage,
  lessonOf,
  rootBlockOf,
  tasksOf,
} from '../core/courseOps';
import { useDensityInfo } from '../lecture/density';
import { hasCloseButton } from '../core/layerKinds';
import type { Layer, Obj, Theme } from '../core/types';
import { dragSplit, splitInfo } from '../core/blockSplit';
import { gapOf, imageItemAt, paddingOf } from '../lecture/ObjectView';
import { LayerClose, LayerMedia } from '../lecture/LayerMedia';
import { LessonFrame, LessonShell } from '../lecture/LessonView';
import { LayerView } from '../lecture/SlideView';
import { mediaBadges } from '../player/runtime';
import {
  BREAKPOINT,
  clampScale,
  DEFAULT_SCALE,
  fixedText,
  FORM_LAYOUTS,
} from '../lecture/card/model';
import type { CardData } from '../lecture/card/model';
import type { QuizData } from '../lecture/card/quiz';
import type { Crop } from '../lecture/card/kit';
import { QUIZ_OBJ_TYPES } from '../lecture/card/quiz';
import { unit } from '../lecture/theme';
import { IconButton } from '../ui/IconButton';
import { revealSection } from '../ui/fields';
import {
  applyGeometry,
  clickSelect,
  deleteSelection,
  duplicateSelection,
  enterObject,
  fitTextBox,
  insertBlockTemplate,
  insertCard,
  insertImageFile,
  insertQuiz,
  insertQuizObj,
  insertFreeQuiz,
  insertObject,
  insertTemplate,
  fillInBlock,
  lockedRatio,
  moveToBlock,
  padLinked,
  setImageItem,
  setLayout,
  setSplitWeights,
  setCardPath,
  setFreeQuizBtn,
  setProps,
  setText,
  targetFor,
  taskRootId,
  topScope,
  type BlockTemplate,
  type QuizObjType,
} from './commands';
import { store, useEditor } from './ctx';
import { contains, geom, intersects, measure, union, type Rect } from './geom';
import { openContextMenu, QuickMenu } from './QuickMenu';
import { plainText } from '../lecture/rich';
import {
  applyInline,
  contentFromDom,
  insertTag,
  paintTags,
  type InlineCommand,
} from '../lecture/richEdit';
import { marginLines, spacingSnap, type GapMark } from './snap';
import { CARD_SOUND } from '../core/cardParts';
import { revealPart } from './reveal';
import { StageInfoEditor, useInfoEdit } from './StageInfo';
import { infoEditStore } from './infoEdit';
import { gotoTask, openInfo } from './taskOps';
import './stage.css';

const SNAP_PX = 6;
const DRAG_START_PX = 3;
export const INSERT_MIME = 'application/x-storycraft-insert';

/** Tay nắm chiều cao ảnh của card: ảnh nào (`kind`), kéo theo trục nào, và khung ảnh (tọa độ logic). */
interface ImgEdge {
  kind: 'shared' | 'q' | 'card';
  axis: 'x' | 'y';
  r: Rect;
}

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
type Geo = Partial<Pick<Obj, 'x' | 'y' | 'w' | 'h' | 'rot'>>;

interface Guide {
  axis: 'x' | 'y';
  at: number;
}
interface DropInfo {
  blockId: string;
  index: number;
  /** Thả vào khung của Hình ở chế độ Block: đặt tự do (không có vạch chỉ chỗ trong dòng dàn trang). */
  free?: boolean;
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
      gaps: GapMark[];
      drop: DropInfo | null;
    }
  | { kind: 'resize'; id: string; box: Rect; guides: Guide[] }
  | { kind: 'rotate'; id: string; rot: number }
  | { kind: 'multi'; box: Rect; angle: number; preview: Map<string, Geo> }
  | { kind: 'marquee'; x0: number; y0: number; x1: number; y1: number };

const isFree = (o: Obj) => !o.parent || !!o.free;
/** Con trỏ đang ở trên thanh Trash (dưới màn thao tác). */
const overTrash = (ev: { clientX: number; clientY: number }) =>
  !!document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-trash-drop]');
const rectOf = (o: Obj): Rect => geom.get(o.id) ?? { x: o.x, y: o.y, w: o.w, h: o.h };

/** Các đường bắt dính: mép / tâm khung và mép / tâm đối tượng khác cùng cấp. */
function snapLines(layer: Layer, exclude: Set<string>, frame: { w: number; h: number }) {
  // Mép / tâm khung và bốn đường lề trang (lề 30, đợt dùng thử 0.1).
  const m = marginLines(frame);
  const xs = [0, frame.w / 2, frame.w, ...m.xs];
  const ys = [0, frame.h / 2, frame.h, ...m.ys];
  for (const o of childrenOf(layer, null)) {
    if (exclude.has(o.id) || o.hidden) continue;
    const r = rectOf(o);
    xs.push(r.x, r.x + r.w / 2, r.x + r.w);
    ys.push(r.y, r.y + r.h / 2, r.y + r.h);
  }
  return { xs, ys };
}
/**
 * Đường bắt dính khi kéo đối tượng tự do trong Block của layer Task (phiên 20): mép / tâm các đối tượng
 * cùng Block và mép trong (sau lề) / tâm của Block cha. Không dùng mép, lề của khung trang.
 */
function siblingLines(
  layer: Layer,
  parentId: string,
  exclude: Set<string>,
  theme: Theme,
  u: number,
) {
  const xs: number[] = [];
  const ys: number[] = [];
  const parent = findObj(layer, parentId);
  const pr = parent ? geom.get(parent.id) : null;
  if (parent && pr) {
    const [pt, prt, pb, pl] = parent.layout ? paddingOf(theme, parent.layout, u) : [0, 0, 0, 0];
    xs.push(pr.x + pl, pr.x + pr.w - prt, pr.x + pr.w / 2);
    ys.push(pr.y + pt, pr.y + pr.h - pb, pr.y + pr.h / 2);
  }
  for (const k of childrenOf(layer, parentId)) {
    if (exclude.has(k.id) || k.hidden) continue;
    const r = rectOf(k);
    xs.push(r.x, r.x + r.w / 2, r.x + r.w);
    ys.push(r.y, r.y + r.h / 2, r.y + r.h);
  }
  return { xs, ys };
}
/** Đường bắt dính khi đổi cỡ một con trong Block: mép các con cùng cấp và mép trong của Block cha. */
function blockSnapLines(layer: Layer, o: Obj, theme: Theme, u: number) {
  const xs: number[] = [];
  const ys: number[] = [];
  const parent = findObj(layer, o.parent!);
  const pr = parent ? geom.get(parent.id) : null;
  if (parent?.layout && pr) {
    const [pt, prt, pb, pl] = paddingOf(theme, parent.layout, u);
    xs.push(pr.x + pl, pr.x + pr.w - prt);
    ys.push(pr.y + pt, pr.y + pr.h - pb);
  }
  for (const k of childrenOf(layer, o.parent!)) {
    if (k.id === o.id || k.hidden) continue;
    const r = rectOf(k);
    xs.push(r.x, r.x + r.w);
    ys.push(r.y, r.y + r.h);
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
  theme: Theme,
  u: number,
): DropInfo | null {
  const visible = new Set<string>();
  const walk = (o: Obj) => {
    visible.add(o.id);
    childrenOf(layer, o.id).forEach(walk);
  };
  childrenOf(layer, null).forEach(walk);
  let best: { o: Obj; depth: number } | null = null;
  for (const o of layer.objects) {
    if (
      (o.type !== 'block' && !isFrameImage(o)) ||
      !visible.has(o.id) ||
      dragged.has(o.id) ||
      o.locked ||
      o.hidden
    )
      continue;
    const r = geom.get(o.id);
    if (!r || !contains(r, x, y)) continue;
    const depth = ancestorIds(layer, o.id).length;
    if (!best || depth >= best.depth) best = { o, depth };
  }
  if (!best) return null;
  // Hình ở chế độ Block (bản 2.1): thả vào khung thì thành con tự do của Hình, tô cả khung.
  if (best.o.type === 'image') return { blockId: best.o.id, index: 0, free: true, line: null };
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

/** Thanh định dạng chữ trong dòng, hiện khi đang sửa chữ tại chỗ (SPEC §3: đậm, nghiêng, gạch chân, màu, cỡ). */
function TextBar({
  theme,
  style,
  tags,
}: {
  theme: Theme;
  style: CSSProperties;
  /** Hiện 3 nút chèn nhãn ký hiệu tắt (chỉ Text và Nút, SPEC §8.4.1). */
  tags: boolean;
}) {
  // Trạng thái đậm / nghiêng / gạch chân của phần chữ đang bôi (đổi theo vùng chọn).
  const [on, setOn] = useState({ bold: false, italic: false, underline: false });
  useEffect(() => {
    const read = () => {
      const q = (name: string) => {
        try {
          return document.queryCommandState(name);
        } catch {
          return false;
        }
      };
      const next = { bold: q('bold'), italic: q('italic'), underline: q('underline') };
      setOn((cur) =>
        cur.bold === next.bold && cur.italic === next.italic && cur.underline === next.underline
          ? cur
          : next,
      );
    };
    read();
    document.addEventListener('selectionchange', read);
    return () => document.removeEventListener('selectionchange', read);
  }, []);
  const run = (cmd: InlineCommand) => () => {
    applyInline(cmd);
    // Đổi màu chữ thì chữ trong ô số / ô Task của nhãn phải đổi theo.
    paintTags(document.activeElement, theme);
    // execCommand không phát selectionchange khi vùng chọn giữ nguyên: đọc lại trạng thái ngay.
    document.dispatchEvent(new Event('selectionchange'));
  };
  // Không để nút lấy tiêu điểm: giữ vùng chữ đang bôi và không làm kết thúc việc sửa chữ.
  const keep = {
    onPointerDown: (e: ReactPointerEvent) => e.preventDefault(),
    onMouseDown: (e: React.MouseEvent) => e.preventDefault(),
  };
  const colors = ['ink', 'primary', 'secondary', 'accent', 'success', 'danger'].filter(
    (k) => theme.tokens.color[k],
  );
  return (
    <div
      className="ov-textbar"
      data-chrome
      data-testid="text-bar"
      role="toolbar"
      aria-label="Định dạng chữ"
      style={style}
    >
      <button
        type="button"
        className="ov-textbar__btn ov-textbar__b"
        aria-label="Đậm"
        aria-pressed={on.bold}
        title="Đậm (Ctrl B)"
        {...keep}
        onClick={run({ kind: 'bold' })}
      >
        B
      </button>
      <button
        type="button"
        className="ov-textbar__btn ov-textbar__i"
        aria-label="Nghiêng"
        aria-pressed={on.italic}
        title="Nghiêng (Ctrl I)"
        {...keep}
        onClick={run({ kind: 'italic' })}
      >
        I
      </button>
      <button
        type="button"
        className="ov-textbar__btn ov-textbar__u"
        aria-label="Gạch chân"
        aria-pressed={on.underline}
        title="Gạch chân (Ctrl U)"
        {...keep}
        onClick={run({ kind: 'underline' })}
      >
        U
      </button>
      <span className="ov-textbar__sep" />
      <button
        type="button"
        className="ov-textbar__btn"
        aria-label="Chữ nhỏ hơn"
        title="Chữ nhỏ hơn"
        {...keep}
        onClick={run({ kind: 'size', value: 'small' })}
      >
        A−
      </button>
      <button
        type="button"
        className="ov-textbar__btn"
        aria-label="Cỡ chữ thường"
        title="Cỡ chữ thường"
        {...keep}
        onClick={run({ kind: 'size', value: 'normal' })}
      >
        A
      </button>
      <button
        type="button"
        className="ov-textbar__btn"
        aria-label="Chữ lớn hơn"
        title="Chữ lớn hơn"
        {...keep}
        onClick={run({ kind: 'size', value: 'large' })}
      >
        A+
      </button>
      <span className="ov-textbar__sep" />
      <span className="ov-textbar__colors" data-lecture="swatches">
        {colors.map((k) => (
          <button
            key={k}
            type="button"
            className="ov-textbar__sw"
            aria-label={`Màu chữ ${k}`}
            title={`${k} · ${String(theme.tokens.color[k]).toUpperCase()}`}
            style={{ background: theme.tokens.color[k] }}
            {...keep}
            onClick={run({ kind: 'color', value: theme.tokens.color[k] })}
          />
        ))}
      </span>
      <span className="ov-textbar__sep" />
      <button
        type="button"
        className="ov-textbar__btn"
        aria-label="Bỏ định dạng"
        title="Bỏ định dạng phần đang bôi"
        {...keep}
        onClick={run({ kind: 'clear' })}
      >
        Bỏ
      </button>
      <span className="ov-textbar__sep" />
      <button
        type="button"
        className="ov-textbar__btn"
        aria-label="Ô trống"
        title="Phần đang bôi thành ô trống (FreeQuiz kiểu Điền); bấm trong ô trống để bỏ"
        data-testid="text-blank"
        {...keep}
        onClick={run({ kind: 'blank' })}
      >
        [ ]
      </button>
      {tags && (
        <>
          <span className="ov-textbar__sep" />
          <button
            type="button"
            className="ov-textbar__btn"
            aria-label="Ô số đặc"
            title="Ô số đặc: bôi đen chữ thì chữ đó thành nội dung ô (không bôi: số kế tiếp)"
            data-testid="tag-box"
            {...keep}
            onClick={() => insertTag('box', theme)}
          >
            <TagIcon solid />
          </button>
          <button
            type="button"
            className="ov-textbar__btn"
            aria-label="Ô số viền"
            title="Ô số viền (nền trong suốt): bôi đen chữ thì chữ đó thành nội dung ô (không bôi: số kế tiếp)"
            data-testid="tag-outline"
            {...keep}
            onClick={() => insertTag('outline', theme)}
          >
            <TagIcon />
          </button>
          <button
            type="button"
            className="ov-textbar__btn"
            aria-label="Chèn ô đáp án"
            title="Chữ trong vòng tròn: bôi đen chữ thì chữ đó thành nội dung (không bôi: chữ cái kế tiếp)"
            data-testid="tag-ans"
            {...keep}
            onClick={() => insertTag('ans', theme)}
          >
            (a)
          </button>
        </>
      )}
    </div>
  );
}

/** Biểu tượng nút ô số (0.10.26): khối đặc / khối rỗng, chữ T ở trong. */
function TagIcon({ solid }: { solid?: boolean }) {
  const id = solid ? 'tagicon-solid' : 'tagicon-outline';
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      aria-hidden="true"
      data-solid={solid ? '1' : '0'}
    >
      {solid && (
        <mask id={id}>
          <rect width="18" height="18" fill="white" />
          <path
            d="M5 5.5h8M9 5.5v7.5"
            stroke="black"
            strokeWidth="1.9"
            strokeLinecap="round"
            fill="none"
          />
        </mask>
      )}
      {solid ? (
        <rect
          x="1.5"
          y="1.5"
          width="15"
          height="15"
          rx="4"
          fill="currentColor"
          mask={`url(#${id})`}
        />
      ) : (
        <>
          <rect
            x="2.2"
            y="2.2"
            width="13.6"
            height="13.6"
            rx="3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M5.5 6h7M9 6v6.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />
        </>
      )}
    </svg>
  );
}

export function Stage() {
  const course = useEditor((s) => s.course)!;
  const slideId = useEditor((s) => s.slideId);
  const layerId = useEditor((s) => s.layerId);
  const sel = useEditor((s) => s.sel);
  const scope = useEditor((s) => s.scope);
  const editing = useEditor((s) => s.editing);
  const editPath = useEditor((s) => s.editPath);
  const cropping = useEditor((s) => s.cropping);
  const shown = useEditor((s) => s.shown);
  const stateView = useEditor((s) => s.stateView);
  const part = useEditor((s) => s.part);
  useEditor((s) => s.padLink);
  const slide = store.slide;
  const layer = store.layer;
  const frame = course.frame;
  const u = unit(frame);
  void slideId;
  const densityOver = !!useDensityInfo(layer.id)?.over;

  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(0.5);
  const [zoom, setZoom] = useState<number | null>(null); // null = vừa khung
  const scale = zoom ?? fit;
  const [drag, setDrag] = useState<Drag | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const hintId = useSyncExternalStore(panelHint.subscribe, panelHint.get);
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

  const viewOnly = useEditor((s) => s.viewOnly);
  const locked = course.status === 'done' || viewOnly !== null;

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
    // Giữ Alt lúc bắt đầu kéo: nhân đôi (bản gốc đứng yên, thả ra thì bản sao nằm ở chỗ thả).
    const copy = e.altKey;
    const st = store.getState();
    const lay = store.layer;
    const ids = st.sel.filter((id) => !findObj(lay, id)?.locked);
    if (!ids.length) return;
    const objs = ids.map((id) => findObj(lay, id)!);
    const flowKids = objs.some((o) => !isFree(o));
    const ghost = flowKids || copy;
    const start = toLogical(e.clientX, e.clientY);
    const sx = e.clientX;
    const sy = e.clientY;
    const dragged = new Set(ids.flatMap((id) => [id, ...descendantIds(lay, id)]));
    const box0 = union(objs.map(rectOf))!;
    const sameParent = objs[0].parent ?? null;
    const inTask = lay.kind === 'task';
    // Layer Task (phiên 20): đối tượng tự do trong Block bắt dính với nhau và với Block cha (không với khung trang).
    const taskFree = inTask && !!sameParent && objs.every((o) => (o.parent ?? null) === sameParent);
    const lines = taskFree
      ? siblingLines(lay, sameParent!, dragged, course.theme, u)
      : snapLines(lay, dragged, frame);
    const others = childrenOf(lay, taskFree ? sameParent : null)
      .filter((o) => !dragged.has(o.id) && !o.hidden)
      .map(rectOf);
    let moved = false;
    let last: Extract<Drag, { kind: 'move' }> | null = null;
    track(
      (ev) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < DRAG_START_PX) return;
        moved = true;
        const p = toLogical(ev.clientX, ev.clientY);
        let dx = p.x - start.x;
        let dy = p.y - start.y;
        // Giữ Shift: chỉ đi theo phương ngang hoặc dọc (phương dịch xa hơn); bấm / nhả giữa chừng có tác dụng ngay.
        const axis = ev.shiftKey ? (Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y') : null;
        if (axis === 'x') dy = 0;
        if (axis === 'y') dx = 0;
        const guides: Guide[] = [];
        const gaps: GapMark[] = [];
        const drop = copy ? null : findDrop(lay, p.x, p.y, dragged, course.theme, u);
        const stays = !ghost && drop?.blockId === sameParent;
        // Layer Task: chỉ bắt dính giữa các đối tượng tự do cùng Block (phiên 20); vạch kéo vào / ra Block giữ.
        if ((!inTask || taskFree) && !flowKids && (copy || !drop || stays)) {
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
          if (hx && axis !== 'y') {
            dx += hx.d;
            guides.push({ axis: 'x', at: hx.line });
          }
          if (hy && axis !== 'x') {
            dy += hy.d;
            guides.push({ axis: 'y', at: hy.line });
          }
          // Không bắt được mép / tâm thì thử hít khoảng cách đều (đối tượng đặt thẳng trên layer, hoặc cùng
          // Block trong layer Task).
          if (!sameParent || taskFree) {
            const at = (): Rect => ({ ...box0, x: box0.x + dx, y: box0.y + dy });
            const gx = hx || axis === 'y' ? null : spacingSnap(at(), others, 'x', tol);
            if (gx) {
              dx += gx.d;
              gaps.push(...gx.marks);
            }
            const gy = hy || axis === 'x' ? null : spacingSnap(at(), others, 'y', tol);
            if (gy) {
              dy += gy.d;
              gaps.push(...gy.marks);
            }
          }
        }
        last = { kind: 'move', ids, ghost, dx, dy, guides, gaps, drop: stays ? null : drop };
        setDrag(last);
        const hot = !copy && overTrash(ev);
        if (store.getState().trashHot !== hot) store.ui({ trashHot: hot });
      },
      (ev) => {
        setDrag(null);
        if (store.getState().trashHot) store.ui({ trashHot: false });
        if (!moved || !last) return;
        if (copy) return duplicateSelection({ dx: last.dx, dy: last.dy });
        // Thả trên thanh Trash: đưa các đối tượng đang kéo vào Trash (không hỏi, như Ctrl X).
        if (overTrash(ev)) return void deleteSelection(true);
        const { dx, dy, drop } = last;
        const pos = new Map(objs.map((o) => [o.id, { x: rectOf(o).x + dx, y: rectOf(o).y + dy }]));
        if (drop)
          return moveToBlock(ids, {
            blockId: drop.blockId,
            index: drop.index,
            free: drop.free,
            pos,
          });
        const p = toLogical(ev.clientX, ev.clientY);
        const parentRect = sameParent ? geom.get(sameParent) : null;
        if (ghost || (parentRect && !contains(parentRect, p.x, p.y))) {
          return moveToBlock(ids, { blockId: null, index: 0, pos });
        }
        applyGeometry('Dời', new Map(objs.map((o) => [o.id, { x: o.x + dx, y: o.y + dy }])));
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
    // Trong Block: bắt dính vào mép các con cùng cấp và mép trong (sau lề) của Block cha.
    const lines = o.parent
      ? blockSnapLines(lay, o, course.theme, u)
      : snapLines(lay, new Set([id, ...descendantIds(lay, id)]), frame);
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    // Đồng bộ 10, Nhóm 0: kéo góc giữ tỉ lệ hiện tại (mọi đối tượng có khung, trừ Line); kéo cạnh đổi tự do
    // theo phương kéo (Hình đang khóa tỉ lệ thì chuyển về Tự do); Shift khi kéo cạnh vẫn giữ tỉ lệ.
    // Card: kéo góc = co đều cả card (đổi `scale`); kéo cạnh = đổi tỉ lệ khung (CARD-QUIZ §1).
    const isCard = o.type === 'contentCard' || o.type === 'quizCard';
    const corner = hx !== 0 && hy !== 0;
    const cornerKeep = corner && o.type !== 'line';
    const ratio = cornerKeep ? lockedRatio(o) : null;
    let unlocked = false;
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
        const keep = ev.shiftKey || cornerKeep;
        unlocked = !keep && lockedRatio(o) !== null;
        if (keep && r0.w > 0 && r0.h > 0) {
          const byW = hx !== 0 && (hy === 0 || Math.abs(w / r0.w - 1) > Math.abs(h / r0.h - 1));
          const k = byW ? w / r0.w : h / r0.h;
          w = Math.max(8, r0.w * k);
          h = ratio !== null ? Math.max(8, w / ratio) : Math.max(8, r0.h * k);
        }
        const guides: Guide[] = [];
        if (rot === 0 && !keep) {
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
        const ox = (hx * (w - r0.w)) / 2;
        const oy = (hy * (h - r0.h)) / 2;
        const cx = r0.x + r0.w / 2 + ox * cos - oy * sin;
        const cy = r0.y + r0.h / 2 + ox * sin + oy * cos;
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
          // Kéo tay nắm trong Block: trục vừa kéo thành cỡ cố định tính bằng px.
          const changedW = hx !== 0 || (cornerKeep && hy !== 0);
          const changedH = hy !== 0 || (cornerKeep && hx !== 0);
          patch.sizing = {
            ...(o.sizing ?? {}),
            ...(changedW ? { w: 'fixed' as const, wPct: null } : {}),
            ...(changedH ? { h: 'fixed' as const, hPct: null } : {}),
          };
        }
        if (o.type === 'text' && o.style?.fit && o.style.fit !== 'fixed')
          patch.style = { ...o.style, fit: 'fixed' };
        if (unlocked && o.type === 'image') patch.img = { ...(o.img ?? {}), ratio: 'free' };
        if (isCard) {
          const key = o.type === 'quizCard' ? 'quiz' : 'card';
          const data = { ...(o[key] as Record<string, unknown>) };
          if (corner && r0.w > 0) {
            // Đợt 21: card có Cỡ chữ riêng (Theo slide / A1–A4): kéo góc chỉ đổi khung.
            if (!fixedText(data))
              data.scale = clampScale(Number(data.scale ?? DEFAULT_SCALE) * (last.w / r0.w));
          } else if (key === 'card') {
            // Kéo cạnh qua điểm gãy: bố cục dọc ↔ ngang (dạng nào có cả hai bố cục mới đổi).
            const c = data as unknown as CardData;
            const can = FORM_LAYOUTS[c.form] ?? [];
            const was = r0.w / r0.h > BREAKPOINT;
            const now = last.w / last.h > BREAKPOINT;
            if (
              was !== now &&
              c.layout !== 'cover' &&
              can.includes('row') &&
              can.includes('column')
            )
              data.layout = now ? 'row' : 'column';
          }
          patch[key] = data as never;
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

  /** Đổi cỡ nhiều đối tượng cùng lúc: co giãn vị trí và kích thước theo khung bao chung. */
  const startMultiResize = (e: ReactPointerEvent, handle: Handle) => {
    e.stopPropagation();
    e.preventDefault();
    const lay = store.layer;
    const objs = store
      .getState()
      .sel.map((id) => findObj(lay, id)!)
      .filter(Boolean);
    const box0 = union(objs.map(rectOf))!;
    const [hx, hy] = HANDLES[handle];
    const start = toLogical(e.clientX, e.clientY);
    let preview: Map<string, Geo> | null = null;
    track(
      (ev) => {
        const p = toLogical(ev.clientX, ev.clientY);
        let w = Math.max(8, box0.w + hx * (p.x - start.x));
        let h = Math.max(8, box0.h + hy * (p.y - start.y));
        if (ev.shiftKey || hx === 0 || hy === 0) {
          // Tay nắm ở cạnh, hoặc giữ Shift: giữ tỉ lệ của cả cụm.
          const k =
            hx !== 0 && (hy === 0 || Math.abs(w / box0.w - 1) > Math.abs(h / box0.h - 1))
              ? w / box0.w
              : h / box0.h;
          w = Math.max(8, box0.w * k);
          h = Math.max(8, box0.h * k);
        }
        const kx = w / box0.w;
        const ky = h / box0.h;
        const x = hx < 0 ? box0.x + box0.w - w : hx === 0 ? box0.x + (box0.w - w) / 2 : box0.x;
        const y = hy < 0 ? box0.y + box0.h - h : hy === 0 ? box0.y + (box0.h - h) / 2 : box0.y;
        preview = new Map(
          objs.map((o) => [
            o.id,
            {
              x: x + (o.x - box0.x) * kx,
              y: y + (o.y - box0.y) * ky,
              w: Math.max(1, o.w * kx),
              h: Math.max(1, o.h * ky),
            },
          ]),
        );
        setDrag({ kind: 'multi', box: { x, y, w, h }, angle: 0, preview });
      },
      () => {
        setDrag(null);
        if (preview) applyGeometry('Đổi cỡ nhiều đối tượng', preview);
      },
    );
  };

  /** Xoay nhiều đối tượng quanh tâm khung bao chung. */
  const startMultiRotate = (e: ReactPointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const lay = store.layer;
    const objs = store
      .getState()
      .sel.map((id) => findObj(lay, id)!)
      .filter(Boolean);
    const box0 = union(objs.map(rectOf))!;
    const cx = box0.x + box0.w / 2;
    const cy = box0.y + box0.h / 2;
    const angleAt = (ev: { clientX: number; clientY: number }) => {
      const p = toLogical(ev.clientX, ev.clientY);
      return (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI;
    };
    const a0 = angleAt(e);
    let preview: Map<string, Geo> | null = null;
    track(
      (ev) => {
        let a = angleAt(ev) - a0;
        if (ev.shiftKey) a = Math.round(a / 15) * 15;
        a = Math.round(a);
        const rad = (a * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        preview = new Map(
          objs.map((o) => {
            const ox = o.x + o.w / 2 - cx;
            const oy = o.y + o.h / 2 - cy;
            const rot = (((o.rot ?? 0) + a + 540) % 360) - 180;
            return [
              o.id,
              { x: cx + ox * cos - oy * sin - o.w / 2, y: cy + ox * sin + oy * cos - o.h / 2, rot },
            ];
          }),
        );
        setDrag({ kind: 'multi', box: box0, angle: a, preview });
      },
      () => {
        setDrag(null);
        if (preview) applyGeometry('Xoay nhiều đối tượng', preview);
      },
    );
  };

  /** Tay nắm khoảng cách / lề của Block: kéo để đổi giá trị (gộp thành một bước hoàn tác). */
  const startSpacing = (
    e: ReactPointerEvent,
    axis: 'x' | 'y',
    apply: (delta: number, shift: boolean) => void,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const p0 = toLogical(e.clientX, e.clientY);
    store.breakMerge();
    track(
      (ev) => {
        const p = toLogical(ev.clientX, ev.clientY);
        apply(Math.round(axis === 'x' ? p.x - p0.x : p.y - p0.y), ev.shiftKey);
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
        const pool = childrenOf(lay, sc ?? topScope(lay));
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

  /** Chế độ chỉnh khung ảnh: kéo để dời ảnh trong khung (SPEC §8.4). */
  /** Khung cắt đang có của Hình (hình đang hiện) hoặc của phần ảnh trong Content Card. */
  /** Quiz Card: ảnh của câu đang hiện (`index` = câu đang hiện). */
  const quizQ = (o: Obj, index: number) => {
    const qs = (o.quiz as unknown as QuizData).questions;
    return Math.min(qs.length - 1, Math.max(0, index));
  };
  /** Quiz Card đang chỉnh khung ảnh chung (phần "shared") thay vì ảnh câu hỏi. */
  const sharedCrop = (o: Obj) => o.type === 'quizCard' && store.getState().part === 'shared';
  /** Quiz Card đang chỉnh khung ảnh của một đáp án (part = `opt:<id đáp án>` khi đang chỉnh khung). */
  const optCrop = (o: Obj): { qi: number; oi: number; id: string } | null => {
    const st = store.getState();
    if (o.type !== 'quizCard' || !st.cropping || !st.part?.startsWith('opt:')) return null;
    const id = st.part.slice(4);
    const qi = quizQ(o, st.shown[o.id] ?? 0);
    const oi = ((o.quiz as unknown as QuizData).questions[qi]?.options ?? []).findIndex(
      (x) => x.id === id,
    );
    return oi >= 0 ? { qi, oi, id } : null;
  };
  const cropOf = (o: Obj, index: number): Crop =>
    (optCrop(o)
      ? ((o.quiz as unknown as QuizData).questions[optCrop(o)!.qi].options![optCrop(o)!.oi].crop ??
        undefined)
      : o.type === 'contentCard'
        ? ((o.card as unknown as CardData).look?.imgCrop as Crop | undefined)
        : sharedCrop(o)
          ? ((o.quiz as unknown as QuizData).shared?.crop ?? undefined)
          : o.type === 'quizCard'
            ? ((o.quiz as unknown as QuizData).questions[quizQ(o, index)]?.media as { crop?: Crop })
                ?.crop
            : imageItemAt(o, index).crop) ?? { x: 50, y: 50, zoom: 1 };
  const writeCrop = (o: Obj, crop: Crop, index: number) =>
    optCrop(o)
      ? setCardPath(
          o.id,
          `questions.${optCrop(o)!.qi}.options.${optCrop(o)!.oi}.crop`,
          crop,
          `crop:${o.id}`,
        )
      : o.type === 'contentCard'
        ? setCardPath(o.id, 'look.imgCrop', crop, `crop:${o.id}`)
        : sharedCrop(o)
          ? setCardPath(o.id, 'shared.crop', crop, `crop:${o.id}`)
          : o.type === 'quizCard'
            ? setCardPath(o.id, `questions.${quizQ(o, index)}.media.crop`, crop, `crop:${o.id}`)
            : setImageItem(o.id, { crop }, index, `crop:${o.id}`);

  const startCropDrag = (e: ReactPointerEvent, id: string) => {
    e.preventDefault();
    const o = findObj(store.layer, id)!;
    const index = store.getState().shown[id] ?? 0;
    const c0 = cropOf(o, index);
    // Card: tính theo cỡ của phần ảnh, không phải cả card.
    const pic =
      o.type === 'contentCard' || o.type === 'quizCard'
        ? frameRef.current?.querySelector<HTMLElement>(
            `[data-oid="${id}"] ${
              optCrop(o)
                ? `[data-opt="${CSS.escape(optCrop(o)!.id)}"] .lq-opt__img`
                : sharedCrop(o)
                  ? '.lq-shared__img'
                  : o.type === 'quizCard'
                    ? '.lq-media'
                    : '.lc-media'
            }`,
          )
        : null;
    const r = pic ? { w: pic.offsetWidth || 1, h: pic.offsetHeight || 1 } : rectOf(o);
    const p0 = toLogical(e.clientX, e.clientY);
    store.breakMerge();
    track(
      (ev) => {
        const p = toLogical(ev.clientX, ev.clientY);
        const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)));
        writeCrop(
          o,
          {
            ...c0,
            x: clamp(c0.x - ((p.x - p0.x) / r.w) * 100),
            y: clamp(c0.y - ((p.y - p0.y) / r.h) * 100),
          },
          index,
        );
      },
      () => store.breakMerge(),
    );
  };

  /**
   * Tay nắm kéo chiều cao ảnh của card (0.6.26, kiểm tay H6): đo khung ảnh trong card đang chọn.
   * Ảnh câu hỏi của Quiz Card và ảnh của Content Card dùng `look.mediaPct` (20–80 %, bố cục ngang thì là
   * % chiều rộng); ảnh chung của Quiz Card dùng `shared.imgH` (% so với bề rộng ảnh).
   */
  const measureImgEdge = (o: Obj | null): ImgEdge | null => {
    const root = frameRef.current;
    if (!o || !root || (o.type !== 'quizCard' && o.type !== 'contentCard')) return null;
    const card = root.querySelector<HTMLElement>(`[data-oid="${o.id}"]`);
    if (!card) return null;
    let kind: ImgEdge['kind'] = 'card';
    let pic: HTMLElement | null = null;
    let axis: 'x' | 'y' = 'y';
    if (o.type === 'quizCard') {
      const shared = card.querySelector<HTMLElement>('.lq-shared__img');
      const qpic = card.querySelector<HTMLElement>('.lq-q > .lq-media');
      if (shared && (store.getState().part === 'shared' || !qpic)) {
        pic = shared;
        kind = 'shared';
      } else if (qpic) {
        pic = qpic;
        kind = 'q';
        axis = card.querySelector('.lq')?.getAttribute('data-layout') === 'row' ? 'x' : 'y';
      }
    } else {
      const lc = card.querySelector<HTMLElement>('.lc');
      pic = card.querySelector<HTMLElement>('.lc > .lc-media');
      const layout = lc?.dataset.layout;
      if (!pic || layout === 'cover') return null;
      axis = layout === 'row' ? 'x' : 'y';
    }
    if (!pic) return null;
    const fr = root.getBoundingClientRect();
    const b = pic.getBoundingClientRect();
    const r = {
      x: (b.left - fr.left) / scale,
      y: (b.top - fr.top) / scale,
      w: b.width / scale,
      h: b.height / scale,
    };
    return {
      kind,
      axis,
      r: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) },
    };
  };

  const startImgResize = (e: ReactPointerEvent, o: Obj, edge: ImgEdge) => {
    e.stopPropagation();
    e.preventDefault();
    const card = frameRef.current?.querySelector<HTMLElement>(`[data-oid="${o.id}"]`);
    if (!card) return;
    const pic = card.querySelector<HTMLElement>(
      edge.kind === 'shared'
        ? '.lq-shared__img'
        : edge.kind === 'q'
          ? '.lq-q > .lq-media'
          : '.lc > .lc-media',
    );
    const box =
      edge.kind === 'q'
        ? pic?.closest<HTMLElement>('.lq-q')
        : card.querySelector<HTMLElement>('.lc');
    if (!pic) return;
    const w0 = pic.offsetWidth || 1;
    const h0 = pic.offsetHeight || 1;
    const p0 = toLogical(e.clientX, e.clientY);
    const clamp = (v: number, a: number, b: number) => Math.round(Math.min(b, Math.max(a, v)));
    const path = edge.kind === 'shared' ? 'shared.imgH' : 'look.mediaPct';
    const write = (v: number | null) => setCardPath(o.id, path, v, `imgh:${o.id}`);
    // Không cho kéo cao quá chỗ còn trống của card: card tràn thì `useFit` ẩn bớt phần (kể cả chính
    // ảnh, tay nắm biến mất). Mỗi giá trị mới ghi xong, nếu số phần bị ẩn tăng so với lúc bắt đầu thì
    // lùi về giá trị vừa ổn gần nhất và không nhận giá trị lớn hơn nữa (kiểm 0.6.26: H6).
    const fitRoot = card.querySelector<HTMLElement>('.lq, .lc');
    const hiddenN = () =>
      (fitRoot?.getAttribute('data-hid') ?? '').split(' ').filter(Boolean).length;
    const hidden0 = hiddenN();
    const cur = findObj(store.layer, o.id);
    const cardData = (cur?.type === 'quizCard' ? cur.quiz : cur?.card) as
      { look?: { mediaPct?: unknown }; shared?: { imgH?: unknown } } | undefined;
    const raw = edge.kind === 'shared' ? cardData?.shared?.imgH : cardData?.look?.mediaPct;
    let ok: number | null = typeof raw === 'number' ? raw : null;
    let bad = Infinity;
    store.breakMerge();
    track(
      (ev) => {
        const p = toLogical(ev.clientX, ev.clientY);
        let v: number;
        if (edge.kind === 'shared') v = clamp(((h0 + p.y - p0.y) / w0) * 100, 20, 200);
        else {
          const whole = edge.axis === 'y' ? box?.clientHeight || 1 : box?.clientWidth || 1;
          const size = edge.axis === 'y' ? h0 + (p.y - p0.y) : w0 + (p.x - p0.x);
          v = clamp((size / whole) * 100, 20, 80);
        }
        if (v >= bad) return;
        write(v);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (hiddenN() > hidden0) {
              bad = Math.min(bad, v);
              write(ok);
            } else if (v < bad) ok = v;
          }),
        );
      },
      () => store.breakMerge(),
    );
  };
  /** Bấm đúp tay nắm: về mặc định (theo mẫu). */
  const resetImgSize = (o: Obj, edge: ImgEdge) =>
    setCardPath(o.id, edge.kind === 'shared' ? 'shared.imgH' : 'look.mediaPct', null);

  /**
   * Đối tượng của layer đang soạn nằm dưới con trỏ. Block gốc của Task là nền của Task: bấm vào nó
   * coi như bấm chỗ trống (bỏ chọn, kéo khung chọn; Panel hiện Task).
   */
  const hitObj = (el: HTMLElement): HTMLElement | null => {
    const hit = el.closest<HTMLElement>(`[data-layer="${layerId}"] [data-oid]`);
    return hit && hit.dataset.oid === taskRootId(store.layer) ? null : hit;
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
    if (st.cropping) {
      if (el.closest(`[data-oid="${st.cropping}"]`)) return startCropDrag(e, st.cropping);
      store.ui({ cropping: null });
    }
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    const hit = hitObj(el);
    if (!hit || locked) {
      if (!locked) startMarquee(e, additive);
      else if (!additive) store.select([]);
      return;
    }
    e.preventDefault();
    const id = hit.dataset.oid!;
    const target = targetFor(store.layer, id, st.scope);
    // Như Figma / Canva: lần bấm đầu chọn cả card; bấm vào bên trong card ĐANG chọn mới chọn phần.
    const wasOnly = st.sel.length === 1 && st.sel[0] === target;
    // Bấm biểu tượng loa ở góc đối tượng có âm: chọn loa (quick menu và Panel của âm).
    const badgeEl = el.closest<HTMLElement>('[data-badge="audio"]');
    if (!additive && target === id && badgeEl && hit.contains(badgeEl)) {
      if (!wasOnly) clickSelect(id, false);
      // Card: âm có cấp riêng trên breadcrumb (đợt dùng thử C1-03).
      const hitObj = findObj(store.layer, id);
      const isCard = hitObj?.type === 'contentCard' || hitObj?.type === 'quizCard';
      store.ui({ part: isCard ? CARD_SOUND : 'badge' });
      revealSection('Nội dung');
      revealSection('Âm thanh');
      return;
    }
    if (additive || !st.sel.includes(target)) clickSelect(id, additive);
    const tObj = findObj(store.layer, target);
    // Bấm một phần của card: Panel hiện ô của phần đó (SPEC §4.3). Content Card / Quiz Card: ngay lần
    // bấm đầu đã chọn card và nhảy tới phần (SPEC §12.2, bản 1.4); đối tượng khác cần đang được chọn.
    const isCard = tObj?.type === 'contentCard' || tObj?.type === 'quizCard';
    const partClick = !additive && target === id && (wasOnly || isCard);
    const partEl = partClick ? el.closest<HTMLElement>('[data-part]') : null;
    let part = partEl && hit.contains(partEl) ? (partEl.dataset.part ?? null) : null;
    // Một đáp án của Quiz đối tượng (Chọn một / Chọn nhiều): ngữ cảnh "đáp án của quiz" (SPEC §8.4.1).
    const optEl = partClick ? el.closest<HTMLElement>('[data-opt]') : null;
    if (optEl && hit.contains(optEl) && (tObj?.type === 'pickOne' || tObj?.type === 'pickMany'))
      part = `opt:${optEl.dataset.opt}`;
    // Một đáp án rời của Quiz Card: cấp Đáp án (SPEC §8.5.1; mẫu "chọn hình" có quick menu chọn hình).
    if (optEl && hit.contains(optEl) && tObj?.type === 'quizCard')
      part = `opt:${optEl.dataset.opt}`;
    // Mẫu hiện mọi câu cùng lúc: bấm vào câu nào thì câu đó là câu đang hiện (cấp Câu n).
    if (tObj?.type === 'quizCard' && partClick && part) {
      const qEl = el.closest<HTMLElement>('[data-q]');
      const qs = (tObj.quiz as unknown as { questions?: { id: string }[] } | undefined)?.questions;
      const qi =
        qEl && hit.contains(qEl) ? (qs ?? []).findIndex((x) => x.id === qEl.dataset.q) : -1;
      if (qi >= 0 && (store.getState().shown[tObj.id] ?? 0) !== qi)
        store.ui({ shown: { ...store.getState().shown, [tObj.id]: qi } });
    }
    if (store.getState().part !== part) store.ui({ part });
    if (isCard && part && partClick) revealPart(part);
    if (!additive) startMove(e);
  };

  /** Chuột phải: vào đối tượng thì chọn nó (giữ chọn nếu đã chọn) rồi mở menu dọc; chỗ trống: menu chỗ trống. */
  const onContextMenu = (e: React.MouseEvent) => {
    const el = e.target as HTMLElement;
    if (el.closest('[data-chrome]')) return;
    const st = store.getState();
    if (st.editing && el.closest(`[data-oid="${st.editing}"]`)) return; // menu của trình duyệt khi gõ chữ
    e.preventDefault();
    const hit = hitObj(el);
    if (hit) {
      const target = targetFor(store.layer, hit.dataset.oid!, st.scope);
      if (!st.sel.includes(target)) clickSelect(hit.dataset.oid!, false);
      openContextMenu(e.clientX, e.clientY, null);
      return;
    }
    if (!frameRef.current) return;
    store.select([]);
    const p = toLogical(e.clientX, e.clientY);
    openContextMenu(e.clientX, e.clientY, { x: Math.round(p.x), y: Math.round(p.y) });
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    const el = e.target as HTMLElement;
    if (el.closest('[data-chrome]')) return;
    const hit = hitObj(el);
    const st = store.getState();
    if (!hit || locked || st.editing || st.cropping) return;
    const id = hit.dataset.oid!;
    const o = findObj(store.layer, id);
    const edit = el.closest<HTMLElement>('[data-edit]');
    // Bấm đúp phần chữ của card / quiz: sửa tại chỗ đúng phần đó.
    if (
      o &&
      (o.type === 'contentCard' || o.type === 'quizCard') &&
      !o.locked &&
      targetFor(store.layer, id, st.scope) === id &&
      edit &&
      hit.contains(edit)
    ) {
      store.select([id], {
        editing: id,
        editPath: edit.dataset.edit!,
        part: edit.closest<HTMLElement>('[data-part]')?.dataset.part ?? null,
      });
      return;
    }
    // Bấm đúp phần ảnh của Content Card (đã có tệp ảnh): chỉnh khung cắt bằng chuột.
    if (
      o?.type === 'contentCard' &&
      !o.locked &&
      targetFor(store.layer, id, st.scope) === id &&
      el.closest<HTMLElement>('[data-part]')?.dataset.part === 'img' &&
      (o.card as unknown as CardData).media?.img
    ) {
      store.select([id], { cropping: id, part: 'img' });
      return;
    }
    // Bấm đúp ảnh của một đáp án (Quiz Card, đáp án dạng ảnh): chỉnh khung cắt của riêng ảnh đó.
    if (o?.type === 'quizCard' && !o.locked && targetFor(store.layer, id, st.scope) === id) {
      const optPic = el.closest<HTMLElement>('.lq-opt__img');
      const optId = optPic?.closest<HTMLElement>('[data-opt]')?.dataset.opt;
      const qs = (o.quiz as unknown as QuizData).questions;
      const opt = qs[quizQ(o, st.shown[id] ?? 0)]?.options?.find((x) => x.id === optId);
      if (optId && opt?.img) {
        store.select([id], { cropping: id, part: `opt:${optId}` });
        return;
      }
    }
    // Bấm đúp ảnh chung của Quiz Card: chỉnh khung cắt như ảnh câu hỏi (kiểm tay 0.6.22 D4).
    if (
      o?.type === 'quizCard' &&
      !o.locked &&
      targetFor(store.layer, id, st.scope) === id &&
      el.closest('.lq-shared__img') &&
      (o.quiz as unknown as QuizData).shared?.img
    ) {
      store.select([id], { cropping: id, part: 'shared' });
      return;
    }
    // Bấm đúp ảnh câu hỏi của Quiz Card (đã có ảnh): chỉnh khung cắt như Hình.
    if (
      o?.type === 'quizCard' &&
      !o.locked &&
      targetFor(store.layer, id, st.scope) === id &&
      el.closest<HTMLElement>('[data-part]')?.dataset.part === 'img'
    ) {
      const qs = (o.quiz as unknown as QuizData).questions;
      if (qs[quizQ(o, st.shown[id] ?? 0)]?.media?.img) {
        store.select([id], { cropping: id, part: 'img' });
        return;
      }
    }
    enterObject(id);
  };

  const onWheel = (e: React.WheelEvent) => {
    const st = store.getState();
    if (st.cropping) {
      // Đang chỉnh khung ảnh: cuộn để phóng 100–250 %.
      const o = findObj(store.layer, st.cropping);
      if (!o) return;
      const index = st.shown[o.id] ?? 0;
      const c = cropOf(o, index);
      const z = Math.min(
        2.5,
        Math.max(1, Math.round((c.zoom + (e.deltaY < 0 ? 0.1 : -0.1)) * 10) / 10),
      );
      if (z !== c.zoom) writeCrop(o, { ...c, zoom: z }, index);
      return;
    }
    if (!e.ctrlKey && !e.metaKey) return; // cuộn thường: để trình duyệt cuộn vùng chứa
    const next = Math.min(4, Math.max(0.1, scale * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    setZoom(Math.round(next * 100) / 100);
  };
  // Chặn phóng to cả trang khi Ctrl + cuộn, và chặn cuộn vùng chứa khi đang chỉnh khung ảnh.
  useEffect(() => {
    const el = stageRef.current!;
    const stop = (ev: WheelEvent) =>
      (ev.ctrlKey || ev.metaKey || store.getState().cropping) && ev.preventDefault();
    el.addEventListener('wheel', stop, { passive: false });
    return () => el.removeEventListener('wheel', stop);
  }, []);

  const onDrop = (e: ReactDragEvent) => {
    e.preventDefault();
    if (locked) return;
    const at = toLogical(e.clientX, e.clientY);
    const kind = e.dataTransfer.getData(INSERT_MIME);
    if (kind.startsWith('block:')) insertBlockTemplate(kind.slice(6) as BlockTemplate, at);
    else if (kind.startsWith('template:')) insertTemplate(kind.slice(9), at);
    else if (kind.startsWith('builtin:')) void insertBuiltin(kind.slice(8), at);
    else if (kind.startsWith('card:')) insertCard(kind.slice(5), at);
    else if (kind.startsWith('quiz:')) insertQuiz(kind.slice(5), at);
    else if (kind === 'freequiz') insertFreeQuiz(at, false);
    else if (QUIZ_OBJ_TYPES.includes(kind)) insertQuizObj(kind as QuizObjType, at);
    else if (kind) insertObject(kind as Parameters<typeof insertObject>[0], at);
    else {
      const file = [...e.dataTransfer.files].find((f) => f.type.startsWith('image/'));
      if (file) insertImageFile(file, at);
    }
  };

  /** Nhấp đúp tay nắm ở lề của Text / Nút: co khung cho khít chữ theo chiều đó (SPEC §3). */
  const fitByHandle = (o: Obj, handle: Handle) => {
    // Đối tượng trong dòng dàn trang của Block: nhấp đúp tay nắm ở cạnh = lấp đầy theo chiều đó.
    if (o.parent && !o.free) {
      const [fx, fy] = HANDLES[handle];
      store.breakMerge();
      if (fx !== 0) fillInBlock([o.id], 'w');
      if (fy !== 0) fillInBlock([o.id], 'h');
      return;
    }
    if (o.type !== 'text' && o.type !== 'button') return;
    const box = frameRef.current?.querySelector<HTMLElement>(`[data-oid="${o.id}"]`);
    const inner = box?.querySelector<HTMLElement>('[data-text-of]');
    if (!box || !inner) return;
    const range = document.createRange();
    range.selectNodeContents(inner);
    const tr = range.getBoundingClientRect();
    const cs = getComputedStyle(box);
    const px = (v: string) => parseFloat(v) || 0;
    const [hx, hy] = HANDLES[handle];
    store.breakMerge();
    if (hx !== 0)
      fitTextBox(
        o.id,
        'w',
        tr.width / scale +
          px(cs.paddingLeft) +
          px(cs.paddingRight) +
          px(cs.borderLeftWidth) +
          px(cs.borderRightWidth) +
          1,
      );
    if (hy !== 0)
      fitTextBox(
        o.id,
        'h',
        tr.height / scale +
          px(cs.paddingTop) +
          px(cs.paddingBottom) +
          px(cs.borderTopWidth) +
          px(cs.borderBottomWidth),
      );
  };

  // ----- Trạng thái tạm đưa vào lớp vẽ -----
  const offsets = useMemo(() => {
    if (drag?.kind !== 'move' || drag.ghost) return undefined;
    return new Map(drag.ids.map((id) => [id, { dx: drag.dx, dy: drag.dy }]));
  }, [drag]);
  const preview = useMemo(() => {
    if (drag?.kind === 'multi') return drag.preview;
    if (drag?.kind === 'rotate') return new Map<string, Geo>([[drag.id, { rot: drag.rot }]]);
    if (drag?.kind === 'resize') {
      const o = findObj(layer, drag.id);
      const r0 = o ? rectOf(o) : null;
      if (!o || !r0) return undefined;
      return new Map<string, Geo>([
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
  // Đang soạn layer bài học hoặc một Task của nó: vẽ khung bài học quanh Task (SPEC §6.7).
  const lesson = layer.kind === 'lesson' || layer.kind === 'task' ? lessonOf(slide, layer) : null;
  const lessonTasks = lesson ? tasksOf(slide, lesson.id) : [];
  const shownTask = !lesson ? null : layer.kind === 'task' ? layer : (lessonTasks[0] ?? null);
  /** Lesson plan / Take note đang soạn tại chỗ trong khung bài học (SPEC §6.12 bản 1.9). */
  const infoEditing = useInfoEdit(lesson?.id);
  const inv = 1 / scale;
  const selObjs = sel.map((id) => findObj(layer, id)).filter((o): o is Obj => !!o);
  const single = selObjs.length === 1 ? selObjs[0] : null;
  // Nhiều đối tượng đặt thẳng trên layer, không cái nào khóa: đổi cỡ / xoay chung được.
  const multi = selObjs.length > 1 && !locked && selObjs.every((o) => !o.parent && !o.locked);
  const multiBox = multi
    ? drag?.kind === 'multi'
      ? drag.box
      : drag
        ? null
        : union(selObjs.map(rectOf))
    : null;

  const boxFor = (o: Obj): { r: Rect; rot: number } => {
    let r = rectOf(o);
    let rot = isFree(o) ? (o.rot ?? 0) : 0;
    if (drag?.kind === 'move' && drag.ids.includes(o.id))
      r = { ...r, x: r.x + drag.dx, y: r.y + drag.dy };
    if (drag?.kind === 'resize' && drag.id === o.id) r = drag.box;
    if (drag?.kind === 'rotate' && drag.id === o.id) rot = drag.rot;
    if (drag?.kind === 'multi') {
      const g = drag.preview.get(o.id);
      if (g) {
        r = { x: g.x ?? r.x, y: g.y ?? r.y, w: g.w ?? r.w, h: g.h ?? r.h };
        rot = g.rot ?? rot;
      }
    }
    return { r, rot };
  };
  const boxStyle = (r: Rect, rot = 0): CSSProperties => ({
    left: r.x,
    top: r.y,
    width: r.w,
    height: r.h,
    transform: rot ? `rotate(${rot}deg)` : undefined,
  });

  // Chữ tràn cả ở mật độ Rất gọn (SPEC §7.5, mốc 10 đợt 17): báo ở góc Block gốc (hoặc góc khung).
  const textOverRoot = densityOver ? rootBlockOf(layer) : null;
  const textOver = densityOver
    ? ((textOverRoot && geom.get(textOverRoot.id)) ?? { x: 0, y: 0, w: frame.w, h: frame.h })
    : null;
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

  // 0.10.3: Block gốc của Task luôn khóa vị trí / cỡ nhưng vẫn cho kéo lề, khoảng cách và chia vùng (không đổi cỡ nó).
  const frozen = (o: Obj) => !!o.locked && !(layer.kind === 'task' && !o.parent);
  const spacing = (() => {
    if (!single || single.type !== 'block' || frozen(single) || locked || drag) return null;
    const br = geom.get(single.id);
    const layout = single.layout!;
    if (!br) return null;
    const id = single.id;
    const row = layout.mode === 'grid' || (layout.dir ?? 'row') === 'row';
    const pad = paddingOf(course.theme, layout, u);
    const [pt, pr, pb, pl] = pad;
    const gap = gapOf(course.theme, layout, u);
    const kids = childrenOf(layer, id)
      .filter((k) => !k.free)
      .map(rectOf);
    const t = 6 * inv;
    const len = 28 * inv;
    /** Liên kết lề bật (hoặc giữ Shift): kéo một cạnh đổi cả bốn cạnh; tắt: chỉ đổi cạnh đó. */
    const linked = padLinked(single);
    const padApply = (side: 0 | 1 | 2 | 3, dir: 1 | -1) => (delta: number, shift: boolean) => {
      const v = Math.max(0, Math.round(pad[side] + delta * dir));
      const next = pad.map((x, i) => (i === side ? v : Math.round(x)));
      setLayout(
        id,
        { padding: linked || shift || next.every((x) => x === v) ? v : next },
        `padding:${id}`,
      );
    };
    const out: {
      key: string;
      axis: 'x' | 'y';
      value: number;
      r: Rect;
      label: string;
      apply: (d: number, shift: boolean) => void;
    }[] = [
      {
        key: 'pad',
        axis: 'x',
        value: pl,
        label: 'Lề trái',
        r: { x: br.x + pl - t, y: br.y + br.h / 2 - len / 2, w: t, h: len },
        apply: padApply(3, 1),
      },
      {
        key: 'pad-right',
        axis: 'x',
        value: pr,
        label: 'Lề phải',
        r: { x: br.x + br.w - pr, y: br.y + br.h / 2 - len / 2, w: t, h: len },
        apply: padApply(1, -1),
      },
      {
        key: 'pad-top',
        axis: 'y',
        value: pt,
        label: 'Lề trên',
        r: { x: br.x + br.w / 2 - len / 2, y: br.y + pt - t, w: len, h: t },
        apply: padApply(0, 1),
      },
      {
        key: 'pad-bottom',
        axis: 'y',
        value: pb,
        label: 'Lề dưới',
        r: { x: br.x + br.w / 2 - len / 2, y: br.y + br.h - pb, w: len, h: t },
        apply: padApply(2, -1),
      },
    ];
    if (kids.length >= 2 && layout.mode !== 'grid') {
      const [a, b] = kids;
      const apply = (delta: number) =>
        setLayout(id, { gap: Math.max(0, Math.round(gap + delta)) }, `gap:${id}`);
      out.push(
        row
          ? {
              key: 'gap',
              axis: 'x',
              value: gap,
              label: 'Khoảng cách',
              r: { x: (a.x + a.w + b.x) / 2 - t / 2, y: a.y + a.h / 2 - len / 2, w: t, h: len },
              apply,
            }
          : {
              key: 'gap',
              axis: 'y',
              value: gap,
              label: 'Khoảng cách',
              r: { x: a.x + a.w / 2 - len / 2, y: (a.y + a.h + b.y) / 2 - t / 2, w: len, h: t },
              apply,
            },
      );
    }
    return out;
  })();

  /**
   * Tay nắm chia vùng (0.10.1; 0.10.2 thêm cả con, cháu lồng bên trong; 0.10.3 cho cả Block gốc Task đang khóa): chọn Block thì có đủ các đường chia của các con (mỗi đường là cả hàng / cả cột);
   * chọn một con thì chỉ có các đường là cạnh của con đó. Kéo đường chỉ đổi tỉ lệ hai rãnh hai bên: các con luôn phủ đầy mẹ.
   */
  const splits = (() => {
    if (!single || frozen(single) || locked || drag) return null;
    const t = 6 * inv;
    const out: {
      key: string;
      axis: 'x' | 'y';
      r: Rect;
      apply: (delta: number) => void;
    }[] = [];
    const consider = (blk: Obj, only: string | null) => {
      const info = splitInfo(layer, blk);
      const br = geom.get(blk.id);
      if (!info || !br || frozen(blk)) return;
      const [pt, pr, pb, pl] = paddingOf(course.theme, blk.layout!, u);
      const inner = { x: br.x + pl, y: br.y + pt, w: br.w - pl - pr, h: br.h - pt - pb };
      for (const ln of info.lines) {
        if (only && !ln.before.includes(only) && !ln.after.includes(only)) continue;
        const a = union(ln.before.map((id) => geom.get(id)).filter((r): r is Rect => !!r));
        const b = union(ln.after.map((id) => geom.get(id)).filter((r): r is Rect => !!r));
        if (!a || !b) continue;
        const x = ln.axis === 'x';
        const at = x ? (a.x + a.w + b.x) / 2 : (a.y + a.h + b.y) / 2;
        const weights = info.weights[ln.axis] ?? [];
        // Cỡ px hiện tại của hai rãnh hai bên đường (các ô cùng rãnh có cùng cỡ).
        const size = (r: Rect) => (x ? r.w : r.h);
        const sizes: [number, number] = [
          Math.max(...ln.before.map((id) => size(geom.get(id) ?? a))),
          Math.max(...ln.after.map((id) => size(geom.get(id) ?? b))),
        ];
        const total = x ? br.w : br.h;
        out.push({
          key: `split-${blk.id}-${ln.axis}${ln.index}`,
          axis: ln.axis,
          r: x
            ? { x: at - t / 2, y: inner.y, w: t, h: inner.h }
            : { x: inner.x, y: at - t / 2, w: inner.w, h: t },
          apply: (delta) =>
            setSplitWeights(blk.id, ln.axis, dragSplit(weights, ln.index, delta, sizes, total)),
        });
      }
    };
    // 0.10.2: chọn một Block thì hiện đường chia của nó và của mọi Block con, cháu bên trong.
    const walk = (blk: Obj) => {
      consider(blk, null);
      for (const k of childrenOf(layer, blk.id)) if (k.type === 'block') walk(k);
    };
    if (single.type === 'block') walk(single);
    const par = single.parent && !single.free ? findObj(layer, single.parent) : null;
    if (par?.type === 'block') consider(par, single.id);
    return out.length ? out : null;
  })();

  const ghostBox =
    drag?.kind === 'move' && drag.ghost
      ? union(drag.ids.map((id) => geom.get(id)).filter((r): r is Rect => !!r))
      : null;
  const hoverObj = hover && !drag ? findObj(layer, hover) : null;
  // SPEC §12.2 ý 3: dòng đang rê / chọn ở Panel trỏ tới đối tượng nào thì viền sáng đối tượng đó.
  const hintObj = hintId && !drag ? findObj(layer, hintId) : null;
  const editObj = editing ? findObj(layer, editing) : null;
  const editRect = editObj ? geom.get(editObj.id) : null;
  // Thanh định dạng chữ dùng chung (SPEC §8.4.1 mục 3): đặt ở mép trên của đúng vùng chữ đang sửa.
  const textBarAt = (() => {
    if (!editObj || !editRect) return null;
    if (!editPath) return { x: editRect.x, y: editRect.y };
    const el = frameRef.current?.querySelector<HTMLElement>(
      `[data-text-of="${CSS.escape(editObj.id)}"]`,
    );
    const fr = frameRef.current?.getBoundingClientRect();
    if (!el || !fr) return { x: editRect.x, y: editRect.y };
    const r = el.getBoundingClientRect();
    return { x: (r.left - fr.left) / scale, y: (r.top - fr.top) / scale };
  })();
  // Khung của thứ đang chọn: chỗ đặt quick menu.
  // Chưa chọn đối tượng nào trong một Task: quick menu của Task, neo vào khung bài học.
  const quickAnchor = selObjs.length
    ? (union(selObjs.map((o) => boxFor(o).r)) ?? null)
    : layer.kind === 'task' && lesson && !infoEditing
      ? (lesson.box ?? { x: 0, y: 0, w: course.frame.w, h: course.frame.h })
      : null;
  const cropRect = cropping ? geom.get(cropping) : null;
  // Tay nắm chiều cao ảnh của card đang chọn: đo lại sau mỗi lần vẽ, chỉ đặt state khi đổi vị trí.
  const [imgEdge, setImgEdge] = useState<ImgEdge | null>(null);
  const wantEdge = single && !single.locked && !locked && !editing && !cropping && !drag;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- đo DOM sau mỗi lần vẽ; so sánh bên dưới chặn lặp
  useLayoutEffect(() => {
    const next = wantEdge ? measureImgEdge(single) : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- vị trí khung ảnh chỉ đo được sau khi card đã vẽ
    setImgEdge((prev) =>
      prev === next ||
      (prev &&
        next &&
        prev.kind === next.kind &&
        prev.axis === next.axis &&
        prev.r.x === next.r.x &&
        prev.r.y === next.r.y &&
        prev.r.w === next.r.w &&
        prev.r.h === next.r.h)
        ? prev
        : next,
    );
  });
  // Trạng thái đang xem (Click / Selected / Disabled) áp cho các đối tượng đang chọn.
  const states = stateView ? Object.fromEntries(sel.map((id) => [id, stateView])) : undefined;
  const viewCtx = {
    course,
    editingId: editing,
    editPath,
    onTextCommit: commitText,
    offsets,
    preview,
    shown,
    states,
    badges: mediaBadges(store.slide),
    pickedBadge: sel.length === 1 && (part === 'badge' || part === CARD_SOUND) ? sel[0] : null,
    selection: sel,
    onFreeQuizBtn: setFreeQuizBtn,
  };

  return (
    <div className="stage-wrap" ref={wrapRef} data-intake="off">
      <div
        className="stage"
        data-testid="stage"
        ref={stageRef}
        onPointerDown={onPointerDown}
        onContextMenu={onContextMenu}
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
            <LayerView layer={base} dim={base.id !== layerId} ctx={viewCtx} />
            {lesson ? (
              <>
                {/* Khung bài học quanh Task đang soạn (SPEC §6.7). Đang chọn layer bài học thì Task
                    đầu hiện mờ để thấy bố cục. */}
                <LayerView layer={lesson} ctx={viewCtx}>
                  <LessonFrame course={course} lesson={lesson} task={shownTask} />
                </LayerView>
                {shownTask && (
                  <LayerView layer={shownTask} dim={shownTask.id !== layerId} ctx={viewCtx} />
                )}
                {infoEditing && (
                  <StageInfoEditor course={course} lesson={lesson} which={infoEditing} />
                )}
                <LessonShell
                  course={course}
                  lesson={lesson}
                  tasks={lessonTasks}
                  current={shownTask?.id ?? null}
                  editing={infoEditing}
                  onTask={gotoTask}
                  onInfo={(which) =>
                    infoEditing === which ? infoEditStore.set(null) : openInfo(lesson.id, which)
                  }
                  onClose={() => {
                    infoEditStore.set(null);
                    store.gotoLayer(lesson.id);
                  }}
                />
              </>
            ) : (
              layer.id !== base.id && (
                <LayerView layer={layer} ctx={viewCtx}>
                  {/* Media và nút ✕ của layer: khi soạn chỉ vẽ tĩnh để thấy bố cục lúc dạy. */}
                  <LayerMedia course={course} layer={layer} play={false} />
                  {hasCloseButton(layer) && (
                    <div style={{ pointerEvents: 'none' }}>
                      <LayerClose course={course} layer={layer} />
                    </div>
                  )}
                </LayerView>
              )
            )}
          </div>

          <div
            className="stage__overlay"
            style={{ width: frame.w, height: frame.h, transform: `scale(${scale})` }}
          >
            {hintObj && geom.get(hintObj.id) && (
              <div
                className="ov-hover ov-hint"
                data-testid="panel-hint"
                data-hint={hintObj.id}
                style={boxStyle(geom.get(hintObj.id)!)}
              />
            )}
            {hoverObj && !sel.includes(hoverObj.id) && geom.get(hoverObj.id) && (
              <div className="ov-hover" style={boxStyle(geom.get(hoverObj.id)!)}>
                <span className="ov-tag">Block</span>
              </div>
            )}
            {scope && geom.get(scope) && (
              <div className="ov-scope" style={boxStyle(geom.get(scope)!)} />
            )}
            {textOver && (
              <div
                className="ov-warn"
                data-testid="density-over"
                title="Chữ vẫn tràn ở mật độ Rất gọn: bớt chữ, chia Task hoặc nới khung"
                style={{ left: textOver.x + textOver.w, top: textOver.y }}
              >
                !
              </div>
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
                const canResize =
                  single === o && !o.locked && !locked && !cropping && !(drag?.kind === 'move');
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
                          onDoubleClick={() => fitByHandle(o, h)}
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
            {multiBox && !editing && (
              <div
                className="ov-group"
                data-testid="group-box"
                style={boxStyle(multiBox, drag?.kind === 'multi' ? drag.angle : 0)}
              >
                {(Object.keys(HANDLES) as Handle[]).map((h) => (
                  <div
                    key={h}
                    className={`ov-handle ov-handle--${h}`}
                    data-chrome
                    data-testid={`mhandle-${h}`}
                    onPointerDown={(e) => startMultiResize(e, h)}
                  />
                ))}
                <div
                  className="ov-rotate"
                  data-chrome
                  data-testid="mhandle-rotate"
                  title="Xoay cả cụm (Shift: bước 15°)"
                  onPointerDown={startMultiRotate}
                />
              </div>
            )}
            {imgEdge && single && wantEdge && (
              <div
                className={`ov-space ov-space--${imgEdge.axis === 'y' ? 'y' : 'x'} ov-imgedge`}
                data-chrome
                data-testid="img-resize"
                data-edge={imgEdge.kind}
                title="Kéo để đổi chiều cao ảnh (bấm đúp: về mặc định)"
                style={
                  imgEdge.axis === 'y'
                    ? {
                        left: imgEdge.r.x + imgEdge.r.w * 0.35,
                        width: imgEdge.r.w * 0.3,
                        top: imgEdge.r.y + imgEdge.r.h - 3 * inv,
                        height: 6 * inv,
                      }
                    : {
                        left: imgEdge.r.x + imgEdge.r.w - 3 * inv,
                        width: 6 * inv,
                        top: imgEdge.r.y + imgEdge.r.h * 0.35,
                        height: imgEdge.r.h * 0.3,
                      }
                }
                onPointerDown={(e) => startImgResize(e, single, imgEdge)}
                onDoubleClick={() => resetImgSize(single, imgEdge)}
              />
            )}
            {cropRect && (
              <div className="ov-crop" data-testid="crop-box" style={boxStyle(cropRect)}>
                <span className="ov-tag">Kéo để dời ảnh · cuộn để phóng · Esc để xong</span>
              </div>
            )}
            {editObj && textBarAt && (
              <TextBar
                theme={course.theme}
                style={{ left: textBarAt.x, top: textBarAt.y }}
                tags={editObj.type === 'text' || editObj.type === 'button'}
              />
            )}
            {splits?.map((h) => (
              <div
                key={h.key}
                className={`ov-split ov-split--${h.axis}`}
                data-chrome
                data-testid={`handle-${h.key}`}
                title="Kéo để đổi tỉ lệ vùng (các vùng con luôn phủ đầy Block mẹ)"
                style={boxStyle(h.r)}
                onPointerDown={(e) => startSpacing(e, h.axis, h.apply)}
              />
            ))}
            {spacing?.map((h) => (
              <div
                key={h.key}
                className={`ov-space ov-space--${h.axis}`}
                data-chrome
                data-testid={`handle-${h.key}`}
                title={`${h.label}: ${Math.round(h.value)} (kéo để đổi${h.key === 'gap' ? '' : '; liên kết lề bật hoặc giữ Shift: cả bốn cạnh'})`}
                style={boxStyle(h.r)}
                onPointerDown={(e) => startSpacing(e, h.axis, h.apply)}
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
            {drag?.kind === 'move' &&
              drag.gaps.map((m, i) => (
                <div
                  key={`gap${i}`}
                  className={`ov-gap ov-gap--${m.axis}`}
                  data-testid="gap-guide"
                  title={`Khoảng cách ${Math.round(m.to - m.from)}`}
                  style={
                    m.axis === 'x'
                      ? { left: m.from, width: m.to - m.from, top: m.at }
                      : { top: m.from, height: m.to - m.from, left: m.at }
                  }
                >
                  <span className="ov-measure" data-testid="gap-value">
                    {Math.round(m.to - m.from)}
                  </span>
                </div>
              ))}
            {drag?.kind === 'rotate' &&
              (() => {
                const r = geom.get(drag.id);
                if (!r) return null;
                return (
                  <div
                    className="ov-angle"
                    data-testid="rotate-value"
                    style={{ left: r.x + r.w / 2, top: r.y + r.h / 2 }}
                  >
                    {drag.rot}°
                  </div>
                );
              })()}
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

      <QuickMenu
        anchor={quickAnchor}
        scale={scale}
        hidden={!!drag || !!editing}
        aboveGap={(single && !single.locked && !locked && isFree(single)) || multiBox ? 24 : 6}
        frameEl={() => frameRef.current}
        wrapEl={() => wrapRef.current}
      />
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

/** Kết thúc sửa chữ tại chỗ: đọc nội dung (kèm định dạng trong dòng) từ vùng đang sửa rồi ghi vào dữ liệu. */
function commitText(id: string, el: HTMLElement) {
  const path = el.dataset.edit;
  // Phần chữ của card / quiz: có định dạng trong dòng như Text, ghi theo đường dẫn trong dữ liệu card.
  const content = () => contentFromDom(el, store.course.theme).replace(/\n+$/, '');
  // Chữ trên hình (quick menu "Sửa chữ" của Hình): ghi vào hình đang hiện.
  if (path === 'img.text') {
    const text = content();
    setImageItem(id, { text: plainText(text).trim() ? text : undefined });
  } else if (path) setCardPath(id, path, content());
  else setText(id, contentFromDom(el, store.course.theme));
  if (store.getState().editing === id) store.ui({ editing: null, editPath: null });
}
