// Tải một tệp lên "Của lớp" (tệp lên kho tệp trước, rồi ghi dòng tệp của lớp). Dùng ở thẻ "Của lớp" và hộp
// Sản phẩm học sinh.
import { api } from '../core/apiClient';
import { libApi } from './ctx';
import { kindOfFile } from './libUpload';

const hexOf = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Trả dòng tệp vừa tạo (`id`, đường mở); lỗi thì ném thông báo để nơi gọi hiện. */
export async function uploadClassFile(sid: string, cid: string, f: File, title?: string) {
  const lib = libApi();
  // Lớp nhận mọi loại ảnh (kể cả loại thư viện không nhận).
  const kind = f.type.startsWith('image/') ? 'image' : kindOfFile(f);
  if (!lib || !kind || kind === 'html') throw new Error('Chỉ nhận ảnh, PDF, video, audio.');
  const bytes = new Uint8Array(await f.arrayBuffer());
  const hash = hexOf(await crypto.subtle.digest('SHA-256', bytes as BufferSource));
  if ((await lib.missing([hash])).length) await lib.putBlob(hash, bytes);
  const r = await api<{ id: string }>('POST', `/schools/${sid}/classes/${cid}/files`, {
    kind,
    title: title?.trim() || f.name.replace(/\.[^.]+$/, '') || f.name,
    file: { hash, size: bytes.length, name: f.name, mime: f.type },
  });
  if (!r.ok) throw new Error(r.message);
  return r.data;
}
