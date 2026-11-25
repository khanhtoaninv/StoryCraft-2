// Phân quyền bản 3.0 (KIEN-TRUC.md mục 12.4; mốc 12 đợt 1). Bảng PERMS chép đúng từng ô của bảng 12.4;
// kiểm `server/test/m12-quyen.test.ts` so hai bảng. Không import mã Worker (chạy được trong Node).
//
// Năm vai trò: Admin (`users.sys_admin`), Học vụ (`users.is_academic`, toàn hệ thống), Vận hành
// (`memberships.role = ops`, theo trường), Giáo viên (`memberships.role = teacher`), Học sinh (không đăng
// nhập). Một người có thể giữ nhiều vai (ví dụ Học vụ + Vận hành): quyền là hợp của các vai, không hơn.

export type Role = 'admin' | 'academic' | 'ops' | 'teacher' | 'student';
/** Thứ tự cột của bảng 12.4. */
export const ROLES: Role[] = ['admin', 'academic', 'ops', 'teacher', 'student'];
/** Vai trò người lớn gán theo trường (bảng `memberships`). */
export const SCHOOL_ROLES = ['ops', 'teacher'] as const;
export type SchoolRole = (typeof SCHOOL_ROLES)[number];
export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Admin',
  academic: 'Học vụ',
  ops: 'Vận hành',
  teacher: 'Giáo viên',
  student: 'Học sinh',
};

/**
 * Giá trị một ô. Phạm vi: `H` = toàn hệ thống; `T` = cả trường (các trường được giao); `T_log` = cả trường,
 * ghi nhật ký; `preview` = chỉ xem trước báo cáo giữa / cuối kỳ (mốc 15); `L` = lớp chủ nhiệm; `LB` = lớp
 * chủ nhiệm hoặc buổi / phiên được phân dạy thay (còn hạn); `M` = của mình; `self` = phần nói về mình;
 * `live` = buổi / phiên có tên mình, khi đang dạy; `none` = —.
 */
export type Cell = 'H' | 'T' | 'T_log' | 'preview' | 'L' | 'LB' | 'M' | 'self' | 'live' | 'none';

export type Action =
  | 'school.create'
  | 'library.manage'
  | 'course.author'
  | 'people.manage'
  | 'class.manage'
  | 'remedial.manage'
  | 'class.viewAll'
  | 'session.teach'
  | 'class.log'
  | 'student.note'
  | 'report.make'
  | 'remedial.nominate'
  | 'remedial.view'
  | 'session.join'
  | 'privacy'
  | 'students.data';

type Row = Record<Role, Cell>;
const r = (ad: Cell, ac: Cell, op: Cell, te: Cell, st: Cell): Row => ({
  admin: ad,
  academic: ac,
  ops: op,
  teacher: te,
  student: st,
});

/** Bảng 12.4, theo đúng thứ tự hàng. `label` là chữ ở cột "Hành động" của bảng. */
export const PERMS: { action: Action; label: string; cells: Row }[] = [
  {
    action: 'school.create',
    label: 'Lập trường, gán vai Học vụ / Vận hành',
    cells: r('H', 'none', 'none', 'none', 'none'),
  },
  {
    action: 'library.manage',
    label: 'Duyệt bài, quản thư viện chung, giáo trình, mẫu báo cáo',
    cells: r('H', 'H', 'none', 'none', 'none'),
  },
  {
    action: 'course.author',
    label: 'Soạn bài, tạo nháp, trình duyệt',
    cells: r('none', 'none', 'none', 'M', 'none'),
  },
  {
    action: 'people.manage',
    label:
      'Tạo, sửa, ngừng, xóa giáo viên; quản hồ sơ học sinh và liên hệ phụ huynh (không xóa học sinh)',
    cells: r('none', 'none', 'T', 'none', 'none'),
  },
  {
    action: 'class.manage',
    label: 'Lập lớp, gán giáo trình, lập lịch, phân công chủ nhiệm / dạy thay',
    cells: r('none', 'none', 'T', 'none', 'none'),
  },
  {
    action: 'remedial.manage',
    label: 'Lập, sửa, xóa phiên phụ đạo; quản sổ phụ đạo',
    cells: r('none', 'none', 'T', 'none', 'none'),
  },
  {
    action: 'class.viewAll',
    label: 'Xem mọi lớp trong trường',
    cells: r('none', 'none', 'T', 'none', 'none'),
  },
  {
    action: 'session.teach',
    label: 'Dạy, nhập, sửa buổi',
    cells: r('none', 'none', 'none', 'LB', 'none'),
  },
  {
    action: 'class.log',
    label: 'Xem nhật ký giảng dạy, hồ sơ học sinh của lớp',
    cells: r('none', 'none', 'T', 'LB', 'none'),
  },
  {
    action: 'student.note',
    label: 'Ghi chú học sinh (chỉ thêm)',
    cells: r('none', 'none', 'none', 'LB', 'none'),
  },
  {
    action: 'report.make',
    label: 'Làm báo cáo, nhận xét, gửi phụ huynh',
    cells: r('none', 'none', 'preview', 'LB', 'none'),
  },
  {
    action: 'remedial.nominate',
    label: 'Đề cử phụ đạo',
    cells: r('none', 'none', 'T', 'L', 'none'),
  },
  {
    action: 'remedial.view',
    label: 'Xem mạch phụ đạo của em',
    cells: r('none', 'none', 'T', 'LB', 'none'),
  },
  {
    action: 'session.join',
    label: 'Vào buổi, làm bài',
    cells: r('none', 'none', 'none', 'none', 'live'),
  },
  {
    action: 'privacy',
    label: 'Ghi nhận đồng ý; xem nhật ký truy cập; mở bản ghi lớp',
    cells: r('none', 'none', 'T', 'M', 'none'),
  },
  {
    action: 'students.data',
    label: 'Xem dữ liệu học sinh',
    cells: r('none', 'none', 'T_log', 'LB', 'none'),
  },
];

