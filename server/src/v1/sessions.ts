// Lịch lớp, buổi theo kế hoạch, dạy thay (mốc 12 đợt 5; SPEC §11.4 bản 3.0; KIEN-TRUC 12.2 B5, B6, 12.4).
// Luật sinh buổi và khớp lesson ở `src/core/schedule.ts` (dùng chung với app).
// - Điều hành (T) lập lịch, nhập lịch từ Excel, hủy / khôi phục buổi, phân công dạy thay.
// - Chủ nhiệm (L) xem mọi buổi của lớp, chỉnh lesson (ôn tập, kiểm tra, tự do, bài chọn), hình thức, link.
// - Giáo viên dạy thay (B) chỉ thấy và sửa buổi mình được phân, từ lúc phân công tới 3 ngày sau buổi (K15).
import {
  atLocal,
  checkScheduleRows,
  editUntil,
  expandSchedules,
  MODES,
  parseLessonRef,
  planLessons,
  regenSessions,
  scheduleError,
  type Branch,
  type LessonRef,
  type ScheduleFileRow,
  type ScheduleSpec,
  type SessionMode,
  type SessionStatus,
} from '../../../src/core/schedule';
import { schoolDb, type SchoolStore, type Stmt } from '../schoolDb';
import { randomHex } from '../secret';
import type { Ctx, Handler } from './api';
import { approvedByOrigin } from './curricula';
import { fail, str } from './http';

const now = () => Date.now();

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
});

/** Các nhánh lộ trình của lớp kèm danh sách lesson (theo cây giáo trình ở `sys`). */
export async function branchesOfClass(
  c: Ctx,
  store: SchoolStore,
  classId: string,
): Promise<(Branch & { curriculumId: string; name: string })[]> {
  const rows = await store.all<{ branch_id: string; curriculum_id: string; is_default: number }>(
    'SELECT branch_id, curriculum_id, is_default FROM class_curricula WHERE class_id = ? ORDER BY branch_id',
    [classId],
  );
  if (!rows.length) return [];
  const cur = await c.env.SYS.prepare(
    `SELECT id, name, data FROM curricula WHERE id IN (${rows.map(() => '?').join(',')})`,
  )
    .bind(...rows.map((r) => r.curriculum_id))
    .all<{ id: string; name: string; data: string }>();
  return rows.map((r) => {
    const cu = cur.results.find((x) => x.id === r.curriculum_id);
    let lessons: string[] = [];
    try {
      const d = JSON.parse(cu?.data ?? '{}') as { units?: { lessons?: { ref: string }[] }[] };
      lessons = (d.units ?? []).flatMap((u) => (u.lessons ?? []).map((l) => l.ref));
    } catch {
      /* giáo trình hỏng: nhánh không có bài */
    }
    return {
      id: r.branch_id,
      isDefault: r.is_default === 1,
      lessons,
      curriculumId: r.curriculum_id,
      name: cu?.name ?? '(giáo trình đã xóa)',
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
  const rows = await store.all<SessionRow>(
    "SELECT * FROM sessions WHERE class_id = ? AND kind = 'class' ORDER BY scheduled_at, id",
    [classId],
  );
  const branches = await branchesOfClass(c, store, classId);
  const plan = planLessons(
    rows.map((s) => ({
      id: s.id,
      at: s.scheduled_at,
      status: s.status,
      branchIds: ids(s.branch_ids),
      lessonRef: parseLessonRef(s.lesson_ref),
    })),
    branches,
  );
  const shown = rows.filter(filter);
  const refs = shown.flatMap((s) => plan.get(s.id)!.items.map((i) => i.ref ?? '')).filter(Boolean);
  const have = await approvedByOrigin(c, refs);
  return shown.map((s) => {
    const p = plan.get(s.id)!;
    return {
      ...sessionOut(s),
      lesson: {
        kind: p.kind,
        items: p.items.map((i) => {
          const it = i.ref ? have.get(i.ref) : undefined;
          return {
            branch: i.branch,
            branchName: branches.find((b) => b.id === i.branch)?.name ?? '',
            ref: i.ref,
            itemId: it?.id ?? null,
            title: it?.title ?? null,
            kind: it?.kind ?? null,
          };
        }),
      },
    };
  });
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
});

/** Người gọi xem / sửa cả lớp (Điều hành, chủ nhiệm), không chỉ các buổi dạy thay. */
export const wholeClass = (c: Ctx, classId: string) =>
  c.principal!.roles.includes('ops') || c.principal!.homeroom.includes(classId);
/** Buổi `s` giáo viên dạy thay (người gọi) còn quyền (từ lúc phân công tới `edit_until`). */
export const mySub = (c: Ctx, s: Pick<SessionRow, 'substitute_id' | 'edit_until' | 'status'>) =>
  s.substitute_id === c.user!.id && s.status !== 'cancelled' && (s.edit_until ?? 0) > now();

/** Buổi `:seid` của lớp `:cid`; giáo viên dạy thay chỉ với buổi mình được phân (còn hạn). */
export async function sessionIn(c: Ctx): Promise<SessionRow> {
  const s = await c.db!.first<SessionRow>('SELECT * FROM sessions WHERE id = ? AND class_id = ?', [
    c.params.seid,
    c.params.cid,
  ]);
  if (!s) throw fail(404, 'session', 'Không có buổi này.');
  if (!wholeClass(c, c.params.cid) && !mySub(c, s))
    throw fail(403, 'forbidden', 'Bạn không có quyền làm việc này.');
  return s;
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
        OR EXISTS (SELECT 1 FROM session_students x WHERE x.session_id = s.id)
        OR EXISTS (SELECT 1 FROM joins j WHERE j.session_id = s.id)) AS touched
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
      sql: `INSERT INTO class_schedules (id, class_id, weekday, start, minutes, branch_ids, mode, from_date, to_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
    "SELECT 1 FROM memberships WHERE user_id = ? AND school_id = ? AND role = 'teacher'",
  )
    .bind(uid, c.school!.id)
    .first();
  if (!r) throw fail(400, 'teacher', 'Người này không phải giáo viên của trường.');
}

export const SESSION_H: Record<string, Handler> = {
  /** Lịch của lớp và các nhánh (Điều hành, chủ nhiệm). */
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

  /** Hủy buổi (nghỉ: giữ dòng, bài sau dời theo, B6) hoặc khôi phục. Chỉ buổi chưa dạy. */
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

  /** Chỉ trên máy: tên cột từng bảng của kho trường (kiểm bảng khung). */
  devSchoolTables: async (c) => {
    const store = schoolDb(c.env.SCHOOL_DB, str(c.url.searchParams.get('school'), 64));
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
    const store = schoolDb(c.env.SCHOOL_DB, str(c.body.school, 64));
    const ms = Number(c.body.ms) || 0;
    await store.run(
      `UPDATE sessions SET scheduled_at = scheduled_at - ?, edit_until = edit_until - ?,
       started_at = started_at - ?, ended_at = ended_at - ? WHERE id = ?`,
      [ms, ms, ms, ms, str(c.body.session, 64)],
    );
    return { ok: true };
  },
};
