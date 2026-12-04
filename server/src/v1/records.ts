// Sổ lớp và hồ sơ học tập (phiên 47, bộ giao diện vận hành; dữ liệu khung của mốc 14–15 ở
// `0006_sessions.sql`): điểm danh sửa tay, bài về nhà, điểm kiểm tra theo buổi; ghi chú học sinh (chỉ thêm,
// K15); số liệu chuyên cần / điểm / bài về nhà của lớp, của một em; tổng quan vận hành của trường.
// Chưa làm (mốc 14–16): cảnh báo sớm tự tính, báo cáo theo mẫu, gửi phụ huynh, phụ đạo.
import { activeSql } from '../../../src/core/rosterAt';
import { atLocal, localDate, mondayOf } from '../../../src/core/schedule';
import { randomHex } from '../secret';
import type { SchoolStore } from '../schoolDb';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { assertOpen, classPlan, mySub, sessionIn, wholeClass, type SessionRow } from './sessions';

const now = () => Date.now();
const DAY = 86_400_000;

/** Bản 3.2 D9: ba trạng thái điểm danh (bỏ có phép; lý do ghi ở `attendance.note`). */
export const ATT_STATES = ['present', 'late', 'absent'] as const;
export const HW_STATES = ['done', 'partial', 'missing'] as const;
type Att = (typeof ATT_STATES)[number];
type Hw = (typeof HW_STATES)[number];

interface AttRow {
  session_id: string;
  student_id: string;
  state: Att;
  by: string;
  at: number;
}
interface HwRow {
  session_id: string;
  student_id: string;
  state: Hw;
  score: number | null;
  note: string | null;
}
interface ScoreRow {
  session_id: string;
  student_id: string;
  score: number | null;
  max: number | null;
}
interface MarkRow {
  student_id: string;
  class_score: number | null;
  hw_score: number | null;
}
interface NoteRow {
  id: string;
  student_id: string;
  by: string;
  at: number;
  text: string;
}

const inList = (n: number) => Array.from({ length: n }, () => '?').join(',');

/** Học sinh đang học lớp (tên, mã). */
async function rosterOfClass(store: SchoolStore, classId: string, t = Date.now()) {
  return store.all<{ id: string; display_name: string; pin_locked_until: number }>(
    `SELECT s.id, s.display_name, s.pin_locked_until FROM students s
     JOIN student_classes k ON k.student_id = s.id
     WHERE k.class_id = ? AND ${activeSql('k', t)} AND s.status = 'active' ORDER BY s.display_name`,
    [classId],
  );
}

/** Tên người lớn theo id (ghi chú, người điểm danh). */
async function userNames(c: Ctx, ids: string[]): Promise<Map<string, string>> {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return new Map();
  const rows = await c.env.SYS.prepare(
    `SELECT id, name FROM users WHERE id IN (${inList(uniq.length)})`,
  )
    .bind(...uniq)
    .all<{ id: string; name: string }>();
  return new Map(rows.results.map((r) => [r.id, r.name]));
}

/** Gom số liệu của một em trên các buổi đã cho. */
function statsOf(
  studentId: string,
  att: AttRow[],
  hw: HwRow[],
  scores: ScoreRow[],
  sessionIds: Set<string>,
) {
  const a = { present: 0, late: 0, absent: 0 };
  for (const r of att)
    if (r.student_id === studentId && sessionIds.has(r.session_id) && r.state in a) a[r.state]++;
  const taken = a.present + a.late + a.absent;
  const h = hw.filter((r) => r.student_id === studentId && sessionIds.has(r.session_id));
  const s = scores.filter(
    (r) =>
      r.student_id === studentId &&
      sessionIds.has(r.session_id) &&
      r.score !== null &&
      (r.max ?? 0) > 0,
  );
  return {
    att: { ...a, total: taken },
    /** Tỉ lệ có mặt (có mặt + muộn) trên số buổi đã điểm danh; null khi chưa có buổi. */
    attRate: taken ? Math.round(((a.present + a.late) / taken) * 100) : null,
    hwDone: h.filter((r) => r.state === 'done').length,
    hwTotal: h.length,
    /** Điểm trung bình quy về thang 10. */
    avg10: s.length
      ? Math.round((s.reduce((t, r) => t + (r.score! / r.max!) * 10, 0) / s.length) * 10) / 10
      : null,
  };
}

