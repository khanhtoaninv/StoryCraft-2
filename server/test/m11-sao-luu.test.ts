// Mốc 11 đợt 9 (máy chủ, Miniflare): sao lưu và khôi phục một trường (KIEN-TRUC 9.2, 9.3). Tiêu chí: tạo dữ
// liệu → sao lưu → làm hỏng → khôi phục → dữ liệu trùng khớp, trường khác không bị chạm; trong lúc
// `maintenance` mọi ghi trả lỗi rõ. Mốc 12 đợt 2: bài giảng đã lên thư viện chung (`sys`), nên dữ liệu có
// tệp R2 của trường là tệp "Của lớp" (`class_files`).
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, openLive, seed, V1, type Seed, type SeedSchool } from './v1Kit';

const PORT = 8808;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;
let sys: V1;
/** Tệp "Của lớp" thứ hai: sau khi sao lưu thì xóa tệp và tệp R2 của nó, để kiểm lấy lại từ bucket dự phòng. */
let FID2 = '';
let HASH2 = '';
const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
async function classFile(c: V1, s: SeedSchool, text: string) {
  const bytes = new TextEncoder().encode(text);
  const hash = sha(bytes);
  const up = await fetch(`${srv.base}/api/v1/lib/blobs/${hash}`, {
    method: 'PUT',
    headers: { cookie: c.cookie },
    body: bytes as BodyInit,
  });
  expect(up.status).toBe(200);
  const r = await c.post(`/schools/${s.id}/classes/${s.classId}/files`, {
    kind: 'pdf',
    title: text,
    file: { hash, size: bytes.length, name: 'a.pdf', mime: 'application/pdf' },
  });
  expect(r.status, r.text).toBe(200);
  return { id: r.data.id as string, hash };
}

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m11-saoluu-')));
  data = await seed(srv);
  [A, B] = data.schools;
  sys = await login(srv, data.sysAdmin);
  // Dữ liệu của trường A: hai tệp "Của lớp" (tài nguyên R2), một lần ghi đồng ý.
  const gv = await login(srv, A.users.teacher);
  await classFile(gv, A, 'Phiếu ôn sao lưu');
  ({ id: FID2, hash: HASH2 } = await classFile(gv, A, 'Tệp sẽ bị xóa hẳn'));
  const qt = await login(srv, A.users.ops);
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
async function snap(s: SeedSchool) {
  const qt = await login(srv, s.users.ops);
  const pick = async (p: string) => (await qt.get(p)).text.replace(/"updatedAt":\d+/g, '');
  return {
    school: await pick(`/schools/${s.id}`),
    grades: await pick(`/schools/${s.id}/grades`),
    classes: await pick(`/schools/${s.id}/classes`),
    students: await pick(`/schools/${s.id}/classes/${s.classId}/students`),
    files: await pick(`/schools/${s.id}/classes/${s.classId}/files`),
    consents: await pick(`/schools/${s.id}/classes/${s.classId}/consents`),
  };
}

