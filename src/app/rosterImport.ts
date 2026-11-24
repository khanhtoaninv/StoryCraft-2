// Đọc tệp danh sách (mốc 11 đợt 3, Q5): `.xlsx` (thư viện read-excel-file, tải khi cần) hoặc `.csv`.
// Trả bảng chữ; tìm cột theo dòng tiêu đề ("Họ tên", "Email", "Vai trò"). Số dòng giữ theo tệp để báo lỗi.

import type { StudentRow } from '../core/rosterRules';
import type { ScheduleFileRow } from '../core/schedule';

export type Table = string[][];

/** Đọc CSV: bỏ BOM; dấu phân cách `,` `;` hoặc Tab (đoán theo dòng đầu); hỗ trợ ô trong ngoặc kép. */
export function parseCsv(text: string): Table {
  const src = text.replace(/^\uFEFF/, '');
  const first = src.split(/\r?\n/, 1)[0] ?? '';
  const count = (ch: string) => first.split(ch).length - 1;
  const sep = [',', ';', '\t'].sort((a, b) => count(b) - count(a))[0];
  const rows: Table = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export async function readTable(file: File): Promise<Table> {
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import('read-excel-file/universal');
    const data = await readSheet(file);
    return data.map((r) => r.map((c) => (c === null || c === undefined ? '' : String(c))));
  }
  if (/\.(csv|txt)$/i.test(file.name)) return parseCsv(await file.text());
  throw new Error('Chỉ nhận tệp .xlsx hoặc .csv.');
}

const low = (s: string) => s.normalize('NFC').trim().toLocaleLowerCase('vi');
const isBlank = (r: string[]) => r.every((c) => !c.trim());

function findCol(header: string[], words: string[]) {
  return header.findIndex((h) => words.some((w) => low(h).includes(w)));
}

/** Một cột tên (học sinh). Có dòng tiêu đề chứa "tên" thì lấy cột đó và bỏ dòng tiêu đề. */
export function studentNamesFrom(t: Table): { names: string[]; lines: number[] } {
  const firstRow = t.findIndex((r) => !isBlank(r));
  if (firstRow < 0) return { names: [], lines: [] };
  const col = findCol(t[firstRow], ['họ tên', 'họ và tên', 'tên', 'name']);
  const start = col >= 0 ? firstRow + 1 : firstRow;
  const use =
    col >= 0
      ? col
      : Math.max(
          0,
          t[firstRow].findIndex((c) => c.trim()),
        );
  const names: string[] = [];
  const lines: number[] = [];
  for (let i = start; i < t.length; i++) {
    if (isBlank(t[i])) continue;
    names.push(t[i][use] ?? '');
    lines.push(i + 1);
  }
  return { names, lines };
}

/** Cột "Họ tên", "Email", "Vai trò" (giáo viên / người soạn / quản trị trường). Cần dòng tiêu đề. */
export function staffRowsFrom(t: Table): {
  rows: { name: string; email: string; role: string }[];
  lines: number[];
  missing: string[];
} {
  const h = t.findIndex((r) => !isBlank(r));
  if (h < 0) return { rows: [], lines: [], missing: ['Họ tên', 'Email'] };
  const name = findCol(t[h], ['họ tên', 'họ và tên', 'tên', 'name']);
  const email = findCol(t[h], ['email', 'thư']);
  const role = findCol(t[h], ['vai trò', 'role']);
  const missing = [name < 0 && 'Họ tên', email < 0 && 'Email'].filter(Boolean) as string[];
  if (missing.length) return { rows: [], lines: [], missing };
  const rows = [];
  const lines = [];
  for (let i = h + 1; i < t.length; i++) {
    if (isBlank(t[i])) continue;
    rows.push({
      name: t[i][name] ?? '',
      email: t[i][email] ?? '',
      role: role >= 0 ? (t[i][role] ?? '') : '',
    });
    lines.push(i + 1);
  }
  return { rows, lines, missing };
}

/**
 * Tệp học sinh của trường (mốc 12 đợt 4): cột "Họ tên" (bắt buộc), "Ngày sinh", "Phụ huynh", "Điện thoại",
 * "Lớp" (không bắt buộc). Cần dòng tiêu đề; thiếu cột "Họ tên" thì báo.
 */
