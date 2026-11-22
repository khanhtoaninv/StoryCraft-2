// Mốc 11 đợt 2: đăng nhập người lớn (KIEN-TRUC 6.1, 6.3): cookie phiên, máy dùng chung, khóa sau 5 lần
// sai, mật khẩu chỉ lưu băm, đổi mật khẩu hủy mọi phiên, link mời, tạo quản trị hệ thống đầu tiên.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, PASSWORD, seed, V1, type Seed } from './v1Kit';

const PORT = 8803;
let srv: Server;
let data: Seed;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m11-login-')));
  data = await seed(srv);
});
afterAll(() => srv?.stop());

const dev = () => new V1(srv.base);

describe('đăng nhập, phiên', () => {
  it('cookie HttpOnly, SameSite=Lax, 30 ngày; máy dùng chung không có Max-Age', async () => {
    const c = new V1(srv.base);
    const r = await c.post('/auth/login', { email: 'GV-A@thu.local ', password: PASSWORD });
    expect(r.status).toBe(200);
    expect(r.data.user.email).toBe('gv-a@thu.local');
    const ck = r.cookies.find((x) => x.startsWith('sc_sid='))!;
    expect(ck).toMatch(/HttpOnly/);
    expect(ck).toMatch(/SameSite=Lax/);
    expect(ck).toMatch(/Max-Age=2592000/);
    expect((await c.get('/me')).data.schools[0].roles).toEqual(['teacher']);

    const s = new V1(srv.base);
    const rs = await s.post('/auth/login', {
      email: 'gv-a@thu.local',
      password: PASSWORD,
      shared: true,
    });
    const cs = rs.cookies.find((x) => x.startsWith('sc_sid='))!;
    expect(cs).not.toMatch(/Max-Age/);
    expect((await s.get('/me')).status).toBe(200);
  });

  it('đăng xuất: cookie bị xóa, mã phiên cũ không dùng lại được', async () => {
    const c = await login(srv, 'soan-a@thu.local');
    const old = c.cookie;
    const r = await c.post('/auth/logout');
    expect(r.cookies[0]).toMatch(/Max-Age=0/);
    const replay = new V1(srv.base);
    replay.cookie = old;
    expect((await replay.get('/me')).status).toBe(401);
  });

  it('sai mật khẩu 5 lần thì khóa 1 phút, kể cả khi nhập đúng', async () => {
    const c = new V1(srv.base);
    for (let i = 1; i <= 4; i++) {
      const r = await c.post('/auth/login', {
        email: 'soan-b@thu.local',
        password: 'sai-mat-khau',
      });
      expect(r.status).toBe(401);
      expect(r.data.left).toBe(5 - i);
    }
    expect((await c.post('/auth/login', { email: 'soan-b@thu.local', password: 'x' })).status).toBe(
      423,
    );
    const locked = await c.post('/auth/login', { email: 'soan-b@thu.local', password: PASSWORD });
    expect(locked.status).toBe(423);
    expect(locked.data.message).toMatch(/1 phút/);
    await dev().post('/dev/unlock', { email: 'soan-b@thu.local' });
    expect(
      (await c.post('/auth/login', { email: 'soan-b@thu.local', password: PASSWORD })).status,
    ).toBe(200);
  });

  it('mật khẩu chỉ lưu dạng băm PBKDF2 có muối riêng', async () => {
    const a = (await dev().get('/dev/user?email=qt-a@thu.local')).data;
    const b = (await dev().get('/dev/user?email=qt-b@thu.local')).data;
    expect(a.pass_hash).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(a.pass_hash).not.toContain(PASSWORD);
    expect(a.pass_hash).not.toBe(b.pass_hash);
  });

  it('đổi mật khẩu hủy phiên ở máy khác, máy đang dùng vẫn đăng nhập', async () => {
    const m1 = await login(srv, 'qt-b@thu.local');
    const m2 = await login(srv, 'qt-b@thu.local');
    expect((await m1.post('/auth/password', { old: PASSWORD, new: 'ngan' })).status).toBe(400);
    expect((await m1.post('/auth/password', { old: 'sai', new: 'matkhau-moi-1' })).status).toBe(
      401,
    );
    expect((await m1.post('/auth/password', { old: PASSWORD, new: 'matkhau-moi-1' })).status).toBe(
      200,
    );
    expect((await m1.get('/me')).status).toBe(200);
    expect((await m2.get('/me')).status).toBe(401);
    await expect(login(srv, 'qt-b@thu.local')).rejects.toThrow();
    await login(srv, 'qt-b@thu.local', 'matkhau-moi-1');
  });
});

