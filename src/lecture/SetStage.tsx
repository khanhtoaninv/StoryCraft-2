// Ảnh vừa ngang khung kèm icon đứng yên (SPEC §11.7 "Ảnh tương tác"): một thành phần cho khung dạy và màn sửa.
// Khi dạy: kéo, cuộn chuột, chụm hai ngón (tới 600 %), nháy đúp phóng gấp đôi rồi nháy nữa trở về; không ghi vào bài.
// Màn sửa: ảnh chỉ dời được sau khi nháy đúp (tới 250 %, Esc hoặc nháy đúp để xong); kéo được icon.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  CENTERED,
  EDIT_ZOOM,
  imageRect,
  panFraming,
  pinAt,
  pinPoint,
  PLAY_ZOOM,
  zoomFraming,
  type Framing,
} from '../core/imageFraming';
import { KIND_LABEL, KIND_MARK, type SetKind } from '../core/imageSet';
import './pinStage.css';

export interface PinColors {
  kinds: Record<SetKind, { bg: string; fg: string }>;
  /** Viền icon, nền số thứ tự và tên. */
  edge: string;
  ink: string;
  /** Vòng quanh icon đang chọn hoặc đang có tiêu điểm. */
  select: string;
  /** Nền dấu ✓ và chữ của nó. */
  done: { bg: string; fg: string };
}

export interface SetStagePin {
  id: string;
  kind: SetKind;
  /** Số của icon trong các icon cùng loại của ảnh. */
  no: number;
  x: number;
  y: number;
  name: string;
  /** Đã xem, hoặc đã làm xong câu. */
  done?: boolean;
  /** Màn sửa: câu hỏi chưa đủ. */
  bad?: boolean;
}

export const setPinName = (p: Pick<SetStagePin, 'kind' | 'no'>) =>
  p.kind === 'map' ? 'Map' : p.kind === 'quiz' ? `Q${p.no}` : `${KIND_LABEL[p.kind]} ${p.no}`;

/** Dời dưới chừng này (điểm ảnh màn hình) tính là bấm. */
const CLICK_SLOP = 6;
const isClick = (dx: number, dy: number) => Math.hypot(dx, dy) < CLICK_SLOP;
const WHEEL = 1.15;
const DOUBLE_MS = 400;
const DOUBLE_SLOP = 10;
/** Một đợt lăn chuột ở màn sửa ghi thành một lần. */
const WHEEL_DONE = 300;
/** Icon không nhỏ hơn chừng này trên màn thật. */
const MIN_PIN = 44;

type Point = { x: number; y: number };

