// Lớp ghi chú đè lên nội dung đang chiếu (mốc 13a; SPEC §10.3; bản phác `man-dang-day.html`).
// Nội dung (`children`) nằm trong một khung phóng to được; trên đó là canvas nét vẽ, chữ, ô che và lớp bắt chuột
// khi đang dùng công cụ vẽ. Phía ngoài khung phóng to: đèn soi, màn đen / trắng, hẹn giờ, bảng nhỏ, hiệu ứng.
// Tọa độ nét theo khung ảo 1920 × 1080, đặt vừa khít (contain) trong vùng chiếu nên không lệch khi mở / đóng ngăn.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as RPointerEvent,
  type ReactNode,
} from 'react';
import {
  H,
  INK_COLORS,
  INK_NAMES,
  TEXT_SIZES,
  W,
  cloneStroke,
  eraseAt,
  pickStroke,
  scaleStroke,
  snapLine,
  strokeBox,
  widthOf,
  zoomTo,
  type Box,
  type Cover,
  type Pt,
  type Stroke,
  type TextObj,
} from './inkKit';
import { TIcon } from './TIcon';
import { TeachMini } from './TeachMini';
import { TeachTimer } from './TeachTimer';
import { useTeach, type TeachModel } from './teachModel';
import { TeachFx } from './TeachFx';

const ids = new WeakMap<object, number>();
let idSeq = 0;
const idOf = (o: object) => {
  let v = ids.get(o);
  if (!v) ids.set(o, (v = ++idSeq));
  return v;
};

/** Khung ảo 16:9 vừa khít trong vùng chiếu. */
function fit(w: number, h: number) {
  const fw = Math.min(w, (h * 16) / 9);
  const fh = (fw * 9) / 16;
  return { x: (w - fw) / 2, y: (h - fh) / 2, w: fw, h: fh };
}

