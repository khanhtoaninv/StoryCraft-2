// Thùng rác của trường (0.13.15): lớp, học sinh, giáo viên bị xóa vào đây (ảnh chụp các dòng đã bỏ), khôi phục được trong
// 30 ngày; "xóa hẳn" bỏ khỏi thùng (không hoàn lại). Dữ liệu buổi (điểm danh, sản phẩm, báo cáo) không bị xóa theo.
import { schoolDb } from '../schoolDb';
import { randomHex } from '../secret';
import { type Ctx, type Handler } from './api';
import { fail } from './http';
import { schoolStatsOf, sysLog } from './sysAdmin';

export const TRASH_DAYS = 30;
const DAY = 86_400_000;

type Rows = Record<string, unknown>[];
interface Snap {
  tables: Record<string, Rows>;
  /** Phần riêng của loại (giáo viên: chủ nhiệm, dạy thay). */
  extra?: Record<string, unknown>;
}
export type TrashKind = 'class' | 'student' | 'teacher';

/** Ghi một dòng vào Thùng rác (chưa xóa gì). */
export async function trashPut(c: Ctx, kind: TrashKind, refId: string, name: string, snap: Snap) {
  const id = `tr_${randomHex(8)}`;
  await c.db!.run(
    'INSERT INTO trash (id, kind, ref_id, name, snapshot, deleted_at, deleted_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, kind, refId, name, JSON.stringify(snap), Date.now(), c.user!.id],
  );
  await sysLog(c, 'trash.put', { kind: 'school', id: c.school!.id }, { kind: kind, name });
  return id;
}

async function rowsOf(c: Ctx, sql: string, params: (string | number)[]): Promise<Rows> {
  return (await c.db!.all(sql, params)) as Rows;
}

/** Ảnh chụp một lớp: lớp, xếp lớp, giáo trình, lịch, buổi chưa dạy và liên kết bài của buổi đó. */
export async function classSnap(c: Ctx, cid: string): Promise<Snap> {
  const sessions = await rowsOf(
    c,
    "SELECT * FROM sessions WHERE class_id = ? AND status IN ('planned', 'cancelled')",
    [cid],
  );
  const ids = sessions.map((s) => String(s.id));
  return {
    tables: {
      classes: await rowsOf(c, 'SELECT * FROM classes WHERE id = ?', [cid]),
      student_classes: await rowsOf(c, 'SELECT * FROM student_classes WHERE class_id = ?', [cid]),
      class_curricula: await rowsOf(c, 'SELECT * FROM class_curricula WHERE class_id = ?', [cid]),
      class_schedules: await rowsOf(c, 'SELECT * FROM class_schedules WHERE class_id = ?', [cid]),
      sessions,
      session_lesson_links: ids.length
        ? await rowsOf(
            c,
            `SELECT * FROM session_lesson_links WHERE session_id IN (${ids.map(() => '?').join(',')})`,
            ids,
          )
        : [],
    },
  };
}

/** Ảnh chụp một học sinh: hồ sơ và các lần xếp lớp. */
export async function studentSnap(c: Ctx, sid: string): Promise<Snap> {
  return {
    tables: {
      students: await rowsOf(c, 'SELECT * FROM students WHERE id = ?', [sid]),
      student_classes: await rowsOf(c, 'SELECT * FROM student_classes WHERE student_id = ?', [sid]),
    },
  };
}

/** Ảnh chụp một giáo viên: dòng thành viên, lớp chủ nhiệm và buổi chưa dạy được giao dạy thay. */
export async function teacherSnap(c: Ctx, uid: string): Promise<Snap> {
  const m = (
    await c.env.SYS.prepare(
      "SELECT user_id, school_id, role, status FROM memberships WHERE user_id = ? AND school_id = ? AND role = 'teacher'",
    )
      .bind(uid, c.school!.id)
      .all()
  ).results as Rows;
  return {
    tables: { memberships: m },
    extra: {
      homeroom: (await rowsOf(c, 'SELECT id FROM classes WHERE homeroom_id = ?', [uid])).map((r) =>
        String(r.id),
      ),
      substitute: (
        await rowsOf(c, "SELECT id FROM sessions WHERE substitute_id = ? AND status = 'planned'", [
          uid,
        ])
      ).map((r) => String(r.id)),
    },
  };
}

const cols = (r: Record<string, unknown>) =>
  Object.keys(r).filter((k) => /^[a-z_][a-z0-9_]*$/.test(k));

async function reinsert(c: Ctx, table: string, rows: Rows) {
  for (const r of rows) {
    const k = cols(r);
    await c.db!.run(
      `INSERT OR IGNORE INTO ${table} (${k.join(', ')}) VALUES (${k.map(() => '?').join(', ')})`,
      k.map((x) => r[x] as string | number),
    );
  }
}

async function purgeOld(c: Ctx) {
  await c.db!.run('DELETE FROM trash WHERE deleted_at < ?', [Date.now() - TRASH_DAYS * DAY]);
}

async function listOf(c: Ctx) {
  await purgeOld(c);
  const rows = await c.db!.all<{
    id: string;
    kind: string;
    ref_id: string;
    name: string;
    deleted_at: number;
    deleted_by: string;
  }>('SELECT id, kind, ref_id, name, deleted_at, deleted_by FROM trash ORDER BY deleted_at DESC');
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind as TrashKind,
    refId: r.ref_id,
    name: r.name,
    deletedAt: r.deleted_at,
    expiresAt: r.deleted_at + TRASH_DAYS * DAY,
  }));
}

