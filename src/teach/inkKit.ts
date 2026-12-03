// Lớp ghi chú của màn dạy (mốc 13a; SPEC §10.3 "Nét vẽ"): nét, hình khối, chữ, ô che, bảng nhỏ của từng trang.
// Hàm thuần, không đụng DOM: tọa độ theo khung ảo 1920 × 1080 (như bản phác `man-dang-day.html`).
// Dữ liệu này **không vào course**: lưu theo buổi và theo trang ở `inkStore.ts`.

export type Pt = [number, number];

/** Nét vẽ: `p` bút, `h` dạ quang, `s` hình khối (hai điểm đối góc, `k` chữ nhật hoặc tròn). */
export interface Stroke {
  t: 'p' | 'h' | 's';
  k?: 'rect' | 'circle';
  c: string;
  w: number;
  p: Pt[];
  /** Điểm thô khi đang vẽ (để Shift đổi sang đường thẳng); không lưu. */
  raw?: Pt[];
}
export interface TextObj {
  x: number;
  y: number;
  t: string;
  c: string;
  z: number;
}
export interface Cover {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Đã mở (hiện đáp án). */
  o: boolean;
}
export interface MiniStroke {
  c: string;
  w: number;
  a: number;
  /** Tọa độ theo tỉ lệ 0–1 của bảng nhỏ. */
  p: Pt[];
}
export interface MiniBoard {
  on: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  strokes: MiniStroke[];
}
export interface PageInk {
  strokes: Stroke[];
  texts: TextObj[];
  covers: Cover[];
  mini?: MiniBoard;
}

export const W = 1920;
export const H = 1080;
/** Nét tối đa mỗi bước hoàn tác (SPEC §10.3: 60 bước mỗi trang). */
export const HISTORY_MAX = 60;
export const TEXT_SIZES = { S: 36, M: 54, L: 80 } as const;
export type TextSize = keyof typeof TEXT_SIZES;
/** Năm màu bút: đỏ, xanh dương, xanh lá, đen, vàng (phím 1–5). Là dữ liệu vẽ, không phải màu giao diện. */
export const INK_COLORS = ['#dc2626', '#2563eb', '#16a34a', '#18181b', '#eab308'] as const;
export const INK_NAMES = ['đỏ', 'xanh dương', 'xanh lá', 'đen', 'vàng'] as const;
/** Nét mỏng, vừa, đậm. */
export const INK_WIDTHS = [4, 10, 18] as const;

export const emptyInk = (): PageInk => ({ strokes: [], texts: [], covers: [] });

/** Số đối tượng của trang (nét, chữ, ô che, nét ở bảng nhỏ). */
export const inkCount = (k: PageInk | undefined) =>
  k ? k.strokes.length + k.texts.length + k.covers.length + (k.mini?.strokes.length ?? 0) : 0;

/** Thêm điểm giữa các đoạn dài để đo khoảng cách tới nét cho đều. */
export function dense(pts: Pt[]): Pt[] {
  const r: Pt[] = [];
  pts.forEach((q, i) => {
    if (i) {
      const a = pts[i - 1]!;
      const n = Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 20);
      for (let j = 1; j < n; j++)
        r.push([a[0] + ((q[0] - a[0]) * j) / n, a[1] + ((q[1] - a[1]) * j) / n]);
    }
    r.push(q);
  });
  return r;
}

/** Đường viền của hình khối (để chọn, tẩy, đo khung). */
export function outline(s: Stroke): Pt[] {
  const a = s.p[0]!;
  const b = s.p[1] ?? a;
  if (s.k === 'circle') {
    const r: Pt[] = [];
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      r.push([
        (a[0] + b[0]) / 2 + (Math.cos(t) * (b[0] - a[0])) / 2,
        (a[1] + b[1]) / 2 + (Math.sin(t) * (b[1] - a[1])) / 2,
      ]);
    }
    return r;
  }
  return dense([a, [b[0], a[1]], b, [a[0], b[1]], a]);
}

/** Các điểm đo của một nét (hình khối thì theo đường viền). */
export const pointsOf = (s: Stroke): Pt[] => (s.t === 's' ? outline(s) : dense(s.p));
/** Bề dày thật khi vẽ (dạ quang dày gấp 3,2). */
export const widthOf = (s: Stroke) => (s.t === 'h' ? s.w * 3.2 : s.w);

/** Nét nằm trong `thr` quanh điểm `p`. */
export const strokeNear = (s: Stroke, p: Pt, thr: number) =>
  pointsOf(s).some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < thr);

/** Nét trên cùng trúng điểm `p` khi bấm bằng con trỏ; null nếu không trúng nét nào. */
export function pickStroke(list: Stroke[], p: Pt): Stroke | null {
  for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i]!;
    if (strokeNear(s, p, Math.max(18, widthOf(s) / 2 + 12))) return s;
  }
  return null;
}

