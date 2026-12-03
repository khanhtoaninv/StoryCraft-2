// Hộp nổi "Set: <tên cha>" (0.12.171): danh sách các mục của một set, chỉ xem. Mở từ dòng "Set" ở thẻ Thư viện.
// Hàng cha (nền xám) đứng đầu, con thụt vào; bấm một hàng mở mục đó; đóng bằng ✕, bấm ra ngoài hoặc Esc.
// Sửa set (gỡ, giải tán, xếp thứ tự) vẫn ở tab Thông tin của mục cha.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { LibApi, SetBrief, SetInfo } from '../core/serverLib';
import { IconButton } from '../ui/IconButton';
import { guard } from './resourceActions';
import { SetTree } from './LibParts';
import type { LibEntry } from './libActions';

const noop = () => undefined;

export function SetPopup({
  lib,
  item,
  onOpen,
  onClose,
}: {
  lib: LibApi;
  /** Thẻ đã bấm: mục cha hoặc một mục con của set. */
  item: LibEntry;
  /** Mở một mục của set (hộp tự đóng). */
  onOpen: (id: string) => void;
  onClose: () => void;
}) {
  const [root, setRoot] = useState<SetBrief | null>(null);
  const [set, setSet] = useState<SetInfo | null>(null);
  useEffect(() => {
    let stale = false;
    void guard(async () => {
      const own = item.parent ? (await lib.setOf(item.id)).parent : null;
      const top = own ?? { ...item, ownerName: item.ownerName ?? '' };
      const info = await lib.setOf(top.id);
      if (stale) return;
      setRoot(top);
      setSet(info);
    });
    return () => {
      stale = true;
    };
  }, [lib, item]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [onClose]);
  const title = root?.title ?? item.parent?.title ?? item.title;
  return createPortal(
    <div
      className="ui-backdrop"
      data-testid="set-popup-scrim"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="ui-dialog set-popup"
        role="dialog"
        aria-modal="true"
        aria-label={`Set: ${title}`}
        data-testid="set-popup"
      >
        <div className="cl-head">
          <h2 className="ui-dialog__title">Set: {title}</h2>
          <IconButton icon="close" label="Đóng" onClick={onClose} />
        </div>
        {root && set && (
          <SetTree
            lib={lib}
            item={root}
            set={set}
            setSet={noop}
            own={false}
            bare
            current=""
            onPick={(id) => {
              onClose();
              onOpen(id);
            }}
            onChanged={noop}
          />
        )}
      </div>
    </div>,
    document.body,
  );
}
