// Màn sửa một mục Link hoặc HTML (SPEC §11.6, §11.8): phần riêng của hai loại trong khung sửa chung (`DraftEdit`).
// Chỉ tên (thanh đầu), địa chỉ hoặc "Đổi tệp", thông tin; "Xem thử" mở trang đang sửa.
import { Offline, type LibApi, type WebDraftView } from '../core/serverLib';
import { DraftEdit, type DraftKind } from './DraftEdit';
import { webBlank, webBody, webDraft, webMissing, webNoPreview, type WebDraft } from './webDraft';
import { WebEditor } from './WebEditor';
import { WebPreview } from './WebPreview';

const WEB: DraftKind<WebDraftView, WebDraft> = {
  // Không có bản đọc riêng như Audio: người sửa được hay không là việc của đường `/draft`.
  live: async (lib, id) => {
    const it = await lib.item(id);
    try {
      await lib.draft<WebDraftView>(id);
      return { canEdit: true, editReason: null, title: it.title };
    } catch (e) {
      if (e instanceof Offline) throw e;
      return { canEdit: false, editReason: (e as Error).message, title: it.title };
    }
  },
  draft: webDraft,
  body: webBody,
  missing: webMissing,
  blank: webBlank,
  noPreview: webNoPreview,
  Editor: WebEditor,
  Preview: WebPreview,
};

export function WebEdit({ lib, id }: { lib: LibApi; id: string }) {
  return <DraftEdit kind={WEB} lib={lib} id={id} />;
}
