// Tệp vừa tải lên ở màn sửa, chưa chắc máy chủ đã cho đọc qua mục: xem bằng địa chỉ trong trình duyệt.
import type { PinFile } from '../core/imageKit';
import { readingFileUrl } from '../core/serverLib';

const local = new Map<string, string>();
export const keepLocal = (hash: string, file: Blob) => {
  if (!local.has(hash)) local.set(hash, URL.createObjectURL(file));
  return local.get(hash)!;
};
export const pinFileUrl = (item: string, file: PinFile) =>
  local.get(file.hash) ?? readingFileUrl(item, file.hash);
