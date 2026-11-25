// Luật dữ liệu danh sách lớp (mốc 11 đợt 3, 4): dùng chung cho app (báo lỗi trước khi lưu) và máy chủ
// (kiểm lại khi ghi). Không phụ thuộc giao diện.

export const NAME_MAX = 80;

export interface RowError {
  /** Số dòng trong tệp (1 = dòng đầu tiên có dữ liệu sau dòng tiêu đề), hoặc thứ tự trong danh sách. */
  row: number;
  message: string;
}

const norm = (s: string) => s.normalize('NFC').trim().replace(/\s+/g, ' ');
const key = (s: string) => norm(s).toLocaleLowerCase('vi');

export const cleanName = norm;

/**
 * Kiểm danh sách tên học sinh định thêm vào một lớp: trống, quá dài, trùng trong danh sách hoặc với lớp.
 * `lines`: số dòng theo tệp của từng tên (để báo "dòng 5" đúng như trong Excel); mặc định 1, 2, 3…
 */
export function checkStudentNames(
  names: string[],
  existing: string[] = [],
  lines?: number[],
): RowError[] {
  const errors: RowError[] = [];
  const seen = new Map<string, number>();
  const old = new Set(existing.map(key));
  names.forEach((raw, i) => {
    const row = lines?.[i] ?? i + 1;
    const name = norm(raw);
    if (!name) return errors.push({ row, message: 'Thiếu họ tên.' });
    if (name.length > NAME_MAX)
      return errors.push({ row, message: `Họ tên dài quá ${NAME_MAX} ký tự.` });
    const k = key(name);
    if (old.has(k)) return errors.push({ row, message: `"${name}" đã có trong lớp.` });
    const first = seen.get(k);
    if (first) return errors.push({ row, message: `"${name}" trùng với dòng ${first}.` });
    seen.set(k, row);
  });
  return errors;
}

