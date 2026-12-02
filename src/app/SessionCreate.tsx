// "+ Tạo" của một buổi (Lịch dạy, Trang buổi › Bài giảng › Thư viện; SPEC §11.8 "Vận hành: tạo mới, thêm vào
// buổi"): hộp tạo tài nguyên như ở Thư viện, nhưng bài tạo xong nằm luôn trong buổi. Loại soạn trong app (Audio,
// Video, PDF, Ảnh) thì mở màn sửa, "Thoát" thêm vào buổi rồi về buổi.
import { api } from '../core/apiClient';
import { usesDraft } from '../core/draftKit';
import type { ItemInfo } from '../core/serverLib';
import { toast } from '../ui/overlay';
import { TOUR_TEMP_NAME } from '../core/mapTourKit';
import type { LibApi } from '../core/serverLib';
import { go } from './accountRoutes';
import { CreateDialog, RESOURCE_KINDS } from './CreateDialog';
import { libApi } from './ctx';
import { editHash } from './editEntry';
import { keepSessionLink, selectNameNext, type SessionLink } from './newItem';

/** Reading, Map Tour: tạo mục trống, thêm vào buổi ngay rồi mở màn sửa (Thoát thì về buổi). */
export async function blankInSession(
  lib: LibApi,
  link: SessionLink,
  kind: 'reading' | 'maptour',
): Promise<boolean> {
  const made = await lib.createItem({
    kind,
    title: kind === 'maptour' ? TOUR_TEMP_NAME : 'Reading mới',
  });
  const r = await api('POST', `${link.base}/items`, {
    kind: 'item',
    ref: made.id,
    title: made.title,
    group: 'library',
    only: true,
  });
  if (!r.ok) {
    toast(`${made.title}: ${r.message}`, 'error');
    return false;
  }
  keepSessionLink(made.id, link);
  selectNameNext(made.id);
  go(editHash(made.id));
  return true;
}

export function SessionCreate({
  link,
  onAdded,
  onClose,
}: {
  link: SessionLink;
  /** Bài đã được thêm vào buổi ngay (không qua màn sửa). */
  onAdded?: () => void;
  onClose: () => void;
}) {
  const L = libApi();
  if (!L) return null;
  /** Gắn mục vừa tạo vào buổi. */
  const attach = async (made: { id: string; kind: string; title: string }) => {
    const r = await api('POST', `${link.base}/items`, {
      kind: 'item',
      ref: made.id,
      title: made.title,
      group: 'library',
      only: true,
    });
    if (!r.ok) {
      toast(`${made.title}: ${r.message}`, 'error');
      return;
    }
    toast(`Đã tạo "${made.title}" và thêm vào buổi.`);
    onAdded?.();
    onClose();
  };
  const made = async (item: ItemInfo) => {
    if (usesDraft(item.kind)) {
      keepSessionLink(item.id, link);
      selectNameNext(item.id);
      onClose();
      go(editHash(item.id));
      return;
    }
    await attach(item);
  };
  return (
    <CreateDialog
      lib={L}
      open
      onOpen={() => undefined}
      onClose={onClose}
      kinds={RESOURCE_KINDS}
      onKind={(k) => {
        if (k !== 'reading' && k !== 'maptour') return;
        void blankInSession(L, link, k).then((ok) => ok && onClose());
      }}
      onMade={(item) => made(item)}
    />
  );
}
