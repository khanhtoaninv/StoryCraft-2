// Chuyển dữ liệu `0.12.21` lên bản 3.2 (mốc 12 bản 3.2 đợt 8; KIEN-TRUC.md 12.8 "Di chuyển", D1–D11, Q9).
// Phần đổi cấu trúc nằm gọn trong một kho do tệp di chuyển làm khi khởi động (`sys/0008`–`0009`,
// `sch/0009`–`0012`: chế độ hiển thị, xếp lớp có trạng thái, lịch giai đoạn, tiến độ theo lesson, ba nhóm
// chuẩn bị, chế độ buổi, điểm danh ba trạng thái, xóa PIN). Lệnh này (Admin, `POST /sys/convert32`) gom phần
// còn lại và kiểm toàn bộ:
// - Lần đầu (chưa có cờ `v32_convert`): sao lưu mọi trường + `sys` trước khi đổi gì.
// - Giáo trình (D2, Q4, Q5): ghi lại `curricula.data` dạng 3.2 (Level › Unit › Lesson, mã lesson, set con
//   trỏ, định mức Unit). Dạng cũ chỉ được đọc qua `normalizeData`; ghi lại một lần để mã lesson, mã dòng lesson
//   cố định. Chạy lại không đổi (dạng 3.2 đọc lại ra chính nó).
// - Lần đầu: buổi đã dạy theo lesson mà chưa có `session_lessons` thì lesson chính là xong (Q8).
// - Mọi lần: điểm danh còn trạng thái cũ thành Vắng kèm lý do (D9); PIN còn sót thì xóa (D11). Hai việc này
//   không bao giờ đúng ở 3.2 nên sửa lúc nào cũng an toàn.
// - Kiểm giá trị hợp lệ của các cột mới (trạng thái, chế độ, nhóm); sai thì báo lỗi, không tự sửa.
// Báo cáo từng phần: số dòng trước / sau mỗi bảng (không bảng nào mất dòng), số dòng đã sửa. Chỉ có số dòng,
// mã trường (K4).
import { normalizeData, duplicateCode } from '../../../src/core/curriculumData';
import { upgradeCurricula } from './curricula';
import { schoolDb, type SchoolStore } from '../schoolDb';
import { d1Store, type Store } from '../sysStore';
import type { Handler, V1Env } from './api';
import { runBackup } from './ops';

type Db = Pick<Store, 'all' | 'first' | 'run'> | Pick<SchoolStore, 'all' | 'first' | 'run'>;

export interface Count32 {
  /** Số dòng trước khi chạy. */
  before: number;
  /** Số dòng sau khi chạy. */
  after: number;
  /** Dòng thêm lần này (chỉ `session_lessons` lần đầu, Q8). */
  added: number;
  /** Dòng sửa giá trị lần này. */
  fixed: number;
}
export interface Report32 {
  /** 'sys' hoặc mã trường. */
  scope: string;
  name: string;
  tables: Record<string, Count32>;
  errors: string[];
}

const SYS_TABLES = ['curricula', 'library_items', 'memberships'];
const SCH_TABLES = [
  'students',
  'student_classes',
  'class_transfers',
  'class_schedules',
  'sessions',
  'session_lessons',
  'session_items',
  'student_works',
  'attendance',
];

/** Giá trị hợp lệ của các cột bản 3.2: bảng, cột, danh sách, tên hiện trong báo cáo. */
const SYS_CHECKS: [string, string, string[]][] = [
  ['library_items', 'visibility', ['private', 'curriculum', 'public']],
  ['memberships', 'status', ['active', 'stopped']],
];
const SCH_CHECKS: [string, string, string[]][] = [
  ['students', 'status', ['active', 'stopped']],
  ['student_classes', 'status', ['active', 'paused', 'stopped']],
  ['class_transfers', 'status', ['pending', 'approved', 'rejected']],
  ['sessions', 'live_mode', ['present', 'live_course', 'live_quiz']],
  ['session_items', 'grp', ['curriculum', 'library', 'student']],
  ['session_lessons', 'role', ['main', 'extra', 'reopen']],
  ['attendance', 'state', ['present', 'late', 'absent']],
];

const n = async (db: Db, sql: string, params: (string | number)[] = []) =>
  Number((await db.first<{ n: number }>(sql, params))?.n ?? 0);

async function counts(db: Db, tables: string[]) {
  const out: Record<string, number> = {};
  for (const t of tables) out[t] = await n(db, `SELECT count(*) AS n FROM "${t}"`);
  return out;
}

async function check(db: Db, list: [string, string, string[]][], errors: string[]) {
  for (const [t, col, ok] of list) {
    const bad = await n(
      db,
      `SELECT count(*) AS n FROM "${t}" WHERE "${col}" IS NULL OR "${col}" NOT IN (${ok.map(() => '?').join(', ')})`,
      ok,
    );
    if (bad) errors.push(`${t}.${col}: ${bad} dòng có giá trị không hợp lệ.`);
  }
}

function tally(
  tables: string[],
  before: Record<string, number>,
  after: Record<string, number>,
  added: Record<string, number>,
  fixed: Record<string, number>,
) {
  const out: Record<string, Count32> = {};
  for (const t of tables)
    out[t] = { before: before[t], after: after[t], added: added[t] ?? 0, fixed: fixed[t] ?? 0 };
  return out;
}

