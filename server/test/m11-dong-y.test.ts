// Mốc 11 đợt 8 (máy chủ): Đồng ý (§20, KIEN-TRUC 7.4) và nhật ký truy cập. Tiêu chí: học sinh thiếu đồng ý
// gửi sự kiện ẩn danh; mỗi lần ghi đồng ý có một dòng `access_log`; chỉ quản trị trường ghi; giáo viên lớp xem
// có / không; xóa, in thẻ (PIN mới) ghi nhật ký.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, V1, type Seed, type SeedSchool, openLive } from './v1Kit';

const PORT = 8807;
let srv: Server;
let data: Seed;
let A: SeedSchool;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m11-dongy-')));
  data = await seed(srv);
  [A] = data.schools;
});
afterAll(() => srv?.stop());

const record = (c: V1, body: Record<string, unknown>) =>
  c.post(`/schools/${A.id}/consents`, {
    classId: A.classId,
    kind: 'interaction',
    granted: true,
    evidence: 'Phiếu đồng ý số 1, lưu ở văn phòng',
    ...body,
  });
const logRows = async (c: V1) => (await c.get(`/schools/${A.id}/access-log`)).data as any[];

/** Mã vào buổi đang mở của lớp 3A (mốc 12 đợt 6: mã buổi thay mã lớp). */
let liveCode = '';
/** Học sinh vào buổi; trả `actor` máy chủ gắn cho sự kiện của em. */
async function join1(i: number) {
  const r = await new V1(srv.base).post('/hoc/vao', {
    code: liveCode,
    student: A.students[i].id,
    pin: A.students[i].pin,
  });
  expect(r.status, r.text).toBe(200);
  const s = await new V1(srv.base, { 'x-sc-student': r.data.token }).get('/hoc/phien');
  expect(s.data.actor).toBe(r.data.actor);
  return r.data.actor as string;
}

describe('Đồng ý', () => {
  it('chỉ quản trị trường ghi được; thiếu bằng chứng / loại sai bị từ chối', async () => {
    for (const who of [A.users.teacher, A.users.teacher2]) {
      const c = await login(srv, who);
      expect((await record(c, {})).status, who).toBe(403);
    }
    const qt = await login(srv, A.users.ops);
    expect((await record(qt, { evidence: '  ' })).status).toBe(400);
    expect((await record(qt, { kind: 'video' })).status).toBe(400);
    expect((await record(qt, { granted: 'có' })).status).toBe(400);
    expect((await record(qt, { studentIds: ['st_khong_co'] })).status).toBe(400);
  });

  it('thiếu đồng ý tương tác thì sự kiện ẩn danh; có thì gắn học sinh; rút lại thì ẩn danh lại', async () => {
    const gv = await login(srv, A.users.teacher);
    liveCode = await openLive(gv, A.id, A.classId);
    expect(await join1(0)).toBe('anon');
    const qt = await login(srv, A.users.ops);
    const r = await record(qt, { studentIds: [A.students[0].id] });
    expect(r.status, r.text).toBe(200);
    expect(r.data.count).toBe(1);
    expect(await join1(0)).toBe(A.students[0].id);
    expect(await join1(1)).toBe('anon');
    expect(
      (await record(qt, { studentIds: [A.students[0].id], granted: false, evidence: 'Rút lại' }))
        .status,
    ).toBe(200);
    expect(await join1(0)).toBe('anon');
  });

  it('mỗi lần ghi đồng ý có đúng một dòng access_log (cả lớp hay vài học sinh)', async () => {
    const qt = await login(srv, A.users.ops);
    const count = async () =>
      (await logRows(qt)).filter((x) => x.action === 'consent.record').length;
    const before = await count();
    expect((await record(qt, { kind: 'audio' })).data.count).toBe(A.students.length);
    expect(await count()).toBe(before + 1);
    expect((await record(qt, { kind: 'photo', studentIds: [A.students[2].id] })).status).toBe(200);
    expect(await count()).toBe(before + 2);
    const last = (await logRows(qt)).find((x) => x.action === 'consent.record');
    expect(last.target).toEqual({ kind: 'class', id: A.classId });
    expect(last.note).toMatchObject({ kind: 'photo', granted: true });
    expect(last.userName).toBe('Vận hành A');
  });

  it('giáo viên lớp xem có / không (không thấy bằng chứng); quản trị thấy bằng chứng; người soạn không xem', async () => {
    const gv = await login(srv, A.users.teacher);
    const r = await gv.get(`/schools/${A.id}/classes/${A.classId}/consents`);
    expect(r.status, r.text).toBe(200);
    expect(r.data.recording.audio).toBe(true);
    expect(r.data.recording.photo).toBe(false);
    const s2 = r.data.students.find((s: any) => s.id === A.students[2].id);
    expect(s2).toMatchObject({ audio: true, photo: true, interaction: false, anon: true });
    expect(s2.last).toBeUndefined();
    expect(r.text.includes('Phiếu đồng ý')).toBe(false);

    const qt = await login(srv, A.users.ops);
    const full = await qt.get(`/schools/${A.id}/classes/${A.classId}/consents`);
    const s0 = full.data.students.find((s: any) => s.id === A.students[0].id);
    expect(s0.interaction).toBe(false);
    expect(s0.last.interaction).toMatchObject({ granted: false, evidence: 'Rút lại' });
    expect(s0.last.audio.byName).toBe('Vận hành A');

    const au = await login(srv, A.users.teacher2);
    expect((await au.get(`/schools/${A.id}/classes/${A.classId}/consents`)).status).toBe(403);
  });

  it('giáo viên không dạy lớp thì không xem được đồng ý của lớp', async () => {
    const qt = await login(srv, A.users.ops);
    const k = await qt.post(`/schools/${A.id}/classes`, { name: '3B' });
    expect(k.status, k.text).toBe(200);
    const gv = await login(srv, A.users.teacher);
    expect((await gv.get(`/schools/${A.id}/classes/${k.data.id}/consents`)).status).toBe(403);
  });
});

