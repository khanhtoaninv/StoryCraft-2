// "+ Tạo" của một buổi (Lịch dạy, Trang buổi › Bài giảng › Thư viện; SPEC §11.8 "Vận hành: tạo mới, thêm vào
// buổi"): hộp tạo tài nguyên như ở Thư viện, nhưng bài tạo xong nằm luôn trong buổi. Loại soạn trong app (Audio,
// Video, PDF, Ảnh) thì mở màn sửa, "Thoát" thêm vào buổi rồi về buổi.
import { api } from '../core/apiClient';
import { usesDraft } from '../core/draftKit';
import type { ItemInfo } from '../core/serverLib';
import { useState } from 'react';
import { toast } from '../ui/overlay';
import { TOUR_TEMP_NAME } from '../core/mapTourKit';
import type { LibApi } from '../core/serverLib';
import { go } from './accountRoutes';
import { CreateDialog, ALL_KINDS } from './CreateDialog';
import { HtmlAddDialog } from './HtmlAddDialog';
import { NewCourseDrawer } from './LibParts';
import { uploadStoryline } from './storylineUpload';
import { libApi } from './ctx';
import { editHash } from './editEntry';
import { keepSessionLink, selectNameNext, type SessionLink } from './newItem';

/** Thêm mục vừa tạo vào buổi (nhóm Thư viện); báo lỗi nếu không thêm được. */
export async function attachToSession(
  link: SessionLink,
  made: { id: string; title: string },
): Promise<boolean> {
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
  return true;
}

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
  if (!(await attachToSession(link, made))) return false;
  keepSessionLink(made.id, link);
  selectNameNext(made.id);
  go(editHash(made.id));
  return true;
}

/** Bài App, Bài HTML tạo trong một buổi: hộp nhập tên, tạo xong thì thêm vào buổi rồi mở màn sửa. */
export function SessionNew({
  kind,
  link,
  onClose,
}: {
  kind: 'course' | 'storyline';
  link: SessionLink;
  onClose: () => void;
}) {
  const L = libApi();
  if (kind === 'course')
    return (
      <NewCourseDrawer
        onClose={onClose}
        onMade={async (c) => {
          if (!(await attachToSession(link, c))) return;
          keepSessionLink(c.id, link);
          onClose();
          go(`#/c/${encodeURIComponent(c.id)}`);
        }}
      />
    );
  if (!L) return null;
  return (
    <HtmlAddDialog
      onClose={onClose}
      onAdd={(v) =>
        void (async () => {
          try {
            const made =
              'url' in v
                ? await L.createHtmlLink(v.title, v.url, true)
                : await uploadStoryline(L, v.title, v.pack, () => undefined, undefined, true);
            if (!(await attachToSession(link, { id: made.id, title: v.title }))) return;
            keepSessionLink(made.id, link);
            selectNameNext(made.id);
            onClose();
            go(editHash(made.id));
          } catch (e) {
            toast(`Không tạo được bài HTML: ${(e as Error).message}`, 'error');
          }
        })()
      }
    />
  );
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
  const [more, setMore] = useState<'course' | 'storyline' | null>(null);
  if (!L) return null;
  if (more) return <SessionNew kind={more} link={link} onClose={onClose} />;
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
      kinds={ALL_KINDS}
      onKind={(k) => {
        if (k === 'course' || k === 'storyline') return setMore(k);
        if (k !== 'reading' && k !== 'maptour') return;
        void blankInSession(L, link, k).then((ok) => ok && onClose());
      }}
      onMade={(item) => made(item)}
    />
  );
}
