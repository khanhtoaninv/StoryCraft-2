// Phân quyền theo vai trò và theo trường (KIEN-TRUC.md mục 7.1). Bảng PERMS chép đúng từng ô của bảng
// 7.1; kiểm `server/test/m11-quyen.test.ts` so hai bảng. Không import mã Worker (chạy được trong Node).

export type Role = 'sys_admin' | 'school_admin' | 'author' | 'teacher' | 'student';
export const ROLES: Role[] = ['sys_admin', 'school_admin', 'author', 'teacher', 'student'];
/** Vai trò người lớn gán được trong một trường (bảng `memberships`). */
export const SCHOOL_ROLES = ['school_admin', 'author', 'teacher'] as const;
export type SchoolRole = (typeof SCHOOL_ROLES)[number];
export const ROLE_LABEL: Record<Role, string> = {
  sys_admin: 'Quản trị hệ thống',
  school_admin: 'Quản trị trường',
  author: 'Người soạn',
  teacher: 'Giáo viên',
  student: 'Học sinh',
};

/**
 * Giá trị một ô: `yes` = Có; `view` = Xem; `T` = cả trường; `L` = lớp mình dạy; `M` = của mình;
 * `none` = —. Các ô có điều kiện riêng: `T_log` (cả trường, ghi nhật ký), `T_proc` (theo quy trình
 * trường, ghi nhật ký), `anon` (chỉ số ẩn danh nhiều trường), `live` (buổi của lớp mình, khi đang diễn
 * ra), `self` (phần nói về mình).
 */
export type Cell =
  'yes' | 'view' | 'T' | 'L' | 'M' | 'none' | 'T_log' | 'T_proc' | 'anon' | 'live' | 'self';

export type Action =
  | 'school.create'
  | 'school.manage'
  | 'course.author'
  | 'course.status'
  | 'session.teach'
  | 'session.join'
  | 'results.student'
  | 'report.view'
  | 'consent.record'
  | 'recording.open'
  | 'accesslog.view'
  | 'company.content'
  | 'note.own';

type Row = Record<Role, Cell>;
const r = (sys: Cell, sa: Cell, au: Cell, te: Cell, st: Cell): Row => ({
  sys_admin: sys,
  school_admin: sa,
  author: au,
  teacher: te,
  student: st,
});

/** Bảng 7.1, theo đúng thứ tự hàng. `label` là chữ ở cột "Hành động" của bảng. */
export const PERMS: { action: Action; label: string; cells: Row }[] = [
  {
    action: 'school.create',
    label: 'Tạo trường, cấp quản trị trường',
    cells: r('yes', 'none', 'none', 'none', 'none'),
  },
  {
    action: 'school.manage',
    label: 'Quản lý khối, lớp, học sinh, tài khoản',
    cells: r('none', 'T', 'none', 'none', 'none'),
  },
  { action: 'course.author', label: 'Soạn bài, tạo nháp', cells: r('none', 'T', 'T', 'M', 'none') },
  {
    action: 'course.status',
    label: 'Hoàn thành / mở khóa / bản mới',
    cells: r('none', 'T', 'M', 'M', 'none'),
  },
  {
    action: 'session.teach',
    label: 'Dạy (mở buổi)',
    cells: r('none', 'none', 'none', 'L', 'none'),
  },
  {
    action: 'session.join',
    label: 'Vào buổi, làm bài',
    cells: r('none', 'none', 'none', 'none', 'live'),
  },
  {
    action: 'results.student',
    label: 'Xem kết quả từng học sinh',
    cells: r('none', 'T_log', 'none', 'L', 'none'),
  },
  {
    action: 'report.view',
    label: 'Xem báo cáo tổng hợp',
    cells: r('anon', 'T', 'none', 'L', 'none'),
  },
  {
    action: 'consent.record',
    label: 'Ghi nhận đồng ý',
    cells: r('none', 'T', 'none', 'none', 'none'),
  },
  {
    action: 'recording.open',
    label: 'Mở bản ghi lớp (mốc 14)',
    cells: r('none', 'T_proc', 'none', 'M', 'none'),
  },
  {
    action: 'accesslog.view',
    label: 'Xem nhật ký truy cập',
    cells: r('none', 'T', 'none', 'self', 'none'),
  },
  {
    action: 'company.content',
    label: 'Kho công ty, nội dung game',
    cells: r('yes', 'view', 'view', 'view', 'none'),
  },
  { action: 'note.own', label: 'Take note', cells: r('none', 'none', 'M', 'M', 'none') },
];

