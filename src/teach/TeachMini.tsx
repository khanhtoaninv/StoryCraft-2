// Bảng nhỏ trong bài (mốc 13a; bản phác "Bảng trắng › Bảng nhỏ trong bài"): kéo thanh tiêu đề để dời, kéo góc
// dưới phải để đổi cỡ, viết / vẽ / tẩy trực tiếp. Nét lưu theo trang (tọa độ 0–1 của bảng), như nét thường.
import { useEffect, useRef, type PointerEvent as RPointerEvent } from 'react';
import { TIcon } from './TIcon';
import { W, type MiniStroke, type Pt } from './inkKit';
import type { TeachModel } from './teachModel';

export function TeachMini({
  m,
  fr,
}: {
  m: TeachModel;
  fr: { x: number; y: number; w: number; h: number };
}) {
  const mini = m.peek()?.mini;
  const cv = useRef<HTMLCanvasElement>(null);
  const on = !!mini?.on && !m.board && !m.work;
  const d = useRef<{ s?: MiniStroke; er?: boolean } | null>(null);

  const draw = () => {
    const c = cv.current;
    const mm = m.peek()?.mini;
    if (!c || !mm) return;
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (!w) return;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const g = c.getContext('2d')!;
    const u = fr.w / W;
    g.clearRect(0, 0, w, h);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const s of mm.strokes) {
      g.strokeStyle = s.c;
      g.globalAlpha = s.a;
      g.lineWidth = s.w * u;
      g.beginPath();
      s.p.forEach((q, i) => (i ? g.lineTo(q[0] * w, q[1] * h) : g.moveTo(q[0] * w, q[1] * h)));
      if (s.p.length === 1) g.lineTo(s.p[0]![0] * w + 0.1, s.p[0]![1] * h);
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  useEffect(() => {
    draw();
    const el = cv.current;
    if (!el) return;
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  });

  if (!mini || !on) return null;
  const mp = (e: RPointerEvent): Pt => {
    const r = cv.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  const erase = (p: Pt) => {
    const w = cv.current!.clientWidth;
    const h = cv.current!.clientHeight;
    const n = mini.strokes.length;
    mini.strokes = mini.strokes.filter(
      (s) => !s.p.some((q) => Math.hypot((q[0] - p[0]) * w, (q[1] - p[1]) * h) < 16),
    );
    if (mini.strokes.length !== n) draw();
  };
  const down = (e: RPointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = mp(e);
    if (m.tool === 'er') {
      d.current = { er: true };
      return erase(p);
    }
    const hl = m.tool === 'hl';
    const s: MiniStroke = {
      c: m.cols[hl ? 'hl' : 'pen'],
      w: m.sizes[hl ? 'hl' : 'pen'] * (hl ? 3.2 : 1),
      a: hl ? 0.35 : 1,
      p: [p],
    };
    mini.strokes.push(s);
    d.current = { s };
    draw();
  };
  const move = (e: RPointerEvent) => {
    const c = d.current;
    if (!c) return;
    const p = mp(e);
    if (c.er) erase(p);
    else {
      c.s!.p.push(p);
      draw();
    }
  };
  const up = () => {
    if (d.current) m.commit();
    d.current = null;
  };
  // Dời bằng thanh tiêu đề, đổi cỡ bằng góc dưới phải.
  const startMove = (e: RPointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const o = { x: e.clientX, y: e.clientY, ox: mini.x, oy: mini.y };
    const mv = (ev: PointerEvent) => {
      mini.x = Math.max(0, Math.min(1 - mini.w, o.ox + (ev.clientX - o.x) / fr.w));
      mini.y = Math.max(0, Math.min(1 - mini.h, o.oy + (ev.clientY - o.y) / fr.h));
      m.emit();
    };
    const end = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', end);
      m.scheduleSave();
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', end);
  };
  const startSize = (e: RPointerEvent) => {
    e.stopPropagation();
    const o = { x: e.clientX, y: e.clientY, ow: mini.w, oh: mini.h };
    const mv = (ev: PointerEvent) => {
      mini.w = Math.max(0.2, Math.min(1 - mini.x, o.ow + (ev.clientX - o.x) / fr.w));
      mini.h = Math.max(0.2, Math.min(1 - mini.y, o.oh + (ev.clientY - o.y) / fr.h));
      m.emit();
    };
    const end = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', end);
      m.scheduleSave();
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', end);
  };
  return (
    <div className="tw-minilayer" style={{ left: fr.x, top: fr.y, width: fr.w, height: fr.h }}>
      <div
        className="tw-mini"
        data-testid="teach-mini"
        style={{
          left: `${mini.x * 100}%`,
          top: `${mini.y * 100}%`,
          width: `${mini.w * 100}%`,
          height: `${mini.h * 100}%`,
        }}
      >
        <div className="tw-mini__head" onPointerDown={startMove}>
          <span>Bảng nhỏ</span>
          <button
            type="button"
            title="Đóng bảng nhỏ"
            aria-label="Đóng bảng nhỏ"
            onClick={() => {
              mini.on = false;
              m.scheduleSave();
              m.emit();
            }}
          >
            <TIcon name="x" />
          </button>
        </div>
        <canvas ref={cv} onPointerDown={down} onPointerMove={move} onPointerUp={up} />
        <div className="tw-mini__grip" title="Kéo để đổi cỡ" onPointerDown={startSize} />
      </div>
    </div>
  );
}
