// Lưới lịch tuần của "Dùng cho buổi" (SPEC §11.8, bản phác `docs/ban-phac/chuan-ux/lich-tuan-dung-cho-buoi.html`):
// hàng là lớp xếp theo giờ dạy sớm nhất trong tuần (lớp không có buổi xuống cuối), cột là Thứ 2 … Chủ nhật.
// Lớp có hai buổi cùng ngày thì tách thành hai dòng con. Chỉ dựng dữ liệu, không vẽ.
import { addDays, atLocal, localDate, localWeekday } from '../core/schedule';
import type { SessionStatus } from '../core/schedule';

/** Một buổi của lớp, đủ để vẽ ô và quyết ô có bấm được không. */
export interface GridSession {
  id: string;
  at: number;
  status: SessionStatus;
  /** Tên các mục đã gắn vào buổi. */
  titles: string[];
  /** Đã có đúng tài nguyên đang dùng. */
  had: boolean;
  /** Ngày đã qua, buổi nghỉ hoặc đã dạy: khóa trong bảng này. */
  locked: boolean;
}

export interface GridClass {
  sid: string;
  cid: string;
  name: string;
  school: string;
  sessions: GridSession[];
}

export interface GridRow {
  key: string;
  cls: GridClass;
  /** Dòng con thứ mấy của lớp (0 = dòng đầu). */
  line: number;
  /** Lớp không có buổi nào trong tuần. */
  empty: boolean;
  /** 7 ô, Thứ 2 → Chủ nhật; `null` là không có buổi. */
  cells: (GridSession | null)[];
}

/** Ngày (`YYYY-MM-DD`) của bảy cột, bắt đầu từ `monday`. */
export const weekDates = (monday: string) => Array.from({ length: 7 }, (_, i) => addDays(monday, i));

/** Buổi của lớp rơi vào tuần bắt đầu từ `monday`, theo giờ. */
export function inWeek(sessions: GridSession[], monday: string): GridSession[] {
  const from = atLocal(monday, '00:00');
  const to = atLocal(addDays(monday, 7), '00:00');
  return sessions.filter((s) => s.at >= from && s.at < to).sort((a, b) => a.at - b.at);
}

export function buildWeek(classes: GridClass[], monday: string): GridRow[] {
  const keyed = classes.map((cls) => {
    const list = inWeek(cls.sessions, monday);
    return { cls, list, first: list.length ? list[0].at : Infinity };
  });
  keyed.sort(
    (a, b) =>
      (a.first === b.first ? 0 : a.first < b.first ? -1 : 1) ||
      a.cls.name.localeCompare(b.cls.name, 'vi'),
  );
  const rows: GridRow[] = [];
  for (const { cls, list } of keyed) {
    const byDay: GridSession[][] = Array.from({ length: 7 }, () => []);
    for (const s of list) byDay[localWeekday(s.at) - 1].push(s);
    const lines = Math.max(1, ...byDay.map((d) => d.length));
    for (let line = 0; line < lines; line++)
      rows.push({
        key: `${cls.sid}|${cls.cid}|${line}`,
        cls,
        line,
        empty: !list.length,
        cells: byDay.map((d) => d[line] ?? null),
      });
  }
  return rows;
}

/** Tuần kế (n = 1) hoặc trước (n = -1) của tuần bắt đầu từ `monday`. */
export const shiftWeek = (monday: string, n: number) => addDays(monday, n * 7);
export const todayOf = (now: number) => localDate(now);
