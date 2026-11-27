// Mốc 12 đợt 8: chuyển dữ liệu mốc 11 (KIEN-TRUC 12.6; kế hoạch mốc 12 đợt 8, P7).
// - Tệp di chuyển `sch/0007_m11_cleanup` trên dữ liệu mốc 11 (SQLite của Node): giáo viên thứ hai của lớp
//   thành người dạy thay ở buổi cũ họ đã dạy; buổi cũ còn mở kết thúc; bỏ `class_teachers`, mã lớp.
// - Lệnh chuyển (`POST /sys/convert`): dựng dữ liệu mốc 11 ở kho trường (3 bài từ course mẫu, gói thay đổi
//   sau bản chụp, Storyline, giáo trình, mẫu, Take note), chuyển → số dòng khớp, mở lại 3 bài trùng JSON
//   chuẩn hóa; bài Hoàn thành vào thư viện chung, nháp vào "Của tôi"; trùng mã giữa hai trường lấy mã mới;
//   chạy lần hai không đổi gì; khôi phục bản sao lưu trước khi chuyển vẫn được.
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

describe('tệp di chuyển sch/0007 trên dữ liệu mốc 11', () => {
  it('giáo viên thứ hai → dạy thay ở buổi cũ; buổi mở kết thúc; bỏ class_teachers và mã lớp', () => {
    const db = new DatabaseSync(':memory:');
    for (const f of ['0001_init', '0002_courses', '0003_kho']) runFile(db, f);
    db.exec(`INSERT INTO classes (id, grade_id, name, school_year, join_code) VALUES
      ('c1', NULL, '3A', '2026-2027', '311111'), ('c2', NULL, '3B', '2026-2027', '322222')`);
    db.exec(
      `INSERT INTO class_teachers (class_id, user_id) VALUES ('c1', 'u1'), ('c1', 'u2'), ('c2', 'u2')`,
    );
    db.exec(
      `INSERT INTO students (id, class_id, display_name, pin_hash) VALUES ('s1', 'c1', 'An', 'h')`,
    );
    db.exec(`INSERT INTO sessions (id, class_id, teacher_id, started_at, ended_at) VALUES
      ('a', 'c1', 'u1', 1000, 2000), ('b', 'c1', 'u2', 3000, 4000), ('d', 'c1', 'u2', 5000, NULL),
      ('e', 'c2', 'u2', 6000, 7000)`);
    for (const f of ['0004_class_files', '0005_classes', '0006_sessions', '0007_m11_cleanup'])
      runFile(db, f);
    const cols = (t: string) =>
      (db.prepare(`PRAGMA table_info("${t}")`).all() as { name: string }[]).map((r) => r.name);
    expect(cols('classes')).toEqual([
      'id',
      'grade_id',
      'name',
      'school_year',
      'homeroom_id',
      'status',
    ]);
    expect(
      db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'class_teachers'").get(),
    ).toBeUndefined();
    expect(db.prepare('SELECT id, homeroom_id FROM classes ORDER BY id').all()).toEqual([
      { id: 'c1', homeroom_id: 'u1' },
      { id: 'c2', homeroom_id: 'u2' },
    ]);
    const s = db
      .prepare('SELECT id, status, substitute_id, edit_until FROM sessions ORDER BY id')
      .all() as { id: string; status: string; substitute_id: string | null; edit_until: number }[];
    expect(s.map((r) => [r.id, r.status, r.substitute_id])).toEqual([
      ['a', 'done', null],
      ['b', 'done', 'u2'],
      ['d', 'done', 'u2'],
      ['e', 'done', null],
    ]);
    expect(s[1].edit_until).toBe(4000 + 3 * 24 * 3600 * 1000);
    expect(db.prepare('SELECT count(*) AS n FROM student_classes').get()).toEqual({ n: 1 });
  });
});

const PORT = 8815;
let srv: Server;
let data: Seed;
beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-chuyen-')));
  data = await seed(srv);
});
afterAll(() => srv?.stop());

/* eslint-disable @typescript-eslint/no-explicit-any -- JSON bài */
const mau = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
const course = (id: string, title: string, status: 'draft' | 'done') => ({
  ...mau,
  id,
  title,
  status,
});
const dev = () => new V1(srv.base);
const sql = (school: string, stmts: { sql: string; params?: unknown[] }[]) =>
  dev().post('/dev/school-sql', { school, stmts });

