// Nhịp tự lưu bản đang sửa (SPEC §11.8): giữ trên máy sau 0,5 giây; gửi máy chủ khi ngừng sửa 3 giây, hai lần
// cách nhau ít nhất 10 giây, sửa liên tục thì 30 giây một lần.

export const LOCAL_MS = 500;
export const IDLE_MS = 3000;
export const GAP_MS = 10_000;
export const MAX_MS = 30_000;
/** Mất mạng thì thử lại sau chừng này (thêm vào lúc trình duyệt báo có mạng). */
export const RETRY_MS = 10_000;

/** Giờ (ms) nên gửi. `first`, `last`: lần sửa đầu và cuối chưa gửi; `sent`: lần gửi trước. */
export function sendAt({
  first,
  last,
  sent,
}: {
  first: number;
  last: number;
  sent: number | null;
}) {
  const forced = Math.max(first, sent ?? first) + MAX_MS;
  const at = Math.min(last + IDLE_MS, forced);
  return sent === null ? at : Math.max(at, sent + GAP_MS);
}
