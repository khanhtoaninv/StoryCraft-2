// Lịch lớp, buổi theo kế hoạch, dạy thay (mốc 12 đợt 5; SPEC §11.4 bản 3.0; KIEN-TRUC 12.2 B5, B6, 12.4).
// Luật sinh buổi và khớp lesson ở `src/core/schedule.ts` (dùng chung với app).
// - Vận hành (T) lập lịch, nhập lịch từ Excel, hủy / khôi phục buổi, phân công dạy thay.
// - Chủ nhiệm (L) xem mọi buổi của lớp, chỉnh lesson (ôn tập, kiểm tra, tự do, bài chọn), hình thức, link.
// - Giáo viên dạy thay (B) chỉ thấy và sửa buổi mình được phân, từ lúc phân công tới 3 ngày sau buổi (K15).
import {
  allEntries,
  allLessons,
  normalizeData,
  unitEntries,
  type CLesson,
} from '../../../src/core/curriculumData';
import { unitTally, type LessonMark, type UnitInfo } from '../../../src/core/progress';
import {
  atLocal,
  checkScheduleRows,
  localDate,
  editUntil,
  expandSchedules,
  MODES,
  parseLessonRef,
  planLessons,
  regenSessions,
  scheduleError,
  liveEndsAt,
  liveOver,
  type Branch,
  type LessonRef,
  type ScheduleFileRow,
  type ScheduleSpec,
  type SessionMode,
  type SessionStatus,
} from '../../../src/core/schedule';
import { schoolDb, type SchoolStore, type Stmt } from '../schoolDb';
import { randomHex, randomJoinCode } from '../secret';
import type { Ctx, Handler } from './api';
import { approvedByOrigin, readCurricula } from './curricula';
import { fail, str } from './http';

const now = () => Date.now();
const DAY = 86_400_000;

export interface SessionRow {
  id: string;
  class_id: string | null;
  teacher_id: string | null;
  course_id: string | null;
  rev: number | null;
  started_at: number | null;
  ended_at: number | null;
  end_reason: string | null;
  kind: string;
  status: SessionStatus;
  scheduled_at: number | null;
  minutes: number;
  schedule_id: string | null;
  branch_ids: string;
  lesson_ref: string | null;
  mode: SessionMode;
  meet_link: string | null;
  substitute_id: string | null;
  edit_until: number | null;
  is_exam: number;
  join_code: string | null;
  summary?: string | null;
  closed_at?: number | null;
  content_note?: string | null;
  title?: string | null;
  lesson_plan?: string | null;
  homework_text?: string | null;
  issues?: string | null;
}
interface ScheduleRow {
  id: string;
  class_id: string;
  weekday: number;
  start: string;
  minutes: number;
  branch_ids: string;
  mode: SessionMode;
  from_date: string;
  to_date: string;
  phase?: number;
}

