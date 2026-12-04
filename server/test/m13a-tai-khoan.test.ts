// Mốc 13a (0.13.7): Admin › Tài khoản: danh sách có lọc (trạng thái, vai, loại, chưa đăng nhập), sắp xếp, số đếm,
// cờ "Vận hành duy nhất" của từng trường; khóa / mở khóa; giáo viên không dùng được.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed } from './v1Kit';

const PORT = 8865;
const persist = mkdtempSync(join(tmpdir(), 'sc-m13a-tk-'));
let srv: Server | null = null;
afterAll(() => srv?.stop());

describe('danh sách tài khoản của Admin', () => {
  it('lọc, sắp xếp, đếm, cờ Vận hành duy nhất, khóa', async () => {
    srv = await startServer(PORT, persist);
    const d = await seed(srv);
    const sys = await login(srv, d.sysAdmin);
    const sc = d.schools[0];
    const all = await sys.get('/sys/users?q=&page=0&size=100');
    expect(all.status).toBe(200);
    const total = all.data.total as number;
    expect(all.data.counts).toMatchObject({ all: total, locked: 0 });
    expect(all.data.counts.admin).toBeGreaterThanOrEqual(1);

    // Vận hành duy nhất của trường: có cờ onlyOps; giáo viên cùng trường thì không.
    const ops = all.data.rows.find((r: { id: string }) => r.id === sc.userIds.ops);
    expect(ops.schools.find((s: { id: string }) => s.id === sc.id)).toMatchObject({
      role: 'ops',
      onlyOps: true,
    });
    const teacher = all.data.rows.find((r: { id: string }) => r.id === sc.userIds.teacher);
    expect(teacher.schools.every((s: { onlyOps: boolean }) => !s.onlyOps)).toBe(true);

    // Thêm Vận hành thứ hai thì không còn ai là "duy nhất".
    expect(
      (await sys.post(`/sys/schools/${sc.id}/ops`, { userId: sc.userIds.teacher })).status,
    ).toBe(200);
    const after = await sys.get('/sys/users?q=&page=0&size=100');
    const flags = after.data.rows
      .flatMap((r: { schools: { id: string; role: string; onlyOps: boolean }[] }) => r.schools)
      .filter((s: { id: string; role: string }) => s.id === sc.id && s.role === 'ops');
    expect(flags.length).toBe(2);
    expect(flags.every((s: { onlyOps: boolean }) => !s.onlyOps)).toBe(true);

    // Lọc theo vai, loại, chưa đăng nhập.
    const byOps = await sys.get('/sys/users?q=&page=0&size=100&role=ops');
    expect(byOps.data.rows.length).toBeGreaterThanOrEqual(2);
    expect(
      byOps.data.rows.every((r: { schools: { role: string }[] }) =>
        r.schools.some((s) => s.role === 'ops'),
      ),
    ).toBe(true);
    const byAdmin = await sys.get('/sys/users?q=&page=0&size=100&role=admin');
    expect(byAdmin.data.rows.every((r: { admin: boolean }) => r.admin)).toBe(true);
    const pw = await sys.get('/sys/users?q=&page=0&size=100&kind=password');
    expect(pw.data.total).toBe(total);
    expect((await sys.get('/sys/users?q=&page=0&kind=google')).data.total).toBe(0);
    const never = await sys.get('/sys/users?q=&page=0&size=100&never=1');
    expect(
      never.data.rows.every((r: { lastLoginAt: number | null }) => r.lastLoginAt === null),
    ).toBe(true);

    // Sắp xếp theo đăng nhập gần nhất: người chưa đăng nhập xuống cuối.
    const byLogin = await sys.get('/sys/users?q=&page=0&size=100&sort=login');
    const times = byLogin.data.rows.map((r: { lastLoginAt: number | null }) => r.lastLoginAt ?? -1);
    expect(times).toEqual([...times].sort((a: number, b: number) => b - a));

    // Khóa: lọc theo trạng thái và số đếm đổi; không tự khóa mình.
    const lock = await sys.post(`/sys/users/${sc.userIds.teacher2}/lock`, { locked: true });
    expect(lock.status).toBe(200);
    const locked = await sys.get('/sys/users?q=&page=0&size=100&status=locked');
    expect(locked.data.rows.map((r: { id: string }) => r.id)).toEqual([sc.userIds.teacher2]);
    expect(locked.data.counts.locked).toBe(1);
    expect((await sys.get('/sys/users?q=&page=0&size=100&status=active')).data.total).toBe(
      total - 1,
    );
    const self = all.data.rows.find((r: { email: string }) => r.email === d.sysAdmin);
    expect((await sys.post(`/sys/users/${self.id}/lock`, { locked: true })).status).toBe(400);

    // Giáo viên không xem được danh sách.
    const t = await login(srv, sc.users.teacher);
    expect((await t.get('/sys/users?q=&page=0&status=locked')).status).toBe(403);
  }, 90_000);
});
