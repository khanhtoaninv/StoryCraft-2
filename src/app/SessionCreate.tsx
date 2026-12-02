// "+ Tạo" của một buổi (Lịch dạy, Trang buổi › Bài giảng › Thư viện; SPEC §11.8 "Vận hành: tạo mới, thêm vào
// buổi"): hộp tạo tài nguyên như ở Thư viện, nhưng bài tạo xong nằm luôn trong buổi. Loại soạn trong app (Audio,
// Video, PDF, Ảnh) thì mở màn sửa, "Thoát" thêm vào buổi rồi về buổi; Link và tệp thì thêm vào buổi ngay.
import { api } from '../core/apiClient';
import { usesDraft } from '../core/draftKit';
import type { ItemInfo } from '../core/serverLib';
import { okUrl } from '../core/workMatch';
import { confirmDialog, toast } from '../ui/overlay';
import { go } from './accountRoutes';
import { CreateDialog } from './CreateDialog';
import { libApi } from './ctx';
import { editHash } from './editEntry';
import { keepSessionLink, selectNameNext, type SessionLink } from './newItem';
import { guard } from './resourceActions';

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
  const addLink = () =>
    void guard(async () => {
      const d = await confirmDialog({
        title: 'Dán link vào Của tôi',
        fields: [
          { label: 'Tên', value: '' },
          { label: 'Link (https://…)', value: '' },
        ],
        confirmLabel: 'Lưu và thêm vào buổi',
      });
      if (!d.ok) return;
      const [name = '', url = ''] = d.values ?? [];
      if (!okUrl(url.trim())) return toast('Link phải bắt đầu bằng http:// hoặc https://', 'warn');
      await attach(
        await L.createItem({ kind: 'link', title: name.trim() || url.trim(), url: url.trim() }),
      );
    });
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
      kinds={['audio', 'video', 'pdf', 'image', 'link']}
      onKind={(k) => k === 'link' && addLink()}
      onMade={(item) => made(item)}
    />
  );
}
