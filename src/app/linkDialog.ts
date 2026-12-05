// Hộp hiện một chuỗi để sao chép: liên kết (mời, đặt lại mật khẩu) và mật khẩu tạm (hiện một lần).
import { confirmDialog, toast } from '../ui/overlay';

/** Hiện link để sao chép (chưa gửi email, K9). */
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

/** Hiện mật khẩu tạm một lần (0.13.8): đóng hộp là không xem lại được. */
export async function showTempPassword(
  title: string,
  email: string,
  password: string,
  username = '',
) {
  const who = username ? `${username} / ${email}` : email;
  const r = await confirmDialog({
    title,
    body: `Mật khẩu chỉ hiện lúc này; đóng hộp là không xem lại được (cần thì cấp lại mật khẩu tạm). Gửi cho ${who} qua kênh riêng. App chưa gửi email.`,
    input: { label: 'Mật khẩu tạm', value: password },
    confirmLabel: 'Đóng',
    cancelLabel: 'Sao chép',
  });
  if (!r.ok) {
    await navigator.clipboard?.writeText(`${username || email} ${password}`).catch(() => undefined);
    toast('Đã sao chép tài khoản và mật khẩu tạm.');
  }
}