const ids = (raw: string | null | undefined): string[] => {
  try {
    const v = JSON.parse(raw ?? '[]') as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
};
const specOf = (r: ScheduleRow): ScheduleSpec => ({
  id: r.id,
  weekday: r.weekday,
  start: r.start,
  minutes: r.minutes,
  branchIds: ids(r.branch_ids),
  mode: r.mode,
  fromDate: r.from_date,
  toDate: r.to_date,
  phase: r.phase ?? 1,
});

/** Các nhánh lộ trình của lớp kèm danh sách lesson (theo cây giáo trình ở `sys`). */
export async function branchesOfClass(
  c: Ctx,
  store: SchoolStore,
  classId: string,
): Promise<
  (Branch & {
    curriculumId: string;
    name: string;
    unitOf: Map<string, UnitInfo>;
    /** Lesson theo mã nội bộ. */
    byId: Map<string, CLesson>;
  })[]
> {
  const rows = await store.all<{ branch_id: string; curriculum_id: string; is_default: number }>(
    'SELECT branch_id, curriculum_id, is_default FROM class_curricula WHERE class_id = ? ORDER BY branch_id',
    [classId],
  );
  if (!rows.length) return [];
  const cur = await readCurricula(
    c,
    rows.map((r) => r.curriculum_id),
  );
  return rows.map((r) => {
    const cu = cur.find((x) => x.id === r.curriculum_id);
    const d = normalizeData(cu?.data ?? '{}', cu?.name ?? '');
    const all = allLessons(d);
    const unitOf = new Map<string, UnitInfo>();
    for (const u of d.units)
      for (const k of unitEntries(u))
        unitOf.set(k.id, { unitId: u.id, unitName: u.name, quota: u.quota });
    return {
      id: r.branch_id,
      isDefault: r.is_default === 1,
      lessons: all.map((k) => k.id),
      curriculumId: r.curriculum_id,
      name: cu?.name ?? '(giáo trình đã xóa)',
      unitOf,
      byId: new Map<string, CLesson>(allEntries(d).map((k) => [k.id, k])),
    };
  });
}

/** Buổi của lớp kèm lesson đã khớp (tính trên mọi buổi của lớp, rồi lọc theo khoảng ngày nếu có). */
export async function classPlan(
  c: Ctx,
  store: SchoolStore,
  classId: string,
  filter: (s: SessionRow) => boolean = () => true,
) {
  await settleLive(c, store, classId);
  const rows = await store.all<SessionRow>(
    "SELECT * FROM sessions WHERE class_id = ? AND kind = 'class' ORDER BY scheduled_at, id",
    [classId],
  );
  const branches = await branchesOfClass(c, store, classId);
  const marks = await marksOfClass(store, classId);
  const bySession = new Map<string, LessonMark[]>();
  for (const m of marks) bySession.set(m.sessionId, [...(bySession.get(m.sessionId) ?? []), m]);
  const plan = planLessons(
    rows.map((s) => ({
      id: s.id,
      at: s.scheduled_at,
      status: s.status,
      branchIds: ids(s.branch_ids),
      lessonRef: parseLessonRef(s.lesson_ref),
    })),
    branches,
    // Bản 3.2 D6: buổi đã dạy chỉ trừ lesson đã tick "Đã dạy xong" (chưa ghi tiến độ thì theo lesson của buổi).
    (x) => {
      const m = bySession.get(x.id);
      return m ? m.filter((k) => k.done).map((k) => ({ branch: k.branch, ref: k.ref })) : null;
    },
  );
  // Đếm "Unit 1 · buổi 3/6" theo lesson chính của nhánh đầu của buổi (buổi nghỉ không tính).
  const ordered = rows.filter((s) => s.status !== 'cancelled');
  const tallies = new Map(
    branches.map((b) => [
      b.id,
      unitTally(
        ordered.map((s) => ({
          id: s.id,
          ref: plan.get(s.id)?.items.find((i) => i.branch === b.id)?.ref ?? null,
        })),
        b.unitOf,
      ),
    ]),
  );
  const shown = rows.filter(filter);
  const refs = shown.flatMap((s) => plan.get(s.id)!.items.map((i) => i.ref ?? '')).filter(Boolean);
  const lessonOf = (branch: string, ref: string) =>
    branches.find((b) => b.id === branch)?.byId.get(ref);
  // Tài nguyên trên cùng của lesson (nút "Mở bài" mở mục này).
  const heads = shown.flatMap((s) =>
    plan.get(s.id)!.items.map((i) => (i.ref ? lessonOf(i.branch, i.ref)?.items[0] : '') ?? ''),
  );
  const have = await approvedByOrigin(c, refs.length ? heads.filter(Boolean) : []);
  return shown.map((s) => {
    const p = plan.get(s.id)!;
    return {
      ...sessionOut(s),
      lesson: {
        kind: p.kind,
        items: p.items.map((i) => {
          const k = i.ref ? lessonOf(i.branch, i.ref) : undefined;
          const it = k?.items[0] ? have.get(k.items[0]) : undefined;
          return {
            branch: i.branch,
            branchName: branches.find((b) => b.id === i.branch)?.name ?? '',
            ref: i.ref,
            code: k?.code ?? null,
            itemId: it?.id ?? null,
            title: k?.name ?? null,
            kind: it?.kind ?? null,
            unit: tallies.get(i.branch)?.get(s.id) ?? null,
            done:
              bySession.get(s.id)?.find((m) => m.branch === i.branch && m.ref === i.ref)?.done ??
              null,
          };
        }),
      },
    };
  });
}

/** Dấu tiến độ (`session_lessons`) của mọi buổi đã dạy của lớp. */
export async function marksOfClass(store: SchoolStore, classId: string): Promise<LessonMark[]> {
  const rows = await store.all<{
    session_id: string;
    at: number | null;
    branch: string;
    ref: string;
    role: string;
    done: number;
    shown: string;
  }>(
    `SELECT l.session_id, coalesce(s.started_at, s.scheduled_at) AS at, l.branch, l.ref, l.role, l.done,
       '[]' AS shown FROM session_lessons l JOIN sessions s ON s.id = l.session_id
     WHERE s.class_id = ? AND s.status IN ('live', 'done')`,
    [classId],
  );
  return rows.map((r) => ({
    sessionId: r.session_id,
    at: r.at ?? 0,
    branch: r.branch,
    ref: r.ref,
    role: (['main', 'extra', 'reopen'].includes(r.role) ? r.role : 'main') as LessonMark['role'],
    done: r.done === 1,
    shown: ids(r.shown),
  }));
}

/** Ghi lesson chính của buổi vừa bắt đầu / ghi bù vào `session_lessons` (chưa xong). */
async function markStarted(store: SchoolStore, sessionId: string, lesson: string | null) {
  const l = parseLessonRef(lesson);
  if (l?.kind !== 'lesson' || !l.items.length) return;
  await store.batch(
    l.items.map((i) => ({
      sql: "INSERT OR IGNORE INTO session_lessons (session_id, branch, ref, role, done) VALUES (?, ?, ?, 'main', 0)",
      params: [sessionId, i.branch, i.ref],
    })),
  );
}

export const sessionOut = (s: SessionRow) => ({
  id: s.id,
  classId: s.class_id,
  kind: s.kind,
  status: s.status,
  scheduledAt: s.scheduled_at,
  minutes: s.minutes,
  fromSchedule: s.schedule_id !== null,
  branchIds: ids(s.branch_ids),
  mode: s.mode,
  meetLink: s.meet_link,
  substituteId: s.substitute_id,
  editUntil: s.edit_until,
  isExam: s.is_exam === 1,
  teacherId: s.teacher_id,
  startedAt: s.started_at,
  endedAt: s.ended_at,
  joinCode: s.status === 'live' ? s.join_code : null,
  /** Bản 3.2 D8: chế độ buổi (trình chiếu / Live Course / Live Quiz). */
  liveMode: (s as SessionRow & { live_mode?: string }).live_mode ?? 'present',
  /** Buổi ghi sổ bù (S0): đã qua giờ mà chưa bắt đầu, giáo viên ghi sổ sau. */
  late: s.end_reason === 'late',
  /** Tên buổi học do giáo viên đặt (trống: hiện tên lesson). */
  title: s.title ?? null,
});

/** Người gọi xem / sửa cả lớp (Vận hành, chủ nhiệm), không chỉ các buổi dạy thay. */
export const wholeClass = (c: Ctx, classId: string) =>
  c.principal!.roles.includes('ops') || c.principal!.homeroom.includes(classId);
/** Buổi `s` giáo viên dạy thay (người gọi) còn quyền (từ lúc phân công tới `edit_until`). */
export const mySub = (c: Ctx, s: Pick<SessionRow, 'substitute_id' | 'edit_until' | 'status'>) =>
  s.substitute_id === c.user!.id && s.status !== 'cancelled' && (s.edit_until ?? 0) > now();

/** Buổi `:seid` của lớp `:cid`; giáo viên dạy thay chỉ với buổi mình được phân (còn hạn). */
export async function sessionIn(c: Ctx): Promise<SessionRow> {
  await settleLive(c, c.db!, c.params.cid);
  const s = await c.db!.first<SessionRow>('SELECT * FROM sessions WHERE id = ? AND class_id = ?', [
    c.params.seid,
    c.params.cid,
  ]);
  if (!s) throw fail(404, 'session', 'Không có buổi này.');
  if (!wholeClass(c, c.params.cid) && !mySub(c, s))
    throw fail(403, 'forbidden', 'Bạn không có quyền làm việc này.');
  return s;
}

/**
 * Bắt đầu buổi (`planned` → `live`; mốc 12 đợt 6): cấp mã vào buổi 6 số duy nhất trên mọi trường (K13, bản
 * chính ở `sys.join_codes`), ghi người dạy, giờ bắt đầu, và ghi cố định lesson đang khớp của buổi (buổi sau
 * không dời được bài đã dạy). Mỗi lớp một buổi `live`: buổi `live` cũ của lớp tự kết thúc.
 */
export async function startSession(c: Ctx, s: SessionRow): Promise<SessionRow> {
  if (s.status !== 'planned') throw fail(409, 'status', 'Buổi này không ở trạng thái chưa dạy.');
  const store = c.db!;
  if (s.class_id) {
    // Bắt đầu buổi mới thì buổi đang dạy trước đó của lớp tự kết thúc (không chặn giáo viên).
    const others = await store.all<SessionRow>(
      "SELECT * FROM sessions WHERE class_id = ? AND status = 'live' AND id != ?",
      [s.class_id, s.id],
    );
    for (const o of others) await endSession(c, o, 'replaced');
  }
  let lesson = s.lesson_ref;
  if (!lesson && s.class_id) {
    const p = (await classPlan(c, store, s.class_id, (x) => x.id === s.id))[0];
    lesson = JSON.stringify({
      kind: 'lesson',
      items: (p?.lesson.items ?? [])
        .filter((i) => i.ref)
        .map((i) => ({ branch: i.branch, ref: i.ref })),
    });
  }
  // Bản 3.2 D8: chỉ buổi Live (Live Course / Live Quiz) có mã vào buổi; buổi trình chiếu không phát sinh mã.
  const liveMode = (s as SessionRow & { live_mode?: string }).live_mode ?? 'present';
  let code: string | null = null;
  if (liveMode !== 'present') {
    code = randomJoinCode();
    for (let i = 0; ; i++) {
      const r = await c.env.SYS.prepare(
        'INSERT OR IGNORE INTO join_codes (code, school_id, class_id, session_id) VALUES (?, ?, ?, ?)',
      )
        .bind(code, c.school!.id, s.class_id ?? '', s.id)
        .run();
      if (r.meta.changes) break;
      if (i > 20) throw fail(500, 'code', 'Không tạo được mã buổi. Thử lại.');
      code = randomJoinCode();
    }
  }
  const at = now();
  await store.run(
    `UPDATE sessions SET status = 'live', teacher_id = ?, started_at = ?, join_code = ?, lesson_ref = ?
     WHERE id = ?`,
    [c.user!.id, at, code, lesson, s.id],
  );
  await markStarted(store, s.id, lesson);
  return {
    ...s,
    status: 'live',
    teacher_id: c.user!.id,
    started_at: at,
    join_code: code,
    lesson_ref: lesson,
  };
}

/** Kết thúc buổi (`live` → `done`): mã vào buổi hết; hạn dạy thay tính lại từ giờ kết thúc (K15). */
export async function endSession(c: Ctx, s: SessionRow, reason = 'teacher', endedAt?: number) {
  if (s.status !== 'live') return;
  await closeLive(c.env, c.db!, s, reason, endedAt ?? now());
}

/** Buổi `live` đã hết khung giờ (giờ buổi + đệm): tự sang `done`, mã hết hiệu lực. Tính khi đọc, không tác vụ nền. */
export const liveEnd = (s: SessionRow): number | null =>
  liveEndsAt({ scheduledAt: s.scheduled_at, startedAt: s.started_at, minutes: s.minutes });
export const liveExpired = (s: SessionRow, at = now()) =>
  s.status === 'live' && liveOver(liveEnd(s), at);

/** Dọn buổi `live` hết giờ của một lớp (hoặc cả trường); trả số buổi đã kết thúc. */
export async function settleLive(c: Ctx, store: SchoolStore, classId?: string): Promise<number> {
  const live = await store.all<SessionRow>(
    classId
      ? "SELECT * FROM sessions WHERE status = 'live' AND class_id = ?"
      : "SELECT * FROM sessions WHERE status = 'live'",
    classId ? [classId] : [],
  );
  const at = now();
  let n = 0;
  for (const s of live)
    if (liveExpired(s, at)) {
      await closeLive(c.env, store, s, 'timeout', liveEnd(s)!);
      n++;
    }
  return n;
}

export async function closeLive(
  env: Ctx['env'],
  store: SchoolStore,
  s: SessionRow,
  reason: string,
  at: number,
) {
  await store.run(
    "UPDATE sessions SET status = 'done', ended_at = ?, end_reason = ?, edit_until = ? WHERE id = ?",
    [
      at,
      reason,
      s.substitute_id
        ? editUntil({ at: s.scheduled_at, minutes: s.minutes, endedAt: at })
        : s.edit_until,
      s.id,
    ],
  );
  await env.SYS.prepare('DELETE FROM join_codes WHERE session_id = ?').bind(s.id).run();
}

/** Sinh lại buổi `planned` của lớp theo lịch hiện có (P3). Trả số buổi bỏ / thêm. */
export async function regenClass(store: SchoolStore, classId: string) {
  const sch = await store.all<ScheduleRow>('SELECT * FROM class_schedules WHERE class_id = ?', [
    classId,
  ]);
  const existing = await store.all<{
    id: string;
    scheduled_at: number | null;
    status: SessionStatus;
    schedule_id: string | null;
    touched: number;
  }>(
    `SELECT s.id, s.scheduled_at, s.status, s.schedule_id,
       (s.lesson_ref IS NOT NULL OR s.substitute_id IS NOT NULL OR s.meet_link IS NOT NULL
        OR s.lesson_plan IS NOT NULL OR s.content_note IS NOT NULL
        OR EXISTS (SELECT 1 FROM session_students x WHERE x.session_id = s.id)
        OR EXISTS (SELECT 1 FROM joins j WHERE j.session_id = s.id)
        OR EXISTS (SELECT 1 FROM session_items i WHERE i.session_id = s.id)
        OR EXISTS (SELECT 1 FROM session_lesson_links l WHERE l.session_id = s.id)
        OR s.info_refs IS NOT NULL
        OR EXISTS (SELECT 1 FROM session_prep p WHERE p.session_id = s.id)) AS touched
     FROM sessions s WHERE s.class_id = ? AND s.kind = 'class'`,
    [classId],
  );
  const { remove, add } = regenSessions(
    existing.map((s) => ({
      id: s.id,
      at: s.scheduled_at,
      status: s.status,
      fromSchedule: s.schedule_id !== null,
      touched: s.touched === 1,
    })),
    expandSchedules(sch.map(specOf)),
  );
  const stmts: Stmt[] = [
    ...remove.map((id) => ({ sql: 'DELETE FROM sessions WHERE id = ?', params: [id] })),
    ...add.map((s) => ({
      sql: `INSERT INTO sessions (id, class_id, kind, status, scheduled_at, minutes, schedule_id, branch_ids, mode)
            VALUES (?, ?, 'class', 'planned', ?, ?, ?, ?, ?)`,
      params: [
        `ses_${randomHex(8)}`,
        classId,
        s.at,
        s.minutes,
        s.scheduleId,
        JSON.stringify(s.branchIds),
        s.mode,
      ],
    })),
  ];
  for (let i = 0; i < stmts.length; i += 200) await store.batch(stmts.slice(i, i + 200));
  return { removed: remove.length, added: add.length };
}

/** Đọc một dòng lịch từ thân yêu cầu; nhánh phải thuộc lớp. */
function readSpec(v: unknown, branchIds: string[]): Omit<ScheduleSpec, 'id'> {
  const o = (v ?? {}) as Record<string, unknown>;
  const s = {
    weekday: Number(o.weekday),
    start: str(o.start, 10),
    minutes: Number(o.minutes),
    branchIds: Array.isArray(o.branchIds) ? o.branchIds.map((x) => str(x, 64)).filter(Boolean) : [],
    mode: (MODES.includes(o.mode as SessionMode) ? o.mode : 'onsite') as SessionMode,
    fromDate: str(o.fromDate, 10),
    toDate: str(o.toDate, 10),
    // Bản 3.2 D5: giai đoạn (mỗi giai đoạn một mẫu tuần).
    phase: Math.max(1, Math.min(20, Math.floor(Number(o.phase) || 1))),
  };
  const e = scheduleError(s);
  if (e) throw fail(400, 'schedule', e);
  if (s.branchIds.some((b) => !branchIds.includes(b)))
    throw fail(400, 'branch', 'Nhánh không thuộc lớp.');
  return s;
}

async function replaceSchedules(
  store: SchoolStore,
  classId: string,
  list: Omit<ScheduleSpec, 'id'>[],
) {
  await store.batch([
    { sql: 'DELETE FROM class_schedules WHERE class_id = ?', params: [classId] },
    ...list.map((s) => ({
      sql: `INSERT INTO class_schedules (id, class_id, weekday, start, minutes, branch_ids, mode, from_date, to_date,
            phase) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [
        `sch_${randomHex(6)}`,
        classId,
        s.weekday,
        s.start,
        s.minutes,
        JSON.stringify(s.branchIds),
        s.mode,
        s.fromDate,
        s.toDate,
        s.phase ?? 1,
      ],
    })),
  ]);
  return regenClass(store, classId);
}

/** Đọc lesson muốn đặt cho buổi: `auto` | `review` | `test` | `free` | `{ items: [{ branch, ref }] }`. */
function readLesson(v: unknown): LessonRef | null {
  if (v === 'auto' || v === null) return null;
  if (v === 'review' || v === 'test' || v === 'free') return { kind: v };
  const items = (v as { items?: unknown })?.items;
  if (Array.isArray(items)) {
    const list = items
      .map((x) => ({
        branch: str((x as Record<string, unknown>)?.branch, 64),
        ref: str((x as Record<string, unknown>)?.ref, 64),
      }))
      .filter((x) => x.branch && x.ref);
    if (list.length) return { kind: 'lesson', items: list };
  }
  throw fail(400, 'lesson', 'Lesson của buổi không đúng.');
}

async function mustTeacherOf(c: Ctx, uid: string) {
  const r = await c.env.SYS.prepare(
    "SELECT 1 FROM memberships WHERE user_id = ? AND school_id = ? AND role = 'teacher' AND status = 'active'",
  )
    .bind(uid, c.school!.id)
    .first();
  if (!r) throw fail(400, 'teacher', 'Người này không phải giáo viên của trường.');
}

export const SESSION_H: Record<string, Handler> = {
  /** Lịch của lớp và các nhánh (Vận hành, chủ nhiệm). */
  classSchedules: async (c) => {
    const rows = await c.db!.all<ScheduleRow>(
      'SELECT * FROM class_schedules WHERE class_id = ? ORDER BY weekday, start',
      [c.params.cid],
    );
    const branches = await branchesOfClass(c, c.db!, c.params.cid);
    return {
      schedules: rows.map(specOf),
      branches: branches.map((b) => ({
        id: b.id,
        curriculumId: b.curriculumId,
        name: b.name,
        isDefault: b.isDefault,
        lessons: b.lessons.length,
      })),
    };
  },

  /** Ghi cả bộ lịch của lớp rồi sinh lại buổi `planned` (P2, P3). */
  classSchedulesPut: async (c) => {
    const cls = await c.db!.first<{ id: string }>('SELECT id FROM classes WHERE id = ?', [
      c.params.cid,
    ]);
    if (!cls) throw fail(404, 'class', 'Không có lớp này.');
    const branchIds = (await branchesOfClass(c, c.db!, cls.id)).map((b) => b.id);
    const list = Array.isArray(c.body.schedules) ? c.body.schedules : [];
    if (list.length > 20) throw fail(400, 'schedule', 'Mỗi lớp tối đa 20 dòng lịch.');
    const specs = list.map((v) => readSpec(v, branchIds));
    return { ok: true, ...(await replaceSchedules(c.db!, cls.id, specs)) };
  },

  /**
   * Nhập lịch lớp từ Excel: cột lớp, thứ, giờ, số phút, nhánh (tên giáo trình của lớp; trống = mặc định),
   * hình thức, từ ngày, đến ngày. Lịch của các lớp có trong tệp được thay bằng lịch trong tệp. Lỗi một dòng
   * thì không ghi dòng nào.
   */
  scheduleImport: async (c) => {
    const raw = Array.isArray(c.body.rows) ? c.body.rows : [];
    if (!raw.length) throw fail(400, 'rows', 'Danh sách trống.');
    if (raw.length > 500) throw fail(400, 'rows', 'Mỗi lần nhập tối đa 500 dòng.');
    const file: (ScheduleFileRow & { line: number })[] = raw.map((v, i) => {
      const o = (v ?? {}) as Record<string, unknown>;
      return {
        className: str(o.className, 80),
        weekday: str(o.weekday, 20),
        start: str(o.start, 10),
        minutes: str(o.minutes, 10),
        branch: str(o.branch, 200),
        mode: str(o.mode, 30),
        fromDate: str(o.fromDate, 20),
        toDate: str(o.toDate, 20),
        line: Number(o.line) || i + 2,
      };
    });
    const errors: { row: number; message: string }[] = [];
    const checked = file.map((r) => ({ r, c: checkScheduleRows([r], r.line) }));
    for (const x of checked) errors.push(...x.c.errors);
    const classes = await c.db!.all<{ id: string; name: string }>(
      "SELECT id, name FROM classes WHERE status = 'open'",
    );
    const byClass = new Map<string, Omit<ScheduleSpec, 'id'>[]>();
    const branchCache = new Map<string, { id: string; name: string }[]>();
    for (const { r, c: ok } of checked) {
      const v = ok.rows[0];
      if (!v) continue;
      const hits = classes.filter((k) => k.name.toLowerCase() === v.className.toLowerCase());
      if (hits.length !== 1) {
        errors.push({
          row: r.line,
          message: hits.length
            ? `Có ${hits.length} lớp tên "${v.className}".`
            : `Không có lớp "${v.className}" (đang mở).`,
        });
        continue;
      }
      const cls = hits[0];
      if (!branchCache.has(cls.id))
        branchCache.set(
          cls.id,
          (await branchesOfClass(c, c.db!, cls.id)).map((b) => ({ id: b.id, name: b.name })),
        );
      const branches = branchCache.get(cls.id)!;
      let branchIds: string[] = [];
      if (v.branch) {
        const b = branches.find((x) => x.name.toLowerCase() === v.branch.toLowerCase());
        if (!b) {
          errors.push({ row: r.line, message: `Lớp ${cls.name} không có nhánh "${v.branch}".` });
          continue;
        }
        branchIds = [b.id];
      }
      const list = byClass.get(cls.id) ?? [];
      list.push({ ...v, branchIds });
      byClass.set(cls.id, list);
    }
    if (errors.length)
      throw fail(400, 'rows', errors[0].message, {
        errors: errors.sort((a, b) => a.row - b.row),
      });
    let added = 0;
    for (const [classId, list] of byClass)
      added += (await replaceSchedules(c.db!, classId, list)).added;
    return { ok: true, classes: byClass.size, schedules: file.length, added };
  },

  /** Buổi của lớp (kèm lesson đã khớp). Giáo viên dạy thay chỉ thấy buổi mình được phân, còn hạn. */
  classSessions: async (c) => {
    const from = str(c.url.searchParams.get('from'), 10);
    const to = str(c.url.searchParams.get('to'), 10);
    const whole = wholeClass(c, c.params.cid);
    const lo = /^\d{4}-\d{2}-\d{2}$/.test(from) ? atLocal(from, '00:00') : -Infinity;
    const hi = /^\d{4}-\d{2}-\d{2}$/.test(to) ? atLocal(to, '23:59') : Infinity;
    return classPlan(
      c,
      c.db!,
      c.params.cid,
      (s) =>
        (whole || mySub(c, s)) &&
        (s.scheduled_at === null ? lo === -Infinity : s.scheduled_at >= lo && s.scheduled_at <= hi),
    );
  },

  /** Chủ nhiệm / người dạy thay chỉnh buổi: lesson (theo lộ trình, ôn tập, kiểm tra, tự do, bài chọn), hình thức, link. */
  sessionPatch: async (c) => {
    const s = await sessionIn(c);
    if (s.status === 'cancelled') throw fail(409, 'cancelled', 'Buổi đã nghỉ.');
    const sets: string[] = [];
    const params: (string | number | null)[] = [];
    if (c.body.lesson !== undefined) {
      if (s.status !== 'planned') throw fail(409, 'status', 'Chỉ đổi lesson của buổi chưa dạy.');
      const l = readLesson(c.body.lesson);
      sets.push('lesson_ref = ?', 'is_exam = ?');
      params.push(l ? JSON.stringify(l) : null, l?.kind === 'test' ? 1 : 0);
    }
    if (c.body.mode !== undefined) {
      if (!MODES.includes(c.body.mode as SessionMode))
        throw fail(400, 'mode', 'Hình thức không đúng.');
      sets.push('mode = ?');
      params.push(c.body.mode as string);
    }
    // Bản 3.2 D8: chế độ buổi lưu theo buổi (trình chiếu / Live Course / Live Quiz); chạy Live ở mốc 14.
    if (c.body.liveMode !== undefined) {
      const m = str(c.body.liveMode, 20);
      if (!['present', 'live_course', 'live_quiz'].includes(m))
        throw fail(400, 'liveMode', 'Chế độ buổi không đúng.');
      if (s.status === 'done') throw fail(409, 'status', 'Buổi đã dạy.');
      sets.push('live_mode = ?');
      params.push(m);
    }
    // Bản 3.2 đợt 5: "Dời buổi": đổi giờ của buổi chưa dạy (giữ nội dung chuẩn bị).
    if (c.body.scheduledAt !== undefined) {
      if (s.status !== 'planned') throw fail(409, 'status', 'Chỉ dời buổi chưa dạy.');
      if (!wholeClass(c, c.params.cid))
        throw fail(403, 'forbidden', 'Bạn không có quyền làm việc này.');
      const at = Number(c.body.scheduledAt);
      if (!Number.isFinite(at) || at <= 0) throw fail(400, 'time', 'Giờ buổi không đúng.');
      sets.push('scheduled_at = ?');
      params.push(Math.floor(at));
    }
    if (c.body.meetLink !== undefined) {
      const link = str(c.body.meetLink, 500).trim();
      if (link && !/^https:\/\//.test(link))
        throw fail(400, 'link', 'Link phải bắt đầu bằng https://');
      sets.push('meet_link = ?');
      params.push(link || null);
    }
    if (!sets.length) return { ok: true };
    await c.db!.run(`UPDATE sessions SET ${sets.join(', ')} WHERE id = ?`, [...params, s.id]);
    return { ok: true };
  },

  /** Bắt đầu buổi một chạm (chủ nhiệm, người dạy thay buổi đó): trả mã vào buổi. */
  sessionStart: async (c) => {
    const s = await startSession(c, await sessionIn(c));
    return { session: sessionOut(s), joinCode: s.join_code };
  },

  /** Kết thúc buổi một chạm. */
  sessionEnd: async (c) => {
    const s = await sessionIn(c);
    if (s.status !== 'live') throw fail(409, 'status', 'Buổi không đang dạy.');
    await endSession(c, s);
    return { ok: true };
  },

  /**
   * Ghi sổ bù (S0; SPEC 3.1): buổi `planned` đã qua giờ (giờ bắt đầu + số phút) chuyển thẳng sang `done`, ghi
   * cố định lesson đang khớp, cờ `end_reason = 'late'`. Không cấp mã vào buổi. Sau đó ghi sổ như buổi đã dạy.
   */
  sessionLate: async (c) => {
    const s = await sessionIn(c);
    if (s.status !== 'planned') throw fail(409, 'status', 'Chỉ ghi bù buổi chưa bắt đầu.');
    const endAt = (s.scheduled_at ?? now()) + s.minutes * 60_000;
    if (endAt > now()) throw fail(409, 'early', 'Buổi chưa qua giờ: bắt đầu buổi như thường.');
    let lesson = s.lesson_ref;
    if (!lesson && s.class_id) {
      const p = (await classPlan(c, c.db!, s.class_id, (x) => x.id === s.id))[0];
      lesson = JSON.stringify({
        kind: 'lesson',
        items: (p?.lesson.items ?? [])
          .filter((i) => i.ref)
          .map((i) => ({ branch: i.branch, ref: i.ref })),
      });
    }
    await c.db!.run(
      `UPDATE sessions SET status = 'done', teacher_id = ?, started_at = ?, ended_at = ?, end_reason = 'late',
       lesson_ref = ?, edit_until = ? WHERE id = ?`,
      [
        c.user!.id,
        s.scheduled_at,
        endAt,
        lesson,
        s.substitute_id
          ? editUntil({ at: s.scheduled_at, minutes: s.minutes, endedAt: now() })
          : s.edit_until,
        s.id,
      ],
    );
    await markStarted(c.db!, s.id, lesson);
    return { ok: true, status: 'done' };
  },

  /** Hủy buổi (nghỉ: giữ dòng; bản 3.2: bài không dời, buổi sau gợi ý lesson chưa xong) hoặc khôi phục. */
  sessionCancel: async (c) => {
    const s = await sessionIn(c);
    const cancel = c.body.cancelled !== false;
    if (cancel ? s.status !== 'planned' : s.status !== 'cancelled')
      throw fail(409, 'status', cancel ? 'Chỉ nghỉ được buổi chưa dạy.' : 'Buổi này không nghỉ.');
    await c.db!.run('UPDATE sessions SET status = ? WHERE id = ?', [
      cancel ? 'cancelled' : 'planned',
      s.id,
    ]);
    return { ok: true, status: cancel ? 'cancelled' : 'planned' };
  },

  /**
   * Phân công dạy thay theo buổi (`userId` trống = bỏ). Quyền B mở ngay, đóng 3 ngày sau buổi (K15;
   * `edit_until`).
   */
  sessionSubstitute: async (c) => {
    const s = await sessionIn(c);
    if (s.status === 'done' || s.status === 'cancelled')
      throw fail(409, 'status', 'Chỉ phân công dạy thay cho buổi chưa dạy hoặc đang dạy.');
    const uid = str(c.body.userId, 64) || null;
    if (uid) await mustTeacherOf(c, uid);
    await c.db!.run('UPDATE sessions SET substitute_id = ?, edit_until = ? WHERE id = ?', [
      uid,
      uid ? editUntil({ at: s.scheduled_at ?? now(), minutes: s.minutes }) : null,
      s.id,
    ]);
    return { ok: true, substituteId: uid };
  },

  /**
   * Tuần của giáo viên (mốc 12 đợt 7, màn Hôm nay và lịch tuần): buổi ở mọi trường, mọi lớp mình chủ nhiệm và
   * buổi được phân dạy thay còn hạn, từ ngày `from` (mặc định hôm nay) trong `days` ngày (1–14), sắp theo giờ.
   * Kèm việc tồn: bài bị Đề nghị sửa, buổi đã qua chưa chốt (đang dạy từ hôm trước, hoặc qua giờ mà chưa dạy,
   * chưa ghi nghỉ).
   */
  meWeek: async (c) => {
    const uid = c.user!.id;
    const fromQ = str(c.url.searchParams.get('from'), 10);
    const from = /^\d{4}-\d{2}-\d{2}$/.test(fromQ) ? fromQ : localDate(now());
    // Lịch tháng của giáo viên: tối đa 6 tuần.
    const days = Math.min(42, Math.max(1, Number(c.url.searchParams.get('days')) || 7));
    const lo = atLocal(from, '00:00');
    const hi = lo + days * DAY;
    const schools = (
      await c.env.SYS.prepare(
        `SELECT s.id, s.name FROM memberships m JOIN schools s ON s.id = m.school_id
         WHERE m.user_id = ? AND m.role = 'teacher' AND m.status = 'active' AND s.status = 'active' ORDER BY s.name`,
      )
        .bind(uid)
        .all<{ id: string; name: string }>()
    ).results;
    const sessions = [];
    const pending = [];
    const unreported = [];
    const ungraded = [];
    const notices: {
      id: string;
      schoolId: string;
      text: string;
      at: number;
      sessionId: string | null;
      classId: string | null;
    }[] = [];
    const today = atLocal(localDate(now()), '00:00');
    for (const sc of schools) {
      const store = schoolDb(c.env, sc.id);
      // S2a: nhắc nhở của Vận hành gửi tới mình (chốt buổi).
      for (const n of await store.all<{
        id: string;
        text: string;
        at: number;
        session_id: string | null;
        class_id: string | null;
      }>(
        'SELECT id, text, at, session_id, class_id FROM notices WHERE to_user = ? AND done_at IS NULL ORDER BY at DESC LIMIT 20',
        [uid],
      ))
        notices.push({
          id: n.id,
          schoolId: sc.id,
          text: n.text,
          at: n.at,
          sessionId: n.session_id,
          classId: n.class_id,
        });
      const classes = await store.all<{ id: string; name: string; homeroom_id: string | null }>(
        "SELECT id, name, homeroom_id FROM classes WHERE status = 'open'",
      );
      const subs = await store.all<{ class_id: string }>(
        `SELECT DISTINCT class_id FROM sessions WHERE substitute_id = ? AND status != 'cancelled'
         AND edit_until > ? AND class_id IS NOT NULL`,
        [uid, now()],
      );
      // Buổi đã chuẩn bị: có Lesson Plan, nội dung viết thêm, mục đã thêm hoặc sản phẩm.
      const ready = new Set(
        (
          await store.all<{ id: string }>(
            `SELECT id FROM sessions WHERE lesson_plan IS NOT NULL OR content_note IS NOT NULL
             UNION SELECT session_id FROM session_items UNION SELECT session_id FROM session_lesson_links UNION SELECT session_id FROM student_works`,
          )
        ).map((r) => r.id),
      );
      // Bài về nhà đã nộp (đủ hoặc một phần) mà chưa có điểm: nhắc "Chấm điểm BTVN".
      const toGrade = new Set(
        (
          await store.all<{ session_id: string }>(
            `SELECT DISTINCT r.session_id FROM homework_results r
             LEFT JOIN session_scores s ON s.session_id = r.session_id AND s.student_id = r.student_id
             WHERE r.state IN ('done', 'partial') AND r.score IS NULL AND s.hw_score IS NULL`,
          )
        ).map((r) => r.session_id),
      );
      for (const k of classes) {
        const home = k.homeroom_id === uid;
        if (!home && !subs.some((x) => x.class_id === k.id)) continue;
        const mine = (x: SessionRow) =>
          home ||
          (x.substitute_id === uid && x.status !== 'cancelled' && (x.edit_until ?? 0) > now());
        // Báo cáo chưa viết: buổi đã dạy trong 14 ngày, chưa chốt và chưa có nhận xét chung.
        const noReport = new Set<string>();
        const noGrade = new Set<string>();
        const plan = await classPlan(c, store, k.id, (x) => {
          if (!mine(x) || x.scheduled_at === null) return false;
          if (
            x.status === 'done' &&
            !x.closed_at &&
            !x.summary &&
            x.scheduled_at > today - 14 * DAY
          )
            noReport.add(x.id);
          if (x.status === 'done' && toGrade.has(x.id) && x.scheduled_at > today - 14 * DAY)
            noGrade.add(x.id);
          if (noReport.has(x.id) || noGrade.has(x.id)) return true;
          if (x.scheduled_at >= lo && x.scheduled_at < hi) return true;
          // Việc tồn: buổi trước hôm nay còn đang dạy, hoặc đã qua giờ mà chưa dạy, chưa ghi nghỉ.
          return (
            x.scheduled_at < today &&
            (x.status === 'live' || (x.status === 'planned' && x.scheduled_at > today - 14 * DAY))
          );
        });
        for (const p of plan) {
          const row = {
            ...p,
            schoolId: sc.id,
            schoolName: sc.name,
            className: k.name,
            role: home && p.substituteId !== uid ? 'homeroom' : 'substitute',
            prepared: ready.has(p.id),
          };
          if (noReport.has(p.id)) unreported.push(row);
          if (noGrade.has(p.id)) ungraded.push(row);
          if (p.scheduledAt! >= lo && p.scheduledAt! < hi) sessions.push(row);
          else if (!noReport.has(p.id) && !noGrade.has(p.id)) pending.push(row);
        }
      }
    }
    sessions.sort((a, b) => a.scheduledAt! - b.scheduledAt!);
    pending.sort((a, b) => a.scheduledAt! - b.scheduledAt!);
    unreported.sort((a, b) => b.scheduledAt! - a.scheduledAt!);
    ungraded.sort((a, b) => b.scheduledAt! - a.scheduledAt!);
    const fix = (
      await c.env.SYS.prepare(
        `SELECT id, title, kind, review_note FROM library_items
         WHERE owner_id = ? AND status = 'needs_fix' AND deleted_at IS NULL ORDER BY updated_at DESC`,
      )
        .bind(uid)
        .all<{ id: string; title: string; kind: string; review_note: string | null }>()
    ).results.map((r) => ({ id: r.id, title: r.title, kind: r.kind, note: r.review_note }));
    return {
      from,
      days,
      now: now(),
      sessions,
      pending,
      unreported,
      ungraded,
      needsFix: fix,
      notices,
    };
  },

  /** Lịch tuần của cả trường (Vận hành): mọi buổi mọi lớp đang mở trong `days` ngày từ `from`. */
  schoolWeek: async (c) => {
    const fromQ = str(c.url.searchParams.get('from'), 10);
    const from = /^\d{4}-\d{2}-\d{2}$/.test(fromQ) ? fromQ : localDate(now());
    const days = Math.min(14, Math.max(1, Number(c.url.searchParams.get('days')) || 7));
    const lo = atLocal(from, '00:00');
    const hi = lo + days * DAY;
    const classes = await c.db!.all<{ id: string; name: string; homeroom_id: string | null }>(
      "SELECT id, name, homeroom_id FROM classes WHERE status = 'open' ORDER BY name",
    );
    const out = [];
    for (const k of classes)
      for (const p of await classPlan(
        c,
        c.db!,
        k.id,
        (x) => x.scheduled_at !== null && x.scheduled_at >= lo && x.scheduled_at < hi,
      ))
        // S2b: người dạy của buổi (dạy thay, không thì chủ nhiệm) để lịch hiện tên, lọc, báo trùng giờ.
        out.push({ ...p, className: k.name, teacherId: p.substituteId ?? k.homeroom_id });
    return { from, days, sessions: out.sort((a, b) => a.scheduledAt! - b.scheduledAt!) };
  },

  /** Chỉ trên máy: điểm danh của một buổi (kiểm; giao diện ở mốc 14). */
  devAttendance: async (c) => {
    const store = schoolDb(c.env, str(c.url.searchParams.get('school'), 64));
    return store.all('SELECT * FROM attendance WHERE session_id = ? ORDER BY at', [
      str(c.url.searchParams.get('session'), 64),
    ]);
  },
  /** Chỉ trên máy: tên cột từng bảng của kho trường (kiểm bảng khung). */
  devSchoolTables: async (c) => {
    const store = schoolDb(c.env, str(c.url.searchParams.get('school'), 64));
    const out: Record<string, string[]> = {};
    for (const { name } of await store.all<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'",
    ))
      out[name] = (await store.all<{ name: string }>(`PRAGMA table_info("${name}")`)).map(
        (r) => r.name,
      );
    return out;
  },
  /** Chỉ trên máy: tên cột từng bảng của `sys`. */
  devSysTables: async (c) => {
    const out: Record<string, string[]> = {};
    const names = await c.env.SYS.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT LIKE 'd1_%'",
    ).all<{ name: string }>();
    for (const { name } of names.results)
      out[name] = (
        await c.env.SYS.prepare(`PRAGMA table_info("${name}")`).all<{ name: string }>()
      ).results.map((r) => r.name);
    return out;
  },

  /** Chỉ trên máy: dời giờ một buổi về trước `ms` (đồng hồ giả cho kiểm hạn dạy thay). */
  devSessionShift: async (c) => {
    const store = schoolDb(c.env, str(c.body.school, 64));
    const ms = Number(c.body.ms) || 0;
    await store.run(
      `UPDATE sessions SET scheduled_at = scheduled_at - ?, edit_until = edit_until - ?,
       started_at = started_at - ?, ended_at = ended_at - ? WHERE id = ?`,
      [ms, ms, ms, ms, str(c.body.session, 64)],
    );
    return { ok: true };
  },
};