async function rowsFor(store: SchoolStore, sessionIds: string[]) {
  if (!sessionIds.length) return { att: [], hw: [], scores: [] };
  const q = inList(sessionIds.length);
  return {
    att: await store.all<AttRow>(
      `SELECT session_id, student_id, state, by, at FROM attendance WHERE session_id IN (${q})`,
      sessionIds,
    ),
    hw: await store.all<HwRow>(
      `SELECT * FROM homework_results WHERE session_id IN (${q})`,
      sessionIds,
    ),
    scores: await store.all<ScoreRow>(
      `SELECT * FROM exam_scores WHERE session_id IN (${q})`,
      sessionIds,
    ),
  };
}

const readRows = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v)
    ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object').slice(0, 500)
    : [];

export const RECORD_H: Record<string, Handler> = {
  /**
   * Sổ lớp: học sinh kèm chuyên cần, bài về nhà, điểm TB, ghi chú gần nhất; các buổi đã dạy / đang dạy;
   * tiến độ từng nhánh lộ trình. `?session=` thêm chi tiết một buổi (điểm danh, bài về nhà, điểm từng em).
   * Giáo viên dạy thay chỉ đọc được buổi mình được phân (bắt buộc `?session=`).
   */
  classBook: async (c) => {
    const store = c.db!;
    const cid = c.params.cid;
    const seid = str(c.url.searchParams.get('session'), 64);
    const whole = wholeClass(c, cid);
    let one: SessionRow | null = null;
    if (seid) {
      one = await store.first<SessionRow>('SELECT * FROM sessions WHERE id = ? AND class_id = ?', [
        seid,
        cid,
      ]);
      if (!one) throw fail(404, 'session', 'Không có buổi này.');
      if (!whole && !mySub(c, one))
        throw fail(403, 'forbidden', 'Bạn không có quyền xem buổi này.');
    } else if (!whole) throw fail(403, 'forbidden', 'Chỉ chủ nhiệm hoặc Vận hành xem sổ cả lớp.');
    const plan = await classPlan(c, store, cid);
    const taught = plan.filter((s) => s.status === 'done' || s.status === 'live');
    const ids = taught.map((s) => s.id);
    if (one && !ids.includes(one.id)) ids.push(one.id);
    const { att, hw, scores } = await rowsFor(store, ids);
    const roster = await rosterOfClass(store, cid);
    const notes = roster.length
      ? await store.all<NoteRow>(
          `SELECT * FROM student_notes WHERE student_id IN (${inList(roster.length)}) ORDER BY at DESC`,
          roster.map((r) => r.id),
        )
      : [];
    const comments = one
      ? await store.all<{ student_id: string; text: string }>(
          'SELECT student_id, text FROM session_comments WHERE session_id = ?',
          [one.id],
        )
      : [];
    const given = one
      ? await store.all<MarkRow>(
          'SELECT student_id, class_score, hw_score FROM session_scores WHERE session_id = ?',
          [one.id],
        )
      : [];
    const set = new Set(taught.map((s) => s.id));
    // Tiến độ từng nhánh: số buổi đã dạy theo lộ trình / số bài của nhánh; buổi chưa dạy còn bài / hết bài.
    const planned = plan.filter((s) => s.status === 'planned');
    const branches = new Map<
      string,
      { id: string; name: string; done: number; left: number; empty: number }
    >();
    for (const s of plan)
      for (const i of s.lesson.items) {
        const b = branches.get(i.branch) ?? {
          id: i.branch,
          name: i.branchName,
          done: 0,
          left: 0,
          empty: 0,
        };
        if (s.status === 'done' && i.ref) b.done++;
        if (s.status === 'planned') {
          if (i.ref) b.left++;
          else b.empty++;
        }
        branches.set(i.branch, b);
      }
    const next = planned.find((s) => (s.scheduledAt ?? 0) >= now()) ?? null;
    return {
      students: roster.map((r) => {
        const own = notes.filter((n) => n.student_id === r.id);
        return {
          id: r.id,
          name: r.display_name,
          locked: r.pin_locked_until > now(),
          ...statsOf(r.id, att, hw, scores, set),
          notes: own.length,
          lastNote: own[0] ? { at: own[0].at, text: own[0].text } : null,
        };
      }),
      sessions: taught.map((s) => ({
        id: s.id,
        scheduledAt: s.scheduledAt,
        status: s.status,
        isExam: s.isExam,
        lesson: s.lesson,
      })),
      cells: {
        att: att
          .filter((r) => set.has(r.session_id))
          .map((r) => [r.session_id, r.student_id, r.state]),
        hw: hw
          .filter((r) => set.has(r.session_id))
          .map((r) => [r.session_id, r.student_id, r.state]),
        scores: scores
          .filter((r) => set.has(r.session_id))
          .map((r) => [r.session_id, r.student_id, r.score, r.max]),
      },
      progress: [...branches.values()],
      counts: {
        sessions: plan.filter((s) => s.status !== 'cancelled').length,
        done: plan.filter((s) => s.status === 'done').length,
        cancelled: plan.filter((s) => s.status === 'cancelled').length,
        planned: planned.length,
      },
      next,
      session: one
        ? {
            id: one.id,
            status: one.status,
            isExam: one.is_exam === 1,
            rows: roster.map((r) => {
              const a = att.find((x) => x.session_id === one!.id && x.student_id === r.id);
              const h = hw.find((x) => x.session_id === one!.id && x.student_id === r.id);
              const sc = scores.find((x) => x.session_id === one!.id && x.student_id === r.id);
              return {
                studentId: r.id,
                name: r.display_name,
                att: a?.state ?? null,
                attAt: a?.at ?? null,
                hw: h ? { state: h.state, score: h.score, note: h.note } : null,
                score: sc ? { score: sc.score, max: sc.max } : null,
                classScore: given.find((x) => x.student_id === r.id)?.class_score ?? null,
                homeworkScore: given.find((x) => x.student_id === r.id)?.hw_score ?? null,
                comment: comments.find((x) => x.student_id === r.id)?.text ?? null,
              };
            }),
          }
        : null,
    };
  },

  /**
   * Ghi sổ một buổi (chủ nhiệm, người dạy thay còn hạn): điểm danh sửa tay, bài về nhà, điểm kiểm tra. Buổi
   * đang dạy hoặc đã dạy; ghi đè từng ô, ô gửi `state: null` là xóa.
   */
  sessionRecords: async (c) => {
    const s = await sessionIn(c);
    // 0.13.9: nhập sổ tự do ở mọi thời điểm (kể cả dạy chay, trước giờ); buổi đã chốt thì khóa.
    if (s.status === 'cancelled') throw fail(409, 'cancelled', 'Buổi đã nghỉ.');
    assertOpen(s);
    const store = c.db!;
    // Bản 3.2 D4: danh sách theo ngày của buổi (em chuyển đến / đi có ngày hiệu lực).
    const roster = new Set(
      (await rosterOfClass(store, s.class_id!, s.scheduled_at ?? s.started_at ?? Date.now())).map(
        (r) => r.id,
      ),
    );
    const stmts: { sql: string; params: (string | number | null)[] }[] = [];
    const who = (r: Record<string, unknown>) => {
      const id = str(r.studentId, 64);
      if (!roster.has(id)) throw fail(400, 'student', 'Có học sinh không thuộc lớp.');
      return id;
    };
    for (const r of readRows(c.body.attendance)) {
      const id = who(r);
      if (r.state === null) {
        stmts.push({
          sql: 'DELETE FROM attendance WHERE session_id = ? AND student_id = ?',
          params: [s.id, id],
        });
        continue;
      }
      if (!ATT_STATES.includes(r.state as Att))
        throw fail(400, 'state', 'Trạng thái điểm danh không đúng.');
      stmts.push({
        sql: `INSERT INTO attendance (session_id, student_id, state, mode, by, at, note) VALUES (?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT (session_id, student_id) DO UPDATE SET state = excluded.state, by = excluded.by,
              note = coalesce(excluded.note, attendance.note)`,
        params: [s.id, id, r.state as string, s.mode, c.user!.id, now(), str(r.note, 300) || null],
      });
    }
    for (const r of readRows(c.body.homework)) {
      const id = who(r);
      if (r.state === null) {
        stmts.push({
          sql: 'DELETE FROM homework_results WHERE session_id = ? AND student_id = ?',
          params: [s.id, id],
        });
        continue;
      }
      if (!HW_STATES.includes(r.state as Hw))
        throw fail(400, 'state', 'Trạng thái bài về nhà không đúng.');
      const score = typeof r.score === 'number' && Number.isFinite(r.score) ? r.score : null;
      stmts.push({
        sql: 'INSERT OR REPLACE INTO homework_results (session_id, student_id, state, score, note) VALUES (?, ?, ?, ?, ?)',
        params: [s.id, id, r.state as string, score, str(r.note, 300) || null],
      });
    }
    for (const r of readRows(c.body.scores)) {
      const id = who(r);
      if (r.score === null || r.score === '') {
        stmts.push({
          sql: 'DELETE FROM exam_scores WHERE session_id = ? AND student_id = ?',
          params: [s.id, id],
        });
        continue;
      }
      const score = Number(r.score);
      const max = Number(r.max ?? 10);
      if (!Number.isFinite(score) || !Number.isFinite(max) || max <= 0 || score < 0 || score > max)
        throw fail(400, 'score', 'Điểm phải từ 0 tới điểm tối đa.');
      stmts.push({
        sql: 'INSERT OR REPLACE INTO exam_scores (session_id, student_id, score, max) VALUES (?, ?, ?, ?)',
        params: [s.id, id, score, max],
      });
    }
    // Điểm trên lớp, điểm bài về nhà (thang 10). Chỉ ô được gửi mới đổi; `null` là xóa ô.
    for (const r of readRows(c.body.marks)) {
      const id = who(r);
      for (const [key, col] of [
        ['classScore', 'class_score'],
        ['homeworkScore', 'hw_score'],
      ] as const) {
        if (r[key] === undefined) continue;
        const v = r[key] === null || r[key] === '' ? null : Number(r[key]);
        if (v !== null && (!Number.isFinite(v) || v < 0 || v > 10))
          throw fail(400, 'score', 'Điểm phải từ 0 tới 10.');
        stmts.push({
          sql: `INSERT INTO session_scores (session_id, student_id, ${col}, by, at) VALUES (?, ?, ?, ?, ?)
                ON CONFLICT (session_id, student_id) DO UPDATE SET ${col} = excluded.${col},
                by = excluded.by, at = excluded.at`,
          params: [s.id, id, v, c.user!.id, now()],
        });
      }
    }
    // Nhận xét ngắn của từng em trong buổi (chữ trống là bỏ).
    for (const r of readRows(c.body.comments)) {
      const id = who(r);
      const text = str(r.text, 300).trim();
      stmts.push(
        text
          ? {
              sql: 'INSERT OR REPLACE INTO session_comments (session_id, student_id, text, by, at) VALUES (?, ?, ?, ?, ?)',
              params: [s.id, id, text, c.user!.id, now()],
            }
          : {
              sql: 'DELETE FROM session_comments WHERE session_id = ? AND student_id = ?',
              params: [s.id, id],
            },
      );
    }
    if (stmts.length) await store.batch(stmts);
    return { ok: true, changed: stmts.length };
  },

  /**
   * Hồ sơ học tập của một em: chuyên cần theo buổi, bài về nhà, điểm kiểm tra, ghi chú (kèm tên người ghi).
   * Giáo viên chỉ thấy buổi của các lớp mình chủ nhiệm / dạy thay; Vận hành thấy cả trường (ghi nhật ký).
   */
  studentRecord: async (c) => {
    const store = c.db!;
    const stid = c.params.stid;
    const ops = c.principal!.roles.includes('ops');
    const mine = (classId: string | null) =>
      ops ||
      (classId !== null &&
        (c.principal!.homeroom.includes(classId) || c.principal!.subs.includes(classId)));
    const sessions = (
      await store.all<SessionRow & { class_name: string }>(
        `SELECT x.*, k.name AS class_name FROM sessions x JOIN classes k ON k.id = x.class_id
         WHERE (x.status IN ('done', 'live') OR (x.status = 'planned' AND (
                 x.id IN (SELECT session_id FROM attendance WHERE student_id = ?)
                 OR x.id IN (SELECT session_id FROM student_works WHERE student_id = ?))))
           AND x.class_id IN
           (SELECT class_id FROM student_classes WHERE student_id = ?)
         ORDER BY x.scheduled_at`,
        [stid, stid, stid],
      )
    ).filter((s) => mine(s.class_id));
    const ids = sessions.map((s) => s.id);
    const { att, hw, scores } = await rowsFor(store, ids);
    const notes = await store.all<NoteRow>(
      'SELECT * FROM student_notes WHERE student_id = ? ORDER BY at DESC',
      [stid],
    );
    const names = await userNames(
      c,
      notes.map((n) => n.by),
    );
    const set = new Set(ids);
    const own = <T extends { student_id: string; session_id: string }>(rows: T[], sid: string) =>
      rows.find((r) => r.student_id === stid && r.session_id === sid);
    // S3: sản phẩm của em trên các buổi người gọi được xem.
    const works = ids.length
      ? await store.all<{
          id: string;
          session_id: string;
          url: string;
          note: string | null;
          at: number;
          by: string;
        }>(
          `SELECT id, session_id, url, note, at, by FROM student_works WHERE student_id = ? AND session_id IN (${inList(ids.length)}) ORDER BY at DESC`,
          [stid, ...ids],
        )
      : [];
    return {
      ...statsOf(stid, att, hw, scores, set),
      works: works.map((w) => {
        const x = sessions.find((s) => s.id === w.session_id);
        return {
          id: w.id,
          sessionId: w.session_id,
          classId: x?.class_id ?? null,
          className: x?.class_name ?? '',
          sessionAt: x?.scheduled_at ?? null,
          url: w.url,
          note: w.note,
          self: w.by === 'student',
          at: w.at,
        };
      }),
      sessions: sessions.map((s) => {
        const a = own(att, s.id);
        const h = own(hw, s.id);
        const sc = own(scores, s.id);
        return {
          id: s.id,
          classId: s.class_id,
          className: s.class_name,
          at: s.scheduled_at ?? s.started_at,
          isExam: s.is_exam === 1,
          att: a?.state ?? null,
          hw: h?.state ?? null,
          score: sc && sc.score !== null ? { score: sc.score, max: sc.max ?? 10 } : null,
        };
      }),
      notes: notes.map((n) => ({
        id: n.id,
        at: n.at,
        text: n.text,
        by: names.get(n.by) ?? '',
        mine: n.by === c.user!.id,
      })),
      // Ghi chú: giáo viên đang dạy em (chủ nhiệm / dạy thay một lớp em đang học); Vận hành chỉ xem.
      canNote: (
        await store.all<{ class_id: string }>(
          'SELECT class_id FROM student_classes WHERE student_id = ? AND to_at IS NULL',
          [stid],
        )
      ).some(
        (k) => c.principal!.homeroom.includes(k.class_id) || c.principal!.subs.includes(k.class_id),
      ),
    };
  },

  /** Thêm ghi chú (giáo viên của lớp em đang học): chỉ thêm, không sửa, không xóa (K15). */
  studentNoteAdd: async (c) => {
    const text = str(c.body.text, 2000).trim();
    if (!text) throw fail(400, 'text', 'Nhập nội dung ghi chú.');
    const id = `nt_${randomHex(8)}`;
    const at = now();
    await c.db!.run(
      'INSERT INTO student_notes (id, student_id, by, at, text) VALUES (?, ?, ?, ?, ?)',
      [id, c.params.stid, c.user!.id, at, text],
    );
    return { id, at, text, by: c.user!.name, mine: true };
  },

  /**
   * Tổng quan trường (Vận hành): số lớp, học sinh, giáo viên, buổi tuần này; cảnh báo vận hành (lớp chưa có
   * chủ nhiệm / giáo trình / lịch, buổi sắp tới hết bài, buổi qua giờ chưa chốt, học sinh chưa vào lớp nào,
   * học sinh bị khóa PIN); chuyên cần 4 tuần của từng lớp.
   */
  schoolOverview: async (c) => {
    const store = c.db!;
    const classes = await store.all<{ id: string; name: string; homeroom_id: string | null }>(
      "SELECT id, name, homeroom_id FROM classes WHERE status = 'open' ORDER BY name",
    );
    const n = async (sql: string, p: (string | number)[] = []) =>
      (await store.first<{ n: number }>(sql, p))?.n ?? 0;
    const students = await n("SELECT count(*) AS n FROM students WHERE status = 'active'");
    const lonely = await n(
      `SELECT count(*) AS n FROM students s WHERE s.status = 'active' AND NOT EXISTS
       (SELECT 1 FROM student_classes k WHERE k.student_id = s.id AND ${activeSql('k')})`,
    );
    const locked = await n(
      "SELECT count(*) AS n FROM students WHERE status = 'active' AND pin_locked_until > ?",
      [now()],
    );
    const teachers =
      (
        await c.env.SYS.prepare(
          "SELECT count(*) AS n FROM memberships WHERE school_id = ? AND role = 'teacher'",
        )
          .bind(c.school!.id)
          .first<{ n: number }>()
      )?.n ?? 0;
    const today = localDate(now());
    const weekLo = atLocal(mondayOf(today), '00:00');
    const weekHi = weekLo + 7 * DAY;
    const since = now() - 28 * DAY;
    const warnings: { kind: string; text: string; classId?: string }[] = [];
    const rows = [];
    for (const k of classes) {
      const plan = await classPlan(c, store, k.id);
      const cur = await n('SELECT count(*) AS n FROM class_curricula WHERE class_id = ?', [k.id]);
      const sch = await n('SELECT count(*) AS n FROM class_schedules WHERE class_id = ?', [k.id]);
      const size = await n(
        `SELECT count(*) AS n FROM student_classes k WHERE k.class_id = ? AND ${activeSql('k')}`,
        [k.id],
      );
      const recent = plan.filter(
        (s) => (s.status === 'done' || s.status === 'live') && (s.scheduledAt ?? 0) >= since,
      );
      const { att } = await rowsFor(
        store,
        recent.map((s) => s.id),
      );
      const came = att.filter((a) => a.state === 'present' || a.state === 'late').length;
      const upcoming = plan.filter((s) => s.status === 'planned' && (s.scheduledAt ?? 0) >= now());
      const empty = upcoming
        .slice(0, 4)
        .filter((s) => s.lesson.kind === 'auto' && s.lesson.items.some((i) => !i.ref)).length;
      const stale = plan.filter(
        (s) =>
          (s.status === 'planned' || s.status === 'live') &&
          (s.scheduledAt ?? Infinity) + s.minutes * 60_000 < now() - 3_600_000 &&
          (s.scheduledAt ?? 0) > now() - 14 * DAY,
      ).length;
      if (!k.homeroom_id)
        warnings.push({
          kind: 'homeroom',
          classId: k.id,
          text: `Lớp ${k.name} chưa có chủ nhiệm.`,
        });
      if (!cur)
        warnings.push({
          kind: 'curriculum',
          classId: k.id,
          text: `Lớp ${k.name} chưa gán giáo trình.`,
        });
      else if (!sch)
        warnings.push({
          kind: 'schedule',
          classId: k.id,
          text: `Lớp ${k.name} chưa có lịch tuần.`,
        });
      if (empty)
        warnings.push({
          kind: 'lessons',
          classId: k.id,
          text: `Lớp ${k.name}: ${empty} trong 4 buổi tới đã hết bài của nhánh (cần bổ sung giáo trình).`,
        });
      if (stale)
        warnings.push({
          kind: 'stale',
          classId: k.id,
          text: `Lớp ${k.name}: ${stale} buổi đã qua chưa chốt.`,
        });
      rows.push({
        id: k.id,
        name: k.name,
        homeroomId: k.homeroom_id,
        students: size,
        done: plan.filter((s) => s.status === 'done').length,
        total: plan.filter((s) => s.status !== 'cancelled').length,
        attRate: att.length ? Math.round((came / att.length) * 100) : null,
        week: plan.filter(
          (s) =>
            s.status !== 'cancelled' &&
            (s.scheduledAt ?? 0) >= weekLo &&
            (s.scheduledAt ?? 0) < weekHi,
        ).length,
        next: upcoming[0]?.scheduledAt ?? null,
        live: plan.some((s) => s.status === 'live'),
      });
    }
    if (lonely) warnings.push({ kind: 'lonely', text: `${lonely} học sinh chưa vào lớp nào.` });
    if (locked) warnings.push({ kind: 'locked', text: `${locked} học sinh đang bị khóa PIN.` });
    return {
      today,
      counts: {
        classes: classes.length,
        students,
        teachers,
        week: rows.reduce((t, r) => t + r.week, 0),
      },
      classes: rows,
      warnings,
    };
  },
};
