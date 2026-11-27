// Rời màn khi còn thay đổi chưa lưu thì hỏi (đổi địa chỉ trong app, đóng hoặc tải lại thẻ).
import { useEffect, useRef } from 'react';
import { confirmDialog } from '../ui/overlay';

export function useLeaveGuard(dirty: boolean) {
  const flag = useRef(dirty);
  useEffect(() => {
    flag.current = dirty;
  }, [dirty]);
  useEffect(() => {
    const onHash = (e: HashChangeEvent) => {
      if (!flag.current) return;
      // Chặn trước khi app đổi màn: giữ nguyên địa chỉ, hỏi xong mới đi.
      e.stopImmediatePropagation();
      const to = location.hash;
      history.replaceState(history.state, '', e.oldURL);
      void confirmDialog({
        title: 'Rời màn khi chưa lưu?',
        body: 'Thay đổi chưa bấm "Lưu" sẽ mất.',
        confirmLabel: 'Bỏ thay đổi',
        danger: true,
      }).then((r) => {
        if (!r.ok) return;
        flag.current = false;
        location.hash = to;
      });
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (flag.current) e.preventDefault();
    };
    // `capture`: chạy trước các bộ nghe đổi địa chỉ của app.
    addEventListener('hashchange', onHash, true);
    addEventListener('beforeunload', onUnload);
    return () => {
      removeEventListener('hashchange', onHash, true);
      removeEventListener('beforeunload', onUnload);
    };
  }, []);
}
