// Mốc 11 đợt 9 (máy chủ, Miniflare): sao lưu và khôi phục một trường (KIEN-TRUC 9.2, 9.3). Tiêu chí: tạo dữ
// liệu → sao lưu → làm hỏng → khôi phục → dữ liệu trùng khớp, trường khác không bị chạm; trong lúc
// `maintenance` mọi ghi trả lỗi rõ.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Course } from '../../src/core/types';
import { startServer, type Server } from './serverKit';
import { login, seed, V1, type Seed, type SeedSchool } from './v1Kit';

const PORT = 8808;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;
let sys: V1;
const SAMPLE: Course = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
const CID = 'c_saoluu1';
/** Bài thứ hai: xóa hẳn sau khi sao lưu (tệp R2 của bài bị xóa) để kiểm lấy lại từ bucket dự phòng. */
const CID2 = 'c_saoluu2';

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m11-saoluu-')));
  data = await seed(srv);
  [A, B] = data.schools;
  sys = await login(srv, data.sysAdmin);
  // Dữ liệu của trường A: một bài (có ảnh → tài nguyên R2), một giáo trình, một lần ghi đồng ý.
  const au = await login(srv, A.users.author);
  const put = await au.call('PUT', `/schools/${A.id}/courses/${CID}`, {
    client: 'k',
    course: { ...SAMPLE, id: CID, title: 'Bài sao lưu', status: 'draft', doneAt: null },
  });
  expect(put.status, put.text).toBe(200);
  const put2 = await au.call('PUT', `/schools/${A.id}/courses/${CID2}`, {
    client: 'k',
    course: { ...SAMPLE, id: CID2, title: 'Bài sẽ bị xóa hẳn', status: 'draft', doneAt: null },
  });
  expect(put2.status, put2.text).toBe(200);
  expect((await au.post(`/schools/${A.id}/curricula`, { name: 'Giáo trình A' })).status).toBe(200);
  const qt = await login(srv, A.users.school_admin);
  const cs = await qt.post(`/schools/${A.id}/consents`, {
    classId: A.classId,
    kind: 'interaction',
    granted: true,
    evidence: 'Phiếu số 7',
  });
  expect(cs.status, cs.text).toBe(200);
});
afterAll(() => srv?.stop());

/** Ảnh chụp dữ liệu một trường, đọc bằng quản trị trường đó (bỏ giờ cập nhật). */
async function snap(s: SeedSchool, withCourse = true) {
  const qt = await login(srv, s.users.school_admin);
  const pick = async (p: string) => (await qt.get(p)).text.replace(/"updatedAt":\d+/g, '');
  return {
    school: await pick(`/schools/${s.id}`),
    grades: await pick(`/schools/${s.id}/grades`),
    classes: await pick(`/schools/${s.id}/classes`),
    students: await pick(`/schools/${s.id}/classes/${s.classId}/students`),
    courses: await pick(`/schools/${s.id}/courses`),
    course: withCourse ? await pick(`/schools/${s.id}/courses/${CID}`) : '',
    curricula: await pick(`/schools/${s.id}/curricula`),
    consents: await pick(`/schools/${s.id}/classes/${s.classId}/consents`),
  };
}

