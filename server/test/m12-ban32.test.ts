// Mốc 12 bản 3.2 (KIEN-TRUC 12.8; DE-XUAT-KE-HOACH-MOC-12-BAN-3-2 mục 6): kiểm máy chủ cho các đợt
// `0.12.22`–`0.12.29`. Mỗi `describe` một đợt; dùng dữ liệu thử `seed` (hai trường).
import { mkdtempSync, readFileSync } from 'node:fs';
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

const SAMPLE = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
let nCourse = 0;
/** Bài của giáo viên `c` (Riêng tư, chưa trình). Trả mã bài (= mã dòng bài). */
async function draft(c: V1, title: string) {
  const id = `c_b32_${++nCourse}`;
  const put = await c.call('PUT', `/lib/courses/${id}`, {
    client: 'k',
    course: { ...SAMPLE, id, title, status: 'draft', doneAt: null },
  });
  expect(put.status, put.text).toBe(200);
  return id;
}

describe('đợt 2 · chế độ hiển thị và ba quyết định duyệt (D1)', () => {
  it('Riêng tư → Trình duyệt → từng quyết định; người khác thấy đúng theo chế độ', async () => {
    const gvA = await login(srv, A().users.teacher);
    const hv = await login(srv, data.academic);
    const B = data.schools[1];
    const gvB = await login(srv, B.users.teacher);
    const opsB = await login(srv, B.users.ops);

    const pub = await draft(gvA, 'Bài công khai');
    const cur = await draft(gvA, 'Bài theo giáo trình');
    const fix = await draft(gvA, 'Bài trả sửa');
    // Riêng tư: chỉ chủ bài; Học vụ chưa thấy khi chưa trình.
    expect((await gvB.get(`/lib/items/${pub}`)).status).toBe(404);
    expect((await hv.get(`/lib/items/${pub}`)).status).toBe(404);
    for (const id of [pub, cur, fix])
      expect((await gvA.post(`/lib/items/${id}/submit`, { client: 'k' })).status).toBe(200);
    const mine = (await gvA.get('/lib/mine')).data as { id: string; pendingPublic: boolean }[];
    expect(mine.find((x) => x.id === pub)!.pendingPublic).toBe(true);

    expect(
      (await hv.post(`/lib/items/${pub}/review`, { decision: 'approve' })).data.visibility,
    ).toBe('public');
    expect(
      (await hv.post(`/lib/items/${cur}/review`, { decision: 'curriculum' })).data.visibility,
    ).toBe('curriculum');
    expect((await hv.post(`/lib/items/${fix}/review`, { decision: 'fix' })).status).toBe(400);
    expect(
      (await hv.post(`/lib/items/${fix}/review`, { decision: 'fix', note: 'Sửa ảnh' })).status,
    ).toBe(200);

    // Công khai: mọi giáo viên. Theo giáo trình: chưa lớp nào được gán thì giáo viên trường B không thấy.
    expect((await gvB.get(`/lib/items/${pub}`)).status).toBe(200);
    expect((await gvB.get(`/lib/items/${cur}`)).status).toBe(404);
    expect((await gvB.get(`/lib/items/${fix}`)).status).toBe(404);
    let sys = (await gvB.get('/lib/library')).data as { id: string }[];
    expect(sys.some((x) => x.id === pub)).toBe(true);
    expect(sys.some((x) => x.id === cur)).toBe(false);

    // Học vụ đưa bài vào một giáo trình, Vận hành B gán giáo trình cho lớp B: giáo viên lớp B thấy.
    const made = await hv.post('/curricula', { name: 'GT hiển thị' });
    const cuid = made.data.id as string;
    const put = await hv.call('PUT', `/curricula/${cuid}`, {
      name: 'GT hiển thị',
      units: [{ id: 'u1', name: 'Unit 1', lessons: [cur] }],
    });
    expect(put.status, put.text).toBe(200);
    expect(
      (
        await opsB.call('PUT', `/schools/${B.id}/classes/${B.classId}/curricula`, {
          curricula: [cuid],
        })
      ).status,
    ).toBe(200);
    expect((await gvB.get(`/lib/items/${cur}`)).status).toBe(200);
    sys = (await gvB.get('/lib/library')).data;
    const row = sys.find((x) => x.id === cur) as unknown as { visibility: string; lessons: number };
    expect(row.visibility).toBe('curriculum');
    expect(row.lessons).toBe(1);
  });

  it('Học vụ đưa bài Riêng tư của giáo viên vào lesson: bài thành Theo giáo trình, chủ bài giữ nguyên', async () => {
    const gvA = await login(srv, A().users.teacher);
    const hv = await login(srv, data.academic);
    const id = await draft(gvA, 'Bài riêng vào lesson');
    const made = await hv.post('/curricula', { name: 'GT riêng' });
    const put = await hv.call('PUT', `/curricula/${made.data.id}`, {
      name: 'GT riêng',
      units: [{ id: 'u1', name: 'Unit 1', lessons: [id] }],
    });
    expect(put.status, put.text).toBe(200);
    const it2 = await gvA.get(`/lib/items/${id}`);
    expect(it2.data.visibility).toBe('curriculum');
    expect(it2.data.ownerId).toBe(A().userIds.teacher);
    expect(it2.data.libStatus).toBe('approved');
  });

  it('giáo viên không đổi được chế độ; Học vụ đổi được', async () => {
    const gvA = await login(srv, A().users.teacher);
    const hv = await login(srv, data.academic);
    const id = await draft(gvA, 'Bài đổi chế độ');
    expect(
      (await gvA.call('PATCH', `/lib/items/${id}/visibility`, { visibility: 'public' })).status,
    ).toBe(403);
    await gvA.post(`/lib/items/${id}/submit`, { client: 'k' });
    expect(
      (await hv.call('PATCH', `/lib/items/${id}/visibility`, { visibility: 'public' })).status,
    ).toBe(200);
    expect(
      (await (await login(srv, data.schools[1].users.teacher)).get(`/lib/items/${id}`)).status,
    ).toBe(200);
  });
});
