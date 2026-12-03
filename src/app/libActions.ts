// Khóa (chia sẻ), xóa, đổi tên, xuất một mục thư viện: dùng chung giữa thẻ (Thư viện) và trang Chi tiết.
// Mỗi việc hỏi xác nhận khi cần, tự báo kết quả; trả true khi đã đổi dữ liệu.
import type { Me } from '../core/apiClient';
import { inlineAssets } from '../core/assetUrl';
import { downloadText, exportCourseJson, safeFilename } from '../core/io';
import { TRASH_DAYS } from '../core/storage';
import type { ItemKind, LibApi, LinkInfo, Visibility } from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import { canAuthor, clientId } from './ctx';
import { themed } from './systemTheme';

/** Phần chung của một mục ở thẻ, ngăn xem và trang Chi tiết. */
export interface LibEntry extends LinkInfo {
  id: string;
  originId: string;
  kind: ItemKind;
  title: string;
  ownerId: string;
  /** Tên người tạo (các thẻ, trang một mục đều có; ngăn xem ở Kiểm duyệt có thể thiếu). */
  ownerName?: string;
  visibility: Visibility;
  /** Ảnh bìa tải lên của Video. */
  coverUrl?: string;
}

export const isManagerMe = (me: Me | null) => !!me && (me.user.academic || me.user.sysAdmin);
export const isOpsMe = (me: Me | null) => !!me && me.schools.some((x) => x.roles.includes('ops'));
/** Có "Của tôi": giáo viên, Vận hành, Học vụ / Admin. */
export const hasMineMe = (me: Me | null) => canAuthor(me) || isManagerMe(me) || isOpsMe(me);
/** Người quản mục: mục Hệ thống thì Học vụ / Admin; mục khác thì chủ mục. */
export const ownsEntry = (me: Me | null, it: { ownerId: string; system?: boolean }) =>
  !!me && (it.system ? isManagerMe(me) : it.ownerId === me.user.id && hasMineMe(me));

export interface LockState {
  icon: 'lock' | 'unlock' | 'book';
  label: string;
  /** Có nút bấm (chủ mục, Học vụ); người khác chỉ thấy icon. */
  button: boolean;
  /** Bấm được nhưng không đổi được: lý do. */
  why: string | null;
}

export function lockState(me: Me | null, it: LibEntry): LockState {
  const manager = isManagerMe(me);
  const button = manager || ownsEntry(me, it);
  const curriculum = it.visibility === 'curriculum';
  const shared = it.visibility === 'public';
  let why: string | null = null;
  if (it.submit === 'wait') why = 'Đang chờ duyệt: rút lại hoặc chờ Học vụ.';
  else if (!manager && it.rejectedSame)
    why = 'Mục bị từ chối: sửa nội dung rồi mới mở khóa lại được.';
  else if (!manager && it.ruled) why = 'Set do Học vụ đặt: chỉ Học vụ đổi được.';
  else if (!manager && curriculum) why = 'Mục trong giáo trình: chỉ Học vụ đổi được.';
  else if (manager && it.ruled && it.hasParent)
    why = `Mục con theo mục cha. Đổi khóa ở "${it.parent?.title ?? 'mục cha'}".`;
  const name = curriculum ? 'Theo giáo trình, ẩn khỏi thư viện' : shared ? 'Công khai' : 'Riêng tư';
  const tail = !button ? '' : why ? `. ${why}` : shared ? '. Bấm để khóa' : '. Bấm để chia sẻ';
  return {
    icon: curriculum ? 'book' : shared ? 'unlock' : 'lock',
    label: name + tail,
    button,
    why,
  };
}

