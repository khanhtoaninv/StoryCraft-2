// Ảnh thu phóng kèm icon (SPEC §11.7 "Ảnh tương tác"): một thành phần dùng chung khung dạy và màn sửa nên vị trí
// icon giống hệt hai nơi. Cuộn chuột phóng quanh con trỏ, nút + / −, chụm hai ngón, kéo để dời, "Đặt lại".
// Thành phần tự đo khung (cả khi khung bị thu bằng `transform`); chỗ gọi đưa màu icon; màn sửa đưa thêm hàng nút
// dưới ảnh.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { PIN_MARK, PIN_NAME, type PinKind } from '../core/imageKit';
import {
  fitSize,
  isClick,
  panBy,
  resetView,
  toPct,
  toScreen,
  zoomAt,
  type View,
} from './frame/pinView';

export interface StagePin {
  id: string;
  kind: PinKind;
  /** Số thứ tự của icon. */
  no: number;
  x: number;
  y: number;
  name: string;
  /** Đã xem, hoặc đã làm hết câu. */
  done?: boolean;
}

export interface PinColors {
  kinds: Record<PinKind | 'audio', { bg: string; fg: string }>;
  /** Viền icon, nền số thứ tự và tên. */
  edge: string;
  ink: string;
  /** Vòng quanh icon đang chọn hoặc đang có tiêu điểm. */
  select: string;
  /** Nền dấu ✓ và chữ của nó. */
  done: { bg: string; fg: string };
}

export interface StageControls {
  percent: number;
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
}

/** Hệ số một lần cuộn chuột và một lần bấm + / −. */
const WHEEL = 1.15;
const STEP = 1.3;
/** Icon không nhỏ hơn chừng này trên màn thật. */
const MIN_PIN = 44;