/** Vai trò người lớn theo trường (bản 3.0, KIEN-TRUC 12.2): Vận hành, giáo viên. */
export type StaffRole = 'ops' | 'teacher';
export interface StaffRow {
  name: string;
  email: string;
  role: StaffRole;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (s: string) => EMAIL.test(s.trim());

/**
 * Chữ ở cột "Vai trò" của tệp → vai trò. Trống thì là giáo viên. Tên cũ của bản 2 vẫn nhận: "người soạn"
 * thành giáo viên, "quản trị trường" thành Vận hành (KIEN-TRUC 12.6).
 */
export function parseStaffRole(raw: string): StaffRole | null {
  const k = key(raw ?? '');
  if (!k || k === 'giáo viên' || k === 'gv' || k === 'teacher') return 'teacher';
  if (k === 'người soạn' || k === 'soạn bài' || k === 'author') return 'teacher';
  if (
    k === 'vận hành' ||
    k === 'điều hành' ||
    k === 'ops' ||
    k === 'quản trị trường' ||
    k === 'quản trị'
  )
    return 'ops';
  if (k === 'school_admin') return 'ops';
  return null;
}

export function checkStaffRows(rows: { name: string; email: string; role: string }[]): {
  rows: StaffRow[];
  errors: RowError[];
} {
  const errors: RowError[] = [];
  const out: StaffRow[] = [];
  const seen = new Map<string, number>();
  rows.forEach((r, i) => {
    const row = i + 1;
    const name = norm(r.name ?? '');
    const email = (r.email ?? '').trim().toLowerCase();
    const role = parseStaffRole(r.role ?? '');
    if (!name) return errors.push({ row, message: 'Thiếu họ tên.' });
    if (!isEmail(email)) return errors.push({ row, message: `Email "${email}" không hợp lệ.` });
    if (!role) return errors.push({ row, message: `Vai trò "${r.role}" không có.` });
    const first = seen.get(email);
    if (first) return errors.push({ row, message: `Email trùng với dòng ${first}.` });
    seen.set(email, row);
    out.push({ name, email, role });
  });
  return { rows: errors.length ? [] : out, errors };
}

/**
 * Link trên QR (mốc 12 đợt 6, P6). Không bao giờ chứa PIN.
 * - Thẻ học sinh: trường + mã học sinh (`#/hoc?t=…&s=…`); dùng thay cho chọn tên sau khi có mã buổi.
 * - Màn giáo viên: mã buổi (`#/hoc?c=…`); quét thì mở danh sách tên của buổi.
 */
export function cardLink(origin: string, schoolId: string, studentId: string): string {
  return `${origin}/#/hoc?t=${encodeURIComponent(schoolId)}&s=${encodeURIComponent(studentId)}`;
}
export function sessionLink(origin: string, code: string): string {
  return `${origin}/#/hoc?c=${encodeURIComponent(code)}`;
}

export interface LearnLink {
  /** Mã buổi 6 số. */
  code: string | null;
  school: string | null;
  student: string | null;
}
/** Đọc lại link trên QR (hoặc địa chỉ trang). Sai dạng thì trả `null`. */
export function parseLearnLink(text: string): LearnLink | null {
  const m = /#\/hoc\?(.*)$/.exec(text.trim());
  if (!m) return null;
  const q = new URLSearchParams(m[1]);
  const code = q.get('c');
  if (code !== null && !/^\d{6}$/.test(code)) return null;
  const student = q.get('s') || null;
  const school = q.get('t') || null;
  if (!code && !(student && school)) return null;
  return { code: code || null, school, student };
}

// ---------- hồ sơ học sinh theo trường (mốc 12 đợt 4) ----------

/** Một dòng tệp học sinh: họ tên, ngày sinh, phụ huynh, điện thoại, lớp (không bắt buộc). */
export interface StudentRow {
  name: string;
  birth: string;
  parent: string;
  phone: string;
  className: string;
}

/** Ngày sinh về dạng `dd/mm/yyyy` (nhận `d/m/yyyy`, `dd-mm-yyyy`, `yyyy-mm-dd`); trống → ''; sai → null. */
export function normBirth(raw: string): string | null {
  const s = (raw ?? '').trim();
  if (!s) return '';
  let d: number, m: number, y: number;
  let x = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  if (x) [d, m, y] = [Number(x[1]), Number(x[2]), Number(x[3])];
  else if ((x = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s)))
    [y, m, d] = [Number(x[1]), Number(x[2]), Number(x[3])];
  else return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  if (y < 1990 || y > 2100) return null;
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

/** Khóa nhận ra cùng một học sinh trong trường: họ tên (không phân biệt hoa thường) + ngày sinh. */
export const studentKey = (name: string, birth: string) => `${key(name)}|${normBirth(birth) ?? ''}`;

/**
 * Kiểm tệp học sinh của trường (bỏ cột lớp bắt buộc, trùng kiểm theo trường). Dòng cùng họ tên và ngày sinh
 * không phải lỗi: gộp thành một hồ sơ nhiều lớp (`merges`: dòng nào gộp vào dòng nào). `classNames`: tên lớp
 * đang mở của trường (null = không kiểm, ví dụ ở app khi chưa tải danh sách lớp).
 */
export function checkStudentRows(
  rows: StudentRow[],
  classNames: string[] | null,
  lines?: number[],
): { errors: RowError[]; merges: { row: number; into: number }[] } {
  const errors: RowError[] = [];
  const merges: { row: number; into: number }[] = [];
  const seen = new Map<string, number>();
  const classes = classNames ? new Set(classNames.map(key)) : null;
  rows.forEach((r, i) => {
    const row = lines?.[i] ?? i + 1;
    const name = norm(r.name ?? '');
    if (!name) return errors.push({ row, message: 'Thiếu họ tên.' });
    if (name.length > NAME_MAX)
      return errors.push({ row, message: `Họ tên dài quá ${NAME_MAX} ký tự.` });
    if (normBirth(r.birth) === null)
      return errors.push({ row, message: `Ngày sinh "${r.birth}" không đúng (dd/mm/yyyy).` });
    const cls = norm(r.className ?? '');
    if (cls && classes && !classes.has(key(cls)))
      return errors.push({ row, message: `Không có lớp "${cls}" đang mở.` });
    const k = studentKey(name, r.birth);
    const first = seen.get(k);
    if (first !== undefined) merges.push({ row, into: first });
    else seen.set(k, row);
  });
  return { errors, merges };
}