/** Trình duyệt: hỏi trước, nói rõ mục ẩn ngay và số buổi đang dùng bị vô hiệu (KD-3). */
export async function submitEntry(lib: LibApi, it: LibEntry) {
  const sessions = (await lib.usage(it.id).catch(() => null))?.sessionCount ?? 0;
  // Bài đọc chưa có điểm hoặc điểm cũ: nhắc, không chặn.
  const graded =
    it.kind === 'reading' ? (await lib.readingGrades(it.id).catch(() => null))?.current : undefined;
  const remind =
    graded === null
      ? 'Bài đọc chưa được chấm.'
      : graded && (graded.oldText || graded.oldCriteria)
        ? 'Điểm của bài đọc đã cũ.'
        : '';
  const r = await confirmDialog({
    title: `Trình duyệt "${it.title}"?`,
    body: [
      remind,
      'Mục ẩn ngay: chỉ Học vụ, Quản trị dùng được đến khi có quyết định.',
      sessions ? `${sessions} buổi đang dùng mục này sẽ bị vô hiệu hóa.` : '',
      it.allChildren ? `Cả set (${it.allChildren} mục con) đi theo.` : '',
      'Được duyệt thì mục rời "Của tôi" và bạn không sửa được nữa.',
    ]
      .filter(Boolean)
      .join(' '),
    confirmLabel: 'Trình duyệt',
  });
  if (!r.ok) return false;
  await lib.submit(it.id, clientId());
  toast(`Đã gửi "${it.title}" cho Học vụ duyệt.`);
  return true;
}

export async function withdrawEntry(lib: LibApi, it: LibEntry) {
  await lib.withdraw(it.id);
  toast(`Đã rút lại "${it.title}".`);
  return true;
}

const WARN = 'Mọi giáo viên sẽ thấy và dùng được. Đừng chia sẻ tệp có ảnh hoặc tên học sinh.';

export async function toggleLock(lib: LibApi, me: Me | null, it: LibEntry) {
  const state = lockState(me, it);
  if (state.why) {
    toast(state.why, 'warn');
    return false;
  }
  const manager = isManagerMe(me);
  const kids = it.allChildren ?? 0;
  let withSet = false;
  if (it.visibility === 'public') {
    if (manager && kids) {
      const r = await confirmDialog({
        title: `Khóa cả set "${it.title}"?`,
        body: `${kids} mục con đổi theo mục cha. Sau đó chỉ Học vụ đổi được set này. Buổi đã thêm vẫn mở được.`,
        confirmLabel: 'Khóa cả set',
      });
      if (!r.ok) return false;
    } else {
      const u = await lib.usage(it.id).catch(() => null);
      const classes = u?.classes.length ?? 0;
      if (classes || it.inCurriculum) {
        const r = await confirmDialog({
          title: `Khóa "${it.title}"?`,
          body: [
            classes ? `Mục đang được dùng ở ${classes} lớp.` : '',
            'Khóa lại thì đồng nghiệp không còn thấy trong thư viện; buổi đã thêm vẫn mở được.',
            it.inCurriculum ? 'Mục đang nằm trong giáo trình: lớp dùng giáo trình vẫn thấy.' : '',
          ]
            .filter(Boolean)
            .join(' '),
          confirmLabel: 'Khóa',
        });
        if (!r.ok) return false;
      }
    }
  } else if (manager && kids) {
    const r = await confirmDialog({
      title: `Công khai cả set "${it.title}"?`,
      body: `${kids} mục con đổi theo mục cha. Sau đó chỉ Học vụ đổi được set này. ${WARN}`,
      confirmLabel: 'Công khai cả set',
    });
    if (!r.ok) return false;
  } else {
    // Mục cha còn mục con đang khóa: chọn mở cả set hay chỉ mục cha.
    const locked = kids
      ? ((await lib.setOf(it.id).catch(() => null))?.children.filter(
          (k) => k.visibility === 'private',
        ).length ?? 0)
      : 0;
    const r = await confirmDialog({
      title: `Chia sẻ "${it.title}"?`,
      body: locked
        ? `${WARN} Set còn ${locked} mục con đang khóa; không mở thì đồng nghiệp không thấy các mục đó.`
        : WARN,
      confirmLabel: locked ? 'Mở khóa cả set' : 'Chia sẻ',
      ...(locked ? { extraLabel: 'Chỉ mục cha' } : {}),
    });
    if (!r.ok) return false;
    withSet = !!locked && !r.extra;
  }
  const res = await lib.share(it.id, it.visibility !== 'public', {
    set: withSet,
    client: clientId(),
  });
  const many = res.changed > 1 ? ` (${res.changed} mục)` : '';
  toast(
    res.visibility === 'public'
      ? `Đã mở khóa "${it.title}"${many}: đồng nghiệp thấy và dùng được.`
      : res.visibility === 'curriculum'
        ? `Đã ẩn "${it.title}" khỏi thư viện${many}; lớp dùng giáo trình vẫn thấy.`
        : `Đã khóa "${it.title}"${many}.`,
  );
  return true;
}

