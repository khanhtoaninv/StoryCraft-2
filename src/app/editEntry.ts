// "Sửa" một mục thư viện (SPEC §11.6): bài app mở trình soạn, mục khác mở màn sửa. Mục đang chia sẻ thì hỏi
// "Khóa lại để sửa?"; lưu xong hoặc rời màn sửa / trình soạn thì hỏi "Chia sẻ lại?". Loại đã lưu theo bản đang sửa
// (§11.8) mở thẳng: không khóa, không đổi trạng thái chia sẻ.
import type { Me } from '../core/apiClient';
import { usesDraft } from '../core/draftKit';
import { NeedSource, type ItemInfo, type LibApi } from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import { go } from './accountRoutes';
import { clientId, store } from './ctx';
import { isManagerMe, lockState } from './libActions';
import { editCourse, newRevision } from './resourceActions';

export const editHash = (id: string) => `#/thu-vien/${encodeURIComponent(id)}/sua`;

/** PDF không có màn thông tin riêng: "Sửa" mở thẳng màn đặt ô (§11.8). */
export const pdfHash = (id: string) => `#/thu-vien/${encodeURIComponent(id)}/phieu`;

/** Màn sửa Reading mở thẳng ô Nguồn (một lần). */
const SOURCE_KEY = 'sc.reading.source';
export function goToSource(id: string) {
  try {
    sessionStorage.setItem(SOURCE_KEY, id);
  } catch {
    /* mở màn sửa, người dùng tự tìm ô Nguồn */
  }
  go(editHash(id));
}
export function wantsSource(id: string) {
  try {
    return sessionStorage.getItem(SOURCE_KEY) === id;
  } catch {
    return false;
  }
}
export function takeSourceFocus(id: string) {
  try {
    if (sessionStorage.getItem(SOURCE_KEY) !== id) return false;
    sessionStorage.removeItem(SOURCE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Nội dung của mục đang sửa được (đang khóa). Mục Hệ thống: Học vụ, Admin sửa bất cứ lúc nào. */
export const isDraft = (it: Pick<ItemInfo, 'libStatus'>) =>
  it.libStatus === 'my' || it.libStatus === 'needs_fix';

const key = (id: string) => `sc.reshare.${id}`;
export function markReshare(id: string, title: string) {
  try {
    sessionStorage.setItem(key(id), title);
  } catch {
    /* không nhớ được thì không hỏi lại */
  }
}
function takeReshare(id: string) {
  try {
    const title = sessionStorage.getItem(key(id));
    sessionStorage.removeItem(key(id));
    return title;
  } catch {
    return null;
  }
}

/** Đã khóa mục này để sửa thì hỏi chia sẻ lại (hỏi một lần). Trả true khi đã chia sẻ. */
export async function askReshare(lib: LibApi, id: string) {
  const title = takeReshare(id);
  if (title === null) return false;
  const r = await confirmDialog({
    title: `Chia sẻ lại "${title}"?`,
    body: 'Chia sẻ lại thì đồng nghiệp thấy mục trong thư viện với nội dung mới.',
    confirmLabel: 'Chia sẻ lại',
    cancelLabel: 'Để khóa',
  });
  if (!r.ok) return false;
  try {
    if (store.getState().course?.id === id) await store.close();
    await lib.share(id, true, { client: clientId() });
    toast(`Đã chia sẻ lại "${title}".`);
    return true;
  } catch (e) {
    toast(`Chưa chia sẻ lại được: ${(e as Error).message}`, 'error');
    if (e instanceof NeedSource) goToSource(e.item);
    return false;
  }
}

/** Mã mục của màn sửa, trình soạn hoặc chế độ Dạy bài đó; màn khác thì null. */
const editingId = (hash: string) => {
  const m = /^#\/(?:c|play)\/([^/?]+)$/.exec(hash) ?? /^#\/thu-vien\/([^/?]+)\/(?:sua|phieu)$/.exec(hash);
  return m ? decodeURIComponent(m[1]) : null;
};
/** Mã mục vừa rời khỏi nơi sửa khi địa chỉ đổi từ `from` sang `to`. */
export function leftEditing(from: string, to: string) {
  const id = editingId(from);
  return id && editingId(to) !== id ? id : null;
}

/** Bấm "Sửa". Trả true khi đã mở nơi sửa. */
export async function editEntry(lib: LibApi, me: Me | null, id: string) {
  const it = await lib.item(id);
  const course = it.kind === 'course';
  if (it.submit === 'wait') {
    toast('Mục đang chờ duyệt: rút lại rồi mới sửa được.', 'warn');
    return false;
  }
  const open = async () => {
    if (course) await editCourse(it.id);
    else if (it.kind === 'pdf') go(pdfHash(it.id));
    else go(editHash(it.id));
    return true;
  };
  if (isDraft(it) || (it.system && !course) || usesDraft(it.kind)) return open();
  // Bài app Hệ thống đang dùng: sửa trên bản mới, lớp vẫn dùng bản cũ.
  if (course && it.system) {
    await newRevision(it);
    return true;
  }
  const visibility = it.visibility ?? 'private';
  const entry = { ...it, visibility };
  const why =
    visibility === 'curriculum'
      ? 'Mục đang nằm trong giáo trình nên không khóa lại để sửa được.'
      : it.ruled && (!isManagerMe(me) || it.hasParent)
        ? (lockState(me, entry).why ?? 'Set do Học vụ đặt: chỉ Học vụ đổi được.')
        : null;
  if (why) {
    toast(why, 'warn');
    return false;
  }
  const shared = visibility === 'public';
  if (shared) {
    const classes = (await lib.usage(it.id).catch(() => null))?.classes.length ?? 0;
    const r = await confirmDialog({
      title: 'Khóa lại để sửa?',
      body: [
        `"${it.title}" đang chia sẻ.`,
        classes ? `Đang được dùng ở ${classes} lớp.` : '',
        'Khóa lại thì đồng nghiệp không còn thấy trong thư viện; buổi đã thêm vẫn mở được.',
      ]
        .filter(Boolean)
        .join(' '),
      confirmLabel: 'Khóa và sửa',
    });
    if (!r.ok) return false;
  }
  await lib.share(it.id, false, { client: clientId() });
  if (!isDraft(await lib.item(it.id))) {
    // Bài app không phải bản mới nhất: sửa trên bản mới.
    if (course) {
      await newRevision(it);
      return true;
    }
    toast('Không khóa lại được để sửa mục này.', 'warn');
    return false;
  }
  if (shared) markReshare(it.id, it.title);
  return open();
}
