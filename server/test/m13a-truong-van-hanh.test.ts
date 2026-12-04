// Mốc 13a (0.13.6): Admin quản người Vận hành của một trường: danh sách (kèm loại tài khoản và lời mời chờ), giao
// cho tài khoản có sẵn, gỡ (trường phải còn ít nhất một người), hủy lời mời; tạo trường bằng tài khoản có sẵn.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed } from './v1Kit';

const PORT = 8864;
const persist = mkdtempSync(join(tmpdir(), 'sc-m13a-truong-'));
let srv: Server | null = null;
afterAll(() => srv?.stop());

describe('người Vận hành của trường', () => {
  it('giao, gỡ, hủy lời mời, tạo trường bằng tài khoản có sẵn; giáo viên không làm được', async () => {
    srv = await startServer(PORT, persist);
    const d = await seed(srv);
    const sys = await login(srv, d.sysAdmin);
    const sc = d.schools[0];

    // Danh sách ban đầu: một người Vận hành, loại mật khẩu.
    const first = await sys.get(`/sys/schools/${sc.id}/ops`);
    expect(first.status).toBe(200);
    expect(first.data.people).toHaveLength(1);
    expect(first.data.people[0]).toMatchObject({ email: sc.users.ops, authKind: 'password' });
    expect(first.data.invites).toEqual([]);

    // Gỡ người cuối cùng bị chặn.
    const last = await sys.call('DELETE', `/sys/schools/${sc.id}/ops/${sc.userIds.ops}`);
    expect(last.status).toBe(409);

    // Giao cho tài khoản có sẵn (giáo viên của trường), rồi gỡ người đầu được.
    const add = await sys.post(`/sys/schools/${sc.id}/ops`, { userId: sc.userIds.teacher });
    expect(add.status).toBe(200);
    const two = await sys.get(`/sys/schools/${sc.id}/ops`);
    expect(two.data.people).toHaveLength(2);
    const rm = await sys.call('DELETE', `/sys/schools/${sc.id}/ops/${sc.userIds.ops}`);
    expect(rm.status).toBe(200);
    expect((await sys.get(`/sys/schools/${sc.id}/ops`)).data.people).toHaveLength(1);

    // Lời mời chờ hiện trong danh sách; hủy thì mất.
    const inv = await sys.post('/sys/invites', {
      email: 'moi-van-hanh@thu.local',
      name: 'Cô Mời',
      opsSchools: [sc.id],
    });
    expect(inv.data.invites).toHaveLength(1);
    const listed = (await sys.get(`/sys/schools/${sc.id}/ops`)).data.invites;
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({ email: 'moi-van-hanh@thu.local', name: 'Cô Mời' });
    const cancel = await sys.call(
      'DELETE',
      `/sys/schools/${sc.id}/invites/${encodeURIComponent(listed[0].id)}`,
    );
    expect(cancel.status).toBe(200);
    expect((await sys.get(`/sys/schools/${sc.id}/ops`)).data.invites).toEqual([]);
    const again = await sys.call(
      'DELETE',
      `/sys/schools/${sc.id}/invites/${encodeURIComponent(listed[0].id)}`,
    );
    expect(again.status).toBe(404);

    // Tạo trường bằng tài khoản có sẵn: người đó thành Vận hành ngay, không có lời mời.
    const made = await sys.post('/sys/schools', {
      name: 'Trường Có Sẵn',
      opsUserId: sc.userIds.teacher2,
    });
    expect(made.status).toBe(200);
    expect(made.data.invite).toEqual({ existing: true });
    const ops = (await sys.get(`/sys/schools/${made.data.school.id}/ops`)).data;
    expect(ops.people.map((p: { id: string }) => p.id)).toEqual([sc.userIds.teacher2]);

    // Tìm tài khoản trả loại tài khoản.
    const found = await sys.get(`/sys/users?q=${encodeURIComponent(sc.users.teacher2)}`);
    expect(found.data[0]).toMatchObject({ authKind: 'password' });

    // Giáo viên không dùng được các đường này.
    const t = await login(srv, sc.users.teacher);
    expect((await t.get(`/sys/schools/${sc.id}/ops`)).status).toBe(403);
    expect((await t.post(`/sys/schools/${sc.id}/ops`, { userId: sc.userIds.teacher })).status).toBe(
      403,
    );
  }, 60_000);
});