function paint(g: CanvasRenderingContext2D, list: Stroke[]) {
  g.clearRect(0, 0, W, H);
  for (const s of list) {
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = s.c;
    g.globalAlpha = s.t === 'h' ? 0.35 : 1;
    g.lineWidth = widthOf(s);
    g.beginPath();
    if (s.t === 's') {
      const a = s.p[0]!;
      const b = s.p[1] ?? a;
      if (s.k === 'circle')
        g.ellipse(
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          Math.abs(b[0] - a[0]) / 2,
          Math.abs(b[1] - a[1]) / 2,
          0,
          0,
          7,
        );
      else
        g.rect(
          Math.min(a[0], b[0]),
          Math.min(a[1], b[1]),
          Math.abs(b[0] - a[0]),
          Math.abs(b[1] - a[1]),
        );
    } else {
      s.p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      if (s.p.length === 1) g.lineTo(s.p[0]![0] + 0.1, s.p[0]![1]);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
}

interface Rubber {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function TeachLayer({ m, children }: { m: TeachModel; children: ReactNode }) {
  const ver = useTeach(m);
  const stageRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [fr, setFr] = useState({ x: 0, y: 0, w: 1280, h: 720 });
  const [rubber, setRubber] = useState<Rubber | null>(null);
  const cur = useRef<Stroke | 'er' | (Rubber & { r: true }) | null>(null);
  const focusText = useRef<TextObj | null>(null);
  const els = useRef(new Map<TextObj, HTMLElement>());

  // ----- kích thước khung -----
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const set = () => setFr(fit(el.clientWidth, el.clientHeight));
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const key = m.key();
  const ink = m.peek(key);

  const redraw = useCallback(() => {
    const c = cvRef.current;
    const g = c?.getContext('2d');
    if (g) paint(g, m.peek()?.strokes ?? []);
  }, [m]);
  useEffect(redraw, [redraw, key, ver]);

  const pt = (e: { clientX: number; clientY: number }): Pt => {
    const r = cvRef.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };

  // ----- khung chọn -----
  const sel = m.tool === 'cur' ? m.sel : null;
  const selValid = (() => {
    if (!sel || !ink) return false;
    return sel.k === 's'
      ? ink.strokes.includes(sel.o)
      : sel.k === 't'
        ? ink.texts.includes(sel.o)
        : ink.covers.includes(sel.o);
  })();
  let selBox: (Box & { pad: number }) | null = null;
  if (sel && selValid) {
    if (sel.k === 's') selBox = strokeBox(sel.o);
    else if (sel.k === 'c') selBox = { x: sel.o.x, y: sel.o.y, w: sel.o.w, h: sel.o.h, pad: 0 };
    else {
      const el = els.current.get(sel.o);
      const k = W / fr.w;
      selBox = {
        x: sel.o.x,
        y: sel.o.y,
        w: el ? el.offsetWidth * k : 200,
        h: el ? el.offsetHeight * k : 80,
        pad: 4,
      };
    }
  }

  // ----- chọn / kéo / nhân đôi nét ở chế độ con trỏ (bắt ở pha capture để nội dung bên dưới không nhận) -----
  const onStageDown = (e: RPointerEvent) => {
    if (m.tool !== 'cur' || m.board || m.screen) return;
    const t = e.target as HTMLElement;
    if (
      t.closest(
        '.tw-obj,.tw-mini,.tw-chip,.tw-tq,.tw-tbig,.tw-screen,.tw-fx,.tw-hd,.tw-foot,.tw-ear,.tw-ear2,.tw-pop,.tw-dlg',
      )
    )
      return;
    const p = pt(e);
    if (p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) return;
    const list = m.peek()?.strokes ?? [];
    let hit = pickStroke(list, p);
    if (!hit) {
      if (m.sel) {
        m.sel = null;
        m.emit();
      }
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (e.altKey) {
      hit = cloneStroke(hit);
      m.ink().strokes.push(hit);
    }
    m.sel = { k: 's', o: hit };
    m.emit();
    const orig = hit.p.map((q) => [q[0], q[1]] as Pt);
    const sx = e.clientX;
    const sy = e.clientY;
    const r = cvRef.current!.getBoundingClientRect();
    const target = hit;
    let moved = false;
    const mv = (ev: PointerEvent) => {
      moved = true;
      const dx = ((ev.clientX - sx) / r.width) * W;
      const dy = ((ev.clientY - sy) / r.height) * H;
      target.p = orig.map((q) => [q[0] + dx, q[1] + dy] as Pt);
      redraw();
      m.emit();
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      if (moved || e.altKey) m.commit();
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };

  // ----- kéo chữ / ô che -----
  const dragObj = (e: RPointerEvent, kind: 't' | 'c', o: TextObj | Cover, onClick?: () => void) => {
    e.stopPropagation();
    let obj = o;
    if (e.altKey) {
      obj = { ...o };
      if (kind === 't') m.ink().texts.push(obj as TextObj);
      else m.ink().covers.push(obj as Cover);
      onClick = undefined;
    }
    m.sel = kind === 't' ? { k: 't', o: obj as TextObj } : { k: 'c', o: obj as Cover };
    m.emit();
    const r = cvRef.current!.getBoundingClientRect();
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = obj.x;
    const oy = obj.y;
    let moved = false;
    const mv = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
      moved = true;
      obj.x = ox + ((ev.clientX - sx) / r.width) * W;
      obj.y = oy + ((ev.clientY - sy) / r.height) * H;
      m.emit();
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      if (moved || e.altKey) m.commit();
      else onClick?.();
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };

  // ----- đổi cỡ bằng tay nắm góc -----
  const startResize = (e: RPointerEvent, c: 'nw' | 'ne' | 'sw' | 'se') => {
    e.stopPropagation();
    e.preventDefault();
    const s = m.sel;
    if (!s || !selBox) return;
    const o = s.o;
    const b = selBox;
    const r = cvRef.current!.getBoundingClientRect();
    const P = (ev: { clientX: number; clientY: number }): Pt => [
      ((ev.clientX - r.left) / r.width) * W,
      ((ev.clientY - r.top) / r.height) * H,
    ];
    const ax = c.includes('w') ? b.x + b.w : b.x;
    const ay = c.includes('n') ? b.y + b.h : b.y;
    const cx = c.includes('w') ? b.x : b.x + b.w;
    const cy = c.includes('n') ? b.y : b.y + b.h;
    const p0 = P(e);
    const gx = p0[0] - cx;
    const gy = p0[1] - cy;
    const origP = s.k === 's' ? s.o.p.map((q) => [q[0], q[1]] as Pt) : null;
    const orig = {
      x: (o as TextObj | Cover).x,
      y: (o as TextObj | Cover).y,
      w: (o as Cover).w,
      h: (o as Cover).h,
      z: (o as TextObj).z ?? 54,
    };
    const mv = (ev: PointerEvent) => {
      const p = P(ev);
      const tx = p[0] - gx;
      const ty = p[1] - gy;
      if (s.k === 't') {
        const sc = Math.max(
          0.2,
          Math.hypot(tx - ax, ty - ay) / Math.max(1, Math.hypot(cx - ax, cy - ay)),
        );
        s.o.z = Math.max(14, Math.min(400, orig.z * sc));
        s.o.x = ax + (orig.x - ax) * sc;
        s.o.y = ay + (orig.y - ay) * sc;
      } else {
        const sx = Math.abs(cx - ax) < 2 ? 1 : (tx - ax) / (cx - ax);
        const sy = Math.abs(cy - ay) < 2 ? 1 : (ty - ay) / (cy - ay);
        if (s.k === 's') s.o.p = scaleStroke(origP!, ax, ay, sx, sy);
        else {
          const k = (v: number) => (Math.abs(v) < 0.02 ? (v < 0 ? -0.02 : 0.02) : v);
          const nx = ax + (orig.x - ax) * k(sx);
          const nx2 = ax + (orig.x + orig.w - ax) * k(sx);
          const ny = ay + (orig.y - ay) * k(sy);
          const ny2 = ay + (orig.y + orig.h - ay) * k(sy);
          s.o.x = Math.min(nx, nx2);
          s.o.w = Math.abs(nx2 - nx);
          s.o.y = Math.min(ny, ny2);
          s.o.h = Math.abs(ny2 - ny);
        }
      }
      redraw();
      m.emit();
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      m.commit();
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };

  // ----- vẽ bằng lớp bắt chuột -----
  const drawing = ['pen', 'shape', 'hl', 'er', 'text', 'cover', 'zoom', 'spot'].includes(m.tool);
  const hitDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (m.zoom && m.tool === 'zoom') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pt(e);
    const t = m.tool;
    const page = m.ink();
    if (t === 'pen' || t === 'hl') {
      const kk = m.inkKey(t)!;
      const s: Stroke = {
        t: t === 'hl' ? 'h' : 'p',
        c: m.cols[kk],
        w: m.sizes[kk as 'pen' | 'hl'],
        p: [p],
        raw: [p],
      };
      page.strokes.push(s);
      cur.current = s;
      redraw();
    } else if (t === 'shape') {
      const s: Stroke = { t: 's', k: m.shape, c: m.cols.shp, w: m.sizes.shp, p: [p, p] };
      page.strokes.push(s);
      cur.current = s;
      redraw();
    } else if (t === 'er') {
      cur.current = 'er';
      const n = eraseAt(page.strokes, p);
      if (n !== page.strokes) {
        page.strokes = n;
        redraw();
      }
    } else if (t === 'text') {
      const o: TextObj = { x: p[0], y: p[1], t: '', c: m.cols.txt, z: TEXT_SIZES[m.tsize] };
      page.texts.push(o);
      focusText.current = o;
      m.tool = 'cur';
      m.emit();
    } else if (t === 'cover' || t === 'zoom') {
      cur.current = { r: true, x: p[0], y: p[1], w: 0, h: 0 };
      setRubber({ x: p[0], y: p[1], w: 0, h: 0 });
    }
  };
  const hitMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (m.tool === 'spot') {
      const r = stageRef.current!.getBoundingClientRect();
      m.spot.x = (e.clientX - r.left - fr.x) / fr.w;
      m.spot.y = (e.clientY - r.top - fr.y) / fr.h;
      m.emit();
      return;
    }
    const c = cur.current;
    if (!c) return;
    const p = pt(e);
    if (c === 'er') {
      const page = m.ink();
      const n = eraseAt(page.strokes, p);
      if (n !== page.strokes) {
        page.strokes = n;
        redraw();
      }
    } else if ('r' in c) {
      c.w = p[0] - c.x;
      c.h = p[1] - c.y;
      setRubber({
        x: Math.min(c.x, p[0]),
        y: Math.min(c.y, p[1]),
        w: Math.abs(c.w),
        h: Math.abs(c.h),
      });
    } else if (c.t === 's') {
      c.p[1] = p;
      c.k = e.shiftKey ? (m.shape === 'rect' ? 'circle' : 'rect') : m.shape;
      redraw();
    } else {
      c.raw!.push(p);
      if (e.shiftKey) c.p = [c.raw![0]!, snapLine(c.raw![0]!, p, e.ctrlKey)];
      else c.p = c.raw!.slice();
      redraw();
    }
  };
  const hitUp = () => {
    const c = cur.current;
    cur.current = null;
    if (!c) return;
    if (c !== 'er' && 'r' in c) {
      setRubber(null);
      const x = Math.min(c.x, c.x + c.w);
      const y = Math.min(c.y, c.y + c.h);
      const w = Math.abs(c.w);
      const h = Math.abs(c.h);
      if (w > 60 && h > 40) {
        if (m.tool === 'cover') {
          m.ink().covers.push({ x, y, w, h, o: false });
          m.commit();
        } else {
          // Vùng (tọa độ khung ảo) → px của vùng chiếu → biến đổi phóng to của cả khung nội dung.
          const k = fr.w / W;
          const [tx, ty, kk] = zoomTo({ x: x * k, y: y * k, w: w * k, h: h * k }, fr.w, fr.h);
          m.zoom = [fr.x + tx - fr.x * kk, fr.y + ty - fr.y * kk, kk];
          m.tool = 'cur';
          m.emit();
        }
      }
      return;
    }
    if (c === 'er') return m.commit();
    if (c.t === 'p' || c.t === 'h') delete c.raw;
    m.commit();
  };
  const hitWheel = (e: React.WheelEvent) => {
    if (m.tool !== 'spot') return;
    m.spot.r = Math.max(70, Math.min(420, m.spot.r + (e.deltaY < 0 ? 20 : -20)));
    m.emit();
  };

  // ----- bàn phím -----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.isContentEditable ||
          t.tagName === 'INPUT' ||
          t.tagName === 'SELECT' ||
          t.tagName === 'TEXTAREA')
      )
        return;
      const k = e.key;
      if (k === 'Escape') {
        if (m.escape()) e.stopPropagation();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) m.redo();
        else m.undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'y') {
        e.preventDefault();
        m.redo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (
        m.board &&
        (k === 'ArrowRight' || k === 'PageDown' || k === 'ArrowLeft' || k === 'PageUp')
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        m.nav(k === 'ArrowRight' || k === 'PageDown' ? 1 : -1);
        return;
      }
      if (k === 'Tab') {
        e.preventDefault();
        m.toggleOpen();
        return;
      }
      const ik = m.inkKey();
      if (k.length === 1 && '12345'.includes(k) && ik) {
        m.cols[ik] = INK_COLORS[Number(k) - 1]!;
        m.flash(`Màu ${INK_NAMES[Number(k) - 1]}`);
        return;
      }
      if (k === 'Delete') {
        m.setTool('clr');
        return;
      }
      if (k === 'B') {
        m.screen = 'white';
        m.emit();
        return;
      }
      const map: Record<string, Parameters<TeachModel['setTool']>[0]> = {
        v: 'cur',
        p: 'pen',
        r: 'shape',
        h: 'hl',
        e: 'er',
        s: 'spot',
        z: 'zoom',
        t: 'text',
        c: 'cover',
        b: 'blk',
        w: 'brd',
      };
      const tool = map[k.toLowerCase()];
      if (tool) {
        e.preventDefault();
        m.setTool(tool);
      } else if (k.toLowerCase() === 'q') m.toggleDrawer();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [m]);

  // ----- nhãn nhỏ cỡ chữ và màu trên ô chữ đang gõ -----
  const [tq, setTq] = useState<TextObj | null>(null);

  const zoomStyle: CSSProperties = {
    transform: m.zoom ? `translate(${m.zoom[0]}px,${m.zoom[1]}px) scale(${m.zoom[2]})` : 'none',
  };
  const frameStyle: CSSProperties = {
    left: fr.x,
    top: fr.y,
    width: fr.w,
    height: fr.h,
    ['--s' as string]: fr.w / W,
  };
  const page = m.peek();
  const spotBg = `radial-gradient(circle ${m.spot.r}px at ${fr.x + m.spot.x * fr.w}px ${fr.y + m.spot.y * fr.h}px, transparent ${m.spot.r - 2}px, color-mix(in srgb, var(--ui-ink) ${m.spotMode === 'solid' ? 100 : 84}%, transparent) ${m.spot.r + 3}px)`;
  const handles = ['nw', 'ne', 'sw', 'se'] as const;

  return (
    <div
      ref={stageRef}
      className={`tw-stage${m.tool === 'cur' ? ' tw-stage--cur' : ''}`}
      data-testid="teach-stage"
      onPointerDownCapture={onStageDown}
    >
      <div className="tw-zoom" style={zoomStyle}>
        {children}
        {m.board > 0 && <div className="tw-board" data-testid="teach-board" />}
        <div className="tw-frame" style={frameStyle}>
          <canvas ref={cvRef} className="tw-cv" width={W} height={H} data-testid="teach-canvas" />
          <div className="tw-ann">
            {(page?.texts ?? []).map((t) => (
              <TextItem
                key={idOf(t)}
                o={t}
                m={m}
                register={(el) => (el ? els.current.set(t, el) : els.current.delete(t))}
                autoFocus={focusText.current === t}
                onFocus={() => {
                  if (focusText.current === t) focusText.current = null;
                  setTq(t);
                }}
                onBlur={() => setTq(null)}
                onDrag={(e) => dragObj(e, 't', t)}
              />
            ))}
            {(page?.covers ?? []).map((c) => (
              <div
                key={idOf(c)}
                className={`tw-cover tw-obj${c.o ? ' tw-cover--open' : ''}`}
                style={{
                  left: `${(c.x / W) * 100}%`,
                  top: `${(c.y / H) * 100}%`,
                  width: `${(c.w / W) * 100}%`,
                  height: `${(c.h / H) * 100}%`,
                }}
                data-testid="teach-cover"
                onPointerDown={(e) =>
                  dragObj(e, 'c', c, () => {
                    c.o = !c.o;
                    m.commit();
                  })
                }
              >
                {c.o ? '' : 'Bấm để hiện'}
                <button
                  type="button"
                  className="tw-cx"
                  title="Bỏ ô che"
                  aria-label="Bỏ ô che"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    const k = m.ink();
                    k.covers = k.covers.filter((x) => x !== c);
                    m.commit();
                  }}
                >
                  <TIcon name="x" />
                </button>
              </div>
            ))}
            {rubber && (
              <div
                className="tw-rubber"
                style={{
                  left: `${(rubber.x / W) * 100}%`,
                  top: `${(rubber.y / H) * 100}%`,
                  width: `${(rubber.w / W) * 100}%`,
                  height: `${(rubber.h / H) * 100}%`,
                }}
              />
            )}
            {sel && selValid && selBox && (
              <div
                className="tw-selb"
                style={{
                  left: `${((selBox.x - selBox.pad) / W) * 100}%`,
                  top: `${((selBox.y - selBox.pad) / H) * 100}%`,
                  width: `${((selBox.w + 2 * selBox.pad) / W) * 100}%`,
                  height: `${((selBox.h + 2 * selBox.pad) / H) * 100}%`,
                }}
              >
                {handles.map((c) => (
                  <i
                    key={c}
                    className={`tw-hd tw-hd--${c}`}
                    onPointerDown={(e) => startResize(e, c)}
                  />
                ))}
              </div>
            )}
          </div>
          <div
            className={`tw-hit${drawing ? ' tw-hit--on' : ''}`}
            style={{
              cursor: m.tool === 'text' ? 'text' : m.tool === 'spot' ? 'none' : 'crosshair',
            }}
            onPointerDown={hitDown}
            onPointerMove={hitMove}
            onPointerUp={hitUp}
            onWheel={hitWheel}
            data-testid="teach-hit"
          />
        </div>
        {/* Đèn soi phủ cả vùng chiếu; chuột bắt ở lớp .tw-hit nằm trong khung. */}
      </div>
      {m.tool === 'spot' && (
        <div className="tw-spot" style={{ background: spotBg }} data-testid="teach-spot" />
      )}
      {m.tool === 'spot' && (
        <div
          className="tw-spothit"
          onPointerMove={(e) => {
            const r = stageRef.current!.getBoundingClientRect();
            m.spot.x = (e.clientX - r.left - fr.x) / fr.w;
            m.spot.y = (e.clientY - r.top - fr.y) / fr.h;
            m.emit();
          }}
          onWheel={hitWheel}
        />
      )}
      <TeachMini m={m} fr={fr} />
      {m.screen && (
        <button
          type="button"
          className={`tw-screen tw-screen--${m.screen}`}
          data-testid="teach-screen"
          onClick={() => {
            m.screen = null;
            m.emit();
          }}
        >
          Màn {m.screen === 'black' ? 'đen' : 'trắng'} · bấm hoặc nhấn Esc để quay lại
        </button>
      )}
      <div className="tw-chips" style={{ left: fr.x, top: fr.y, width: fr.w, height: fr.h }}>
        {m.zoom && (
          <div className="tw-chip tw-chip--l" data-testid="teach-zoomchip">
            Đang phóng to
            <button
              type="button"
              className="tw-chip__x"
              aria-label="Thu về"
              title="Thu về"
              onClick={() => {
                m.zoom = null;
                m.emit();
              }}
            >
              <TIcon name="x" />
            </button>
          </div>
        )}
        {m.work && (
          <div
            className="tw-chip tw-chip--l"
            style={m.zoom ? { top: 52 } : undefined}
            data-testid="teach-workchip"
          >
            {m.work.title}
            <button
              type="button"
              className="tw-btn tw-btn--sm tw-btn--s"
              onClick={() => {
                m.work = null;
                m.hh();
                m.emit();
              }}
            >
              Quay lại bài
            </button>
          </div>
        )}
        <TeachTimer m={m} />
        {tq && <TextBar m={m} o={tq} el={els.current.get(tq)} fr={fr} />}
        <TeachFx m={m} />
      </div>
      {m.hint && (
        <div className="tw-hint" role="status">
          {m.hint}
        </div>
      )}
    </div>
  );
}

