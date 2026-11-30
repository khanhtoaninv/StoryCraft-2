// PDF tương tác (SPEC §11.7 "PDF", bản 3.14): kiểu dữ liệu, kiểm, chuẩn hóa, bước, trang đôi, tìm chỗ trống,
// hình học (hít cạnh, chọn nhiều). Toàn hàm thuần, dùng chung trình duyệt và máy chủ. Tọa độ là tỷ lệ 0–1
// theo bề rộng và bề cao của trang.
import { checkScript, MAX_INTERACTIVE_BYTES, type Checked } from './audioKit';
import type { AudioScript } from './types';
import type { FileRef } from './readingKit';

export type RegionKind = 'fill' | 'ring' | 'cover' | 'link' | 'paint';
export type MediaKind = 'audio' | 'video' | 'image';
export type SizeKey = 'S' | 'M' | 'L';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface PdfView extends Rect {
  id: string;
  lock?: boolean;
  hide?: boolean;
}
export interface PdfRegion extends Rect {
  id: string;
  kind: RegionKind;
  /** Cùng số = cùng bước; chuẩn hóa liền từ 1 mỗi lần đọc. */
  step: number;
  /** `fill`: đáp án. */
  text?: string;
  /** `ring`: kiểu đánh dấu; bỏ trống = khoanh. */
  shape?: 'tick' | 'under';
  /** `ring`, `link`: đáp án sai khi là `false` (mặc định đúng). */
  ok?: boolean;
  /** `link`: chiều đường chéo; `fl`: kéo từ phải sang trái. */
  d?: 'dn' | 'up';
  fl?: boolean;
  /** `paint`: màu tô. */
  color?: string;
  /** `paint`: hình tô; bỏ trống = hình chữ nhật. `free`: đa giác kín nối từ `pts`. */
  form?: 'ellipse' | 'free';
  /** `paint` + `free`: các điểm nối liền (x, y xen kẽ), tỉ lệ 0–1 trong khung `x, y, w, h` của ô; tự khép kín. */
  pts?: number[];
  /** `cover`: tên vùng; `ring`, `link`: nhãn. */
  label?: string;
  lock?: boolean;
  hide?: boolean;
}
export interface PdfMedia extends Rect {
  id: string;
  kind: MediaKind;
  file?: FileRef | null;
  script?: AudioScript | null;
  lock?: boolean;
  hide?: boolean;
}
export interface PdfPage {
  /** Trang trong tệp PDF, đếm từ 1. */
  n: number;
  skip?: boolean;
  views: PdfView[];
  regions: PdfRegion[];
  media: PdfMedia[];
}
export interface PdfData {
  v: 1;
  pages: PdfPage[];
}

export const REGION_KINDS: readonly RegionKind[] = ['fill', 'ring', 'cover', 'link', 'paint'];
export const MEDIA_KINDS: readonly MediaKind[] = ['audio', 'video', 'image'];
export const PAINT_COLORS = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#a855f7',
] as const;
/** Chiều cao ô S / M / L theo tỷ lệ chiều cao trang (18 / 26 / 38 trên trang cao 848). */
export const SIZE_H: Record<SizeKey, number> = { S: 18 / 848, M: 26 / 848, L: 38 / 848 };
export const MAX_PAINT_PTS = 400;
export const MAX_PAGES = 600;
export const MAX_ITEMS_PER_PAGE = 600;
/** Đệm hít cạnh, tính theo bề rộng trang (7 px trên trang rộng 600). */
export const SNAP = 7 / 600;
const HASH = /^[0-9a-f]{64}$/;
const ID = /^[\w-]{1,40}$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;

export const emptyPdf = (pageCount = 0): PdfData => ({
  v: 1,
  pages: Array.from({ length: pageCount }, (_, i) => ({
    n: i + 1,
    views: [],
    regions: [],
    media: [],
  })),
});

