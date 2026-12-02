// Tải bài HTML lên (SPEC §16c; mốc 11 đợt 7, Q7; loại HTML gộp ở 0.12.86): zip hoặc một tệp .html lẻ. Giải nén
// zip ở trình duyệt (thư viện tải động, T4) → tìm tệp khởi chạy (nhiều tệp HTML không tên chuẩn thì người tải
// chọn) → băm từng tệp → hỏi máy chủ tệp nào chưa có → tải lần lượt → ghi danh sách tệp.
import type { LibApi } from '../core/serverLib';
import {
  cleanPath,
  findEntry,
  htmlPaths,
  mimeOf,
  NO_ENTRY_MSG,
  SL_MAX_FILE,
  SL_MAX_FILES,
  SL_MAX_TOTAL,
  type StorylineFile,
} from '../core/storyline';

const hexOf = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export interface UnzipResult {
  files: (StorylineFile & { bytes: Uint8Array })[];
  entry: string;
}

/** Gói vừa đọc để người tải xem trước khi thêm: tệp khởi chạy (null = phải chọn), các tệp HTML, cảnh báo. */
export interface HtmlPack {
  files: UnzipResult['files'];
  entry: string | null;
  candidates: string[];
  warnings: string[];
}

/** Cảnh báo về cách đặt đường dẫn trong gói (quy cách đặt tên HTML, SPEC §16c). */
function packWarnings(
  files: UnzipResult['files'],
  entry: string | null,
  single: boolean,
): string[] {
  const out: string[] = [];
  const spaced = files.filter((f) => /\s/.test(f.path)).length;
  if (spaced)
    out.push(`${spaced} tệp có dấu cách trong tên: nên đổi thành chữ không dấu, không cách.`);
  const html = files.find((f) => f.path === entry);
  if (html && html.size <= 2_000_000) {
    const text = new TextDecoder().decode(html.bytes);
    if (/\b(?:src|href)\s*=\s*["']\/(?!\/)/i.test(text))
      out.push(
        'Trang dùng đường dẫn bắt đầu bằng "/": có thể không tìm thấy tệp. Hãy dùng đường dẫn tương đối.',
      );
    else if (single && /\bsrc\s*=\s*["'](?!https?:|\/\/|data:|#)[^"']+/i.test(text))
      out.push(
        'Tệp lẻ không kèm ảnh, script đi theo. Nếu bài cần thêm tệp, hãy nén cả thư mục thành zip.',
      );
  }
  return out;
}

/** Đọc tệp người dùng chọn: zip (nhiều tệp) hoặc một tệp .html, .htm. Lỗi thì ném `Error` tiếng Việt. */
export async function readHtmlPack(f: File): Promise<HtmlPack> {
  const bytes = new Uint8Array(await f.arrayBuffer());
  if (/\.html?$/i.test(f.name)) {
    const path = cleanPath(f.name);
    if (!path || bytes.length > SL_MAX_FILE)
      throw new Error('Tệp HTML không hợp lệ (tối đa 50 MB).');
    const hash = hexOf(await crypto.subtle.digest('SHA-256', bytes as BufferSource));
    const files = [{ path, hash, size: bytes.length, mime: mimeOf(path), bytes }];
    return { files, entry: path, candidates: [path], warnings: packWarnings(files, path, true) };
  }
  if (!/\.zip$/i.test(f.name)) throw new Error('Chỉ nhận tệp .zip hoặc .html.');
  const files = await unzipFiles(bytes);
  const paths = files.map((x) => x.path);
  const entry = findEntry(paths);
  return {
    files,
    entry,
    candidates: htmlPaths(paths),
    warnings: packWarnings(files, entry, false),
  };
}

/** Giải nén và kiểm. Lỗi thì ném `Error` với lời báo tiếng Việt. */
export async function readStorylineZip(data: Uint8Array): Promise<UnzipResult> {
  const files = await unzipFiles(data);
  const entry = findEntry(files.map((f) => f.path));
  if (!entry) throw new Error(NO_ENTRY_MSG);
  return { files, entry };
}

async function unzipFiles(data: Uint8Array): Promise<UnzipResult['files']> {
  const { unzipSync } = await import('fflate');
  let raw: Record<string, Uint8Array>;
  try {
    raw = unzipSync(data);
  } catch {
    throw new Error('Không đọc được tệp zip (tệp hỏng hoặc không phải zip).');
  }
  const files: UnzipResult['files'] = [];
  let total = 0;
  for (const [name, bytes] of Object.entries(raw)) {
    const path = cleanPath(name);
    if (!path) continue;
    if (bytes.length > SL_MAX_FILE) throw new Error(`Tệp "${path}" quá lớn (tối đa 50 MB).`);
    total += bytes.length;
    const hash = hexOf(await crypto.subtle.digest('SHA-256', bytes as BufferSource));
    files.push({ path, hash, size: bytes.length, mime: mimeOf(path), bytes });
  }
  if (!files.length) throw new Error('Tệp zip rỗng.');
  if (files.length > SL_MAX_FILES) throw new Error(`Bài quá ${SL_MAX_FILES} tệp.`);
  if (total > SL_MAX_TOTAL) throw new Error('Bài quá lớn (tối đa 500 MB).');
  return files;
}

/** Tải bài lên; `onProgress(đã xong, tổng)` theo số tệp phải tải. Trả id bài mới. */
export async function uploadStoryline(
  lib: LibApi,
  title: string,
  zip: UnzipResult,
  onProgress?: (done: number, total: number) => void,
  /** Mã mục Storyline Hệ thống được thay nội dung (không tạo mục mới). */
  replaceId?: string,
  /** Bài mới của app: vào thẳng màn sửa, chưa đến ai tới khi "Thoát" (§11.8). */
  fresh = false,
): Promise<{ id: string; entry: string; uploaded: number }> {
  const uploaded = await uploadFiles(lib, zip.files, onProgress);
  if (replaceId) {
    await lib.replaceStoryline(replaceId, zip.files, zip.entry);
    return { id: replaceId, entry: zip.entry, uploaded };
  }
  const r = await lib.createStoryline(title, zip.files, zip.entry, fresh);
  return { id: r.id, entry: r.entry, uploaded };
}

/** Tải lên kho các tệp máy chủ chưa có (theo mã băm); trả số tệp đã tải. Màn sửa dùng khi "Đổi tệp". */
export async function uploadFiles(
  lib: LibApi,
  files: UnzipResult['files'],
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  const missing = new Set(await lib.missing([...new Set(files.map((f) => f.hash))]));
  const todo = files.filter((f, i, all) => {
    if (!missing.has(f.hash)) return false;
    // Hai tệp cùng nội dung: tải một lần.
    return all.findIndex((g) => g.hash === f.hash) === i;
  });
  let done = 0;
  onProgress?.(0, todo.length);
  for (const f of todo) {
    await lib.putBlob(f.hash, f.bytes);
    onProgress?.(++done, todo.length);
  }
  return todo.length;
}