function TextItem({
  o,
  m,
  register,
  autoFocus,
  onFocus,
  onBlur,
  onDrag,
}: {
  o: TextObj;
  m: TeachModel;
  register: (el: HTMLDivElement | null) => void;
  autoFocus: boolean;
  onFocus: () => void;
  onBlur: () => void;
  onDrag: (e: RPointerEvent) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.textContent = o.t;
    register(el);
    return () => register(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (autoFocus) setTimeout(() => ref.current?.focus(), 30);
  }, [autoFocus]);
  return (
    <div
      ref={ref}
      className="tw-tx tw-obj"
      contentEditable
      suppressContentEditableWarning
      data-testid="teach-text"
      style={{
        left: `${(o.x / W) * 100}%`,
        top: `${(o.y / H) * 100}%`,
        color: o.c,
        fontSize: `calc(var(--s) * ${o.z}px)`,
      }}
      onFocus={onFocus}
      onBlur={(e) => {
        onBlur();
        o.t = e.currentTarget.textContent ?? '';
        if (!o.t.trim()) {
          const k = m.ink();
          k.texts = k.texts.filter((x) => x !== o);
        }
        m.commit();
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (m.tool !== 'cur' || document.activeElement === e.currentTarget) return;
        e.preventDefault();
        onDrag(e);
      }}
      onDoubleClick={(e) => {
        if (m.tool !== 'cur') return;
        const el = e.currentTarget;
        el.focus();
        const g = getSelection();
        const r = document.createRange();
        r.selectNodeContents(el);
        r.collapse(false);
        g?.removeAllRanges();
        g?.addRange(r);
      }}
    />
  );
}

