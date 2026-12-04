// Mốc 13a (0.13.8): Admin tạo tài khoản kèm mật khẩu tạm; cổng chặn cho tới khi đổi mật khẩu; cấp lại mật khẩu tạm;
// tạo trường kèm tài khoản mới.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, V1 } from './v1Kit';

const PORT = 8866;
const persist = mkdtempSync(join(tmpdir(), 'sc-m13a-mk-'));
let srv: Server | null = null;
afterAll(() => srv?.stop());

describe('mật khẩu tạm', () => {
  it('tạo, bị chặn tới khi đổi, cấp lại, tạo trường kèm tài khoản mới', async () => {
    srv = await startServer(PORT, persist);
    const d = await seed(srv);
    const sys = await login(srv, d.sysAdmin);
    const sc = d.schools[0];

    // Điều kiện tạo.
    expect((await sys.post('/sys/users', { name: 'A', email: 'sai', academic: true })).status).toBe(
      400,
    );
    expect(
      (await sys.post('/sys/users', { name: '', email: 'a@e2e.local', academic: true })).status,
    ).toBe(400);
    expect((await sys.post('/sys/users', { name: 'A', email: 'a@e2e.local' })).status).toBe(400);
    expect(
      (await sys.post('/sys/users', { name: 'A', email: 'a@e2e.local', opsSchools: ['khong-co'] }))
        .status,
    ).toBe(400);

    // Tạo: Học vụ + Vận hành một trường; mật khẩu tạm 12 ký tự chia ba nhóm.
    const made = await sys.post('/sys/users', {
      name: 'Gia Hân',
      email: 'Han@E2E.local',
      academic: true,
      opsSchools: [sc.id],
    });
    expect(made.status).toBe(200);
    expect(made.data.email).toBe('han@e2e.local');
    expect(made.data.password).toMatch(/^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/);
    const uid = made.data.id as string;

    // Trùng email: 409 kèm mã người đó.
    const dup = await sys.post('/sys/users', { name: 'B', email: 'han@e2e.local', academic: true });
    expect(dup.status).toBe(409);
    expect(dup.data.userId).toBe(uid);

    // Danh sách: chờ đổi mật khẩu; vai Vận hành đã có.
    const row = (await sys.get('/sys/users?q=han@e2e.local&page=0')).data.rows[0];
    expect(row).toMatchObject({ id: uid, mustChange: true, academic: true, authKind: 'password' });
    expect(
      row.schools.some((s: { id: string; role: string }) => s.id === sc.id && s.role === 'ops'),
    ).toBe(true);

    // Đăng nhập bằng mật khẩu tạm: /me báo cờ, các đường khác bị chặn.
    const u = await login(srv, 'han@e2e.local', made.data.password);
    expect((await u.get('/me')).data.user.mustChangePassword).toBe(true);
    const blocked = await u.get('/theme');
    expect(blocked.status).toBe(403);
    expect(blocked.data.error).toBe('must-change-password');
    expect((await u.get(`/schools/${sc.id}`)).status).toBe(403);

    // Đổi: ngắn, trùng mật khẩu tạm đều bị từ chối; không cần mật khẩu cũ.
    expect((await u.post('/auth/password', { new: 'ngan' })).status).toBe(400);
    expect((await u.post('/auth/password', { new: made.data.password })).status).toBe(400);
    const changed = await u.post('/auth/password', { new: 'matkhau-rieng-1' });
    expect(changed.status).toBe(200);
    expect((await u.get('/me')).data.user.mustChangePassword).toBe(false);
    expect((await u.get('/theme')).status).toBe(200);
    expect((await sys.get('/sys/users?q=han@e2e.local&page=0')).data.rows[0].mustChange).toBe(
      false,
    );

    // Người đã tự đặt mật khẩu thì không cấp lại mật khẩu tạm được; mật khẩu cũ phải nhập khi đổi.
    expect((await sys.post(`/sys/users/${uid}/temp-password`)).status).toBe(409);
    expect((await u.post('/auth/password', { new: 'matkhau-rieng-2' })).status).toBe(401);

    // Cấp lại cho tài khoản còn chờ: mật khẩu mới dùng được, mật khẩu cũ thì không; phiên cũ bị hủy.
    const second = await sys.post('/sys/users', {
      name: 'Minh',
      email: 'minh@e2e.local',
      academic: true,
    });
    const old = await login(srv, 'minh@e2e.local', second.data.password);
    const again = await sys.post(`/sys/users/${second.data.id}/temp-password`);
    expect(again.status).toBe(200);
    expect(again.data.password).not.toBe(second.data.password);
    expect((await old.get('/me')).status).toBe(401);
    const bad = new V1(srv.base);
    expect(
      (await bad.post('/auth/login', { email: 'minh@e2e.local', password: second.data.password }))
        .status,
    ).not.toBe(200);
    await login(srv, 'minh@e2e.local', again.data.password);

    // Đặt lại bằng liên kết cũng gỡ cờ.
    const third = await sys.post('/sys/users', {
      name: 'Lan',
      email: 'lan@e2e.local',
      academic: true,
    });
    const reset = await sys.post(`/sys/users/${third.data.id}/reset`);
    expect(
      (
        await new V1(srv.base).post(`/reset/${reset.data.token}`, {
          password: 'matkhau-reset-1',
        })
      ).status,
    ).toBe(200);
    const lan = await login(srv, 'lan@e2e.local', 'matkhau-reset-1');
    expect((await lan.get('/me')).data.user.mustChangePassword).toBe(false);

    // Tạo trường kèm tài khoản mới làm Vận hành; email trùng thì không để lại trường dở dang.
    const before = (await sys.get('/sys/schools')).data.length;
    const sch = await sys.post('/sys/schools', {
      name: 'Trường Tài Khoản Mới',
      opsNew: { email: 'van-hanh-moi@e2e.local', name: 'Cô Vận Hành' },
    });
    expect(sch.status).toBe(200);
    expect(sch.data.invite).toMatchObject({ created: true, email: 'van-hanh-moi@e2e.local' });
    expect(sch.data.invite.password).toMatch(/^[A-Za-z2-9]{4}-/);
    const ops = (await sys.get(`/sys/schools/${sch.data.school.id}/ops`)).data.people;
    expect(ops.map((p: { email: string }) => p.email)).toEqual(['van-hanh-moi@e2e.local']);
    const clash = await sys.post('/sys/schools', {
      name: 'Trường Trùng Email',
      opsNew: { email: 'van-hanh-moi@e2e.local', name: 'Ai Đó' },
    });
    expect(clash.status).toBe(409);
    expect((await sys.get('/sys/schools')).data.length).toBe(before + 1);

    // Hồ sơ do Admin mở có loại tài khoản và trạng thái mật khẩu.
    const prof = await sys.get(`/profile/${second.data.id}`);
    expect(prof.data).toMatchObject({ authKind: 'password', mustChange: true });

    // Giáo viên không dùng được.
    const t = await login(srv, sc.users.teacher);
    expect(
      (await t.post('/sys/users', { name: 'X', email: 'x@e2e.local', academic: true })).status,
    ).toBe(403);
    expect((await t.post(`/sys/users/${uid}/temp-password`)).status).toBe(403);
  }, 120_000);
});
