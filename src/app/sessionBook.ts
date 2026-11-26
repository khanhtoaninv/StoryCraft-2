// Sổ và báo cáo của một buổi dùng chung giữa tab Hoạt động và tab Báo cáo; chữ gửi phụ huynh.
import { ATT_NAME, HW_NAME, type AttState, type HwState } from './OpsKit';
import { withoutAt, type Person } from './MentionArea';

export interface BookRow {
  studentId: string;
  name: string;
  att: AttState | null;
  hw: { state: HwState; score: number | null; note: string | null } | null;
  score: { score: number | null; max: number | null } | null;
  classScore: number | null;
  homeworkScore: number | null;
  comment: string | null;
}
export interface Report {
  summary: string;
  homework: string;
  issues: string;
  closedAt: number | null;
  taught: { curriculum: number; library: number; student: number };
}

/** Phần chung của buổi gửi phụ huynh (không có nhận xét riêng của em nào). */
export const classLines = (
  report: Pick<Report, 'summary' | 'homework'>,
  lessons: string,
  roster: Person[],
) => [
  ...(lessons ? [{ label: 'Bài học', text: lessons }] : []),
  ...(report.summary.trim()
    ? [{ label: 'Nhận xét chung', text: withoutAt(report.summary.trim(), roster) }]
    : []),
  ...(report.homework.trim()
    ? [{ label: 'Bài tập về nhà', text: withoutAt(report.homework.trim(), roster) }]
    : []),
];

/** Phần gửi phụ huynh của một em: số liệu và nhận xét riêng của em, rồi phần chung. */
export const studentLines = (r: BookRow, shared: { label: string; text: string }[]) => [
  { label: 'Điểm danh', text: r.att ? ATT_NAME[r.att] : 'chưa ghi' },
  ...(r.hw ? [{ label: 'Bài về nhà buổi trước', text: HW_NAME[r.hw.state] }] : []),
  ...(r.homeworkScore != null ? [{ label: 'Điểm bài về nhà', text: `${r.homeworkScore}/10` }] : []),
  ...(r.classScore != null ? [{ label: 'Điểm trên lớp', text: `${r.classScore}/10` }] : []),
  ...(r.score?.score != null ? [{ label: 'Điểm kiểm tra', text: `${r.score.score}/10` }] : []),
  ...(r.comment ? [{ label: 'Nhận xét riêng', text: r.comment }] : []),
  ...shared,
];

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