/** Thanh nhỏ cỡ chữ S / M / L và màu, hiện ngay trên ô chữ đang gõ (như Quick menu). */
function TextBar({
  m,
  o,
  el,
  fr,
}: {
  m: TeachModel;
  o: TextObj;
  el?: HTMLElement;
  fr: { x: number; y: number; w: number; h: number };
}) {
  const left = Math.max(4, Math.min(fr.w - 250, (o.x / W) * fr.w));
  const top = (o.y / H) * fr.h - 46;
  const style: CSSProperties = {
    left,
    top: top < 4 ? (o.y / H) * fr.h + (el?.offsetHeight ?? 40) + 6 : top,
  };
  return (
    <div
      className="tw-tq"
      style={style}
      onMouseDown={(e) => e.preventDefault()}
      data-testid="teach-tq"
    >
      {(['S', 'M', 'L'] as const).map((z) => (
        <button
          key={z}
          type="button"
          className="tw-sz"
          title={`Cỡ chữ ${z}`}
          aria-label={`Cỡ chữ ${z}`}
          aria-pressed={TEXT_SIZES[z] === o.z}
          onClick={() => {
            o.z = TEXT_SIZES[z];
            m.tsize = z;
            m.emit();
          }}
        >
          {z}
        </button>
      ))}
      <span className="tw-vr" />
      {INK_COLORS.map((c, i) => (
        <button
          key={c}
          type="button"
          className="tw-sw"
          style={{ background: c }}
          aria-label={`Màu ${INK_NAMES[i]}`}
          aria-pressed={o.c === c}
          onClick={() => {
            o.c = c;
            m.cols.txt = c;
            m.emit();
          }}
        />
      ))}
    </div>
  );
}