/** Dựng một bài mốc 11 ở kho trường: dòng `courses` + bản chụp R2 `courses/<trường>/<bài>/<seq>.json`. */
async function oldCourse(
  school: string,
  c: any,
  o: { owner: string; seq?: number; snap?: number; origin?: string; packs?: unknown[][] },
) {
  const seq = o.seq ?? 0;
  const snap = o.snap ?? seq;
  const key = `courses/${school}/${c.id}/${snap}.json`;
  await dev().post('/dev/r2-put', { key, text: JSON.stringify(c) });
  await sql(school, [
    {
      sql: `INSERT INTO courses (id, origin_id, rev, title, status, owner_id, r2_key, last_seq, updated_at,
            snap_seq, ratio) VALUES (?, ?, 1, ?, ?, ?, ?, ?, 1000, ?, '16:9')`,
      params: [c.id, o.origin ?? c.id, c.title, c.status, o.owner, key, seq, snap],
    },
    ...(o.packs ?? []).map((p, i) => ({
      sql: "INSERT INTO course_packs (course_id, seq, label, patches, by, at) VALUES (?, ?, 'Sửa', ?, ?, 0)",
      params: [c.id, snap + i + 1, JSON.stringify(p), o.owner],
    })),
  ]);
}

describe('lệnh chuyển dữ liệu mốc 11', () => {
  let A: Seed['schools'][number];
  let B: Seed['schools'][number];
  let gv: V1;
  let admin: V1;
  let first: any;
  const c1 = course('m11_c1', 'Bài một', 'done');
  const c2 = course('m11_c2', 'Bài hai', 'draft');
  const c3 = course('m11_c3', 'Bài ba', 'draft');
  const c3After = { ...c3, title: 'Bài ba (đã sửa)' };
  const hash = 'a'.repeat(64);

  beforeAll(async () => {
    [A, B] = data.schools;
    gv = await login(srv, A.users.teacher);
    admin = await login(srv, data.sysAdmin);
    const owner = A.userIds.teacher;
    await oldCourse(A.id, c1, { owner });
    await oldCourse(A.id, c2, { owner });
    await oldCourse(A.id, c3, {
      owner,
      seq: 1,
      snap: 0,
      packs: [[{ op: 'replace', path: ['title'], value: c3After.title }]],
    });
    // Cùng bài mẫu nhập ở trường B (trùng mã với trường A).
    await oldCourse(B.id, course('m11_c1', 'Bài một ở B', 'done'), { owner: B.userIds.teacher });
    await sql(A.id, [
      {
        sql: `INSERT INTO storylines (id, title, entry, files, size, token, owner_id, created_at)
              VALUES ('m11_sl', 'Bài Storyline', 'story.html', ?, 10, 'tok', ?, 1000)`,
        params: [JSON.stringify({ 'story.html': { hash, mime: 'text/html', size: 10 } }), owner],
      },
      {
        sql: `INSERT INTO curricula (id, name, data, updated_at) VALUES ('m11_cur', 'Giáo trình cũ', ?, 1000)`,
        params: [
          JSON.stringify({
            units: [
              { id: 'u1', name: 'Unit 1', lessons: ['m11_c1', 'm11_sl'] },
              { id: 'u2', name: 'Unit 2', lessons: ['m11_c3', 'khong_co'] },
            ],
          }),
        ],
      },
      {
        sql: `INSERT INTO templates (id, scope, owner_id, kind, name, data, updated_at)
              VALUES ('m11_t1', 'school', ?, 'card', 'Mẫu trường', ?, 1000),
                     ('m11_t2', 'teacher', ?, 'card', 'Mẫu của tôi', ?, 1000)`,
        params: [
          owner,
          JSON.stringify({ id: 'm11_t1', kind: 'card', name: 'Mẫu trường' }),
          owner,
          JSON.stringify({ id: 'm11_t2', kind: 'card', name: 'Mẫu của tôi' }),
        ],
      },
      {
        sql: `INSERT INTO notes (user_id, course_origin, data, updated_at) VALUES (?, 'm11_c1', '{"l1":"Nhớ hỏi tên"}', 1000)`,
        params: [owner],
      },
    ]);
    first = (await admin.post('/sys/convert')).data;
  });

  it('chỉ Admin chạy được', async () => {
    expect((await gv.post('/sys/convert')).status).toBe(403);
    expect((await (await login(srv, A.users.ops)).get('/sys/convert')).status).toBe(403);
  });

  it('sao lưu trước, số dòng trước / sau khớp từng bảng', () => {
    expect(first.ok).toBe(true);
    expect(first.backup).toMatch(/^\d{8}T\d{6}Z$/);
    const a = first.schools.find((s: any) => s.school === A.id);
    expect(a.errors).toEqual([]);
    expect(a.tables).toEqual({
      courses: { before: 3, after: 3, moved: 3, failed: 0 },
      storylines: { before: 1, after: 1, moved: 1, failed: 0 },
      curricula: { before: 1, after: 1, moved: 1, failed: 0 },
      templates: { before: 2, after: 2, moved: 2, failed: 0 },
      notes: { before: 1, after: 1, moved: 1, failed: 0 },
    });
    expect(a.lessonsMissing).toBe(1);
    const b = first.schools.find((s: any) => s.school === B.id);
    expect(b.tables.courses).toEqual({ before: 1, after: 1, moved: 1, failed: 0 });
  });

  it('mở lại 3 bài trùng JSON chuẩn hóa; Hoàn thành vào thư viện chung, nháp vào Của tôi', async () => {
    for (const [c, want] of [
      [c1, c1],
      [c2, c2],
      [c3, c3After],
    ] as const) {
      const r = await gv.get(`/lib/courses/${c.id}`);
      expect(r.status).toBe(200);
      expect(r.data.course).toEqual(want);
    }
    const mine = (await gv.get('/lib/mine')).data as any[];
    const st = Object.fromEntries(mine.map((m) => [m.id, m.libStatus]));
    expect(st).toMatchObject({
      m11_c1: 'approved',
      m11_c2: 'my',
      m11_c3: 'my',
      m11_sl: 'approved',
    });
    // Giáo viên trường B thấy bài Hoàn thành của trường A ở thư viện chung, không thấy bài nháp.
    const gvB = await login(srv, B.users.teacher);
    const lib = (await gvB.get('/lib/library')).data as any[];
    const ids = lib.map((x) => x.id);
    expect(ids).toContain('m11_c1');
    expect(ids).toContain('m11_sl');
    expect(ids).not.toContain('m11_c2');
    expect((await gvB.get('/lib/courses/m11_c2')).status).toBe(404);
  });

  it('bài trùng mã ở trường B lấy mã mới, nội dung là bài của B', async () => {
    const gvB = await login(srv, B.users.teacher);
    const mine = (await gvB.get('/lib/mine')).data as any[];
    expect(mine).toHaveLength(1);
    expect(mine[0].id).not.toBe('m11_c1');
    const r = await gvB.get(`/lib/courses/${mine[0].id}`);
    expect(r.data.course.title).toBe('Bài một ở B');
    expect(r.data.course.id).toBe(mine[0].id);
  });

  it('giáo trình: lesson thành tham chiếu theo dòng bài; mẫu và note theo tài khoản', async () => {
    // Giáo viên chỉ nhận giáo trình của lớp mình: đọc bằng Admin.
    const list = (await admin.get('/curricula')).data as any[];
    const cur = list.find((x) => x.name === 'Giáo trình cũ');
    expect(cur.units.map((u: any) => u.lessons.map((k: any) => k.id))).toEqual([
      ['m11_c1', 'm11_sl'],
      ['m11_c3', 'khong_co'],
    ]);
    expect(cur.items.m11_c1?.title).toBe('Bài một');
    expect(cur.items.khong_co).toBeNull();
    const tpl = (await gv.get('/me/templates')).data as any[];
    expect(tpl.map((t) => t.template.id).sort()).toEqual(['m11_t1', 'm11_t2']);
    const note = await gv.get('/me/notes/m11_c1');
    expect(note.data.lessons).toEqual({ l1: 'Nhớ hỏi tên' });
  });

  it('chạy lần hai không đổi gì', async () => {
    const before = (await gv.get('/lib/mine')).data.length;
    const again = (await admin.post('/sys/convert')).data;
    expect(again.ok).toBe(true);
    expect(again.backup).toBeNull();
    for (const s of again.schools)
      for (const t of Object.values(s.tables) as any[]) {
        expect(t.moved).toBe(0);
        expect(t.after).toBe(t.before);
      }
    expect((await gv.get('/lib/mine')).data.length).toBe(before);
    const rep = (await admin.get('/sys/convert')).data as any[];
    expect(rep.map((r) => r.school)).toEqual(expect.arrayContaining([A.id, B.id]));
  });

  it('khôi phục bản sao lưu trước khi chuyển vẫn được', async () => {
    const key = `backup/${first.backup}/sch/${A.id}.json`;
    const r = await admin.post(`/ops/schools/${A.id}/restore`, { key });
    expect(r.status).toBe(200);
    expect(r.data.counts.courses).toBeGreaterThanOrEqual(3);
    expect(r.data.counts.classes).toBeGreaterThan(0);
    // Trường vẫn chạy: Vận hành đọc được lớp sau khôi phục.
    const qt = await login(srv, A.users.ops);
    expect((await qt.get(`/schools/${A.id}/classes`)).status).toBe(200);
  });
});
