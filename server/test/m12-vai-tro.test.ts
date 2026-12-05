// Mốc 12 đợt 1: vai trò bản 3.0 (KIEN-TRUC 12.2, 12.4, 12.6 bước 2).
// - Tệp di chuyển `sys/0002_roles`: `school_admin` cũ thành `ops`, `author` cũ thành `teacher`, chạy trên
//   dữ liệu mốc 11 (SQLite của Node, không cần máy chủ).
// - Admin gán vai Học vụ / Vận hành; một người giữ cả hai vai; lời mời gom nhiều vai một link.
// - Học vụ, Admin không vào được dữ liệu trường (K4); Vận hành không gọi được đường của Admin.
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, V1, type Seed } from './v1Kit';

/** Như `statements` của `server/src/migrate.ts` (tệp đó nạp `.sql` theo kiểu của Worker). */
const statements = (sql: string) =>
  sql
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n')
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);

describe('tệp di chuyển 0002_roles trên dữ liệu mốc 11', () => {
  it('quản trị trường → Vận hành, người soạn → giáo viên, không mất dòng', () => {
    const db = new DatabaseSync(':memory:');
    for (const s of statements(readFileSync('server/migrations/sys/0001_init.sql', 'utf8')))
      db.exec(s);
    const add = db.prepare('INSERT INTO memberships (user_id, school_id, role) VALUES (?, ?, ?)');
    add.run('u1', 's1', 'school_admin');
    add.run('u2', 's1', 'author');
    add.run('u3', 's1', 'author');
    add.run('u3', 's1', 'teacher');
    add.run('u4', 's1', 'teacher');
    add.run('u1', 's2', 'teacher');
    db.prepare(
      `INSERT INTO invites (token_hash, school_id, role, email, created_by, created_at, expires_at)
       VALUES ('h1', 's1', 'author', 'x@t.vn', 'u1', 0, 1)`,
    ).run();
    for (const s of statements(readFileSync('server/migrations/sys/0002_roles.sql', 'utf8')))
      db.exec(s);
    const rows = db
      .prepare('SELECT user_id, school_id, role FROM memberships ORDER BY user_id, school_id, role')
      .all();
    expect(rows).toEqual([
      { user_id: 'u1', school_id: 's1', role: 'ops' },
      { user_id: 'u1', school_id: 's2', role: 'teacher' },
      { user_id: 'u2', school_id: 's1', role: 'teacher' },
      { user_id: 'u3', school_id: 's1', role: 'teacher' },
      { user_id: 'u4', school_id: 's1', role: 'teacher' },
    ]);
    expect(db.prepare('SELECT role FROM invites').get()).toEqual({ role: 'teacher' });
    expect(
      db
        .prepare("SELECT count(*) AS n FROM pragma_table_info('users') WHERE name = 'is_academic'")
        .get(),
    ).toEqual({ n: 1 });
  });
});

const PORT = 8809;
let srv: Server;
let data: Seed;
beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-vaitro-')));
  data = await seed(srv);
});
afterAll(() => srv?.stop());