export const TRASH_H: Record<string, Handler> = {
  trashList: async (c) => listOf(c),

  trashRestore: async (c) => {
    const row = await c.db!.first<{ kind: string; ref_id: string; name: string; snapshot: string }>(
      'SELECT kind, ref_id, name, snapshot FROM trash WHERE id = ?',
      [c.params.tid],
    );
    if (!row) throw fail(404, 'trash', 'Không có mục này trong Thùng rác.');
    const snap = JSON.parse(row.snapshot) as Snap;
    if (row.kind === 'class') {
      const dup = await c.db!.first('SELECT id FROM classes WHERE id = ?', [row.ref_id]);
      if (dup) throw fail(409, 'exists', 'Lớp này đã có lại trong trường.');
      for (const t of [
        'classes',
        'student_classes',
        'class_curricula',
        'class_schedules',
        'sessions',
        'session_lesson_links',
      ])
        try {
          await reinsert(c, t, snap.tables[t] ?? []);
        } catch (e) {
          throw fail(409, 'restore', `Không khôi phục được bảng ${t}: ${String(e)}`);
        }
    } else if (row.kind === 'student') {
      const dup = await c.db!.first('SELECT id FROM students WHERE id = ?', [row.ref_id]);
      if (dup) throw fail(409, 'exists', 'Học sinh này đã có lại trong trường.');
      await reinsert(c, 'students', snap.tables.students ?? []);
      await reinsert(c, 'student_classes', snap.tables.student_classes ?? []);
    } else if (row.kind === 'teacher') {
      for (const m of snap.tables.memberships ?? [])
        await c.env.SYS.prepare(
          "INSERT OR IGNORE INTO memberships (user_id, school_id, role, status) VALUES (?, ?, 'teacher', ?)",
        )
          .bind(m.user_id as string, c.school!.id, (m.status as string) ?? 'active')
          .run();
      const home = (snap.extra?.homeroom as string[]) ?? [];
      for (const cid of home)
        await c.db!.run('UPDATE classes SET homeroom_id = ? WHERE id = ? AND homeroom_id IS NULL', [
          row.ref_id,
          cid,
        ]);
      const subs = (snap.extra?.substitute as string[]) ?? [];
      for (const sid of subs)
        await c.db!.run(
          "UPDATE sessions SET substitute_id = ? WHERE id = ? AND status = 'planned' AND substitute_id IS NULL",
          [row.ref_id, sid],
        );
    }
    await c.db!.run('DELETE FROM trash WHERE id = ?', [c.params.tid]);
    await sysLog(
      c,
      'trash.restore',
      { kind: 'school', id: c.school!.id },
      { kind: row.kind, name: row.name },
    );
    return { ok: true, kind: row.kind, refId: row.ref_id };
  },

  trashPurge: async (c) => {
    const row = await c.db!.first<{ kind: string; name: string }>(
      'SELECT kind, name FROM trash WHERE id = ?',
      [c.params.tid],
    );
    if (!row) throw fail(404, 'trash', 'Không có mục này trong Thùng rác.');
    await c.db!.run('DELETE FROM trash WHERE id = ?', [c.params.tid]);
    await sysLog(
      c,
      'trash.purge',
      { kind: 'school', id: c.school!.id },
      { kind: row.kind, name: row.name },
    );
    return { ok: true };
  },

  /** Admin: Thùng rác của mọi trường (đọc từng trường; khôi phục, xóa hẳn qua đường của trường). */
  sysTrash: async (c) => {
    const schools = (
      await c.env.SYS.prepare(
        "SELECT id, name FROM schools WHERE status != 'deleted' ORDER BY name",
      ).all<{
        id: string;
        name: string;
      }>()
    ).results;
    // Đọc song song theo lô 8; chỉ lấy mục còn hạn (việc xóa mục quá hạn làm ở đường Thùng rác của từng trường, không ghi
    // trong đường GET này).
    // Chỉ hỏi trường có mục trong Thùng rác (số ở `school_stats`; ghi vào bảng `trash` thì số bị bỏ và đọc lại).
    const stats = await schoolStatsOf(c.env, schools);
    const withTrash = schools.filter((s) => (stats.get(s.id)?.trash ?? 0) > 0);
    const keep = Date.now() - TRASH_DAYS * DAY;
    const one = async (s: (typeof schools)[number]) => {
      const rows = await schoolDb(c.env, s.id).all<{
        id: string;
        kind: string;
        ref_id: string;
        name: string;
        deleted_at: number;
      }>(
        'SELECT id, kind, ref_id, name, deleted_at FROM trash WHERE deleted_at >= ? ORDER BY deleted_at DESC',
        [keep],
      );
      return rows.map((r) => ({
        id: r.id,
        schoolId: s.id,
        schoolName: s.name,
        kind: r.kind,
        refId: r.ref_id,
        name: r.name,
        deletedAt: r.deleted_at,
        expiresAt: r.deleted_at + TRASH_DAYS * DAY,
      }));
    };
    const out: unknown[] = [];
    for (let i = 0; i < withTrash.length; i += 8)
      out.push(...(await Promise.all(withTrash.slice(i, i + 8).map(one))).flat());
    return out;
  },
};
