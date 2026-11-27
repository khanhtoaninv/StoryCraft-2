// Tải một tệp thành mục thư viện (mốc 12 đợt 2; SPEC §10.3 mức A, B, C; P5): PDF, video, audio, ảnh, HTML.
import type { ItemKind, NewItem } from '../core/serverLib';
import type { libApi } from './ctx';

type FileKind = Exclude<NewItem['kind'], 'link'>;

const MIME: Record<string, string> = {
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  html: 'text/html',
  htm: 'text/html',
};

/** Đuôi tệp nhận theo loại (thuộc tính `accept`). */
export const ACCEPT: Partial<Record<ItemKind, string>> = {
  audio: '.mp3,.m4a,.wav,.ogg',
  image: '.png,.jpg,.jpeg,.gif,.webp',
  video: '.mp4,.webm,.mov',
  pdf: '.pdf',
  html: '.html,.htm',
};
export const FILE_ACCEPT = Object.values(ACCEPT).join(',');
export const FILE_MSG = 'Chỉ nhận audio, ảnh (PNG, JPG, GIF, WebP), video, PDF, HTML.';

/** Loại mục theo kiểu tệp; không nhận thì null. */
export function kindOfFile(f: { name: string; type: string }): FileKind | null {
  const ext = (/\.([a-z0-9]+)$/i.exec(f.name)?.[1] ?? '').toLowerCase();
  const t = f.type || MIME[ext] || '';
  if (t === 'application/pdf') return 'pdf';
  if (t.startsWith('video/')) return 'video';
  if (t.startsWith('audio/')) return 'audio';
  if (['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(t)) return 'image';
  if (t === 'text/html') return 'html';
  return null;
}

const hexOf = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Tải một tệp lên kho (băm, chỉ gửi khi máy chủ chưa có); trả mô tả tệp để gắn vào mục. */
export async function uploadBlob(lib: NonNullable<ReturnType<typeof libApi>>, f: File) {
  const bytes = new Uint8Array(await f.arrayBuffer());
  const hash = hexOf(await crypto.subtle.digest('SHA-256', bytes as BufferSource));
  if ((await lib.missing([hash])).length) await lib.putBlob(hash, bytes);
  const ext = (/\.([a-z0-9]+)$/i.exec(f.name)?.[1] ?? '').toLowerCase();
  return { hash, size: bytes.length, name: f.name, mime: f.type || MIME[ext] || '' };
}

/** Tải một tệp rồi tạo mục. Mục mới đang khóa. */
export async function uploadFileItem(
  lib: NonNullable<ReturnType<typeof libApi>>,
  f: File,
  kind: FileKind,
) {
  return lib.createItem({
    kind,
    title: f.name.replace(/\.[^.]+$/, '') || f.name,
    file: await uploadBlob(lib, f),
  });
}
