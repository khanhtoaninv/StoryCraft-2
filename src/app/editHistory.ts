// Hoàn tác / Làm lại của màn sửa Audio, Video (SPEC §11.7): giữ các bản nháp đã qua. Gõ liên tục vào một chỗ
// (hay kéo một mốc, một icon) tính là một bước; đổi cấu trúc (thêm, xóa, tách, gộp) luôn là bước riêng.

/** Cách nhau không quá chừng này (ms) ở cùng một chỗ thì gộp vào bước trước. */
export const MERGE_MS = 1000;
/** Số bước giữ lại. */
export const MAX_STEPS = 200;

export interface History<T> {
  past: T[];
  present: T;
  future: T[];
  /** Chỗ và giờ của lần đổi cuối, để gộp; null = lần đổi sau mở bước mới. */
  last: { key: string; at: number } | null;
}

export const startHistory = <T>(present: T): History<T> => ({
  past: [],
  present,
  future: [],
  last: null,
});

/** Đối tượng thay cả khối: kéo thì đổi liền nhiều trường. */
const WHOLE = new Set(['pos', 'crop', 'cc']);

type Obj = Record<string, unknown>;
const isPlain = (v: unknown): v is Obj =>
  !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
const byId = (v: unknown[]): v is { id: string }[] =>
  v.every((x) => isPlain(x) && typeof x.id === 'string');

/** Kết quả so hai bản. */
interface Found {
  paths: string[];
  shape: boolean;
  /** Danh sách có `id` đổi thứ tự. */
  moved: boolean;
}

/**
 * Các chỗ khác nhau giữa hai bản. `shape` = có thêm / bớt phần tử, hoặc đổi giữa có và không (không gộp được).
 * Danh sách có `id` so theo `id` (mốc kéo qua nhau chỉ đổi thứ tự).
 */
function diff(a: unknown, b: unknown, path: string, out: Found) {
  if (Object.is(a, b)) return;
  const name = path.slice(path.lastIndexOf('.') + 1);
  if (WHOLE.has(name)) {
    if (JSON.stringify(a) !== JSON.stringify(b)) out.paths.push(path);
    return;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) out.shape = true;
    else if (byId(a) && byId(b)) {
      if (b.some((x, i) => x.id !== a[i].id)) out.moved = true;
      const old = new Map(a.map((x) => [x.id, x]));
      for (const x of b) {
        if (old.has(x.id)) diff(old.get(x.id), x, `${path}.${x.id}`, out);
        else out.shape = true;
      }
    } else a.forEach((x, i) => diff(x, b[i], `${path}.${i}`, out));
    return;
  }
  if (isPlain(a) && isPlain(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
      diff(a[k], b[k], `${path}.${k}`, out);
    return;
  }
  if (a && typeof a === 'object') out.shape = true;
  else if (b && typeof b === 'object') out.shape = true;
  else out.paths.push(path);
}

/** Ghi một lần đổi; nội dung không đổi thì không tạo bước. */
export function record<T>(h: History<T>, next: T, at: number): History<T> {
  const found: Found = { paths: [], shape: false, moved: false };
  diff(h.present, next, '', found);
  // Chỉ đổi thứ tự (hai ảnh cùng chỗ đổi cho nhau) cũng là một bước riêng.
  if (!found.paths.length && !found.shape && !found.moved)
    return next === h.present ? h : { ...h, present: next };
  // Chỗ ngắt phụ đề đổi theo chữ đang gõ; chỉ đổi chỗ ngắt (Enter, Backspace) là một thao tác riêng. Kiểu khung
  // ảnh đi theo khung cắt.
  const typed = found.paths.filter((p) => !p.endsWith('.cc') && !p.endsWith('.fit'));
  const key = found.shape || !typed.length ? null : typed.sort().join('|');
  const merge = !!key && h.last?.key === key && at - h.last.at < MERGE_MS;
  return {
    past: merge ? h.past : [...h.past, h.present].slice(-MAX_STEPS),
    present: next,
    future: [],
    last: key ? { key, at } : null,
  };
}

export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h;
  return {
    past: h.past.slice(0, -1),
    present: h.past[h.past.length - 1],
    future: [h.present, ...h.future],
    last: null,
  };
}

export function redo<T>(h: History<T>): History<T> {
  if (!h.future.length) return h;
  return {
    past: [...h.past, h.present],
    present: h.future[0],
    future: h.future.slice(1),
    last: null,
  };
}

/** Đọc lại bản đã lưu: bản đó thành bản hiện tại; `keep` = các bước cũ còn dùng được. */
export const rebase = <T>(h: History<T> | null, present: T, keep: boolean): History<T> =>
  h && keep ? { ...h, present, last: null } : startHistory(present);
