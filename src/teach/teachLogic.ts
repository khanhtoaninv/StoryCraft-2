// Phần tính toán thuần của ngăn Quản lớp (mốc 13a): sinh nhật trong tuần, điểm BTVN, vòng quay. Không đụng DOM.
import type { AttState } from '../app/OpsKit';

/** Một học sinh trong ngăn Quản lớp (danh sách lớp ghép với sổ buổi). */
export interface Stu {
  id: string;
  name: string;
  /** dd/mm/yyyy hoặc trống. */
  birth: string;
  att: AttState | null;
  /** Bài về nhà của buổi trước: trạng thái và điểm. */
  hw: 'done' | 'partial' | 'missing' | null;
  hwScore: number | null;
}

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .join('')
    .slice(-2)
    .toUpperCase();
/** Màu avatar theo thứ tự trong lớp (xám khi chưa đến do CSS). */
export const hue = (i: number) => `hsl(${(i * 47) % 360} 45% 48%)`;
/** Tên gọi: từ cuối của họ tên. */
export const lastWord = (name: string) => name.trim().split(/\s+/).slice(-1)[0] ?? name;

/** Thứ Hai 00:00 của tuần chứa `d`. */
export function mondayOf(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
}

/**
 * Sinh nhật rơi vào tuần (thứ Hai tới Chủ nhật) chứa `today`: trả "dd/mm" của ngày đó, không thì null.
 * Ngày sinh 29/02 ở năm không nhuận tính vào 28/02.
 */
export function birthdayThisWeek(birth: string, today = new Date()): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/\d{4}$/.exec(birth.trim());
  if (!m) return null;
  const day = Number(m[1]);
  const mon = Number(m[2]) - 1;
  const mo = mondayOf(today);
  for (let i = 0; i < 7; i++) {
    const d = new Date(mo.getFullYear(), mo.getMonth(), mo.getDate() + i);
    const leapFix = mon === 1 && day === 29 && !isLeap(d.getFullYear());
    if (d.getMonth() === mon && (d.getDate() === day || (leapFix && d.getDate() === 28)))
      return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  return null;
}
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Điểm danh: không → có mặt → muộn → không. */
export const nextAtt = (a: AttState | null): AttState | null =>
  a === null ? 'present' : a === 'present' ? 'late' : a === 'late' ? null : 'present';

/** Có mặt (kể cả muộn) tính vào sĩ số "đi học". */
export const isIn = (a: AttState | null) => a === 'present' || a === 'late';

export const fmtScore = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');

/** Bài về nhà đã nộp (làm đủ hoặc một phần). */
export const submitted = (s: Stu) => s.hw === 'done' || s.hw === 'partial';
/** Chữ hiện ở cột điểm của danh sách BTVN. */
export function hwText(s: Stu) {
  if (!submitted(s)) return 'chưa nộp';
  return s.hwScore == null ? 'chờ chấm' : `${fmtScore(s.hwScore)}/10`;
}
/** Thống kê một thẻ BTVN: số nộp, số đã chấm, điểm trung bình, cột phân bố 0–1, 2–3, 4–5, 6–7, 8–9, 10. */
export function hwStats(list: Stu[]) {
  const sub = list.filter(submitted).length;
  const graded = list.filter((s) => submitted(s) && s.hwScore != null);
  const avg = graded.length ? graded.reduce((t, s) => t + s.hwScore!, 0) / graded.length : null;
  const bins = [0, 0, 0, 0, 0, 0];
  for (const s of graded) bins[Math.min(5, Math.floor(s.hwScore! / 2))]!++;
  return { sub, graded: graded.length, avg, bins };
}

/** Mục của vòng quay. `id` ổn định để "không quay trùng". */
export interface WheelItem {
  id: string;
  t: string;
  /** Số thứ tự trong lớp (để lấy màu avatar); chỉ ở vòng học sinh. */
  i?: number;
  name?: string;
}
export function wheelItems(
  kind: 'stu' | 'num',
  n: number,
  noRep: boolean,
  won: string[],
  present: { id: string; name: string; i: number }[],
): WheelItem[] {
  const all: WheelItem[] =
    kind === 'stu'
      ? present.map((p) => ({ id: p.id, t: lastWord(p.name), i: p.i, name: p.name }))
      : Array.from({ length: n }, (_, k) => ({ id: String(k + 1), t: String(k + 1) }));
  return noRep ? all.filter((x) => !won.includes(x.id)) : all;
}

/** Góc cuối của vòng quay để kim dừng giữa múi `k` trong `count` múi (quay 5 vòng, lệch ngẫu nhiên nhẹ). */
export function spinAngle(k: number, count: number, jitter = 0) {
  const a = 360 / count;
  return 360 * 5 - (k + 0.5) * a + jitter * a * 0.6;
}
