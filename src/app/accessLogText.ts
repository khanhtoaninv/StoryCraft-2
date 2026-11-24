// Nhật ký truy cập viết bằng lời (S0 phiên 47): "Lan xem hồ sơ em An"; gộp lượt trùng trong 10 phút (cùng
// người, cùng việc, cùng đối tượng). Logic thuần để kiểm đơn vị.
export interface LogEntry {
  id: string;
  at: number;
  userId?: string;
  userName: string;
  action: string;
  target: { kind: string; id: string };
  targetName?: string | null;
  note?: unknown;
}
export interface LogLine extends LogEntry {
  /** Số lượt đã gộp (≥ 1). */
  times: number;
  /** Lượt sớm nhất trong nhóm. */
  firstAt: number;
  text: string;
}

const VERB: Record<string, string> = {
  studentGet: 'xem hồ sơ',
  studentRecord: 'xem kết quả học tập của',
  'consent.record': 'ghi nhận đồng ý cho',
  classPins: 'in thẻ (PIN mới) cả lớp',
  studentPin: 'đặt lại PIN của',
  memberRemove: 'gỡ khỏi trường tài khoản',
  gradeDelete: 'xóa khối',
  classDelete: 'xóa lớp',
  studentDelete: 'xóa học sinh',
  classFileDelete: 'xóa tệp của lớp',
  courseDelete: 'xóa hẳn bài',
  curriculumDelete: 'xóa giáo trình',
  templateDelete: 'xóa mẫu',
  storylineDelete: 'xóa bài Storyline',
  restore: 'khôi phục dữ liệu trường',
};
const NOUN: Record<string, string> = { student: 'em', class: 'lớp', user: '', grade: 'khối' };

export function sentence(e: LogEntry): string {
  const who = e.userName || 'Ai đó';
  const verb = VERB[e.action] ?? e.action;
  const name = e.targetName ?? (e.target.kind === 'school' ? '' : `(${e.target.id})`);
  const noun = NOUN[e.target.kind] ?? '';
  const obj =
    e.action === 'classPins'
      ? name
        ? ` ${name}`
        : ''
      : name
        ? ` ${noun ? `${noun} ` : ''}${name}`
        : '';
  return `${who} ${verb}${obj}`.replace(/\s+/g, ' ').trim();
}

const GAP = 10 * 60_000;

/** Gộp lượt trùng liền nhau trong 10 phút. Vào: mới nhất trước (như máy chủ trả). */
export function groupLog(rows: LogEntry[]): LogLine[] {
  const out: LogLine[] = [];
  for (const r of rows) {
    const last = out.at(-1);
    if (
      last &&
      last.userName === r.userName &&
      last.action === r.action &&
      last.target.kind === r.target.kind &&
      last.target.id === r.target.id &&
      last.firstAt - r.at <= GAP
    ) {
      last.times++;
      last.firstAt = r.at;
      continue;
    }
    out.push({ ...r, times: 1, firstAt: r.at, text: sentence(r) });
  }
  return out;
}

/** Lọc theo người, ngày (YYYY-MM-DD giờ máy) và chữ trong tên đối tượng (không phân biệt dấu, hoa thường). */
export function filterLog(
  rows: LogLine[],
  f: { user?: string; date?: string; q?: string },
  localDate: (t: number) => string,
): LogLine[] {
  const fold = (x: string) =>
    x.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const q = fold(f.q?.trim() ?? '');
  return rows.filter(
    (r) =>
      (!f.user || r.userName === f.user) &&
      (!f.date || localDate(r.at) === f.date || localDate(r.firstAt) === f.date) &&
      (!q || fold(r.targetName ?? '').includes(q) || fold(r.text).includes(q)),
  );
}