export function studentRowsFrom(t: Table): {
  rows: StudentRow[];
  lines: number[];
  missing: string[];
} {
  const h = t.findIndex((r) => !isBlank(r));
  if (h < 0) return { rows: [], lines: [], missing: ['Họ tên'] };
  const name = findCol(t[h], ['họ tên', 'họ và tên', 'tên học sinh', 'name']);
  const birth = findCol(t[h], ['ngày sinh', 'sinh', 'birth']);
  const parent = findCol(t[h], ['phụ huynh', 'cha mẹ', 'parent']);
  const phone = findCol(t[h], ['điện thoại', 'sđt', 'số điện', 'phone']);
  const cls = findCol(t[h], ['lớp', 'class']);
  if (name < 0) return { rows: [], lines: [], missing: ['Họ tên'] };
  const cell = (r: string[], i: number) => (i >= 0 ? (r[i] ?? '').trim() : '');
  const rows: StudentRow[] = [];
  const lines: number[] = [];
  for (let i = h + 1; i < t.length; i++) {
    if (isBlank(t[i])) continue;
    rows.push({
      name: cell(t[i], name),
      birth: cell(t[i], birth),
      parent: cell(t[i], parent),
      phone: cell(t[i], phone),
      className: cell(t[i], cls),
    });
    lines.push(i + 1);
  }
  return { rows, lines, missing: [] };
}

/**
 * Tệp lịch lớp (mốc 12 đợt 5): cột "Lớp", "Thứ", "Giờ", "Số phút", "Nhánh", "Hình thức", "Từ ngày", "Đến ngày".
 * "Nhánh", "Hình thức" không bắt buộc. Cần dòng tiêu đề.
 */
export function scheduleRowsFrom(t: Table): {
  rows: ScheduleFileRow[];
  lines: number[];
  missing: string[];
} {
  const h = t.findIndex((r) => !isBlank(r));
  const need = ['Lớp', 'Thứ', 'Giờ', 'Số phút', 'Từ ngày', 'Đến ngày'];
  if (h < 0) return { rows: [], lines: [], missing: need };
  const col = {
    className: findCol(t[h], ['lớp', 'class']),
    // "Hình thức" cũng chứa chữ "thứ": cột thứ phải bắt đầu bằng "thứ".
    weekday: t[h].findIndex((x) => /^(thứ|weekday)(\s|$)/.test(low(x))),
    start: findCol(t[h], ['giờ', 'bắt đầu', 'start']),
    minutes: findCol(t[h], ['số phút', 'phút', 'minutes']),
    branch: findCol(t[h], ['nhánh', 'giáo trình', 'branch']),
    mode: findCol(t[h], ['hình thức', 'mode']),
    fromDate: findCol(t[h], ['từ ngày', 'from']),
    toDate: findCol(t[h], ['đến ngày', 'until']),
  };
  const missing = need.filter(
    (_, i) => [col.className, col.weekday, col.start, col.minutes, col.fromDate, col.toDate][i] < 0,
  );
  if (missing.length) return { rows: [], lines: [], missing };
  const cell = (r: string[], i: number) => (i >= 0 ? (r[i] ?? '').trim() : '');
  const rows: ScheduleFileRow[] = [];
  const lines: number[] = [];
  for (let i = h + 1; i < t.length; i++) {
    if (isBlank(t[i])) continue;
    rows.push({
      className: cell(t[i], col.className),
      weekday: cell(t[i], col.weekday),
      start: cell(t[i], col.start),
      minutes: cell(t[i], col.minutes),
      branch: cell(t[i], col.branch),
      mode: cell(t[i], col.mode),
      fromDate: cell(t[i], col.fromDate),
      toDate: cell(t[i], col.toDate),
    });
    lines.push(i + 1);
  }
  return { rows, lines, missing: [] };
}

export const SCHEDULE_TEMPLATE =
  'Lớp;Thứ;Giờ;Số phút;Nhánh;Hình thức;Từ ngày;Đến ngày\n3A;2;08:00;90;;Tại lớp;01/09/2026;31/12/2026\n3A;5;08:00;90;;Trực tuyến;01/09/2026;31/12/2026\n';
export const SCHOOL_STUDENT_TEMPLATE =
  'Họ tên;Ngày sinh;Phụ huynh;Điện thoại;Lớp\nNguyễn Văn An;12/03/2017;Nguyễn Thị Hoa;0900000000;\n';
export const STUDENT_TEMPLATE = 'Họ tên\nNguyễn Văn An\nTrần Thị Bình\n';
export const STAFF_TEMPLATE =
  'Họ tên,Email,Vai trò\nNguyễn Thu Hà,ha@truong.edu.vn,Giáo viên\nLê Minh,minh@truong.edu.vn,Người soạn\n';

/** Tải tệp mẫu CSV (có BOM để Excel đọc đúng tiếng Việt). */
export function downloadCsv(name: string, text: string) {
  const url = URL.createObjectURL(new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