/** Phần kho chung `sys`: giáo trình dạng 3.2, kiểm chế độ hiển thị và trạng thái thành viên. */
async function convertSys(env: V1Env): Promise<Report32> {
  const db = d1Store(env.SYS);
  const errors: string[] = [];
  const before = await counts(db, SYS_TABLES);
  const fixed: Record<string, number> = {};
  // Ghi giáo trình còn dạng cũ thành dạng hiện tại, rồi kiểm mã không trùng.
  const old = await db.all<{ id: string; data: string }>('SELECT id, data FROM curricula');
  await upgradeCurricula(env);
  const rows = await db.all<{ id: string; name: string; data: string }>(
    'SELECT id, name, data FROM curricula ORDER BY id',
  );
  for (const r of rows) {
    const dup = duplicateCode(normalizeData(r.data, r.name));
    if (dup) errors.push(`Giáo trình ${r.id}: mã ${dup} bị trùng.`);
    if (old.find((x) => x.id === r.id)?.data !== r.data)
      fixed.curricula = (fixed.curricula ?? 0) + 1;
  }
  await check(db, SYS_CHECKS, errors);
  const after = await counts(db, SYS_TABLES);
  return {
    scope: 'sys',
    name: 'Kho chung',
    tables: tally(SYS_TABLES, before, after, {}, fixed),
    errors,
  };
}

/** Phần một trường. `first`: lần chuyển đầu của trường (được thêm `session_lessons` cho buổi cũ, Q8). */
export async function convertSchool32(
  env: V1Env,
  school: { id: string; name: string },
  first: boolean,
): Promise<Report32> {
  const store = schoolDb(env.SCHOOL_DB, school.id);
  await store.migrations(); // chạy tệp di chuyển còn thiếu (`sch/0009`–`0012`)
  const errors: string[] = [];
  const before = await counts(store, SCH_TABLES);
  const added: Record<string, number> = {};
  const fixed: Record<string, number> = {};
  // D9: trạng thái cũ (có phép / không phép) thành Vắng, giữ lý do.
  fixed.attendance = await store.run(
    `UPDATE attendance SET note = coalesce(note, CASE state WHEN 'excused' THEN 'Có phép' ELSE 'Không phép' END),
       state = 'absent'
     WHERE state IN ('excused', 'unexcused')`,
  );
  // D11: không còn PIN.
  fixed.students = await store.run(
    "UPDATE students SET pin_hash = '', pin_fail = 0, pin_locked_until = 0 WHERE pin_hash != '' OR pin_fail != 0 OR pin_locked_until != 0",
  );
  if (first)
    added.session_lessons = await store.run(
      `INSERT OR IGNORE INTO session_lessons (session_id, branch, ref, role, done)
       SELECT s.id, coalesce(json_extract(j.value, '$.branch'), ''), json_extract(j.value, '$.ref'), 'main', 1
       FROM sessions s, json_each(json_extract(s.lesson_ref, '$.items')) j
       WHERE s.status = 'done' AND json_extract(s.lesson_ref, '$.kind') = 'lesson'
         AND json_extract(j.value, '$.ref') IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM session_lessons x WHERE x.session_id = s.id)`,
    );
  await check(store, SCH_CHECKS, errors);
  const after = await counts(store, SCH_TABLES);
  return {
    scope: school.id,
    name: school.name,
    tables: tally(SCH_TABLES, before, after, added, fixed),
    errors,
  };
}

const okReport = (r: Report32) =>
  !r.errors.length && Object.values(r.tables).every((t) => t.after === t.before + t.added);

/**
 * Chuyển mọi phần (kho chung + từng trường). Còn phần chưa chuyển lần nào thì sao lưu trước (khôi phục được
 * về lúc trước khi chuyển). Ghi cờ + báo cáo từng phần ở `v32_convert`.
 */
export async function convertAll32(env: V1Env) {
  const sys = d1Store(env.SYS);
  const schools = await sys.all<{ id: string; name: string }>(
    "SELECT id, name FROM schools WHERE status != 'deleted' ORDER BY id",
  );
  const done = new Set(
    (await sys.all<{ scope: string }>('SELECT scope FROM v32_convert')).map((r) => r.scope),
  );
  const fresh = !done.has('sys') || schools.some((s) => !done.has(s.id));
  const backup = fresh ? (await runBackup(env)).stamp : null;
  const parts: Report32[] = [await convertSys(env)];
  for (const s of schools) parts.push(await convertSchool32(env, s, !done.has(s.id)));
  for (const p of parts)
    await sys.run(
      `INSERT INTO v32_convert (scope, at, report) VALUES (?, ?, ?)
       ON CONFLICT(scope) DO UPDATE SET at = excluded.at, report = excluded.report`,
      [p.scope, Date.now(), JSON.stringify(p)],
    );
  return { ok: parts.every(okReport), backup, parts };
}

export const CONVERT32_H: Record<string, Handler> = {
  /** Admin: chạy lệnh chuyển lên bản 3.2 (mốc 12 bản 3.2 đợt 8). */
  sysConvert32: async (c) => convertAll32(c.env),
  /** Admin: báo cáo lần chuyển gần nhất của từng phần. */
  sysConvert32Report: async (c) => {
    const rows = await d1Store(c.env.SYS).all<{ at: number; report: string }>(
      'SELECT at, report FROM v32_convert ORDER BY scope',
    );
    return rows.map((r) => ({ at: r.at, ...(JSON.parse(r.report) as Report32) }));
  },
  /** Dev: chạy câu lệnh trên D1 `sys` (dựng dữ liệu `0.12.21` cho kiểm chuyển). */
  devSysSql: async (c) => {
    const list = Array.isArray(c.body.stmts) ? c.body.stmts : [];
    const db = d1Store(c.env.SYS);
    let rows = 0;
    for (const s of list as { sql: string; params?: (string | number | null)[] }[])
      rows += await db.run(String(s.sql), s.params ?? []);
    return { ok: true, rows };
  },
};
