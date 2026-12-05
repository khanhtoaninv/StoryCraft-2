// Mốc 13a (0.13.13): Admin tạo tài khoản với username, mật khẩu tự đặt, thông tin hồ sơ; đăng nhập bằng username hoặc email.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed } from './v1Kit';

const PORT = 8871;
const persist = mkdtempSync(join(tmpdir(), 'sc-m13b-un-'));
let srv: Server | null = null;
afterAll(() => srv?.stop());

describe('username và hồ sơ khi tạo tài khoản', () => {
  it('tạo kèm username, mật khẩu, hồ sơ; đăng nhập bằng username; trùng, sai định dạng bị từ chối', async () => {
    srv = await startServer(PORT, persist);
    const d = await seed(srv);
    const sys = await login(srv, d.sysAdmin);
    const base = { name: 'Lan Hương', email: 'lan@e2e.local', academic: true };

    // Sai định dạng.
    for (const username of ['ab', '1abc', 'có dấu', 'a@b.com', 'x'.repeat(31)])
      expect((await sys.post('/sys/users', { ...base, username })).status).toBe(400);
    expect((await sys.post('/sys/users', { ...base, password: 'ngan' })).status).toBe(400);
    expect((await sys.post('/sys/users', { ...base, phone: 'abc' })).status).toBe(400);
    expect((await sys.post('/sys/users', { ...base, timezone: '!!' })).status).toBe(400);

    const made = await sys.post('/sys/users', {
      ...base,
      username: 'LanHuong',
      password: 'matkhau-cua-lan',
      displayName: 'Cô Hương',
      phone: '0901 234 567',
      timezone: 'Asia/Ho_Chi_Minh',
      bio: 'Dạy Starters',
    });
    expect(made.status).toBe(200);
    expect(made.data.username).toBe('lanhuong');
    expect(made.data.password).toBe('matkhau-cua-lan');
    const uid = made.data.id as string;

    // Trùng username (không phân biệt hoa thường) hoặc email.
    const dup = await sys.post('/sys/users', {
      name: 'B',
      email: 'b@e2e.local',
      academic: true,
      username: 'LANHUONG',
    });
    expect(dup.status).toBe(409);
    expect(dup.data.error).toBe('username-taken');
    expect((await sys.post('/sys/users', { ...base, username: 'khac.ten' })).status).toBe(409);

    // Hồ sơ đã lưu; danh sách trả username và tìm theo username được.
    const prof = (await sys.get(`/profile/${uid}`)).data;
    expect(prof).toMatchObject({
      username: 'lanhuong',
      displayName: 'Cô Hương',
      phone: '0901 234 567',
      timezone: 'Asia/Ho_Chi_Minh',
      bio: 'Dạy Starters',
      mustChange: true,
    });
    const found = (await sys.get('/sys/users?q=lanhuong&page=0')).data.rows;
    expect(
      found.some(
        (r: { id: string; username: string }) => r.id === uid && r.username === 'lanhuong',
      ),
    ).toBe(true);

    // Đăng nhập bằng username (và email) cùng mật khẩu Admin đặt; vẫn phải đổi mật khẩu.
    for (const who of ['LanHuong', 'lan@e2e.local']) {
      const u = await login(srv, who, 'matkhau-cua-lan');
      expect((await u.get('/me')).data.user.mustChangePassword).toBe(true);
    }

    // Admin đổi username; người thường không đổi được username.
    expect((await sys.call('PATCH', `/profile/${uid}`, { username: 'huong.lan' })).status).toBe(
      200,
    );
    const un = await login(srv, 'huong.lan', 'matkhau-cua-lan');
    expect((await un.post('/auth/password', { new: 'matkhau-moi-lan' })).status).toBe(200);
    const denied = await un.call('PATCH', '/profile/me', { username: 'tu.doi' });
    expect(denied.status).toBe(403);
    expect(denied.data.error).toBe('username');
  }, 120_000);
});
