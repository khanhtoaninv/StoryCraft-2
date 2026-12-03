// Lịch lớp, buổi tự sinh, khớp lesson theo nhánh (mốc 12 đợt 5; SPEC §11.4 bản 3.0; KIEN-TRUC 12.2 B5, B6).
// Luật thuần, không đụng máy chủ: máy chủ và app cùng dùng, có kiểm đơn vị (`schedule.test.ts`).
//
// - Lịch lớp là mẫu tuần lặp: thứ + giờ bắt đầu + số phút + các nhánh + hình thức, từ ngày đến ngày (P2).
// - Lưu lịch thì sinh buổi `planned` cho cả khoảng ngày; đổi lịch thì sinh lại các buổi `planned` chưa có dữ
//   liệu, buổi `live` / `done` / `cancelled` và buổi đã chỉnh tay không đụng (P3).
// - Mỗi buổi học các nhánh của mình (trống = nhánh mặc định của lớp). Lesson của buổi tính khi xem: buổi xếp
//   theo giờ, mỗi nhánh lấy lesson kế tiếp chưa dạy, chưa xếp. Buổi nghỉ (`cancelled`) không lấy bài nên bài
//   sau dời theo. Buổi đã bắt đầu thì lesson được ghi cố định (`lesson_ref`), không đổi nữa.
// - Giờ theo múi Việt Nam (UTC+7, không đổi giờ mùa hè).

export const TZ_OFFSET = 7 * 3_600_000;
const DAY = 86_400_000;
/** Giới hạn số buổi một dòng lịch sinh ra (một năm học ~ 52 tuần). */
export const MAX_SLOTS = 400;

