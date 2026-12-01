// Phiên bản nội dung của mục và tệp được phép phát (SPEC §11.8): không đè bản đã đổi nơi khác; người đang mở
// bản trước vẫn đọc được tệp cũ trong 24 giờ; tệp của bản đang sửa chỉ người sửa được đọc.
import { filesOf, livePrev, type FileRef } from '../../../src/core/draftKit';
import type { Ctx } from './api';
import { fail } from './http';
import type { ItemRow } from './library';
import { owns } from './libShare';

export const STALE = () =>
  fail(
    409,
    'stale',
    'Bản đã đổi ở nơi khác nên chưa lưu. Tải lại trang để lấy bản mới (phần chưa lưu sẽ mất).',
  );

/**
 * Số phiên bản app gửi kèm (`editRev`) phải khớp bản trên máy chủ. Trả số đã kiểm để câu ghi chặn lần nữa;
 * null khi app không gửi.
 */
export function checkRev(c: Ctx, row: ItemRow): number | null {
  const v = c.body.editRev;
  if (v === undefined || v === null) return null;
  if (v !== (row.edit_rev ?? 0)) throw STALE();
  return v;
}

/** Phần bản đang sửa cần để biết tệp của nó. */
interface DraftFiles {
  file?: unknown;
  interactive?: unknown;
}

function draftFiles(row: ItemRow): FileRef[] {
  if (!row.draft) return [];
  const d = JSON.parse(row.draft) as DraftFiles;
  return filesOf(
    row.kind,
    d.file ? JSON.stringify(d.file) : null,
    d.interactive ? JSON.stringify(d.interactive) : null,
  );
}

/** Tệp có mã băm bắt đầu bằng `want` mà người gọi được đọc ngoài bản đang dùng, hoặc của bản đang dùng. */
export async function servableFile(
  c: Ctx,
  row: ItemRow,
  want: string,
  mimeStart = '',
): Promise<FileRef | null> {
  if (!/^[0-9a-f]{12,64}$/.test(want)) return null;
  const hit = (list: FileRef[]) =>
    list.find((f) => f.hash.startsWith(want) && f.mime.startsWith(mimeStart)) ?? null;
  const found =
    hit(filesOf(row.kind, row.file, row.interactive)) ?? hit(livePrev(row.prev_files, Date.now()));
  if (found) return found;
  const draft = hit(draftFiles(row));
  return draft && (await owns(c, row)) ? draft : null;
}
