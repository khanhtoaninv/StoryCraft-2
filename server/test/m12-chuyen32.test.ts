// Mốc 12 bản 3.2 đợt 8 (0.12.29): chuyển dữ liệu `0.12.21` lên bản 3.2 (KIEN-TRUC.md 12.8 "Di chuyển").
// - Tệp di chuyển `sch/0009`–`0012` trên dữ liệu `0.12.21` (SQLite của Node): số dòng giữ nguyên; điểm danh có
//   phép / không phép thành Vắng kèm lý do; PIN xóa; buổi đang dạy thành Live Course (Q9); buổi đã dạy theo
//   lesson có `session_lessons` xong (Q8); mục buổi cũ thuộc nhóm Thư viện; xếp lớp cũ đang học.
// - Lệnh chuyển (`POST /sys/convert32`): sao lưu lần đầu; giáo trình dạng cũ ghi lại dạng mới (Unit › Lesson, mã lesson,
//   định mức Unit); điểm danh, PIN còn sót được sửa; số dòng trước / sau khớp; chạy lần hai không đổi gì, không
//   sao lưu lại; chỉ Admin; khôi phục bản sao lưu trước khi chuyển vẫn được.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, V1, type Seed } from './v1Kit';

const statements = (sql: string) =>
  sql
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n')
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
const runFile = (db: DatabaseSync, f: string) => {
  for (const s of statements(readFileSync(`server/migrations/sch/${f}.sql`, 'utf8'))) db.exec(s);
};
const OLD = [
  '0001_init',
  '0002_courses',
  '0003_kho',
  '0004_class_files',
  '0005_classes',
  '0006_sessions',
  '0007_m11_cleanup',
  '0008_ux_bon_vai',
];
const NEW = ['0009_xep_lop', '0010_tien_do', '0011_chuan_bi', '0012_diem_danh'];
const TABLES = [
  'students',
  'student_classes',
  'class_schedules',
  'sessions',
  'session_items',
  'student_works',
  'attendance',
];

