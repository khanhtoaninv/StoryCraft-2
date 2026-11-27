// Rời màn khi còn thay đổi chưa lưu thì hỏi (đổi địa chỉ trong app, đóng hoặc tải lại thẻ).
// Bộ định tuyến (App) gọi `blockLeave` trước khi đổi màn: hai bộ nghe địa chỉ riêng thì chạy theo thứ tự đăng
// ký, màn sửa bị gỡ trước khi kịp chặn.
import { useEffect, useRef } from 'react';
import { confirmDialog } from '../ui/overlay';

/** Màn đang mở còn thay đổi chưa lưu (null khi không có màn sửa nào). */
let current: { dirty: boolean } | null = null;

/** Gọi khi địa chỉ vừa đổi từ `oldURL`: còn thay đổi thì giữ nguyên màn, hỏi xong mới đi. Trả true khi đã chặn. */
export function blockLeave(oldURL: string) {
  const guard = current;
  if (!guard?.dirty) return false;
  const to = location.hash;
  if (new URL(oldURL).hash === to) return false;
  history.replaceState(history.state, '', oldURL);
  void confirmDialog({
    title: 'Rời màn khi chưa lưu?',
    body: 'Thay đổi chưa bấm "Lưu" sẽ mất.',
    confirmLabel: 'Bỏ thay đổi',
    danger: true,
  }).then((r) => {
    if (!r.ok) return;
    guard.dirty = false;
    location.hash = to;
  });
  return true;
}

export function useLeaveGuard(dirty: boolean) {
  const own = useRef({ dirty });
  useEffect(() => {
    own.current.dirty = dirty;
  }, [dirty]);
  useEffect(() => {
    const guard = own.current;
    current = guard;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (guard.dirty) e.preventDefault();
    };
    addEventListener('beforeunload', onUnload);
    return () => {
      if (current === guard) current = null;
      removeEventListener('beforeunload', onUnload);
    };
  }, []);
}