/** Xóa vào Thùng rác: hỏi kèm số buổi và set đang dùng. */
export async function trashEntry(lib: LibApi, it: LibEntry) {
  const sessions = (await lib.usage(it.id).catch(() => null))?.sessionCount ?? 0;
  const r = await confirmDialog({
    title: `Xóa "${it.title}"?`,
    body: [
      `Mục vào Thùng rác, giữ ${TRASH_DAYS} ngày rồi mới bị xóa hẳn.`,
      sessions ? `Đang dùng ở ${sessions} buổi; các buổi đó sẽ không mở được mục này.` : '',
      it.allChildren ? `${it.allChildren} mục con vẫn còn, chỉ mất liên kết.` : '',
      it.parent ? `Mục đang là mục con của "${it.parent.title}" và sẽ bị bỏ khỏi set.` : '',
    ]
      .filter(Boolean)
      .join(' '),
    confirmLabel: 'Xóa',
    danger: true,
  });
  if (!r.ok) return false;
  await lib.deleteItem(it.id, clientId());
  toast(`Đã chuyển "${it.title}" vào Thùng rác.`);
  return true;
}

/** Xóa nhiều mục vào Thùng rác: một hộp xác nhận ghi số mục và số buổi đang dùng. */
export async function trashMany(lib: LibApi, list: LibEntry[]) {
  if (!list.length) return false;
  const uses = await Promise.all(list.map((it) => lib.usage(it.id).catch(() => null)));
  const sessions = uses.reduce((n, u) => n + (u?.sessionCount ?? 0), 0);
  const r = await confirmDialog({
    title: `Xóa ${list.length} mục đã chọn?`,
    body: [
      `Các mục vào Thùng rác, giữ ${TRASH_DAYS} ngày rồi mới bị xóa hẳn.`,
      sessions ? `Đang dùng ở ${sessions} buổi; các buổi đó sẽ không mở được những mục này.` : '',
      list.some((it) => it.allChildren || it.parent)
        ? 'Mục con vẫn còn, chỉ mất liên kết với mục cha đã xóa.'
        : '',
    ]
      .filter(Boolean)
      .join(' '),
    confirmLabel: `Xóa ${list.length} mục`,
    danger: true,
  });
  if (!r.ok) return false;
  for (const it of list) await lib.deleteItem(it.id, clientId());
  toast(`Đã chuyển ${list.length} mục vào Thùng rác.`);
  return true;
}

export async function renameEntry(lib: LibApi, it: LibEntry) {
  const r = await confirmDialog({
    title: 'Đổi tên',
    input: { label: 'Tên', value: it.title },
    confirmLabel: 'Lưu',
  });
  if (!r.ok || !r.value.trim()) return false;
  await lib.rename(it.id, r.value.trim());
  toast('Đã đổi tên.');
  return true;
}

/** Xuất bài app ra tệp JSON (tài nguyên nhúng lại để tệp tự đủ). */
export async function exportEntry(lib: LibApi, id: string) {
  const course = await lib.course(id);
  if (!course) throw new Error('Không đọc được bài.');
  const { course: full, missing } = await inlineAssets(await themed(course));
  downloadText(`${safeFilename(full.title)}.json`, exportCourseJson(full));
  if (missing.length) toast(`Không tải được ${missing.length} tài nguyên.`, 'warn');
}