describe('tệp di chuyển sch/0009–0012 trên dữ liệu 0.12.21', () => {
  it('giữ số dòng; điểm danh ba trạng thái; bỏ PIN; buổi đang dạy thành Live Course; tiến độ buổi cũ', () => {
    const db = new DatabaseSync(':memory:');
    for (const f of OLD) runFile(db, f);
    db.exec(
      `INSERT INTO classes (id, grade_id, name, school_year) VALUES ('c1', NULL, '3A', '2026-2027')`,
    );
    db.exec(`INSERT INTO students (id, display_name, pin_hash, pin_fail, pin_locked_until) VALUES
      ('s1', 'An', 'h1', 0, 0), ('s2', 'Bình', 'h2', 3, 99999), ('s3', 'Chi', 'h3', 0, 0)`);
    db.exec(`INSERT INTO student_classes (student_id, class_id, from_at) VALUES
      ('s1', 'c1', 0), ('s2', 'c1', 0), ('s3', 'c1', 0)`);
    db.exec(`INSERT INTO class_schedules (id, class_id, weekday, start, minutes, from_date, to_date)
      VALUES ('sc1', 'c1', 2, '08:00', 45, '2026-09-01', '2027-05-31')`);
    const lesson = (ref: string) =>
      JSON.stringify({ kind: 'lesson', items: [{ branch: 'b1', ref }] });
    db.exec(`INSERT INTO sessions (id, class_id, status, scheduled_at, minutes, lesson_ref) VALUES
      ('d1', 'c1', 'done', 1000, 45, '${lesson('k1')}'),
      ('d2', 'c1', 'done', 2000, 45, NULL),
      ('l1', 'c1', 'live', 3000, 45, '${lesson('k2')}'),
      ('p1', 'c1', 'planned', 4000, 45, '${lesson('k3')}')`);
    db.exec(`INSERT INTO session_items (id, session_id, kind, ref, title, pos, by, at) VALUES
      ('i1', 'd1', 'item', 'lib1', 'Bài thêm', 0, 'u1', 1000)`);
    db.exec(`INSERT INTO student_works (id, session_id, student_id, url, by, at) VALUES
      ('w1', 'd1', 's1', 'https://padlet.com/an', 'student', 1000)`);
    db.exec(`INSERT INTO attendance (session_id, student_id, state, by, at) VALUES
      ('d1', 's1', 'present', 'u1', 1000), ('d1', 's2', 'excused', 'u1', 1000),
      ('d1', 's3', 'unexcused', 'u1', 1000), ('d2', 's1', 'late', 'u1', 2000)`);
    const count = () =>
      Object.fromEntries(
        TABLES.map((t) => [t, (db.prepare(`SELECT count(*) AS n FROM ${t}`).get() as any).n]),
      );
    const before = count();
    for (const f of NEW) runFile(db, f);
    expect(count()).toEqual(before);

    expect(
      db
        .prepare('SELECT student_id, state, note FROM attendance ORDER BY session_id, student_id')
        .all(),
    ).toEqual([
      { student_id: 's1', state: 'present', note: null },
      { student_id: 's2', state: 'absent', note: 'Có phép' },
      { student_id: 's3', state: 'absent', note: 'Không phép' },
      { student_id: 's1', state: 'late', note: null },
    ]);
    expect(
      db
        .prepare(
          "SELECT count(*) AS n FROM students WHERE pin_hash != '' OR pin_fail != 0 OR pin_locked_until != 0",
        )
        .get(),
    ).toEqual({ n: 0 });
    expect(db.prepare('SELECT DISTINCT status FROM student_classes').all()).toEqual([
      { status: 'active' },
    ]);
    expect(db.prepare('SELECT id, live_mode FROM sessions ORDER BY id').all()).toEqual([
      { id: 'd1', live_mode: 'present' },
      { id: 'd2', live_mode: 'present' },
      { id: 'l1', live_mode: 'live_course' },
      { id: 'p1', live_mode: 'present' },
    ]);
    expect(
      db
        .prepare(
          'SELECT session_id, branch, ref, role, done FROM session_lessons ORDER BY session_id',
        )
        .all(),
    ).toEqual([
      { session_id: 'd1', branch: 'b1', ref: 'k1', role: 'main', done: 1 },
      { session_id: 'l1', branch: 'b1', ref: 'k2', role: 'main', done: 0 },
    ]);
    expect(db.prepare('SELECT grp FROM session_items').all()).toEqual([{ grp: 'library' }]);
    expect(db.prepare('SELECT kind, title FROM student_works').all()).toEqual([
      { kind: 'link', title: null },
    ]);
    expect(db.prepare('SELECT phase FROM class_schedules').all()).toEqual([{ phase: 1 }]);
  });
});

const PORT = 8817;
let srv: Server;
let data: Seed;
beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-chuyen32-')));
  data = await seed(srv);
});
afterAll(() => srv?.stop());

const dev = () => new V1(srv.base);

