// Việc trên một mục thư viện dùng chung giữa thẻ (Thư viện) và trang Chi tiết tài nguyên: nhân bản, bản mới,
// sửa mô tả, gỡ khỏi thư viện; ảnh đại diện theo loại. Mỗi việc tự báo kết quả; trả true khi đã đổi dữ liệu.
import { KIND_NAME, type ItemKind, type LibApi } from '../core/serverLib';
import { newId } from '../core/ids';
import { confirmDialog, toast } from '../ui/overlay';
import { go } from './accountRoutes';
import { newCourseRev, setWhere, storage } from './ctx';

/** Chạy một việc, lỗi thì báo bằng toast. */
export async function guard(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (e) {
    toast(`Không thực hiện được: ${(e as Error).message}`, 'error');
  }
}

export const resourceHash = (id: string) => `#/thu-vien/${encodeURIComponent(id)}`;

/** Mở trình soạn một bài của tài khoản. */
export async function editCourse(id: string) {
  await setWhere('account');
  go(`#/c/${encodeURIComponent(id)}`);
}

/** S0: người không phải chủ bài chỉ xem / dạy và nhân bản về Của tôi (bản sao nháp, sửa thoải mái). */
export async function cloneCourse(it: { id: string; title: string }) {
  await setWhere('account');
  const src = await storage.load(it.id);
  if (!src) throw new Error('Không đọc được bài.');
  const id = newId('c');
  await storage.save({
    ...structuredClone(src),
    id,
    title: `${src.title} (bản sao)`,
    status: 'draft',
    doneAt: null,
    rev: 1,
    from: null,
  });
  toast(`Đã nhân bản "${it.title}" về Của tôi.`);
  go(`#/c/${encodeURIComponent(id)}`);
}

export async function newRevision(it: { id: string; title: string; rev: number }) {
  await setWhere('account');
  const id = await newCourseRev(it.id);
  toast(`Đã tạo bản ${it.rev + 1} của "${it.title}" trong Của tôi.`);
  go(`#/c/${encodeURIComponent(id)}`);
}

export async function unpublishItem(lib: LibApi, it: { id: string; title: string }) {
  // S1b: trước khi gỡ thấy mục đang dùng ở đâu.
  const u = await lib.usage(it.id).catch(() => null);
  const where = u
    ? `Đang dùng ở ${u.classes.length} lớp, ${u.curricula.length} giáo trình${
        u.curricula.length ? ` (${u.curricula.map((x) => x.name).join(', ')})` : ''
      }.`
    : '';
  const r = await confirmDialog({
    title: `Gỡ "${it.title}" khỏi thư viện chung?`,
    body: `${where} Mục về "Đề nghị sửa" của người soạn kèm ghi chú. Giáo trình trỏ tới mục này sẽ báo thiếu bài cho tới khi duyệt lại.`,
    input: { label: 'Ghi chú cho người soạn', value: '' },
    confirmLabel: 'Gỡ khỏi thư viện',
    danger: true,
  });
  if (!r.ok) return false;
  await lib.review(it.id, 'unpublish', r.value);
  toast(`Đã gỡ "${it.title}".`);
  return true;
}

export async function editItemInfo(
  lib: LibApi,
  it: {
    id: string;
    title: string;
    grade?: string | null;
    topic?: string | null;
    minutes?: number | null;
    description?: string | null;
  },
) {
  const d = await confirmDialog({
    title: `Thông tin mô tả: ${it.title}`,
    fields: [
      { label: 'Khối (ví dụ Khối 4)', value: it.grade ?? '' },
      { label: 'Chủ đề', value: it.topic ?? '' },
      { label: 'Thời lượng (phút)', value: it.minutes ? String(it.minutes) : '' },
      { label: 'Mô tả ngắn', value: it.description ?? '' },
    ],
    confirmLabel: 'Lưu',
  });
  if (!d.ok) return false;
  const [grade, topic, minutes, description] = d.values ?? [];
  await lib.setInfo(it.id, {
    grade: grade ?? '',
    topic: topic ?? '',
    minutes: Number(minutes) || null,
    description: description ?? '',
  });
  toast('Đã lưu thông tin mô tả.');
  return true;
}

/** Nét vẽ theo loại tài nguyên (khung 24 × 24, nét 1,5 px như bộ icon của app). */
const KIND_PATH: Record<ItemKind, string> = {
  course: 'M3 5h18v12H3zM8 21h8M12 17v4M10 8l5 3-5 3z',
  storyline: 'M4 4h16v16H4zM4 9h16M9 9v11',
  pdf: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7',
  video: 'M3 6h13v12H3zM16 10l5-3v10l-5-3z',
  audio: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M9 9h.01',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  html: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
};

/** Ảnh đại diện theo loại (không để ô xám trống). */
export function KindCover({ kind }: { kind: ItemKind }) {
  return (
    <span className="kho-card__cover" data-kind={kind}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={KIND_PATH[kind]} />
      </svg>
      <span>{KIND_NAME[kind]}</span>
    </span>
  );
}