describe('Nhật ký truy cập', () => {
  it('xem hồ sơ học sinh ghi nhật ký; không còn đường in thẻ, đặt lại PIN (D11), xóa học sinh (D3)', async () => {
    const gv = await login(srv, A.users.teacher);
    expect((await gv.post(`/schools/${A.id}/students/${A.students[3].id}/pin`)).status).toBe(404);
    const qt = await login(srv, A.users.ops);
    expect((await qt.post(`/schools/${A.id}/classes/${A.classId}/pins`, {})).status).toBe(404);
    expect((await qt.get(`/schools/${A.id}/students/${A.students[3].id}`)).status).toBe(200);
    expect((await qt.call('DELETE', `/schools/${A.id}/students/${A.students[4].id}`)).status).toBe(
      405,
    );
    const rows = await logRows(qt);
    expect(rows.find((x) => x.action === 'studentGet')?.target).toEqual({
      kind: 'student',
      id: A.students[3].id,
    });
    expect(rows.some((x) => x.action === 'studentDelete' || x.action === 'studentPin')).toBe(false);
  });

  it('thao tác bị từ chối không ghi nhật ký', async () => {
    const qt = await login(srv, A.users.ops);
    const before = (await logRows(qt)).length;
    const au = await login(srv, A.users.teacher2);
    expect((await au.call('DELETE', `/schools/${A.id}/classes/${A.classId}`)).status).toBe(403);
    expect((await qt.call('DELETE', `/schools/${A.id}/grades/grd_khong_co`)).status).toBe(404);
    expect((await logRows(qt)).length).toBe(before);
  });

  it('giáo viên chỉ thấy phần nói về mình; người soạn không xem được', async () => {
    const gv = await login(srv, A.users.teacher);
    // Bản 3.2: không còn đặt lại PIN; giáo viên xem hồ sơ em của lớp mình thì có một dòng.
    expect((await gv.get(`/schools/${A.id}/students/${A.students[0].id}`)).status).toBe(200);
    const r = await gv.get(`/schools/${A.id}/access-log`);
    expect(r.status).toBe(200);
    expect(r.data.length).toBeGreaterThan(0);
    for (const x of r.data) expect(x.userId).toBe(A.userIds.teacher);
    const au = await login(srv, A.users.teacher2);
    // Giáo viên khác chỉ thấy phần nói về mình (không có dòng của người khác).
    const other = await au.get(`/schools/${A.id}/access-log`);
    expect(other.status).toBe(200);
    for (const x of other.data) expect(x.userId).toBe(A.userIds.teacher2);
  });
});