/** Tẩy: bỏ các nét chạm vòng tẩy quanh `p`. Trả danh sách mới (cùng mảng nếu không đổi). */
export function eraseAt(list: Stroke[], p: Pt, r = 34): Stroke[] {
  const out = list.filter((s) => !strokeNear(s, p, r));
  return out.length === list.length ? list : out;
}

/** Bản sao của một nét (Alt + kéo nhân đôi). */
export const cloneStroke = (s: Stroke): Stroke => {
  const { raw: _raw, ...rest } = s;
  void _raw;
  return { ...rest, p: s.p.map((q) => [q[0], q[1]] as Pt) };
};

/**
 * Đường của nét bút khi giữ Shift: ngang hoặc dọc; thêm Ctrl thì chéo 45°.
 * `o` điểm đầu, `p` điểm hiện tại.
 */
export function snapLine(o: Pt, p: Pt, ctrl: boolean): Pt {
  const dx = p[0] - o[0];
  const dy = p[1] - o[1];
  if (ctrl) {
    const d = (Math.abs(dx) + Math.abs(dy)) / 2;
    return [o[0] + Math.sign(dx) * d, o[1] + Math.sign(dy) * d];
  }
  return Math.abs(dx) >= Math.abs(dy) ? [p[0], o[1]] : [o[0], p[1]];
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Hộp bao của nét (đủ cho khung chọn). */
export function strokeBox(s: Stroke): Box & { pad: number } {
  const pts = s.t === 's' ? outline(s) : s.p;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const q of pts) {
    x0 = Math.min(x0, q[0]);
    y0 = Math.min(y0, q[1]);
    x1 = Math.max(x1, q[0]);
    y1 = Math.max(y1, q[1]);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, pad: (s.t === 'h' ? s.w * 1.6 : s.w / 2) + 12 };
}

/** Kéo giãn một nét quanh điểm neo `(ax, ay)` với hệ số `sx`, `sy` (có chặn giá trị quá nhỏ). */
export function scaleStroke(orig: Pt[], ax: number, ay: number, sx: number, sy: number): Pt[] {
  const fx = (v: number) => (Math.abs(v) < 0.02 ? (v < 0 ? -0.02 : 0.02) : v);
  const kx = fx(sx);
  const ky = fx(sy);
  return orig.map((q) => [ax + (q[0] - ax) * kx, ay + (q[1] - ay) * ky] as Pt);
}

/** Giữ ảnh chụp từng trang để Ctrl+Z / Ctrl+Y (tối đa 60 bước, không lưu). */
export class History {
  private un: string[] = [];
  private re: string[] = [];
  constructor(private last: string) {}
  /** Ghi trạng thái mới nếu khác lần trước. Trả true nếu có đổi. */
  push(now: string): boolean {
    if (now === this.last) return false;
    this.un.push(this.last);
    if (this.un.length > HISTORY_MAX) this.un.shift();
    this.re = [];
    this.last = now;
    return true;
  }
  /** Lùi một bước; trả trạng thái cần áp, hoặc null nếu hết. */
  undo(now: string): string | null {
    this.push(now);
    if (!this.un.length) return null;
    this.re.push(this.last);
    this.last = this.un.pop()!;
    return this.last;
  }
  redo(now: string): string | null {
    this.push(now);
    if (!this.re.length) return null;
    this.un.push(this.last);
    this.last = this.re.pop()!;
    return this.last;
  }
  get depth() {
    return { undo: this.un.length, redo: this.re.length };
  }
}

/** Chuỗi hóa trạng thái một trang cho `History` (không kèm nút DOM). */
export const serInk = (k: PageInk | undefined) =>
  JSON.stringify({
    s: (k?.strokes ?? []).map(({ raw: _r, ...x }) => (void _r, x)),
    t: k?.texts ?? [],
    c: k?.covers ?? [],
    m: k?.mini?.strokes ?? [],
  });

/** Áp lại chuỗi đã chụp vào trang. */
export function applyInk(k: PageInk, str: string) {
  const o = JSON.parse(str) as { s: Stroke[]; t: TextObj[]; c: Cover[]; m: MiniStroke[] };
  k.strokes = o.s;
  k.texts = o.t;
  k.covers = o.c;
  if (k.mini) k.mini.strokes = o.m;
}

/** Phút:giây của đồng hồ hẹn giờ. */
export const fmtTime = (ms: number) =>
  `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;

/** Vùng phóng to: biến đổi (tịnh tiến, hệ số) để vùng `r` (px của khung) phủ đầy khung `fw × fh`. */
export function zoomTo(r: Box, fw: number, fh: number): [number, number, number] {
  const k = Math.min(fw / r.w, fh / r.h);
  return [-r.x * k + (fw - r.w * k) / 2, -r.y * k + (fh - r.h * k) / 2, k];
}