export function PinStage({
  src,
  ratio,
  pins,
  colors,
  showNames,
  pinSize,
  selected,
  adding,
  resetKey = 0,
  inert,
  onOpen,
  onPlace,
  onMove,
  footer,
}: {
  src: string;
  /** Tỉ lệ rộng / cao biết trước; ảnh tải xong thì lấy theo ảnh. */
  ratio?: number;
  pins: StagePin[];
  colors: PinColors;
  showNames: boolean;
  /** Cỡ icon theo đơn vị của khung (được nâng tới 44 px màn thật khi cần). */
  pinSize: number;
  selected?: string | null;
  /** Đang đặt icon mới: bấm lên ảnh để đặt. */
  adding?: boolean;
  /** Đổi giá trị thì ảnh về 100 %. */
  resetKey?: number;
  inert?: boolean;
  onOpen: (id: string) => void;
  onPlace?: (x: number, y: number) => void;
  /** Có thì kéo icon được; gọi một lần khi thả. */
  onMove?: (id: string, x: number, y: number) => void;
  /** Hàng dưới ảnh (màn sửa); khung dạy không có. */
  footer?: (c: StageControls) => ReactNode;
}) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0, k: 1 });
  const [natural, setNatural] = useState<{ src: string; ratio: number } | null>(null);
  const shape = natural?.src === src ? natural.ratio : (ratio ?? 4 / 3);
  const [moved, setMoved] = useState<View | null>(null);
  // Khung đổi cỡ, đổi ảnh hoặc bấm "Đặt lại thu phóng": về 100 %.
  const key = `${box.w}x${box.h}:${shape}:${resetKey}`;
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    setMoved(null);
  }
  const view = moved && seen === key ? moved : resetView(box, shape);
  const base = fitSize(box, shape);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);

  const live = useRef({ view, box, shape });
  useEffect(() => {
    live.current = { view, box, shape };
  });
  const apply = useCallback((next: View) => {
    live.current.view = next;
    setMoved(next);
  }, []);

  useEffect(() => {
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const w = el.offsetWidth;
      setBox({ w, h: el.offsetHeight, k: r.width > 0 ? w / r.width : 1 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // Khung bị thu bằng `transform` đổi tỉ lệ mà không đổi cỡ phần tử.
    addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      removeEventListener('resize', measure);
    };
  }, [el]);

  /** Điểm màn hình → điểm trong khung. */
  const local = useCallback(
    (clientX: number, clientY: number) => {
      const r = el!.getBoundingClientRect();
      const k = r.width > 0 ? el!.offsetWidth / r.width : 1;
      return { x: (clientX - r.left) * k, y: (clientY - r.top) * k, k };
    },
    [el],
  );

  useEffect(() => {
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const p = local(e.clientX, e.clientY);
      const { view, box, shape } = live.current;
      apply(zoomAt(view, e.deltaY < 0 ? WHEEL : 1 / WHEEL, p.x, p.y, box, shape));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [el, local, apply]);

  const touches = useRef(new Map<number, { x: number; y: number }>());
  const press = useRef<{ x: number; y: number; moved: boolean; pin: string | null } | null>(null);
  const down = (e: React.PointerEvent) => {
    if (e.button > 0) return;
    el!.setPointerCapture?.(e.pointerId);
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.current.size === 1) {
      const pin = (e.target as Element).closest<HTMLElement>('[data-pin]')?.dataset.pin ?? null;
      press.current = { x: e.clientX, y: e.clientY, moved: false, pin };
    }
  };
  const move = (e: React.PointerEvent) => {
    const old = touches.current.get(e.pointerId);
    const p = press.current;
    if (!old || !p) return;
    const now = { x: e.clientX, y: e.clientY };
    const { view, box, shape } = live.current;
    if (touches.current.size >= 2) {
      const other = [...touches.current].find(([id]) => id !== e.pointerId)![1];
      const gap = (a: { x: number; y: number }) => Math.hypot(a.x - other.x, a.y - other.y);
      touches.current.set(e.pointerId, now);
      p.moved = true;
      const mid = local((now.x + other.x) / 2, (now.y + other.y) / 2);
      apply(zoomAt(view, gap(now) / (gap(old) || 1), mid.x, mid.y, box, shape));
      return;
    }
    if (!p.moved && isClick(now.x - p.x, now.y - p.y)) return;
    const first = !p.moved;
    p.moved = true;
    const from = first ? { x: p.x, y: p.y } : old;
    touches.current.set(e.pointerId, now);
    if (p.pin && onMove) {
      const at = local(now.x, now.y);
      const pct = toPct(view, fitSize(box, shape), at.x, at.y);
      setDrag({
        id: p.pin,
        x: Math.min(100, Math.max(0, pct.x)),
        y: Math.min(100, Math.max(0, pct.y)),
      });
      return;
    }
    const k = local(0, 0).k;
    apply(panBy(view, (now.x - from.x) * k, (now.y - from.y) * k, box, shape));
  };
  const up = (e: React.PointerEvent) => {
    if (!touches.current.delete(e.pointerId) || touches.current.size) return;
    const p = press.current;
    press.current = null;
    if (drag) {
      onMove?.(drag.id, drag.x, drag.y);
      setDrag(null);
      return;
    }
    if (!p || p.moved || e.type === 'pointercancel') return;
    if (p.pin) return onOpen(p.pin);
    if (!adding || !onPlace) return;
    const at = local(e.clientX, e.clientY);
    const { view, box, shape } = live.current;
    const pct = toPct(view, fitSize(box, shape), at.x, at.y);
    if (pct.x >= 0 && pct.x <= 100 && pct.y >= 0 && pct.y <= 100) onPlace(pct.x, pct.y);
  };

  const size = Math.max(pinSize, MIN_PIN * box.k);
  const zoom = (f: number) => setMoved(zoomAt(view, f, box.w / 2, box.h / 2, box, shape));
  return (
    <>
      <div
        className={adding ? 'pin-stage is-adding' : 'pin-stage'}
        ref={setEl}
        data-testid="pin-stage"
        data-zoom={Math.round(view.s * 100)}
        inert={inert || undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <img
          className="pin-stage__img"
          src={src}
          alt=""
          draggable={false}
          data-testid="pin-image"
          onLoad={(e) => {
            const i = e.currentTarget;
            if (i.naturalHeight) setNatural({ src, ratio: i.naturalWidth / i.naturalHeight });
          }}
          style={{ left: view.x, top: view.y, width: base.w * view.s, height: base.h * view.s }}
        />
        {box.w > 0 &&
          pins.map((p) => {
            const at = toScreen(
              view,
              base,
              drag?.id === p.id ? drag.x : p.x,
              drag?.id === p.id ? drag.y : p.y,
            );
            const c = colors.kinds[p.kind];
            const style = {
              left: at.x,
              top: at.y,
              width: size,
              height: size,
              fontSize: size * 0.46,
              borderWidth: Math.max(1, size * 0.06),
              borderColor: colors.edge,
              background: c.bg,
              color: c.fg,
              '--pin-edge': colors.edge,
              '--pin-ink': colors.ink,
              '--pin-select': colors.select,
            } as CSSProperties;
            return (
              <button
                key={p.id}
                type="button"
                className={`pin pin--${p.kind}${selected === p.id ? ' is-sel' : ''}`}
                data-pin={p.id}
                data-testid="pin"
                data-kind={p.kind}
                data-done={p.done ? '1' : undefined}
                aria-label={`${PIN_NAME[p.kind]} ${p.no}${p.name ? ` ${p.name}` : ''}${p.done ? ', đã xem' : ''}`}
                aria-pressed={selected === undefined ? undefined : selected === p.id}
                style={style}
                // Chuột, chạm đã xử lý ở khung ảnh; đây là Enter / Space.
                onClick={(e) => e.detail === 0 && onOpen(p.id)}
              >
                <span className="pin__mark" aria-hidden="true">
                  {PIN_MARK[p.kind]}
                </span>
                <span className="pin__no" aria-hidden="true">
                  {p.no}
                </span>
                {p.done && (
                  <span
                    className="pin__done"
                    aria-hidden="true"
                    style={{ background: colors.done.bg, color: colors.done.fg }}
                  >
                    ✓
                  </span>
                )}
                {showNames && p.name && <span className="pin__name">{p.name}</span>}
              </button>
            );
          })}
      </div>
      {footer?.({
        percent: Math.round(view.s * 100),
        zoomIn: () => zoom(STEP),
        zoomOut: () => zoom(1 / STEP),
        reset: () => setMoved(null),
      })}
    </>
  );
}
