// Mốc 11 đợt 3, 4 (phía máy chủ): nhập danh sách học sinh (lỗi một dòng thì không ghi gì); bản 3.2 (D8, D11):
// không có PIN, buổi trình chiếu không có mã, buổi Live vào bằng mã buổi + chọn tên, phiên hết khi buổi kết thúc.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, V1, type Seed } from './v1Kit';

const PORT = 8804;
let srv: Server;
let data: Seed;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m11-hs-')));
  data = await seed(srv);
});
afterAll(() => srv?.stop());

describe('danh sách học sinh', () => {
  it('lỗi một dòng thì không ghi dòng nào; không cấp PIN (bản 3.2 D11)', async () => {
    const qt = await login(srv, 'qt-a@thu.local');
    const c = await qt.post('/schools/thu-a/classes', { name: '4C' });
    const cid = c.data.id;
    const bad = await qt.post(`/schools/thu-a/classes/${cid}/students`, {
      names: ['An', 'an', ''],
    });
    expect(bad.status).toBe(400);
    expect(bad.data.errors.map((e: { row: number }) => e.row)).toEqual([2, 3]);
    expect((await qt.get(`/schools/thu-a/classes/${cid}/students`)).data.students).toEqual([]);

    const names = Array.from({ length: 40 }, (_, i) => `Học sinh số ${i + 1}`);
    const ok = await qt.post(`/schools/thu-a/classes/${cid}/students`, { names });
    expect(ok.status).toBe(200);
    expect(ok.data.students).toHaveLength(40);
    for (const s of ok.data.students) expect(s.pin).toBe('');
    const list = await qt.get(`/schools/thu-a/classes/${cid}/students`);
    expect(list.data.students).toHaveLength(40);
    expect(list.text).not.toMatch(/"pin"/);
    // Trùng với học sinh đã có.
    const dup = await qt.post(`/schools/thu-a/classes/${cid}/students`, {
      names: ['học sinh số 1'],
    });
    expect(dup.status).toBe(400);
  });

  it('không còn đường đặt lại PIN / in thẻ; giáo viên không quản lớp, không thêm học sinh', async () => {
    const qt = await login(srv, 'qt-a@thu.local');
    const gv = await login(srv, 'gv-a@thu.local');
    const A = data.schools[0];
    expect((await qt.post(`/schools/thu-a/students/${A.students[4].id}/pin`)).status).toBe(404);
    expect((await qt.post(`/schools/thu-a/classes/${A.classId}/pins`, {})).status).toBe(404);
    const other = await qt.post('/schools/thu-a/classes', { name: '5D' });
    expect((await gv.get(`/schools/thu-a/classes/${other.data.id}/students`)).status).toBe(403);
    expect((await gv.post('/schools/thu-a/classes', { name: '9Z' })).status).toBe(403);
    expect(
      (await gv.post(`/schools/thu-a/classes/${A.classId}/students`, { names: ['Lạ'] })).status,
    ).toBe(403);
  });
});

describe('học sinh vào buổi (mã buổi, mốc 12 đợt 6)', () => {
  it('mã sai không mở được gì; giáo viên không chủ nhiệm không mở được buổi', async () => {
    const B = data.schools[1];
    const anon = new V1(srv.base);
    expect((await anon.get('/hoc/buoi/999999')).status).toBe(404);
    expect((await anon.get('/hoc/buoi/12')).status).toBe(404);
    const soan = await login(srv, 'soan-b@thu.local');
    expect((await soan.post(`/schools/thu-b/classes/${B.classId}/live`)).status).toBe(403);
  });

  it('buổi trình chiếu không có mã; buổi Live Course: vào bằng mã + chọn tên, tự có mặt; kết thúc thì phiên hết', async () => {
    const B = data.schools[1];
    const gv = await login(srv, 'gv-b@thu.local');
    // Trình chiếu (mặc định): không phát sinh mã.
    const present = await gv.post(`/schools/thu-b/classes/${B.classId}/live`);
    expect(present.status).toBe(200);
    expect(present.data.joinCode).toBeNull();
    await gv.post(`/schools/thu-b/classes/${B.classId}/live/end`);
    const open = await gv.post(`/schools/thu-b/classes/${B.classId}/live`, {
      liveMode: 'live_course',
    });
    expect(open.status).toBe(200);
    const code = open.data.joinCode as string;
    expect(code).toMatch(/^[1-9]\d{5}$/);
    const again = await gv.post(`/schools/thu-b/classes/${B.classId}/live`);
    expect(again.data.live.sessionId).toBe(open.data.live.sessionId);
    expect(again.data.joinCode).toBe(code);

    const anon = new V1(srv.base);
    const roster = await anon.get(`/hoc/buoi/${code}`);
    expect(roster.data.students.map((s: { name: string }) => s.name)).toEqual(
      B.students.map((s) => s.name),
    );
    const who = B.students[2];
    // Không hỏi PIN: chọn tên là vào.
    const j = await anon.post('/hoc/vao', { code, student: who.id });
    expect(j.status).toBe(200);
    expect((await anon.post('/hoc/vao', { code, student: 'st_khong_co' })).status).toBe(404);
    const me = new V1(srv.base, { 'x-sc-student': j.data.token });
    expect((await me.get('/hoc/phien')).data).toMatchObject({ name: who.name, className: '3A' });
    // Mã vào buổi chỉ lưu băm; mã giả không dùng được.
    const fake = new V1(srv.base, { 'x-sc-student': `thu-b.${'0'.repeat(32)}` });
    expect((await fake.get('/hoc/phien')).status).toBe(401);

    expect((await gv.post(`/schools/thu-b/classes/${B.classId}/live/end`)).status).toBe(200);
    expect((await me.get('/hoc/phien')).status).toBe(410);
    expect((await anon.get(`/hoc/buoi/${code}`)).status).toBe(404);
  });
});