let seq = 0;
export const newId = (p: string) =>
  `${p}_${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const bad = (error: string): { ok: false; error: string } => ({ ok: false, error });
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const r5 = (n: number) => Math.round(n * 1e5) / 1e5;
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

/** Đưa khung về trong trang (0–1), cạnh tối thiểu 0,003. */
export function clampRect(r: Rect): Rect {
  const w = Math.min(1, Math.max(0.003, r.w));
  const h = Math.min(1, Math.max(0.003, r.h));
  return {
    x: r5(Math.min(1 - w, Math.max(0, r.x))),
    y: r5(Math.min(1 - h, Math.max(0, r.y))),
    w: r5(w),
    h: r5(h),
  };
}

function readRect(v: Record<string, unknown>): Rect | null {
  const k = ['x', 'y', 'w', 'h'].map((n) => v[n]);
  if (k.some((n) => typeof n !== 'number' || !Number.isFinite(n))) return null;
  const [x, y, w, h] = k as number[];
  if (w <= 0 || h <= 0) return null;
  return clampRect({ x: clamp01(x), y: clamp01(y), w, h });
}

function checkFile(v: unknown): FileRef | null {
  if (!isObj(v)) return null;
  if (typeof v.hash !== 'string' || !HASH.test(v.hash)) return null;
  const size = typeof v.size === 'number' && v.size >= 0 ? v.size : 0;
  return { hash: v.hash, size, name: text(v.name, 200), mime: text(v.mime, 100) };
}

/** Bước liền từ 1, giữ thứ tự cũ (cùng bước vẫn cùng bước). Trả bản mới. */
export function normSteps(regions: PdfRegion[]): PdfRegion[] {
  const order = [...new Set(regions.map((r) => r.step))].sort((a, b) => a - b);
  const to = new Map(order.map((s, i) => [s, i + 1]));
  return regions.map((r) => ({ ...r, step: to.get(r.step) ?? 1 }));
}

export function checkPdf(input: unknown): Checked<PdfData> {
  if (!isObj(input) || input.v !== 1 || !Array.isArray(input.pages))
    return bad('Dữ liệu PDF không đúng dạng.');
  if (input.pages.length > MAX_PAGES) return bad(`PDF quá ${MAX_PAGES} trang.`);
  const pages: PdfPage[] = [];
  for (const p of input.pages) {
    if (!isObj(p) || !Number.isInteger(p.n) || (p.n as number) < 1 || (p.n as number) > 100000)
      return bad('Trang không đúng dạng.');
    const page: PdfPage = { n: p.n as number, views: [], regions: [], media: [] };
    if (p.skip === true) page.skip = true;
    const views = Array.isArray(p.views) ? p.views : [];
    const regions = Array.isArray(p.regions) ? p.regions : [];
    const media = Array.isArray(p.media) ? p.media : [];
    if (views.length + regions.length + media.length > MAX_ITEMS_PER_PAGE)
      return bad(`Một trang tối đa ${MAX_ITEMS_PER_PAGE} mục.`);
    for (const v of views) {
      if (!isObj(v) || typeof v.id !== 'string' || !ID.test(v.id))
        return bad('Vùng nhìn không đúng dạng.');
      const r = readRect(v);
      if (!r) return bad('Vùng nhìn không đúng dạng.');
      page.views.push({
        id: v.id,
        ...r,
        ...(v.lock === true ? { lock: true } : {}),
        ...(v.hide === true ? { hide: true } : {}),
      });
    }
    for (const g of regions) {
      if (!isObj(g) || typeof g.id !== 'string' || !ID.test(g.id))
        return bad('Ô đáp án không đúng dạng.');
      if (!REGION_KINDS.includes(g.kind as RegionKind)) return bad('Loại ô đáp án không có.');
      const r = readRect(g);
      if (!r) return bad('Ô đáp án không đúng dạng.');
      const step =
        Number.isInteger(g.step) && (g.step as number) >= 1
          ? Math.min(g.step as number, 100000)
          : 1;
      const out: PdfRegion = { id: g.id, kind: g.kind as RegionKind, ...r, step };
      if (out.kind === 'fill') out.text = text(g.text, 500);
      if (out.kind === 'ring') {
        if (g.shape === 'tick' || g.shape === 'under') out.shape = g.shape;
      }
      if ((out.kind === 'ring' || out.kind === 'link') && g.ok === false) out.ok = false;
      if (out.kind === 'link') {
        out.d = g.d === 'up' ? 'up' : 'dn';
        if (g.fl === true) out.fl = true;
      }
      if (out.kind === 'paint') {
        out.color = typeof g.color === 'string' && COLOR.test(g.color) ? g.color : PAINT_COLORS[0];
        if (g.form === 'ellipse') out.form = 'ellipse';
        if (g.form === 'free' && Array.isArray(g.pts)) {
          const p = g.pts.slice(0, MAX_PAINT_PTS * 2);
          if (p.length >= 6 && p.every((n) => typeof n === 'number' && Number.isFinite(n))) {
            out.form = 'free';
            out.pts = p
              .slice(0, p.length - (p.length % 2))
              .map((n) => Math.round(clamp01(n as number) * 1e3) / 1e3);
          }
        }
      }
      const label = text(g.label, 80).trim();
      if (label && (out.kind === 'cover' || out.kind === 'ring' || out.kind === 'link'))
        out.label = label;
      if (g.lock === true) out.lock = true;
      if (g.hide === true) out.hide = true;
      page.regions.push(out);
    }
    page.regions = normSteps(page.regions);
    for (const m of media) {
      if (!isObj(m) || typeof m.id !== 'string' || !ID.test(m.id))
        return bad('Media không đúng dạng.');
      if (!MEDIA_KINDS.includes(m.kind as MediaKind)) return bad('Loại media không có.');
      const r = readRect(m);
      if (!r) return bad('Media không đúng dạng.');
      const out: PdfMedia = { id: m.id, kind: m.kind as MediaKind, ...r };
      if (m.file !== undefined && m.file !== null) {
        const f = checkFile(m.file);
        if (!f) return bad('Tệp media không đúng dạng.');
        out.file = f;
      }
      if (out.kind !== 'image' && m.script) {
        const s = checkScript(m.script);
        if (!s.ok) return s;
        if (s.value) out.script = s.value;
      }
      if (m.lock === true) out.lock = true;
      if (m.hide === true) out.hide = true;
      page.media.push(out);
    }
    pages.push(page);
  }
  const out: PdfData = { v: 1, pages };
  if (new TextEncoder().encode(JSON.stringify(out)).length > MAX_INTERACTIVE_BYTES)
    return bad('Phần tương tác quá lớn.');
  return { ok: true, value: out };
}

/** Đọc cột `interactive` đã lưu; lỗi hoặc rỗng thì trả dữ liệu trống. */
export function readPdf(raw: string | null | undefined): PdfData {
  if (!raw) return emptyPdf();
  try {
    const r = checkPdf(JSON.parse(raw));
    return r.ok ? r.value : emptyPdf();
  } catch {
    return emptyPdf();
  }
}

/** Mọi tệp media đang dùng (để máy chủ đăng ký vào kho của mục). */
export function pdfFiles(d: PdfData): (FileRef & { kind: MediaKind })[] {
  const out: (FileRef & { kind: MediaKind })[] = [];
  for (const p of d.pages)
    for (const m of p.media) if (m.file) out.push({ ...m.file, kind: m.kind });
  return out;
}

/** Dữ liệu đủ trang cho tệp `count` trang: thêm trang thiếu, giữ nguyên trang đã có và thứ tự. */
export function ensurePages(d: PdfData, count: number): PdfData {
  const have = new Set(d.pages.map((p) => p.n));
  const pages = d.pages.filter((p) => p.n <= count);
  for (let n = 1; n <= count; n++)
    if (!have.has(n)) pages.push({ n, views: [], regions: [], media: [] });
  return { v: 1, pages };
}

/* ---------------------------------------------------------------- bước, sự kiện */

/** Các bước của trang: mỗi phần tử là các ô cùng bước, theo số bước tăng dần. */
export function stepsOf(page: PdfPage): PdfRegion[][] {
  const by = new Map<number, PdfRegion[]>();
  for (const r of page.regions) by.set(r.step, [...(by.get(r.step) ?? []), r]);
  return [...by.keys()].sort((a, b) => a - b).map((k) => by.get(k)!);
}
export const stepCount = (page: PdfPage) => stepsOf(page).length;

/** Số ô Điền chưa có đáp án. */
export const emptyFills = (page: PdfPage) =>
  page.regions.filter((r) => r.kind === 'fill' && !(r.text ?? '').trim());

/** Sắp lại bước theo vị trí: trên xuống, trái sang (ô cùng hàng trong nửa chiều cao ô). */
export function reorderByPosition(regions: PdfRegion[]): PdfRegion[] {
  const sorted = [...regions].sort((a, b) => {
    const row = Math.abs(a.y + a.h / 2 - (b.y + b.h / 2));
    const tol = Math.min(a.h, b.h) / 2;
    return row <= tol ? a.x - b.x : a.y - b.y;
  });
  return sorted.map((r, i) => ({ ...r, step: i + 1 }));
}

/** Gộp ô vào cùng một bước (bước nhỏ nhất trong nhóm); trả bản đã chuẩn hóa. */
export function mergeSteps(regions: PdfRegion[], ids: string[]): PdfRegion[] {
  const pick = regions.filter((r) => ids.includes(r.id));
  if (pick.length < 2) return regions;
  const to = Math.min(...pick.map((r) => r.step));
  return normSteps(regions.map((r) => (ids.includes(r.id) ? { ...r, step: to } : r)));
}

/** Tách từng ô thành bước riêng (đặt nối sau bước lớn nhất của nhóm, theo thứ tự cũ); chuẩn hóa. */
export function splitSteps(regions: PdfRegion[], ids: string[]): PdfRegion[] {
  const picks = regions.filter((r) => ids.includes(r.id));
  if (picks.length < 2) return regions;
  const base = Math.min(...picks.map((r) => r.step));
  const inOrder = [...picks].sort((a, b) => a.step - b.step);
  const shift = inOrder.length - 1;
  return normSteps(
    regions.map((r) => {
      const at = inOrder.findIndex((q) => q.id === r.id);
      if (at >= 0) return { ...r, step: base + at };
      return r.step > base ? { ...r, step: r.step + shift } : r;
    }),
  );
}

/** Đổi chỗ bước `step` với bước kề (`dir` -1 lên, +1 xuống). */
export function moveStep(regions: PdfRegion[], step: number, dir: -1 | 1): PdfRegion[] {
  const all = [...new Set(regions.map((r) => r.step))].sort((a, b) => a - b);
  const i = all.indexOf(step);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) return regions;
  const a = all[i]!;
  const b = all[j]!;
  return regions.map((r) =>
    r.step === a ? { ...r, step: b } : r.step === b ? { ...r, step: a } : r,
  );
}

/** Gán đáp án theo thứ tự bước cho các ô Điền (mỗi dòng một đáp án); dòng thừa bỏ, ô thừa giữ nguyên. */
export function pasteAnswers(regions: PdfRegion[], lines: string[]): PdfRegion[] {
  const fills = regions
    .filter((r) => r.kind === 'fill')
    .sort((a, b) => a.step - b.step || a.y - b.y || a.x - b.x);
  const to = new Map<string, string>();
  const clean = lines.map((l) => l.trim()).filter(Boolean);
  fills.forEach((r, i) => {
    if (i < clean.length) to.set(r.id, clean[i]!);
  });
  return regions.map((r) => (to.has(r.id) ? { ...r, text: to.get(r.id) } : r));
}

export interface PlayEvent {
  /** Chỉ số trang trong `pages`. */
  pi: number;
  /** Bước (1…); 0 = mở trang, chưa hiện bước nào. */
  step: number;
}

/** Chuỗi sự kiện khi dạy: mỗi trang không bỏ qua có một sự kiện mở trang (`step` 0) rồi mỗi bước một sự kiện. */
export function playEvents(d: PdfData): PlayEvent[] {
  const out: PlayEvent[] = [];
  d.pages.forEach((p, pi) => {
    if (p.skip) return;
    out.push({ pi, step: 0 });
    for (let s = 1; s <= stepCount(p); s++) out.push({ pi, step: s });
  });
  return out;
}

/** Số bước và vị trí tính không gồm trang bỏ qua (để hiện "Bước x / y"). */
export function stepTotals(d: PdfData): { total: number } {
  return { total: d.pages.reduce((n, p) => n + (p.skip ? 0 : stepCount(p)), 0) };
}

/* ---------------------------------------------------------------- trang đôi */

/** Chỉ số các trang có dạy, theo thứ tự. */
export const activePages = (d: PdfData): number[] =>
  d.pages.map((p, i) => (p.skip ? -1 : i)).filter((i) => i >= 0);

/** Cặp trang chứa `pi` khi xem Trang đôi: 1-2, 3-4…; trang lẻ cuối đứng bên trái. Trang bỏ qua: chỉ chính nó. */
export function spreadOf(d: PdfData, pi: number): number[] {
  const act = activePages(d);
  const at = act.indexOf(pi);
  if (at < 0) return [pi];
  const first = at - (at % 2);
  return act.slice(first, first + 2);
}

/* ---------------------------------------------------------------- hình học */

export const rectCenter = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
export const contains = (r: Rect, x: number, y: number) =>
  x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
export const intersects = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export const boundsOf = (rs: Rect[]): Rect | null => {
  if (!rs.length) return null;
  const x0 = Math.min(...rs.map((r) => r.x));
  const y0 = Math.min(...rs.map((r) => r.y));
  const x1 = Math.max(...rs.map((r) => r.x + r.w));
  const y1 = Math.max(...rs.map((r) => r.y + r.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
};

/** Đổi chiều cao ô (giữ tâm) sang cỡ S / M / L. */
export function resizeTo(r: Rect, size: SizeKey): Rect {
  const h = SIZE_H[size];
  const c = rectCenter(r);
  return clampRect({ ...r, y: c.y - h / 2, h });
}

/** Cỡ gần nhất của một chiều cao ô. */
export function sizeOf(h: number): SizeKey {
  return (['S', 'M', 'L'] as SizeKey[]).reduce((best, k) =>
    Math.abs(SIZE_H[k] - h) < Math.abs(SIZE_H[best] - h) ? k : best,
  );
}

/** Cỡ chữ ô Điền theo chiều cao ô (đơn vị: tỷ lệ chiều cao trang): chữ ≈ 0,56 chiều cao một dòng, ô nhiều dòng co lại. */
export function fillFontH(r: Rect, lines = 1): number {
  const per = r.h / Math.max(1, lines);
  return Math.max(per * 0.56, 11 / 848);
}

/** Lề trong của trang (tỷ lệ bề rộng trang): mép trang và đường lề đều là đích hít. */
export const PAGE_PAD = 0.03;

/** Các đường đích hít: mép trang, đường lề trong, cạnh các khung khác. */
function snapLines(others: Rect[], ratio: number): { xs: number[]; ys: number[] } {
  const py = PAGE_PAD * ratio;
  return {
    xs: [0, PAGE_PAD, 1 - PAGE_PAD, 1, ...others.flatMap((o) => [o.x, o.x + o.w])],
    ys: [0, py, 1 - py, 1, ...others.flatMap((o) => [o.y, o.y + o.h])],
  };
}

/** Hít cạnh phải và cạnh dưới của khung (khi kéo góc đổi cỡ); trả cỡ mới và các đường gióng. */
export function snapCorner(
  r: Rect,
  others: Rect[],
  ratio = 600 / 848,
): { w: number; h: number; gx: number[]; gy: number[] } {
  const { xs, ys } = snapLines(others, ratio);
  const pick = (e: number, ts: number[], tol: number) => {
    let best = tol;
    let hit: number | null = null;
    for (const t of ts) {
      const d = Math.abs(e - t);
      if (d < best) {
        best = d;
        hit = t;
      }
    }
    return hit;
  };
  const tx = pick(r.x + r.w, xs, SNAP);
  const ty = pick(r.y + r.h, ys, SNAP * ratio);
  return {
    w: tx === null ? r.w : r5(tx - r.x),
    h: ty === null ? r.h : r5(ty - r.y),
    gx: tx === null ? [] : [tx],
    gy: ty === null ? [] : [ty],
  };
}

/** Hít một khung vào cạnh các khung khác trong `SNAP`; trả khung đã hít và các đường gióng (x, y). */
export function snapRect(
  r: Rect,
  others: Rect[],
  ratio = 600 / 848,
): { rect: Rect; gx: number[]; gy: number[] } {
  const gx: number[] = [];
  const gy: number[] = [];
  let { x, y } = r;
  const sx = SNAP;
  const sy = SNAP * ratio;
  const { xs, ys } = snapLines(others, ratio);
  let bx = sx;
  for (const e of [r.x, r.x + r.w]) {
    for (const t of xs) {
      const d = Math.abs(e - t);
      if (d < bx) {
        bx = d;
        x = r.x + (t - e);
        gx.length = 0;
        gx.push(t);
      }
    }
  }
  let by = sy;
  for (const e of [r.y, r.y + r.h]) {
    for (const t of ys) {
      const d = Math.abs(e - t);
      if (d < by) {
        by = d;
        y = r.y + (t - e);
        gy.length = 0;
        gy.push(t);
      }
    }
  }
  return { rect: { ...r, x: r5(x), y: r5(y) }, gx, gy };
}

/** Mục có tâm hoặc chạm khung kéo `box` (chọn nhiều); bỏ qua mục khóa. */
export function pickIn<T extends Rect & { lock?: boolean }>(items: T[], box: Rect): T[] {
  return items.filter((i) => !i.lock && intersects(i, box));
}

/** Chia các khối bài (khung chữ) thành vùng nhìn: mỗi khối chưa nằm trong vùng nhìn nào thì thêm một vùng. */
export function autoViews(page: PdfPage, blocks: Rect[]): PdfView[] {
  const out: PdfView[] = [];
  for (const b of blocks) {
    const c = rectCenter(b);
    if (page.views.some((v) => contains(v, c.x, c.y))) continue;
    const r = clampRect({ x: 0.02, y: b.y - 0.01, w: 0.96, h: b.h + 0.02 });
    out.push({ id: newId('v'), ...r });
  }
  return out;
}

/* ---------------------------------------------------------------- tìm chỗ trống */

/** Một mẩu chữ của trang: đơn vị tùy ý (cùng hệ với `pageW`, `pageH`), gốc ở góc trên trái. */
export interface TextBit {
  str: string;
  x: number;
  y: number;
  w: number;
  /** Cỡ chữ (chiều cao). */
  h: number;
}
export interface Blank extends Rect {
  /** Chữ của dòng chứa chỗ trống (để người dùng thấy nguồn). */
  line: string;
}

const BLANK = /_{3,}|\.{4,}/g;
const HEADER = /DAILY\s+WORKSHEET/i;
const FORM_LINE = /^\s*(Name|Date|Parent|Score)\b/i;
const SCORE = /Score\s*_+\s*\/\s*\d+/i;

/**
 * Tìm chỗ trống từ chữ thật của trang (quy tắc SPEC §11.7 "PDF"): nhận chuỗi từ 3 gạch dưới và `....`;
 * loại dòng Name / Date / Parent / Score ở trang có tiêu đề "DAILY WORKSHEET", "Score ___ / N" và chữ gạch dưới
 * trong bài đọc. Kết quả theo thứ tự trên xuống, trái sang.
 */
export function findBlanks(bits: TextBit[], pageW: number, pageH: number): Blank[] {
  if (!bits.length || pageW <= 0 || pageH <= 0) return [];
  const headed = bits.some((b) => HEADER.test(b.str));
  // Dòng = các mẩu cùng đường cơ sở (lệch dưới nửa cỡ chữ).
  const lines: { y: number; h: number; bits: TextBit[] }[] = [];
  for (const b of [...bits].sort((p, q) => p.y - q.y || p.x - q.x)) {
    const ln = lines.find((l) => Math.abs(l.y - b.y) < Math.max(b.h, l.h) * 0.5);
    if (ln) ln.bits.push(b);
    else lines.push({ y: b.y, h: b.h, bits: [b] });
  }
  const found: (Blank & { fh: number; cy: number })[] = [];
  for (const ln of lines) {
    ln.bits.sort((p, q) => p.x - q.x);
    const lineText = ln.bits.map((b) => b.str).join(' ');
    if (SCORE.test(lineText)) continue;
    if (headed && FORM_LINE.test(lineText)) continue;
    for (const b of ln.bits) {
      // Chữ gạch dưới trong bài đọc vỡ thành `_h_o_us_e`: chữ cái xen gạch dưới.
      if (/_[A-Za-z]|[A-Za-z]_/.test(b.str)) continue;
      const len = Math.max(1, b.str.length);
      for (const m of b.str.matchAll(BLANK)) {
        const x0 = b.x + (b.w * m.index) / len;
        const w = (b.w * m[0].length) / len;
        const fh = b.h;
        const h = fh * 1.85;
        const cy = b.y + fh * 0.45;
        found.push({
          x: x0 / pageW,
          y: (cy - h / 2) / pageH,
          w: w / pageW,
          h: h / pageH,
          line: lineText.slice(0, 80),
          fh,
          cy,
        });
      }
    }
  }
  // Gộp các đoạn liền nhau trên cùng dòng (hai mẩu gạch dưới sát nhau là một chỗ trống).
  found.sort((a, b) => a.cy - b.cy || a.x - b.x);
  const merged: typeof found = [];
  for (const f of found) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      Math.abs(prev.cy - f.cy) < f.fh * 0.3 &&
      f.x - (prev.x + prev.w) < (f.fh / pageW) * 0.5
    ) {
      prev.w = f.x + f.w - prev.x;
    } else merged.push({ ...f });
  }
  // Co chiều cao khi ô trên / dưới (cùng cột) sát hơn.
  for (const f of merged) {
    for (const g of merged) {
      if (g === f || g.x + g.w <= f.x || g.x >= f.x + f.w) continue;
      const gap = g.y > f.y ? g.y - f.y : f.y - g.y;
      const need = (g.y > f.y ? f.h : g.h) + 0.0005;
      if (gap > 0 && gap < need && gap > 0.008) {
        if (g.y > f.y) f.h = Math.min(f.h, gap - 0.001);
      }
    }
  }
  const out: Blank[] = merged.map((f) => {
    const r = clampRect(f);
    return { ...r, line: f.line };
  });
  out.sort((a, b) => a.y - b.y || a.x - b.x);
  return out;
}

/** Ô đã có ở gần một chỗ trống (để "Tìm chỗ trống" không tạo trùng): chồng nhau quá nửa diện tích chỗ trống. */
export function overlapsExisting(b: Rect, rs: Rect[]): boolean {
  return rs.some((r) => {
    const w = Math.min(b.x + b.w, r.x + r.w) - Math.max(b.x, r.x);
    const h = Math.min(b.y + b.h, r.y + r.h) - Math.max(b.y, r.y);
    return w > 0 && h > 0 && (w * h) / (b.w * b.h) > 0.5;
  });
}

/* ---------------------------------------------------------------- khối chữ, từ */

/** Các khối chữ (đoạn) của trang, theo tỷ lệ: dòng liền nhau, cách nhau dưới một dòng thì cùng một khối. */
export function textBlocks(bits: TextBit[], pageW: number, pageH: number): Rect[] {
  if (!bits.length || pageW <= 0 || pageH <= 0) return [];
  const lines: { y0: number; y1: number; x0: number; x1: number; h: number }[] = [];
  for (const b of [...bits].sort((p, q) => p.y - q.y || p.x - q.x)) {
    const ln = lines.find((l) => Math.abs(l.y0 - b.y) < Math.max(b.h, l.h) * 0.5);
    if (ln) {
      ln.x0 = Math.min(ln.x0, b.x);
      ln.x1 = Math.max(ln.x1, b.x + b.w);
      ln.y1 = Math.max(ln.y1, b.y + b.h);
    } else lines.push({ y0: b.y, y1: b.y + b.h, x0: b.x, x1: b.x + b.w, h: b.h });
  }
  lines.sort((a, b) => a.y0 - b.y0);
  const blocks: typeof lines = [];
  for (const l of lines) {
    const cur = blocks[blocks.length - 1];
    if (cur && l.y0 - cur.y1 < Math.max(l.h, cur.h) * 0.9 && l.x0 < cur.x1 && l.x1 > cur.x0) {
      cur.y1 = l.y1;
      cur.x0 = Math.min(cur.x0, l.x0);
      cur.x1 = Math.max(cur.x1, l.x1);
      cur.h = Math.max(cur.h, l.h);
    } else blocks.push({ ...l });
  }
  return blocks.map((b) =>
    clampRect({
      x: b.x0 / pageW,
      y: b.y0 / pageH,
      w: (b.x1 - b.x0) / pageW,
      h: (b.y1 - b.y0) / pageH,
    }),
  );
}

/** Từ nằm dưới điểm (x, y) theo tỷ lệ trang; ước vị trí từ theo số ký tự. Không có thì null. */
export function wordAt(
  bits: TextBit[],
  x: number,
  y: number,
  pageW: number,
  pageH: number,
): Rect | null {
  for (const b of bits) {
    const r = { x: b.x / pageW, y: b.y / pageH, w: b.w / pageW, h: (b.h * 1.15) / pageH };
    if (!contains(r, x, y)) continue;
    const len = Math.max(1, b.str.length);
    for (const m of b.str.matchAll(/\S+/g)) {
      const x0 = b.x + (b.w * m.index) / len;
      const w = (b.w * m[0].length) / len;
      const wr = { x: x0 / pageW, y: r.y, w: w / pageW, h: r.h };
      if (contains(wr, x, y)) return clampRect(wr);
    }
  }
  return null;
}

/** Dòng chữ (khung cả dòng) dưới điểm (x, y). */
export function lineAt(
  bits: TextBit[],
  x: number,
  y: number,
  pageW: number,
  pageH: number,
): Rect | null {
  const hit = bits.find((b) =>
    contains({ x: b.x / pageW, y: b.y / pageH, w: b.w / pageW, h: (b.h * 1.15) / pageH }, x, y),
  );
  if (!hit) return null;
  const same = bits.filter((b) => Math.abs(b.y - hit.y) < hit.h * 0.5);
  const x0 = Math.min(...same.map((b) => b.x));
  const x1 = Math.max(...same.map((b) => b.x + b.w));
  return clampRect({
    x: x0 / pageW,
    y: hit.y / pageH,
    w: (x1 - x0) / pageW,
    h: (hit.h * 1.15) / pageH,
  });
}

/** Kéo bước `from` tới vị trí của bước `to` (theo số bước đang dùng): các bước khác xếp lại, số bước giữ nguyên tập giá trị. */
export function moveStepTo(regions: PdfRegion[], from: number, to: number): PdfRegion[] {
  const all = [...new Set(regions.map((r) => r.step))].sort((a, b) => a - b);
  const i = all.indexOf(from);
  const j = all.indexOf(to);
  if (i < 0 || j < 0 || i === j) return regions;
  const order = [...all];
  const [x] = order.splice(i, 1);
  order.splice(j, 0, x!);
  const next = new Map(order.map((old, k) => [old, all[k]!]));
  return regions.map((r) => ({ ...r, step: next.get(r.step) ?? r.step }));
}
