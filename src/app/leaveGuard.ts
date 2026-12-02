// Rời màn khi còn thay đổi chưa lưu thì hỏi (đổi địa chỉ trong app, đóng hoặc tải lại thẻ).
// Bộ định tuyến (App) gọi `blockLeave` trước khi đổi màn: hai bộ nghe địa chỉ riêng thì chạy theo thứ tự đăng
// ký, màn sửa bị gỡ trước khi kịp chặn.
import { useCallback, useEffect, useRef } from 'react';
import { confirmDialog } from '../ui/overlay';

interface Guard {
  dirty: boolean;
  /** Màn tự xử lý việc rời (áp dụng, hỏi) rồi mới đi; không có thì hỏi bỏ thay đổi. */
  ask?: (to: string) => void;
}
/** Màn đang mở còn thay đổi chưa lưu (null khi không có màn sửa nào). */
let current: Guard | null = null;

/** Gọi khi địa chỉ vừa đổi từ `oldURL`: còn thay đổi thì giữ nguyên màn, hỏi xong mới đi. Trả true khi đã chặn. */
export function blockLeave(oldURL: string) {
  const guard = current;
  if (!guard?.dirty) return false;
  const to = location.hash;
  if (new URL(oldURL).hash === to) return false;
  history.replaceState(history.state, '', oldURL);
  if (guard.ask) {
    guard.ask(to);
    return true;
  }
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

/** `enabled` false: màn dùng cửa rời màn khác (`useLeaveGate`), không nhận phần của mình. */
export function useLeaveGuard(dirty: boolean, enabled = true) {
  const own = useRef({ dirty });
  useEffect(() => {
    own.current.dirty = dirty;
  }, [dirty]);
  useEffect(() => {
    if (!enabled) return;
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
  }, [enabled]);
}

/**
 * Một cửa rời màn (SPEC §11.8): khi `active`, đổi địa chỉ trong app gọi `onLeave(đích)` thay vì đi luôn. Trả hàm
 * "cho đi": gọi trước khi tự đổi địa chỉ. Đóng thẻ do nơi tự lưu lo.
 */
export function useLeaveGate(
  active: boolean,
  onLeave: (to: string) => void,
  /** false: màn không dùng cửa này (không nhận phần của mình). */
  enabled = true,
) {
  const own = useRef<Guard>({ dirty: active });
  const leave = useRef(onLeave);
  /** Đã cho đi: lần vẽ lại trước khi địa chỉ đổi xong không chặn lại. */
  const released = useRef(false);
  useEffect(() => {
    own.current.dirty = active && !released.current;
    leave.current = onLeave;
  });
  useEffect(() => {
    if (!enabled) return;
    const guard = own.current;
    guard.ask = (to) => leave.current(to);
    current = guard;
    return () => {
      if (current === guard) current = null;
    };
  }, [enabled]);
  return useCallback(() => {
    released.current = true;
    own.current.dirty = false;
  }, []);
}