describe('link mời (K9)', () => {
  it('quản trị trường mời giáo viên; nhận lời mời tạo tài khoản; link chỉ dùng một lần', async () => {
    const qt = await login(srv, data.schools[0].users.school_admin);
    const bad = await qt.post(`/schools/thu-a/invites`, {
      rows: [
        { name: 'Cô Hoa', email: 'hoa@thu.local', role: 'Giáo viên' },
        { name: 'Thầy Nam', email: 'sai-email', role: '' },
      ],
    });
    expect(bad.status).toBe(400);
    expect(bad.data.errors).toEqual([{ row: 2, message: 'Email "sai-email" không hợp lệ.' }]);
    const inv = await qt.post(`/schools/thu-a/invites`, {
      rows: [{ name: 'Cô Hoa', email: 'hoa@thu.local', role: 'Giáo viên' }],
    });
    expect(inv.status).toBe(200);
    const token = inv.data.invites[0].token as string;
    expect((await qt.get('/schools/thu-a/invites')).data[0]).toMatchObject({
      email: 'hoa@thu.local',
    });

    const info = await dev().get(`/invites/${token}`);
    expect(info.data).toMatchObject({
      schoolName: 'Trường Thử A',
      role: 'teacher',
      userExists: false,
    });
    const hoa = new V1(srv.base);
    expect((await hoa.post(`/invites/${token}/accept`, { password: 'ngan' })).status).toBe(400);
    const ok = await hoa.post(`/invites/${token}/accept`, { password: 'hoa-matkhau-1' });
    expect(ok.status).toBe(200);
    expect(ok.data.schools).toEqual([expect.objectContaining({ id: 'thu-a', roles: ['teacher'] })]);
    expect((await hoa.get('/me')).status).toBe(200);
    expect(
      (await dev().post(`/invites/${token}/accept`, { password: 'hoa-matkhau-1' })).status,
    ).toBe(410);
    expect((await qt.get('/schools/thu-a/invites')).data).toEqual([]);
  });

  it('người đã có tài khoản nhận lời mời trường khác bằng mật khẩu của mình', async () => {
    const sys = await login(srv, data.sysAdmin);
    const inv = await sys.post('/schools/thu-b/invites', {
      name: 'Giáo viên A',
      email: 'gv-a@thu.local',
      role: 'school_admin',
    });
    const token = inv.data.invites[0].token;
    expect((await dev().get(`/invites/${token}`)).data.userExists).toBe(true);
    const c = new V1(srv.base);
    expect((await c.post(`/invites/${token}/accept`, { password: 'sai' })).status).toBe(401);
    const r = await c.post(`/invites/${token}/accept`, { password: PASSWORD });
    expect(r.data.schools.map((s: { id: string }) => s.id).sort()).toEqual(['thu-a', 'thu-b']);
  });
});

describe('quản trị hệ thống đầu tiên (Q3)', () => {
  it('đường bootstrap cần đúng mã', async () => {
    const r = await dev().post('/bootstrap', {
      token: 'sai',
      email: 'boss@thu.local',
      password: 'matkhau-boss',
    });
    expect(r.status).toBe(403);
  });

  it('lệnh npm run tao-quan-tri tạo được tài khoản và đăng nhập được', async () => {
    const out = await new Promise<{ code: number | null; text: string }>((resolve) => {
      const p = spawn(
        process.execPath,
        ['server/scripts/tao-quan-tri.mjs', 'boss@thu.local', '--url', srv.base],
        { env: { ...process.env, SC_PASSWORD: 'matkhau-boss' }, stdio: ['pipe', 'pipe', 'pipe'] },
      );
      let text = '';
      p.stdout.on('data', (d) => (text += String(d)));
      p.stderr.on('data', (d) => (text += String(d)));
      p.stdin.end('Sếp Thử\n');
      p.on('exit', (code) => resolve({ code, text }));
    });
    expect(out.code, out.text).toBe(0);
    expect(out.text).toMatch(/Đã tạo quản trị hệ thống boss@thu.local/);
    const boss = await login(srv, 'boss@thu.local', 'matkhau-boss');
    const me = (await boss.get('/me')).data;
    expect(me.user).toMatchObject({ name: 'Sếp Thử', sysAdmin: true });
    expect((await boss.post('/schools', { name: 'Trường của sếp' })).status).toBe(200);
  });
});