describe('sao lưu, khôi phục một trường', () => {
  let original: Awaited<ReturnType<typeof snap>>;
  let otherBefore: Awaited<ReturnType<typeof snap>>;
  let key = '';

  it('chỉ quản trị hệ thống gọi được đường vận hành', async () => {
    const qt = await login(srv, A.users.school_admin);
    expect((await qt.post('/ops/backup')).status).toBe(403);
    expect((await qt.post(`/ops/schools/${A.id}/restore`)).status).toBe(403);
    expect((await new V1(srv.base).post('/ops/backup')).status).toBe(401);
  });

  it('sao lưu: mỗi trường một tệp + sys; chép tệp R2 sang bucket dự phòng', async () => {
    original = await snap(A);
    otherBefore = await snap(B, false);
    const r = await sys.post('/ops/backup');
    expect(r.status, r.text).toBe(200);
    expect(r.data.files).toEqual(
      expect.arrayContaining([
        `backup/${r.data.stamp}/sch/${A.id}.json`,
        `backup/${r.data.stamp}/sch/${B.id}.json`,
        `backup/${r.data.stamp}/sys.json`,
      ]),
    );
    expect(r.data.copied).toBeGreaterThan(0);
    // Không lộ dữ liệu học sinh trong trả lời (K4).
    expect(r.text.includes(A.students[0].name)).toBe(false);
    const list = await sys.get(`/ops/backups?school=${A.id}`);
    expect(list.data[0].key).toBe(`backup/${r.data.stamp}/sch/${A.id}.json`);
    key = list.data[0].key;
    // Lần sau chỉ chép tệp mới (tệp sao lưu của lần đó).
    const again = await sys.post('/ops/backup');
    expect(again.data.copied).toBeLessThanOrEqual(again.data.files.length);
  });

  it('đang bảo trì: mọi ghi trả lỗi rõ, đọc vẫn được; học sinh không vào được', async () => {
    expect((await sys.post(`/ops/schools/${A.id}/maintenance`, { on: true })).data.status).toBe(
      'maintenance',
    );
    const qt = await login(srv, A.users.school_admin);
    const w = await qt.post(`/schools/${A.id}/grades`, { name: 'Khối mới' });
    expect(w.status).toBe(503);
    expect(w.data.message).toMatch(/khôi phục/);
    const au = await login(srv, A.users.author);
    expect(
      (await au.call('PUT', `/schools/${A.id}/courses/c_moi`, { client: 'k', course: SAMPLE }))
        .status,
    ).toBe(503);
    expect((await qt.get(`/schools/${A.id}/grades`)).status).toBe(200);
    const st = await new V1(srv.base).post('/hoc/vao', {
      code: A.joinCode,
      student: A.students[0].id,
      pin: A.students[0].pin,
    });
    expect(st.status).toBe(503);
    // Trường khác vẫn ghi được.
    const qtB = await login(srv, B.users.school_admin);
    const gB = await qtB.post(`/schools/${B.id}/grades`, { name: 'Khối B tạm' });
    expect(gB.status).toBe(200);
    expect((await qtB.call('DELETE', `/schools/${B.id}/grades/${gB.data.id}`)).status).toBe(200);
    otherBefore = await snap(B, false);
    await sys.post(`/ops/schools/${A.id}/maintenance`, { on: false });
    expect((await qt.post(`/schools/${A.id}/grades`, { name: 'Khối mới' })).status).toBe(200);
  });

  it('làm hỏng → khôi phục → dữ liệu trùng khớp; trường B không bị chạm; có dòng access_log', async () => {
    const qt = await login(srv, A.users.school_admin);
    const au = await login(srv, A.users.author);
    // Làm hỏng: xóa học sinh, đổi tên lớp, thêm học sinh lạ, sửa bài, xóa giáo trình, xóa lớp mới tạo.
    expect((await qt.call('DELETE', `/schools/${A.id}/students/${A.students[1].id}`)).status).toBe(
      200,
    );
    expect(
      (await qt.call('PATCH', `/schools/${A.id}/classes/${A.classId}`, { name: '3A hỏng' })).status,
    ).toBe(200);
    expect(
      (await qt.post(`/schools/${A.id}/classes/${A.classId}/students`, { names: ['Người lạ'] }))
        .status,
    ).toBe(200);
    const cur = (await au.get(`/schools/${A.id}/courses/${CID}`)).data.course;
    expect(
      (
        await au.call('PUT', `/schools/${A.id}/courses/${CID}`, {
          client: 'k',
          course: { ...cur, title: 'Bài bị sửa hỏng' },
        })
      ).status,
    ).toBe(200);
    const cu = (await qt.get(`/schools/${A.id}/curricula`)).data[0];
    expect((await au.call('DELETE', `/schools/${A.id}/curricula/${cu.id}`)).status).toBe(200);
    expect((await au.post(`/schools/${A.id}/courses/${CID2}/trash`, { client: 'k' })).status).toBe(
      200,
    );
    expect((await au.call('DELETE', `/schools/${A.id}/courses/${CID2}`)).status).toBe(200);
    expect(await snap(A)).not.toEqual(original);

    const r = await sys.post(`/ops/schools/${A.id}/restore`, { key });
    expect(r.status, r.text).toBe(200);
    expect(r.data.missing).toEqual([]);
    // Bản chụp R2 của bài đã xóa hẳn được chép về từ bucket dự phòng.
    expect(r.data.recovered).toEqual([`courses/${A.id}/${CID2}/0.json`]);
    expect((await au.get(`/schools/${A.id}/courses/${CID2}`)).data.course.title).toBe(
      'Bài sẽ bị xóa hẳn',
    );
    expect(r.text.includes(A.students[0].name)).toBe(false);
    expect(await snap(A)).toEqual(original);
    expect(await snap(B, false)).toEqual(otherBefore);

    // Nhật ký: giữ dòng cũ (xóa học sinh lúc làm hỏng) và có dòng khôi phục.
    const log = (await qt.get(`/schools/${A.id}/access-log`)).data as any[];
    expect(log.find((x) => x.action === 'restore')?.target).toEqual({ kind: 'school', id: A.id });
    expect(log.some((x) => x.action === 'studentDelete')).toBe(true);
    // Mở lại ghi; học sinh vào lớp bằng mã cũ được.
    expect((await sys.get('/schools')).data.find((s: any) => s.id === A.id).status).toBe('active');
    const gv = await login(srv, A.users.teacher);
    expect((await gv.post(`/schools/${A.id}/classes/${A.classId}/live`)).status).toBe(200);
    const st = await new V1(srv.base).post('/hoc/vao', {
      code: A.joinCode,
      student: A.students[1].id,
      pin: A.students[1].pin,
    });
    expect(st.status, st.text).toBe(200);
  });

  it('không nạp bản sao lưu của trường khác', async () => {
    const other = (await sys.get(`/ops/backups?school=${B.id}`)).data[0].key;
    expect((await sys.post(`/ops/schools/${A.id}/restore`, { key: other })).status).toBe(400);
  });
});