describe('lệnh chuyển lên bản 3.2', () => {
  let A: Seed['schools'][number];
  let admin: V1;
  let first: any;
  const legacy = {
    units: [
      {
        id: 'u1',
        name: 'Unit 1',
        lessons: [
          { ref: 'lib_x1', sessions: 2 },
          { ref: 'lib_x2', sessions: 3 },
        ],
      },
      { id: 'u2', name: 'Unit 2', lessons: ['lib_x3'] },
    ],
    milestones: [{ kind: 'mid', after: 'u1' }],
  };

  beforeAll(async () => {
    [A] = data.schools;
    admin = await login(srv, data.sysAdmin);
    // Giáo trình dạng 3.0 (chưa có Level, số buổi theo lesson) ghi thẳng vào `sys`.
    const r = await dev().post('/dev/sys-sql', {
      stmts: [
        {
          sql: "INSERT INTO curricula (id, name, data, updated_at) VALUES ('cur_cu', 'Our World 1', ?, 1000)",
          params: [JSON.stringify(legacy)],
        },
      ],
    });
    expect(r.status).toBe(200);
    // Kho trường: điểm danh trạng thái cũ và PIN còn sót (dữ liệu ghi sau khi tệp di chuyển đã chạy).
    const q = await dev().post('/dev/school-sql', {
      school: A.id,
      stmts: [
        {
          sql: "INSERT INTO sessions (id, class_id, status, scheduled_at, minutes) VALUES ('ses_cu', ?, 'done', 1000, 45)",
          params: [A.classId],
        },
        {
          sql: "INSERT INTO attendance (session_id, student_id, state, by, at) VALUES ('ses_cu', ?, 'excused', 'u', 1000)",
          params: [A.students[0].id],
        },
        { sql: "UPDATE students SET pin_hash = 'cu' WHERE id = ?", params: [A.students[1].id] },
      ],
    });
    expect(q.status).toBe(200);
    first = (await admin.post('/sys/convert32')).data;
  });

  it('chỉ Admin chạy được', async () => {
    const gv = await login(srv, A.users.teacher);
    expect((await gv.post('/sys/convert32')).status).toBe(403);
    expect((await (await login(srv, A.users.ops)).get('/sys/convert32')).status).toBe(403);
  });

  it('sao lưu trước; số dòng trước / sau khớp; sửa giáo trình, điểm danh, PIN', () => {
    expect(first.ok).toBe(true);
    expect(first.backup).toMatch(/^\d{8}T\d{6}Z$/);
    const sys = first.parts.find((p: any) => p.scope === 'sys');
    expect(sys.errors).toEqual([]);
    expect(sys.tables.curricula.fixed).toBeGreaterThanOrEqual(1);
    const a = first.parts.find((p: any) => p.scope === A.id);
    expect(a.errors).toEqual([]);
    expect(a.tables.attendance).toMatchObject({ fixed: 1 });
    expect(a.tables.students).toMatchObject({ fixed: 1 });
    for (const p of first.parts)
      for (const t of Object.values(p.tables) as any[]) expect(t.after).toBe(t.before + t.added);
  });

  it('giáo trình cũ thành Unit › Lesson, định mức Unit, mã lesson', async () => {
    const hv = await login(srv, data.academic);
    const r = await hv.get('/curricula');
    expect(r.status).toBe(200);
    const cur = (r.data as any[]).find((x) => x.id === 'cur_cu');
    expect(cur.levels).toBeUndefined();
    const units = cur.units as any[];
    expect(units.map((u) => u.quota)).toEqual([5, 1]);
    expect(units[0].lessons.map((k: any) => k.id)).toEqual(['lib_x1', 'lib_x2']);
    expect(units[0].lessons[0].items).toEqual(['lib_x1']);
    expect(units[0].lessons[0].code).toMatch(/^[A-Z0-9]+-1-1$/);
    expect(cur.milestones).toEqual([{ kind: 'mid', after: 'u1' }]);
  });

  it('chạy lần hai không đổi gì, không sao lưu lại', async () => {
    const again = (await admin.post('/sys/convert32')).data;
    expect(again.ok).toBe(true);
    expect(again.backup).toBeNull();
    for (const p of again.parts)
      for (const t of Object.values(p.tables) as any[]) {
        expect(t.after).toBe(t.before);
        expect(t.added).toBe(0);
        expect(t.fixed).toBe(0);
      }
    const rep = (await admin.get('/sys/convert32')).data as any[];
    expect(rep.map((r) => r.scope)).toEqual(expect.arrayContaining(['sys', A.id]));
  });

  it('khôi phục bản sao lưu trước khi chuyển vẫn được', async () => {
    const key = `backup/${first.backup}/sch/${A.id}.json`;
    const r = await admin.post(`/ops/schools/${A.id}/restore`, { key });
    expect(r.status).toBe(200);
    expect(r.data.counts.students).toBeGreaterThan(0);
    const qt = await login(srv, A.users.ops);
    expect((await qt.get(`/schools/${A.id}/classes`)).status).toBe(200);
  });
});
