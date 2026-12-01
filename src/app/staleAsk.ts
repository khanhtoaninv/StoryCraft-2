// Bản trên máy chủ đã đổi mà ở đây còn phần chưa lưu: hỏi (SPEC §11.8 "Bản đã đổi nơi khác").
import { confirmDialog } from '../ui/overlay';

export async function askStale(): Promise<'copy' | 'reload' | null> {
  const r = await confirmDialog({
    title: 'Bản đã đổi ở nơi khác',
    body: 'Mục này vừa được sửa ở nơi khác. "Tải bản mới" bỏ phần chưa lưu ở đây; "Lưu thành bản sao" giữ phần đó thành một mục mới.',
    confirmLabel: 'Lưu thành bản sao',
    extraLabel: 'Tải bản mới',
    extraDanger: true,
    cancelLabel: 'Để sau',
  });
  return !r.ok ? null : r.extra ? 'reload' : 'copy';
}