/**
 * Quyền thêm, không thành hàng riêng của bảng 12.4 (12.6b, B7, và tách hàng "Ghi nhận đồng ý; xem nhật ký
 * truy cập; mở bản ghi lớp" thành ba quyền để giáo viên chỉ có phần "của mình"):
 * - `school.read`: thông tin trường, khối, lớp của mình, thư viện: mọi thành viên trường.
 * - `library.read`: Thư viện chung, giáo trình (xem): mọi người lớn đã đăng nhập (kiểm ở đường `user`).
 * - `students.read`, `students.pin`, `consent.status`: Vận hành T, Giáo viên L, B (12.6b).
 * - `curriculum.edit`: Học vụ H (Admin thay khi cần, theo hàng 2).
 * - `consent.record`: Vận hành T. `accesslog.view`: Vận hành T, giáo viên phần nói về mình.
 *   `recording.open` (mốc 19): Vận hành T, giáo viên bản ghi của mình.
 * - `note.own`: Take note, "Mẫu của tôi" theo tài khoản (12.1, B1): giáo viên của mình.
 * - `template.share` bỏ (B1): mẫu chung do Học vụ quản (`library.manage`).
 */
export type ExtraAction =
  | 'school.read'
  | 'library.read'
  | 'students.read'
  | 'students.pin'
  | 'consent.status'
  | 'curriculum.edit'
  | 'consent.record'
  | 'accesslog.view'
  | 'recording.open'
  | 'note.own';
export const EXTRA: Record<ExtraAction, Row> = {
  'school.read': r('none', 'none', 'T', 'T', 'none'),
  'library.read': r('H', 'H', 'T', 'T', 'none'),
  'students.read': r('none', 'none', 'T', 'LB', 'none'),
  'students.pin': r('none', 'none', 'T', 'LB', 'none'),
  'consent.status': r('none', 'none', 'T', 'LB', 'none'),
  'curriculum.edit': r('H', 'H', 'none', 'none', 'none'),
  'consent.record': r('none', 'none', 'T', 'none', 'none'),
  'accesslog.view': r('none', 'none', 'T', 'self', 'none'),
  'recording.open': r('none', 'none', 'T_log', 'M', 'none'),
  'note.own': r('none', 'none', 'none', 'M', 'none'),
};

export interface Principal {
  userId: string;
  /** Admin (`users.sys_admin`). */
  admin: boolean;
  /** Học vụ (`users.is_academic`). */
  academic: boolean;
  /** Vai trò trong trường đang xét (rỗng nếu không thuộc trường). */
  roles: SchoolRole[];
  /** Lớp mình chủ nhiệm trong trường đang xét (L). */
  homeroom: string[];
  /** Lớp có buổi mình được phân dạy thay, còn hạn (B; mốc 12 đợt 5). */
  subs: string[];
}
export interface Target {
  classId?: string;
  ownerId?: string;
}

export function cellOf(action: Action | ExtraAction, role: Role): Cell {
  const extra = (EXTRA as Record<string, Row>)[action];
  if (extra) return extra[role];
  return PERMS.find((p) => p.action === action)!.cells[role];
}

function grant(cell: Cell, p: Principal, t: Target): boolean {
  switch (cell) {
    case 'H':
    case 'T':
    case 'T_log':
    case 'preview':
      return true;
    case 'L':
      return t.classId === undefined || p.homeroom.includes(t.classId);
    case 'LB':
      return (
        t.classId === undefined || p.homeroom.includes(t.classId) || p.subs.includes(t.classId)
      );
    case 'M':
    case 'self':
      return t.ownerId === undefined || t.ownerId === p.userId;
    default:
      return false;
  }
}

/** Các vai của người lớn `p` (trong trường đang xét, cộng vai toàn hệ thống). */
export function rolesOf(p: Principal): Role[] {
  return [
    ...(p.admin ? (['admin'] as Role[]) : []),
    ...(p.academic ? (['academic'] as Role[]) : []),
    ...p.roles,
  ];
}

/** Người lớn `p` có được làm `action` trên `t` không. Học sinh kiểm riêng (mã buổi + PIN). */
export function can(p: Principal, action: Action | ExtraAction, t: Target = {}): boolean {
  return rolesOf(p).some((role) => grant(cellOf(action, role), p, t));
}