export type SessionMode = 'onsite' | 'remote' | 'hybrid';
export const MODES: SessionMode[] = ['onsite', 'remote', 'hybrid'];
export const MODE_NAME: Record<SessionMode, string> = {
  onsite: 'Tại lớp',
  remote: 'Trực tuyến',
  hybrid: 'Kết hợp',
};
export type SessionStatus = 'planned' | 'live' | 'done' | 'cancelled';
export const STATUS_NAME: Record<SessionStatus, string> = {
  planned: 'Theo kế hoạch',
  live: 'Đang dạy',
  done: 'Đã dạy',
  cancelled: 'Nghỉ',
};
/** Thứ theo ISO: 1 = Thứ 2 … 6 = Thứ 7, 7 = Chủ nhật. */
export const WEEKDAY_NAME = ['', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

/** Lesson của một buổi (`sessions.lesson_ref`). `null` = theo lộ trình (tính tự động). */
export type LessonRef =
  | { kind: 'review' }
  | { kind: 'test' }
  | { kind: 'free' }
  | { kind: 'lesson'; items: { branch: string; ref: string }[] };
export const LESSON_KIND_NAME = {
  auto: 'Theo lộ trình',
  review: 'Ôn tập',
  test: 'Kiểm tra',
  free: 'Tự do',
  lesson: 'Bài chọn',
} as const;

export interface ScheduleSpec {
  id: string;
  weekday: number;
  /** `HH:MM`. */
  start: string;
  minutes: number;
  /** Trống = nhánh mặc định của lớp. */
  branchIds: string[];
  mode: SessionMode;
  /** `YYYY-MM-DD`. */
  fromDate: string;
  toDate: string;
  /** Bản 3.2 D5: giai đoạn (1, 2, …); mỗi giai đoạn một mẫu tuần. */
  phase?: number;
}

export interface Slot {
  scheduleId: string;
  at: number;
  minutes: number;
  branchIds: string[];
  mode: SessionMode;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** `YYYY-MM-DD` hợp lệ. */
export function isDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}
/** `HH:MM` (00:00–23:59); nhận `H:MM`, `HHhMM`. Sai → null. */
export function normTime(s: string): string | null {
  const m = /^(\d{1,2})\s*[:hH.]\s*(\d{2})$/.exec((s ?? '').trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return `${pad(+m[1])}:${m[2]}`;
}
/** Ngày `dd/mm/yyyy`, `d/m/yyyy`, `yyyy-mm-dd` → `YYYY-MM-DD`. Sai → null. */
export function normDate(s: string): string | null {
  const t = (s ?? '').trim();
  const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t);
  const ymd = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  const out = dmy
    ? `${dmy[3]}-${pad(+dmy[2])}-${pad(+dmy[1])}`
    : ymd
      ? `${ymd[1]}-${pad(+ymd[2])}-${pad(+ymd[3])}`
      : '';
  return isDate(out) ? out : null;
}
/** Thứ từ chữ: `2`…`7`, `Thứ 2`, `T2`, `CN`, `Chủ nhật` → 1…7. Sai → null. */
export function normWeekday(s: string): number | null {
  const t = (s ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFC')
    .replace(/^thứ\s*|^t(?=\d)/, '');
  if (['cn', 'chủ nhật', 'chu nhat', '8'].includes(t)) return 7;
  const n = Number(t);
  return Number.isInteger(n) && n >= 2 && n <= 7 ? n - 1 : null;
}

/** Mốc giờ (ms) của ngày `YYYY-MM-DD` giờ `HH:MM` ở Việt Nam. */
export function atLocal(date: string, time: string): number {
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  return Date.UTC(y, mo - 1, d, h, mi) - TZ_OFFSET;
}
/** Ngày `YYYY-MM-DD` (giờ Việt Nam) của mốc `ms`. */
export function localDate(ms: number): string {
  const d = new Date(ms + TZ_OFFSET);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
/** Giờ `HH:MM` (giờ Việt Nam) của mốc `ms`. */
export function localTime(ms: number): string {
  const d = new Date(ms + TZ_OFFSET);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
/** Thứ ISO (1 = Thứ 2 … 7 = Chủ nhật) của mốc `ms` ở Việt Nam. */
export function localWeekday(ms: number): number {
  const w = new Date(ms + TZ_OFFSET).getUTCDay();
  return w === 0 ? 7 : w;
}
/** Thứ 2 (`YYYY-MM-DD`) của tuần chứa ngày `date`. */
export function mondayOf(date: string): string {
  const at = atLocal(date, '12:00');
  return localDate(at - (localWeekday(at) - 1) * DAY);
}
export const addDays = (date: string, n: number) => localDate(atLocal(date, '12:00') + n * DAY);

/** Kiểm một dòng lịch; trả câu lỗi đầu tiên hoặc null. */
export function scheduleError(s: Omit<ScheduleSpec, 'id'>): string | null {
  if (!Number.isInteger(s.weekday) || s.weekday < 1 || s.weekday > 7) return 'Thứ không đúng.';
  if (!normTime(s.start)) return 'Giờ bắt đầu không đúng (HH:MM).';
  if (!Number.isInteger(s.minutes) || s.minutes < 10 || s.minutes > 600)
    return 'Số phút phải từ 10 đến 600.';
  if (!MODES.includes(s.mode)) return 'Hình thức không đúng.';
  if (!isDate(s.fromDate) || !isDate(s.toDate)) return 'Ngày không đúng.';
  if (s.toDate < s.fromDate) return '"Đến ngày" trước "Từ ngày".';
  return null;
}

/** Các buổi một bộ lịch sinh ra, xếp theo giờ. */
export function expandSchedules(list: ScheduleSpec[]): Slot[] {
  const out: Slot[] = [];
  for (const s of list) {
    if (scheduleError(s)) continue;
    let at = atLocal(s.fromDate, normTime(s.start)!);
    const end = atLocal(s.toDate, '23:59');
    const shift = (s.weekday - localWeekday(at) + 7) % 7;
    at += shift * DAY;
    for (let n = 0; at <= end && n < MAX_SLOTS; at += 7 * DAY, n++)
      out.push({
        scheduleId: s.id,
        at,
        minutes: s.minutes,
        branchIds: s.branchIds,
        mode: s.mode,
      });
  }
  return out.sort((a, b) => a.at - b.at || a.scheduleId.localeCompare(b.scheduleId));
}

/** Một buổi đã có của lớp, đủ để quyết định sinh lại. */
export interface ExistingSession {
  id: string;
  at: number | null;
  status: SessionStatus;
  /** Buổi sinh từ lịch (`schedule_id` có giá trị). */
  fromSchedule: boolean;
  /** Đã chỉnh tay hoặc có dữ liệu (lesson chọn, dạy thay, link, danh sách riêng, học sinh đã vào). */
  touched: boolean;
}

/**
 * Sinh lại buổi khi đổi lịch (P3): bỏ buổi `planned` từ lịch chưa có dữ liệu; thêm buổi của lịch mới ở giờ
 * chưa có buổi nào (buổi giữ lại, kể cả buổi nghỉ, giữ chỗ giờ đó).
 */
export function regenSessions(existing: ExistingSession[], slots: Slot[]) {
  const remove = existing
    .filter((s) => s.fromSchedule && s.status === 'planned' && !s.touched)
    .map((s) => s.id);
  const gone = new Set(remove);
  const taken = new Set(existing.filter((s) => !gone.has(s.id) && s.at !== null).map((s) => s.at));
  const add = slots.filter((s) => {
    if (taken.has(s.at)) return false;
    taken.add(s.at);
    return true;
  });
  return { remove, add };
}

/** Một nhánh lộ trình của lớp: mã nhánh, các lesson (mã dòng bài) theo thứ tự của giáo trình. */
export interface Branch {
  id: string;
  isDefault: boolean;
  lessons: string[];
}
export interface PlanSession {
  id: string;
  at: number | null;
  status: SessionStatus;
  branchIds: string[];
  lessonRef: LessonRef | null;
}
/** Lesson của buổi: mỗi nhánh một bài (`ref` null = nhánh đã hết bài). `kind` = cách chọn. */
export interface PlanOut {
  kind: 'auto' | LessonRef['kind'];
  items: { branch: string; ref: string | null }[];
}

/** Các nhánh buổi học: nhánh ghi ở buổi (còn trong lớp), không có thì nhánh mặc định. */
export function branchesOf(s: { branchIds: string[] }, branches: Branch[]): string[] {
  const own = s.branchIds.filter((b) => branches.some((x) => x.id === b));
  if (own.length) return own;
  const def = branches.find((b) => b.isDefault) ?? branches[0];
  return def ? [def.id] : [];
}

/**
 * Khớp lesson cho mọi buổi của lớp. Buổi có lesson cố định (đã dạy, hoặc chủ nhiệm chọn bài) giữ bài đó và
 * đánh dấu bài đã dùng; buổi "theo lộ trình" lấy bài kế tiếp chưa dùng của từng nhánh, theo thứ tự giờ.
 * Buổi nghỉ, ôn tập, kiểm tra, tự do không lấy bài; buổi đã bắt đầu dùng lesson ghi lúc bắt đầu (đợt 6).
 */
export function planLessons(
  sessions: PlanSession[],
  branches: Branch[],
  /**
   * Bản 3.2 D6: lesson coi là đã xong của buổi đã dạy (`session_lessons` có tick "Đã dạy xong"). Trả `null`
   * thì dùng lesson ghi ở buổi (dữ liệu cũ). Buổi dạy dở không trừ bài: buổi sau gợi ý lại đúng lesson.
   */
  doneOf?: (s: PlanSession) => { branch: string; ref: string }[] | null,
): Map<string, PlanOut> {
  // Đếm số lần mỗi bài đã được buổi cố định dùng (S2b: lesson nhiều buổi lặp lại mã bài trong nhánh, mỗi buổi
  // cố định trừ đi một lần xuất hiện).
  const used = new Map<string, Map<string, number>>(branches.map((b) => [b.id, new Map()]));
  for (const s of sessions) {
    if (s.status === 'cancelled') continue;
    const fixed = s.lessonRef?.kind === 'lesson' ? s.lessonRef.items : [];
    const list = s.status !== 'planned' ? (doneOf?.(s) ?? fixed) : fixed;
    for (const it of list) {
      const m = used.get(it.branch);
      m?.set(it.ref, (m.get(it.ref) ?? 0) + 1);
    }
  }
  const next = new Map(branches.map((b) => [b.id, 0]));
  const take = (bid: string): string | null => {
    const b = branches.find((x) => x.id === bid);
    if (!b) return null;
    const m = used.get(bid)!;
    let i = next.get(bid)!;
    while (i < b.lessons.length && (m.get(b.lessons[i]) ?? 0) > 0) {
      m.set(b.lessons[i], m.get(b.lessons[i])! - 1);
      i++;
    }
    const ref = b.lessons[i] ?? null;
    next.set(bid, i + 1);
    return ref;
  };
  const order = [...sessions].sort(
    (a, b) => (a.at ?? Infinity) - (b.at ?? Infinity) || a.id.localeCompare(b.id),
  );
  const out = new Map<string, PlanOut>();
  for (const s of order) {
    if (s.status === 'cancelled') out.set(s.id, { kind: 'auto', items: [] });
    // Buổi đã bắt đầu mà không ghi lesson (buổi cũ của mốc 11): không lấy bài của lộ trình.
    else if (!s.lessonRef && s.status !== 'planned') out.set(s.id, { kind: 'auto', items: [] });
    else if (!s.lessonRef)
      out.set(s.id, {
        kind: 'auto',
        items: branchesOf(s, branches).map((branch) => ({ branch, ref: take(branch) })),
      });
    else if (s.lessonRef.kind === 'lesson')
      out.set(s.id, { kind: 'lesson', items: s.lessonRef.items });
    else out.set(s.id, { kind: s.lessonRef.kind, items: [] });
  }
  return out;
}

/** Đọc `lesson_ref` đã lưu (hỏng thì coi như theo lộ trình). */
export function parseLessonRef(raw: string | null | undefined): LessonRef | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as LessonRef;
    if (v?.kind === 'review' || v?.kind === 'test' || v?.kind === 'free') return { kind: v.kind };
    if (v?.kind === 'lesson' && Array.isArray(v.items))
      return {
        kind: 'lesson',
        items: v.items
          .filter((x) => x && typeof x.branch === 'string' && typeof x.ref === 'string')
          .map((x) => ({ branch: x.branch, ref: x.ref })),
      };
  } catch {
    /* hỏng: theo lộ trình */
  }
  return null;
}

/**
 * Buổi gần nhất trong danh sách (đã sắp theo giờ) của màn Hôm nay (đợt 7): buổi đang dạy; không có thì buổi
 * chưa dạy chưa hết giờ gần nhất; hết buổi sắp tới thì buổi vừa qua gần nhất. Buổi nghỉ không tính.
 */
export function nearestSession<
  T extends { status: SessionStatus; scheduledAt: number | null; minutes: number },
>(list: T[], now: number): T | null {
  const open = list.filter((s) => s.status !== 'cancelled' && s.scheduledAt !== null);
  return (
    open.find((s) => s.status === 'live') ??
    open.find((s) => s.status === 'planned' && s.scheduledAt! + s.minutes * 60_000 >= now) ??
    [...open].reverse().find((s) => s.scheduledAt! <= now) ??
    null
  );
}

/** Khung giờ dạy của buổi: mở trước giờ 30 phút; hết giờ buổi cộng 30 phút đệm thì buổi tự kết thúc. */
export const TEACH_LEAD_MIN = 30;
export const TEACH_GRACE_MIN = 30;
export type TeachPhase = 'early' | 'now' | 'over';
type Timed = { scheduledAt: number | null; minutes: number };
/** Mốc tự kết thúc (ms) của buổi có giờ; buổi không có giờ thì null (không tự kết thúc). */
export const teachEndsAt = (s: Timed): number | null =>
  s.scheduledAt === null ? null : s.scheduledAt + (s.minutes + TEACH_GRACE_MIN) * 60_000;
/** Mốc hết hiệu lực của buổi đang dạy: bắt đầu muộn hơn giờ thì tính khung từ lúc bắt đầu. */
export function liveEndsAt(s: Timed & { startedAt: number | null }): number | null {
  const end = teachEndsAt(s);
  if (end === null) return null;
  return Math.max(end, (s.startedAt ?? 0) + (s.minutes + TEACH_GRACE_MIN) * 60_000);
}
export const liveOver = (end: number | null, now: number) => end !== null && now >= end;
/** Xa giờ (`early`: chỉ xem bài) / trong khung giờ (`now`: Giảng bài) / quá khung (`over`). Không có giờ: `now`. */
export function teachPhase(s: Timed, now: number): TeachPhase {
  if (s.scheduledAt === null) return 'now';
  if (now < s.scheduledAt - TEACH_LEAD_MIN * 60_000) return 'early';
  return now < teachEndsAt(s)! ? 'now' : 'over';
}

/** Hạn quyền dạy thay (K15): 3 ngày sau khi buổi dạy thay kết thúc. */
export const SUB_DAYS = 3;
export function editUntil(s: { at: number | null; minutes: number; endedAt?: number | null }) {
  const end = Math.max((s.at ?? 0) + s.minutes * 60_000, s.endedAt ?? 0);
  return end + SUB_DAYS * DAY;
}

// ---------- nhập lịch từ Excel ----------

/** Một dòng tệp lịch: lớp, thứ, giờ, số phút, nhánh (tên giáo trình), hình thức, từ ngày, đến ngày. */
export interface ScheduleFileRow {
  className: string;
  weekday: string;
  start: string;
  minutes: string;
  branch: string;
  mode: string;
  fromDate: string;
  toDate: string;
}
export interface ScheduleRowOk {
  className: string;
  weekday: number;
  start: string;
  minutes: number;
  /** Tên giáo trình (trống = nhánh mặc định). */
  branch: string;
  mode: SessionMode;
  fromDate: string;
  toDate: string;
}

/** Hình thức từ chữ: "tại lớp" / "trực tiếp", "trực tuyến" / "online", "kết hợp" / "hybrid". Trống = tại lớp. */
export function normMode(s: string): SessionMode | null {
  const t = (s ?? '').trim().toLowerCase().normalize('NFC');
  if (!t || ['tại lớp', 'trực tiếp', 'onsite', 'offline'].includes(t)) return 'onsite';
  if (['trực tuyến', 'online', 'remote'].includes(t)) return 'remote';
  if (['kết hợp', 'hybrid'].includes(t)) return 'hybrid';
  return null;
}

/** Kiểm các dòng tệp lịch (số dòng bắt đầu từ 2: dòng 1 là tiêu đề). Lỗi một dòng thì không ghi dòng nào. */
export function checkScheduleRows(rows: ScheduleFileRow[], firstRow = 2) {
  const errors: { row: number; message: string }[] = [];
  const out: ScheduleRowOk[] = [];
  rows.forEach((r, i) => {
    const row = firstRow + i;
    const className = (r.className ?? '').trim();
    const weekday = normWeekday(r.weekday);
    const start = normTime(r.start);
    const minutes = Number((r.minutes ?? '').trim());
    const mode = normMode(r.mode);
    const fromDate = normDate(r.fromDate);
    const toDate = normDate(r.toDate);
    const bad = (message: string) => errors.push({ row, message });
    if (!className) return bad('Thiếu tên lớp.');
    if (weekday === null) return bad(`Thứ "${r.weekday}" không đúng (2…7 hoặc CN).`);
    if (!start) return bad(`Giờ "${r.start}" không đúng (HH:MM).`);
    if (!mode) return bad(`Hình thức "${r.mode}" không có.`);
    if (!fromDate || !toDate) return bad('Ngày không đúng (dd/mm/yyyy).');
    const v: ScheduleRowOk = {
      className,
      weekday,
      start,
      minutes,
      branch: (r.branch ?? '').trim(),
      mode,
      fromDate,
      toDate,
    };
    const e = scheduleError({ ...v, branchIds: [] });
    if (e) return bad(e);
    out.push(v);
  });
  return { rows: errors.length ? [] : out, errors };
}

/**
 * Danh sách bài của một nhánh theo buổi (S2b): lesson có `sessions` > 1 chiếm bấy nhiêu buổi liền nhau (cùng
 * một bài). Vào: các unit của giáo trình (`lessons` là `{ ref, sessions? }`).
 */
export function expandLessons(
  units: { lessons?: { ref: string; sessions?: number }[] }[],
): string[] {
  return units.flatMap((u) =>
    (u.lessons ?? []).flatMap((l) =>
      Array.from({ length: Math.min(10, Math.max(1, Math.floor(l.sessions ?? 1))) }, () => l.ref),
    ),
  );
}