/**
 * Quyền thêm, không có trong bảng 7.1 (lấy từ cột "Ai xem" của KIEN-TRUC 4.2 và K3):
 * - `school.read`: khối, lớp, thông tin trường: mọi thành viên trường.
 * - `students.read`: danh sách học sinh: giáo viên dạy lớp đó, quản trị trường.
 * - `students.pin`: đặt lại PIN: giáo viên dạy lớp đó, quản trị trường (K3).
 * - `curriculum.edit` (đợt 7): tạo, sửa, xóa Giáo trình của trường: quản trị trường, người soạn. Giáo viên
 *   xem và dạy từ giáo trình.
 * - `template.share` (đợt 7): chia sẻ mẫu cho cả trường ("mẫu của trường do người soạn chia sẻ"); quản
 *   trị trường gỡ được mẫu trường của người khác.
 * - `consent.status` (đợt 8): xem trạng thái đồng ý của lớp: quản trị trường (kèm bằng chứng), giáo viên
 *   dạy lớp đó (chỉ có / không, KIEN-TRUC 4.2 cột "Ai xem").
 */
export type ExtraAction =
  | 'school.read'
  | 'students.read'
  | 'students.pin'
  | 'curriculum.edit'
  | 'template.share'
  | 'consent.status';
export const EXTRA: Record<ExtraAction, Row> = {
  'school.read': r('none', 'T', 'T', 'T', 'none'),
  'students.read': r('none', 'T', 'none', 'L', 'none'),
  'students.pin': r('none', 'T', 'none', 'L', 'none'),
  'curriculum.edit': r('none', 'T', 'T', 'none', 'none'),
  'template.share': r('none', 'T', 'M', 'none', 'none'),
  'consent.status': r('none', 'T', 'none', 'L', 'none'),
};

export interface Principal {
  userId: string;
  sysAdmin: boolean;
  /** Vai trò trong trường đang xét (rỗng nếu không thuộc trường). */
  roles: SchoolRole[];
  /** Lớp người này dạy trong trường đang xét. */
  classes: string[];
}
export interface Target {
  classId?: string;
  ownerId?: string;
  /** Chỉ xem (ô `view` chỉ cho xem). */
  read?: boolean;
}

export function cellOf(action: Action | ExtraAction, role: Role): Cell {
  const extra = (EXTRA as Record<string, Row>)[action];
  if (extra) return extra[role];
  return PERMS.find((p) => p.action === action)!.cells[role];
}

function grant(cell: Cell, p: Principal, t: Target): boolean {
  switch (cell) {
    case 'yes':
    case 'T':
    case 'T_log':
    case 'T_proc':
    case 'anon':
      return true;
    case 'view':
      return !!t.read;
    case 'L':
      return t.classId === undefined || p.classes.includes(t.classId);
    case 'M':
    case 'self':
      return t.ownerId === undefined || t.ownerId === p.userId;
    default:
      return false;
  }
}

/** Người lớn `p` có được làm `action` trên `t` (trong trường đang xét) không. Học sinh kiểm riêng. */
export function can(p: Principal, action: Action | ExtraAction, t: Target = {}): boolean {
  const roles: Role[] = [...p.roles, ...(p.sysAdmin ? (['sys_admin'] as Role[]) : [])];
  return roles.some((role) => grant(cellOf(action, role), p, t));
}