describe('sao lưu, khôi phục một trường', () => {
  let original: Awaited<ReturnType<typeof snap>>;
  let otherBefore: Awaited<ReturnType<typeof snap>>;
  let key = '';

  it('chỉ quản trị hệ thống gọi được đường vận hành', async () => {
    const qt = await login(srv, A.users.ops);
    expect((await qt.post('/ops/backup')).status).toBe(403);
    expect((await qt.post(`/ops/schools/${A.id}/restore`)).status).toBe(403);
    expect((await new V1(srv.base).post('/ops/backup')).status).toBe(401);
  });

  it('sao lưu: mỗi trường một tệp + sys; chép tệp R2 sang bucket dự phòng', async () => {
    original = await snap(A);
    otherBefore = await snap(B);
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
    // Buổi đang dạy trước khi bảo trì (mã buổi có sẵn).
    const code = await openLive(await login(srv, A.users.teacher), A.id, A.classId);
    expect((await sys.post(`/ops/schools/${A.id}/maintenance`, { on: true })).data.status).toBe(
      'maintenance',
    );
    const qt = await login(srv, A.users.ops);
    const w = await qt.post(`/schools/${A.id}/grades`, { name: 'Khối mới' });
    expect(w.status).toBe(503);
    expect(w.data.message).toMatch(/khôi phục/);
    const gv = await login(srv, A.users.teacher);
    expect(
      (
        await gv.post(`/schools/${A.id}/classes/${A.classId}/files`, {
          kind: 'link',
          title: 'x',
          url: 'https://a.vn',
        })
      ).status,
    ).toBe(503);
    expect((await qt.get(`/schools/${A.id}/grades`)).status).toBe(200);
    const st = await new V1(srv.base).post('/hoc/vao', {
      code,
      student: A.students[0].id,
      pin: A.students[0].pin,
    });
    expect(st.status).toBe(503);
    // Trường khác vẫn ghi được.
    const qtB = await login(srv, B.users.ops);
    const gB = await qtB.post(`/schools/${B.id}/grades`, { name: 'Khối B tạm' });
    expect(gB.status).toBe(200);
    expect((await qtB.call('DELETE', `/schools/${B.id}/grades/${gB.data.id}`)).status).toBe(200);
    otherBefore = await snap(B);
    await sys.post(`/ops/schools/${A.id}/maintenance`, { on: false });
    expect((await qt.post(`/schools/${A.id}/grades`, { name: 'Khối mới' })).status).toBe(200);
  });

  it('làm hỏng → khôi phục → dữ liệu trùng khớp; trường B không bị chạm; có dòng access_log', async () => {
    const qt = await login(srv, A.users.ops);
    const gv = await login(srv, A.users.teacher);
    // Làm hỏng: cho một em ngừng học (bản 3.2: không xóa học sinh), đổi tên lớp, thêm học sinh lạ, xóa tệp của
    // lớp (cả tệp R2).
    expect(
      (
        await qt.post(`/schools/${A.id}/enroll/status`, {
          studentIds: [A.students[1].id],
          classId: 'all',
          status: 'stopped',
        })
      ).status,
    ).toBe(200);
    expect(
      (await qt.call('PATCH', `/schools/${A.id}/classes/${A.classId}`, { name: '3A hỏng' })).status,
    ).toBe(200);
    expect(
      (await qt.post(`/schools/${A.id}/classes/${A.classId}/students`, { names: ['Người lạ'] }))
        .status,
    ).toBe(200);
    expect(
      (await gv.call('DELETE', `/schools/${A.id}/classes/${A.classId}/files/${FID2}`)).status,
    ).toBe(200);
    expect((await new V1(srv.base).post('/dev/r2-delete', { key: `assets/${HASH2}` })).status).toBe(
      200,
    );
    expect(await snap(A)).not.toEqual(original);

    const r = await sys.post(`/ops/schools/${A.id}/restore`, { key });
    expect(r.status, r.text).toBe(200);
    expect(r.data.missing).toEqual([]);
    // Tệp R2 của tệp lớp đã xóa được chép về từ bucket dự phòng.
    expect(r.data.recovered).toEqual([`assets/${HASH2}`]);
    const raw = await fetch(
      `${srv.base}/api/v1/schools/${A.id}/classes/${A.classId}/files/${FID2}/raw`,
      { headers: { cookie: gv.cookie } },
    );
    expect(await raw.text()).toBe('Tệp sẽ bị xóa hẳn');
    expect(r.text.includes(A.students[0].name)).toBe(false);
    expect(await snap(A)).toEqual(original);
    expect(await snap(B)).toEqual(otherBefore);

    // Nhật ký: giữ dòng cũ và có dòng khôi phục.
    const log = (await qt.get(`/schools/${A.id}/access-log`)).data as any[];
    expect(log.find((x) => x.action === 'restore')?.target).toEqual({ kind: 'school', id: A.id });
    // Mở lại ghi; mở buổi mới, học sinh vào bằng mã buổi được.
    expect((await sys.get('/schools')).data.find((s: any) => s.id === A.id).status).toBe('active');
    const code = await openLive(gv, A.id, A.classId);
    const st = await new V1(srv.base).post('/hoc/vao', {
      code,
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
