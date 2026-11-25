// Mốc 12 bản 3.2 (KIEN-TRUC 12.8; DE-XUAT-KE-HOACH-MOC-12-BAN-3-2 mục 6): kiểm máy chủ cho các đợt
// `0.12.22`–`0.12.29`. Mỗi `describe` một đợt; dùng dữ liệu thử `seed` (hai trường).
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, openLive, seed, V1, type Seed } from './v1Kit';

const PORT = 8830;
let srv: Server;
let data: Seed;
beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-b32-')));
  data = await seed(srv);
});
afterAll(() => srv?.stop());

const A = () => data.schools[0];
const call = (c: V1, method: string, path: string, body?: unknown) => c.call(method, path, body);

describe('đợt 1 · Vận hành quản giáo viên (D10)', () => {
  it('Vận hành tạo, sửa, ngừng, mở lại, xóa giáo viên chưa có buổi', async () => {
    const ops = await login(srv, A().users.ops);
    const made = await ops.post(`/schools/${A().id}/teachers`, {
      name: 'Cô Mới',
      email: 'co.moi@thu.local',
    });
    expect(made.status).toBe(200);
    expect(made.data.existing).toBe(false);
    // Lời mời đang chờ hiện ở danh sách.
    const inv = await ops.get(`/schools/${A().id}/invites`);
    expect(inv.data.some((i: { email: string }) => i.email === 'co.moi@thu.local')).toBe(true);
    // Email đã có tài khoản (giáo viên trường B) thì thành giáo viên trường A ngay.
    const b = data.schools[1];
    const again = await ops.post(`/schools/${A().id}/teachers`, {
      name: '',
      email: b.users.teacher,
    });
    expect(again.data.existing).toBe(true);
    const uid = again.data.id as string;
    expect(
      (await call(ops, 'PATCH', `/schools/${A().id}/teachers/${uid}`, { name: 'Tên Mới' })).status,
    ).toBe(200);
    expect(
      (await ops.post(`/schools/${A().id}/teachers/${uid}/stop`, { stopped: true })).status,
    ).toBe(200);
    let members = (await ops.get(`/schools/${A().id}/members`)).data as {
      id: string;
      roles: string[];
      stopped: boolean;
    }[];
    let m = members.find((x) => x.id === uid)!;
    expect(m.stopped).toBe(true);
    expect(m.roles).not.toContain('teacher');
    // Đã ngừng thì không vào được trường A.
    const t = await login(srv, b.users.teacher);
    expect((await t.get(`/schools/${A().id}`)).status).toBe(403);
    await ops.post(`/schools/${A().id}/teachers/${uid}/stop`, { stopped: false });
    members = (await ops.get(`/schools/${A().id}/members`)).data;
    m = members.find((x) => x.id === uid)!;
    expect(m.roles).toContain('teacher');
    expect((await call(ops, 'DELETE', `/schools/${A().id}/teachers/${uid}`)).status).toBe(200);
    // Vẫn là giáo viên trường B.
    expect((await t.get(`/schools/${b.id}`)).status).toBe(200);
  });

  it('xóa giáo viên đã có buổi dạy bị từ chối; chỉ ngừng được', async () => {
    const teacher = await login(srv, A().users.teacher);
    await openLive(teacher, A().id, A().classId);
    await teacher.post(`/schools/${A().id}/classes/${A().classId}/live/end`);
    const ops = await login(srv, A().users.ops);
    const r = await call(ops, 'DELETE', `/schools/${A().id}/teachers/${A().userIds.teacher}`);
    expect(r.status).toBe(409);
    expect(r.data.error).toBe('has-sessions');
  });

  it('giáo viên và Học vụ gọi các đường quản giáo viên bị 403', async () => {
    const teacher = await login(srv, A().users.teacher2);
    const academic = await login(srv, data.academic);
    for (const c of [teacher, academic]) {
      expect(
        (await c.post(`/schools/${A().id}/teachers`, { name: 'X', email: 'x@thu.local' })).status,
      ).toBe(403);
      expect(
        (await c.post(`/schools/${A().id}/teachers/${A().userIds.teacher}/stop`, { stopped: true }))
          .status,
      ).toBe(403);
      expect(
        (await call(c, 'DELETE', `/schools/${A().id}/teachers/${A().userIds.teacher}`)).status,
      ).toBe(403);
    }
  });

  it('Admin bật "Cũng là giáo viên" cho người Vận hành: có vai giáo viên ở trường đó', async () => {
    const admin = await login(srv, data.sysAdmin);
    const uid = A().userIds.ops;
    expect((await call(admin, 'PATCH', `/sys/users/${uid}`, { teacher: true })).status).toBe(200);
    const ops = await login(srv, A().users.ops);
    const me = await ops.get('/me');
    const s = me.data.schools.find((x: { id: string }) => x.id === A().id);
    expect(s.roles).toEqual(['ops', 'teacher']);
    const people = await admin.get('/sys/people');
    expect(people.data.people.find((p: { id: string }) => p.id === uid).teacherSchools).toEqual([
      A().id,
    ]);
    await call(admin, 'PATCH', `/sys/users/${uid}`, { teacher: false });
  });
});