describe('vai trò bản 3.0 qua API', () => {
  it('Vận hành của dữ liệu thử có vai ops; Học vụ là cờ của tài khoản', async () => {
    const [A] = data.schools;
    const qt = await login(srv, A.users.ops);
    const me = await qt.get('/me');
    expect(me.data.schools.find((s: { id: string }) => s.id === A.id).roles).toEqual(['ops']);
    expect(me.data.user.academic).toBe(false);
    const hv = await login(srv, data.academic);
    const m2 = await hv.get('/me');
    expect(m2.data.user.academic).toBe(true);
    expect(m2.data.schools).toEqual([]);
  });

  it('Học vụ không vào được dữ liệu trường (K4), Admin vào được (bản 3.21); Vận hành không gọi được đường Admin', async () => {
    const [A] = data.schools;
    for (const [who, want] of [
      [data.academic, 404],
      [data.sysAdmin, 200],
    ] as const) {
      const c = await login(srv, who);
      for (const p of [
        `/schools/${A.id}/classes`,
        `/schools/${A.id}/classes/${A.classId}/students`,
        `/schools/${A.id}/members`,
      ])
        expect((await c.get(p)).status, `${who} ${p}`).toBe(want);
    }
    const qt = await login(srv, A.users.ops);
    expect((await qt.get('/sys/people')).status).toBe(403);
    expect((await qt.call('PATCH', `/sys/users/${A.userIds.ops}`, { academic: true })).status).toBe(
      403,
    );
    const hv = await login(srv, data.academic);
    expect((await hv.post('/sys/invites', { email: 'x@thu.local', academic: true })).status).toBe(
      403,
    );
  });

  it('Admin bật Học vụ cho Vận hành A: một người giữ hai vai', async () => {
    const [A, B] = data.schools;
    const sys = await login(srv, data.sysAdmin);
    const r = await sys.call('PATCH', `/sys/users/${A.userIds.ops}`, {
      academic: true,
      opsSchools: [A.id, B.id],
    });
    expect(r.status, r.text).toBe(200);
    const people = await sys.get('/sys/people');
    const p = people.data.people.find((x: { id: string }) => x.id === A.userIds.ops);
    expect(p).toMatchObject({ academic: true, opsSchools: [A.id, B.id].sort() });
    const qt = await login(srv, A.users.ops);
    const me = await qt.get('/me');
    expect(me.data.user.academic).toBe(true);
    expect(me.data.schools.map((s: { roles: string[] }) => s.roles)).toEqual([['ops'], ['ops']]);
    // Vai Vận hành vẫn đủ (cả trường A, B), không thêm quyền dạy.
    expect((await qt.get(`/schools/${B.id}/classes`)).status).toBe(200);
    expect((await qt.post(`/schools/${A.id}/classes/${A.classId}/live`)).status).toBe(403);
    // Trả lại như cũ.
    const back = await sys.call('PATCH', `/sys/users/${A.userIds.ops}`, {
      academic: false,
      opsSchools: [A.id],
    });
    expect(back.status, back.text).toBe(200);
  });

  it('không gỡ được người Vận hành cuối cùng của trường', async () => {
    const [A] = data.schools;
    const sys = await login(srv, data.sysAdmin);
    const r = await sys.call('PATCH', `/sys/users/${A.userIds.ops}`, { opsSchools: [] });
    expect(r.status).toBe(409);
  });

  it('lời mời của Admin: một link cho Học vụ + Vận hành hai trường', async () => {
    const [A, B] = data.schools;
    const sys = await login(srv, data.sysAdmin);
    const inv = await sys.post('/sys/invites', {
      name: 'Cô Quản',
      email: 'co-quan@thu.local',
      academic: true,
      opsSchools: [A.id, B.id],
    });
    expect(inv.status, inv.text).toBe(200);
    const token = inv.data.invites[0].token;
    const info = await new V1(srv.base).get(`/invites/${token}`);
    expect(info.data).toMatchObject({ academic: true, schoolName: '' });
    expect(info.data.schoolNames).toHaveLength(2);
    const pending = await sys.get('/sys/people');
    expect(pending.data.invites.map((i: { email: string }) => i.email)).toContain(
      'co-quan@thu.local',
    );
    const c = new V1(srv.base);
    const acc = await c.post(`/invites/${token}/accept`, { password: 'matkhau-quan-1' });
    expect(acc.status, acc.text).toBe(200);
    expect(acc.data.user.academic).toBe(true);
    expect(acc.data.schools.map((s: { roles: string[] }) => s.roles)).toEqual([['ops'], ['ops']]);
    // Email đã có tài khoản: gán vai ngay, không có link.
    const again = await sys.post('/sys/invites', {
      email: A.users.teacher2,
      academic: true,
    });
    expect(again.data).toMatchObject({ existing: true, invites: [] });
    await sys.call('PATCH', `/sys/users/${A.userIds.teacher2}`, { academic: false });
  });

  it('Admin chỉ mời được Vận hành vào trường; Vận hành mời giáo viên; giáo viên không mời được', async () => {
    const [A] = data.schools;
    const sys = await login(srv, data.sysAdmin);
    const bad = await sys.post(`/schools/${A.id}/invites`, {
      name: 'Gv',
      email: 'gv-moi@thu.local',
      role: 'teacher',
    });
    expect(bad.status).toBe(403);
    const ok = await sys.post(`/schools/${A.id}/invites`, {
      name: 'Đh',
      email: 'dh-moi@thu.local',
      role: 'ops',
    });
    expect(ok.status, ok.text).toBe(200);
    const qt = await login(srv, A.users.ops);
    const t = await qt.post(`/schools/${A.id}/invites`, {
      name: 'Gv',
      email: 'gv-moi@thu.local',
      role: 'teacher',
    });
    expect(t.status, t.text).toBe(200);
    const gv = await login(srv, A.users.teacher);
    expect(
      (
        await gv.post(`/schools/${A.id}/invites`, {
          name: 'X',
          email: 'x2@thu.local',
          role: 'teacher',
        })
      ).status,
    ).toBe(403);
  });
});