export function SetStage({
  src,
  ratio,
  saved,
  pins,
  colors,
  showNames,
  pinSize,
  edit,
  cropping,
  adding,
  selected,
  resetKey = '',
  inert,
  onOpen,
  onPlace,
  onBlank,
  onMove,
  onCrop,
  onCropping,
  onMoved,
  onRatio,
  testId = 'pin-stage',
}: {
  src: string;
  /** Tỉ lệ rộng / cao biết trước; ảnh tải xong thì lấy theo ảnh. */
  ratio?: number;
  /** Khung đã lưu. */
  saved?: Framing;
  pins: SetStagePin[];
  colors: PinColors;
  showNames: boolean;
  pinSize: number;
  /** Màn sửa; vắng mặt = đang dạy. */
  edit?: boolean;
  cropping?: boolean;
  adding?: boolean;
  selected?: string | null;
  /** Đổi giá trị thì về khung đã lưu. */
  resetKey?: string;
  inert?: boolean;
  onOpen: (id: string) => void;
  onPlace?: (x: number, y: number) => void;
  /** Màn sửa: bấm chỗ trống. */
  onBlank?: () => void;
  onMove?: (id: string, x: number, y: number) => void;
  onCrop?: (f: Framing) => void;
  onCropping?: (on: boolean) => void;
  /** Khi dạy: khung đang khác khung đã lưu. */
  onMoved?: (moved: boolean) => void;
  onRatio?: (ratio: number) => void;
  testId?: string;
}) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0, k: 1 });
  const [natural, setNatural] = useState<{ src: string; ratio: number } | null>(null);
  const shape = natural?.src === src ? natural.ratio : (ratio ?? 4 / 3);
  /** Khung đang xem khác bản lưu: khi dạy giữ tới lúc đặt lại; màn sửa giữ trong lúc kéo, lăn. */
  const [temp, setTemp] = useState<Framing | null>(null);
  const key = `${src}|${resetKey}|${cropping ? 1 : 0}|${JSON.stringify(saved ?? null)}`;
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    setTemp(null);
  }
  const view = temp ?? saved ?? CENTERED;
  const free = !edit || !!cropping;
  const max = edit ? EDIT_ZOOM : PLAY_ZOOM;
  const rect = imageRect(box, shape, view);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);

  const live = useRef({ view, box, shape, saved });
  useEffect(() => {
    live.current = { view, box, shape, saved };
  });
  const apply = useCallback((next: Framing) => {
    live.current.view = next;
    setTemp(next);
  }, []);

  const moved = !edit && !!temp && JSON.stringify(temp) !== JSON.stringify(saved ?? CENTERED);
  const told = useRef(false);
  useEffect(() => {
    if (told.current === moved) return;
    told.current = moved;
    onMoved?.(moved);
  }, [moved, onMoved]);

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

  const wheelDone = useRef<ReturnType<typeof setTimeout> | null>(null);
  const crop = useRef(onCrop);
  useEffect(() => {
    crop.current = onCrop;
  });
  useEffect(() => () => void (wheelDone.current && clearTimeout(wheelDone.current)), []);
  useEffect(() => {
    if (!el || !free) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const p = local(e.clientX, e.clientY);
      const { view, box, shape } = live.current;
      const z = view.z * (e.deltaY < 0 ? WHEEL : 1 / WHEEL);
      apply(zoomFraming(box, shape, view, z, p.x, p.y, max));
      if (!edit) return;
      if (wheelDone.current) clearTimeout(wheelDone.current);
      wheelDone.current = setTimeout(() => crop.current?.(live.current.view), WHEEL_DONE);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [el, free, max, edit, local, apply]);

  const touches = useRef(new Map<number, Point>());
  const press = useRef<(Point & { moved: boolean; pin: string | null }) | null>(null);
  const tap = useRef<(Point & { t: number }) | null>(null);
  const down = (e: React.PointerEvent) => {
    if (e.button > 0) return;
    el!.setPointerCapture?.(e.pointerId);
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.current.size === 1) {
      const pin = cropping
        ? null
        : ((e.target as Element).closest<HTMLElement>('[data-pin]')?.dataset.pin ?? null);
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
      const gap = (a: Point) => Math.hypot(a.x - other.x, a.y - other.y);
      touches.current.set(e.pointerId, now);
      p.moved = true;
      if (!free) return;
      const mid = local((now.x + other.x) / 2, (now.y + other.y) / 2);
      const z = view.z * (gap(now) / (gap(old) || 1));
      apply(zoomFraming(box, shape, view, z, mid.x, mid.y, max));
      return;
    }
    if (!p.moved && isClick(now.x - p.x, now.y - p.y)) return;
    const from = p.moved ? old : { x: p.x, y: p.y };
    p.moved = true;
    touches.current.set(e.pointerId, now);
    if (p.pin && edit) {
      const at = local(now.x, now.y);
      setDrag({ id: p.pin, ...pinAt(box, at.x, at.y) });
      return;
    }
    if (!free) return;
    const k = local(0, 0).k;
    apply(panFraming(box, shape, view, (now.x - from.x) * k, (now.y - from.y) * k));
  };
  /** Nháy đúp: màn sửa vào / ra chế độ chỉnh khung; khi dạy phóng gấp đôi, nháy nữa về khung đã lưu. */
  const twice = (e: React.PointerEvent) => {
    if (edit) {
      onCropping?.(!cropping);
      return;
    }
    const { view, box, shape, saved } = live.current;
    const home = saved ?? CENTERED;
    if (view.z > home.z + 0.01) {
      setTemp(null);
      return;
    }
    const at = local(e.clientX, e.clientY);
    apply(zoomFraming(box, shape, view, home.z * 2, at.x, at.y, max));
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
    if (!p || e.type === 'pointercancel') return;
    if (p.moved) {
      tap.current = null;
      if (edit && cropping) onCrop?.(live.current.view);
      return;
    }
    if (p.pin) return onOpen(p.pin);
    if (adding && onPlace) {
      const at = local(e.clientX, e.clientY);
      const pct = pinAt(live.current.box, at.x, at.y);
      return onPlace(pct.x, pct.y);
    }
    const now = Date.now();
    const last = tap.current;
    const double =
      !!last &&
      now - last.t < DOUBLE_MS &&
      Math.hypot(e.clientX - last.x, e.clientY - last.y) < DOUBLE_SLOP;
    tap.current = double ? null : { t: now, x: e.clientX, y: e.clientY };
    if (double) twice(e);
    else if (!cropping) onBlank?.();
  };

  const size = Math.max(pinSize, MIN_PIN * box.k);
  const cls = ['pin-stage', 'set-stage'];
  if (adding) cls.push('is-adding');
  if (cropping) cls.push('is-cropping');
  if (edit && !cropping) cls.push('is-still');
  return (
    <div
      className={cls.join(' ')}
      ref={setEl}
      data-testid={testId}
      data-zoom={Math.round(view.z * 100)}
      inert={inert || undefined}
      style={{ '--pin-select': colors.select } as CSSProperties}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {src && (
        <img
          className="pin-stage__img"
          src={src}
          alt=""
          draggable={false}
          data-testid={testId === 'pin-stage' ? 'pin-image' : `${testId}-image`}
          onLoad={(e) => {
            const i = e.currentTarget;
            if (!i.naturalHeight) return;
            const ratio = i.naturalWidth / i.naturalHeight;
            setNatural({ src, ratio });
            onRatio?.(ratio);
          }}
          style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
        />
      )}
      {box.w > 0 &&
        pins.map((p) => {
          const at = pinPoint(
            box,
            drag?.id === p.id ? drag.x : p.x,
            drag?.id === p.id ? drag.y : p.y,
          );
          const c = colors.kinds[p.kind];
          const label = setPinName(p);
          const name = p.kind === 'quiz' ? label : p.name;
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
              data-bad={p.bad ? '1' : undefined}
              data-on={edit && selected === p.id ? '1' : undefined}
              aria-label={`${label}${p.name ? ` ${p.name}` : ''}${p.done ? ', đã xem' : ''}${p.bad ? ', chưa đủ' : ''}`}
              aria-pressed={edit ? selected === p.id : undefined}
              style={style}
              // Chuột, chạm đã xử lý ở khung ảnh; đây là Enter / Space.
              onClick={(e) => e.detail === 0 && onOpen(p.id)}
              onKeyDown={(e) => {
                if (!edit || !onMove || !e.key.startsWith('Arrow')) return;
                e.preventDefault();
                e.stopPropagation();
                const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
                const dy = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
                onMove(p.id, p.x + dx, p.y + dy);
              }}
            >
              <span className="pin__mark" aria-hidden="true">
                {KIND_MARK[p.kind]}
              </span>
              {p.kind !== 'map' && (
                <span className="pin__no" aria-hidden="true">
                  {p.no}
                </span>
              )}
              {p.done && (
                <span
                  className="pin__done"
                  aria-hidden="true"
                  style={{ background: colors.done.bg, color: colors.done.fg }}
                >
                  ✓
                </span>
              )}
              {p.bad && (
                <span className="pin__done pin__bad" aria-hidden="true">
                  !
                </span>
              )}
              {showNames && name && <span className="pin__name">{name}</span>}
            </button>
          );
        })}
    </div>
  );
}
