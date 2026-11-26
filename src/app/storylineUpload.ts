// Tải bài Storyline lên trường (SPEC §16c; mốc 11 đợt 7, Q7): giải nén zip ở trình duyệt (thư viện tải động,
// T4) → tìm tệp khởi chạy (không thấy thì báo ngay, chưa tải gì) → băm từng tệp → hỏi máy chủ tệp nào chưa
// có → tải lần lượt → ghi danh sách tệp.
import type { LibApi } from '../core/serverLib';
import {
  cleanPath,
  findEntry,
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

/** Giải nén và kiểm. Lỗi thì ném `Error` với lời báo tiếng Việt. */
export async function readStorylineZip(data: Uint8Array): Promise<UnzipResult> {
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
  const entry = findEntry(files.map((f) => f.path));
  if (!entry) throw new Error(NO_ENTRY_MSG);
  return { files, entry };
}

/** Tải bài lên; `onProgress(đã xong, tổng)` theo số tệp phải tải. Trả id bài mới. */
export async function uploadStoryline(
  lib: LibApi,
  title: string,
  zip: UnzipResult,
  onProgress?: (done: number, total: number) => void,
  /** Mã mục Storyline Hệ thống được thay nội dung (không tạo mục mới). */
  replaceId?: string,
): Promise<{ id: string; entry: string; uploaded: number }> {
  const missing = new Set(await lib.missing([...new Set(zip.files.map((f) => f.hash))]));
  const todo = zip.files.filter((f, i, all) => {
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
  if (replaceId) {
    await lib.replaceStoryline(replaceId, zip.files);
    return { id: replaceId, entry: zip.entry, uploaded: todo.length };
  }
  const r = await lib.createStoryline(title, zip.files);
  return { id: r.id, entry: r.entry, uploaded: todo.length };
}
