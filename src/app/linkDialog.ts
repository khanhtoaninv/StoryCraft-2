// Hộp hiện liên kết một lần để Admin gửi tay (chưa gửi email, K9).
import { confirmDialog, toast } from '../ui/overlay';

/** Hiện link để Admin gửi tay (chưa gửi email, K9). */
export async function showLink(title: string, body: string, link: string) {
  const r = await confirmDialog({
    title,
    body,
    input: { label: 'Liên kết', value: link },
    confirmLabel: 'Đóng',
    cancelLabel: 'Sao chép',
  });
  if (!r.ok) {
    await navigator.clipboard?.writeText(link).catch(() => undefined);
    toast('Đã sao chép liên kết.');
  }
}
