// Mục còn bản đang sửa chưa áp dụng (SPEC §11.8): chỉ người sửa được thấy; "Áp dụng" hoặc "Bỏ" ở trang Chi
// tiết, hộp "Xem" và thẻ Thư viện (tạm, đến khi có màn xem chung).
import { useState } from 'react';
import { StaleItem, type LibApi } from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import { go } from './accountRoutes';
import { editHash } from './editEntry';
import { guard } from './resourceActions';
import './ops.css';

export function PendingBanner({
  lib,
  id,
  title,
  editRev,
  fresh,
  onDone,
  onRemoved,
}: {
  lib: LibApi;
  id: string;
  title: string;
  editRev: number;
  /** Bài mới chưa áp dụng lần nào: "Bỏ" là xóa hẳn bài. */
  fresh?: boolean;
  /** Đọc lại sau khi áp dụng, bỏ, hoặc thấy bản đã đổi. */
  onDone: () => void;
  /** Bài mới vừa bị bỏ (không có thì gọi `onDone`). */
  onRemoved?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  /** Phiên bản đã xử lý: ẩn dải trong lúc danh sách chưa đọc lại. */
  const [done, setDone] = useState<number | null>(null);
  if (done === editRev) return null;
  const run = (f: () => Promise<void>) =>
    void guard(async () => {
      setBusy(true);
      try {
        await f();
      } catch (e) {
        if (!(e instanceof StaleItem)) throw e;
        toast('Bản đã đổi ở nơi khác. Xem lại rồi làm lại.', 'warn');
        onDone();
      } finally {
        setBusy(false);
      }
    });
  const apply = () =>
    run(async () => {
      try {
        await lib.applyDraft(id, editRev);
      } catch (e) {
        if (e instanceof StaleItem) throw e;
        // Chưa đủ để dùng: nói thiếu gì.
        const r = await confirmDialog({
          title: 'Chưa áp dụng được',
          body: (e as Error).message,
          confirmLabel: 'Mở sửa',
          cancelLabel: 'Đóng',
        });
        if (r.ok) go(editHash(id));
        return;
      }
      setDone(editRev);
      toast('Đã áp dụng. Người đang mở nhận bản mới khi mở lại.');
      onDone();
    });
  const drop = () =>
    run(async () => {
      const r = await confirmDialog(
        fresh
          ? {
              title: 'Bỏ tài nguyên mới?',
              body: `"${title}" bị xóa, không lấy lại được.`,
              confirmLabel: 'Bỏ tài nguyên',
              danger: true,
            }
          : {
              title: `Bỏ thay đổi chưa áp dụng của "${title}"?`,
              body: 'Phần đang sửa bị xóa, không lấy lại được. Bản đang dùng giữ nguyên.',
              confirmLabel: 'Bỏ',
              danger: true,
            },
      );
      if (!r.ok) return;
      await lib.dropDraft(id, editRev);
      setDone(editRev);
      toast(fresh ? 'Đã bỏ tài nguyên.' : 'Đã bỏ thay đổi.');
      (fresh ? (onRemoved ?? onDone) : onDone)();
    });
  return (
    <div className="pending-banner" data-testid="pending-banner" role="status">
      <span>{fresh ? 'Tài nguyên mới, chưa áp dụng' : 'Có thay đổi chưa áp dụng'}</span>
      <button
        type="button"
        className="ui-btn ui-btn--soft"
        disabled={busy}
        data-testid="pending-apply"
        onClick={apply}
      >
        Áp dụng
      </button>
      <button
        type="button"
        className="ui-btn ui-btn--danger-line"
        disabled={busy}
        data-testid="pending-drop"
        onClick={drop}
      >
        Bỏ
      </button>
    </div>
  );
}
