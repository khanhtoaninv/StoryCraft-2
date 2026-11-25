// Mốc 12, bản 0.12.13: dữ liệu demo theo tình huống (`POST /dev/demo { step }`). Thước đo:
// - bước 1 chỉ có Admin; bước 2 có trường và người, chưa có lớp; bước 3 có lớp và học sinh;
// - bước 4 có bài đã duyệt trong thư viện, giáo trình gán lớp, buổi theo lịch; bước 5 có buổi đã dạy,
//   điểm danh và kết quả;
// - nạp lại bước thấp hơn xóa sạch phần của bước cao; dữ liệu `seed:server` không bị đụng tới;
// - mật khẩu chung `matkhau123`, học sinh vào buổi bằng PIN cố định.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { PASSWORD, V1, login, openLive } from './v1Kit';

const PORT = 8816;
const SID = 'demo-hoasen';
let srv: Server;
const dev = () => new V1(srv.base);
const run = (step: number) => dev().post('/dev/demo', { step });

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-demo-')));
});
afterAll(() => srv?.stop());

describe('dữ liệu demo theo tình huống', () => {
  it('liệt kê 6 bước (bước 6: diễn tập)', async () => {
    const r = await dev().get('/dev/demo');
    expect(r.status).toBe(200);
    expect(r.data.steps.map((s: any) => s.step)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(r.data.accounts.map((a: any) => a.email)).toContain('gv.lan@demo.local');
    expect(r.data.password).toBe('matkhau123');
    expect((await run(0)).status).toBe(500);
  });

  it('bước 1: chỉ có Admin, chưa có trường', async () => {
    const r = await run(1);
    expect(r.status, r.text).toBe(200);
    expect(r.data.accounts).toHaveLength(1);
    const admin = await login(srv, 'admin@demo.local');
    expect((await admin.get('/schools')).data).toEqual([]);
    expect(
      (
        await new V1(srv.base).post('/auth/login', {
          email: 'gv.lan@demo.local',
          password: PASSWORD,
        })
      ).status,
    ).toBe(401);
  });

  it('bước 2: có trường, Học vụ, Điều hành, giáo viên; chưa có lớp', async () => {
    const r = await run(2);
    expect(r.status, r.text).toBe(200);
    expect(r.data.counts.classes).toBe(0);
    const qt = await login(srv, 'dieuhanh@demo.local');
    const schools = (await qt.get('/schools')).data;
    expect(schools.map((s: any) => s.id)).toEqual([SID]);
    const members = (await qt.get(`/schools/${SID}/members`)).data;
    expect(members.filter((m: any) => m.roles.includes('teacher'))).toHaveLength(4);
    expect((await qt.get(`/schools/${SID}/classes`)).data).toEqual([]);
    await login(srv, 'hocvu@demo.local');
  });

  it('bước 3: 2 khối, 3 lớp, mỗi lớp 8 học sinh, chủ nhiệm đã gán', async () => {
    const r = await run(3);
    expect(r.status, r.text).toBe(200);
    const qt = await login(srv, 'dieuhanh@demo.local');
    const classes = (await qt.get(`/schools/${SID}/classes`)).data;
    expect(classes.map((k: any) => k.name).sort()).toEqual(['3A', '3B', '4A']);
    for (const k of classes) {
      expect(k.students).toBe(8);
      expect(k.homeroomId).toBeTruthy();
    }
    expect((await qt.get(`/schools/${SID}/grades`)).data).toHaveLength(2);
    // Chưa có buổi nào (lịch đến ở bước 4).
    expect(r.data.counts.sessionsPlanned).toBe(0);
  });

  it('bước 4: bài đã duyệt, giáo trình gán lớp, buổi theo lịch; giáo viên thấy lịch của mình', async () => {
    const r = await run(4);
    expect(r.status, r.text).toBe(200);
    const hv = await login(srv, 'hocvu@demo.local');
    const titles = JSON.stringify((await hv.get('/lib/library')).data);
    expect(titles).toContain('Starters 1: Hello!');
    expect(titles).toContain('Movers 6: Holidays');
    const queue = JSON.stringify((await hv.get('/lib/queue')).data);
    expect(queue).toContain('Phonics 1: Letter sounds');
    expect(r.data.counts.branches).toBe(3);
    expect(r.data.counts.schedules).toBe(6);
    expect(r.data.counts.sessionsPlanned).toBeGreaterThan(30);
    expect(r.data.counts.sessionsDone).toBe(0);
    const gv = await login(srv, 'gv.lan@demo.local');
    expect((await gv.get('/me/week')).status).toBe(200);
  });

  it('bước 5: buổi đã dạy có điểm danh, điểm, kết quả; buổi sau chưa dạy', async () => {
    const r = await run(5);
    expect(r.status, r.text).toBe(200);
    expect(r.data.classes).toHaveLength(3);
    const c = r.data.counts;
    // S0: mọi buổi đã qua (3 tuần) đã dạy, trừ buổi gần nhất của 3A (để thử ghi sổ bù).
    expect(c.sessionsDone).toBeGreaterThanOrEqual(15);
    expect(c.sessionsPlanned).toBeGreaterThan(20);
    expect(c.sessionsLive).toBe(0);
    expect(c.attendance).toBe(c.sessionsDone * 8);
    expect(c.results).toBeGreaterThan(200);
    expect(c.points).toBeGreaterThan(70);
  });

  it('bước 5: lớp 3A có một buổi đã qua chưa ghi sổ; ghi bù được', async () => {
    const gv = await login(srv, 'gv.lan@demo.local');
    const week = (await gv.get('/me/week')).data;
    // Buổi qua giờ nằm ở `pending` (ngày trước) hoặc `sessions` (nếu chính là hôm nay).
    const old = [...week.pending, ...week.sessions].find(
      (s: any) => s.className === '3A' && s.status === 'planned',
    );
    expect(old).toBeTruthy();
    const r = await gv.post(`/schools/${SID}/classes/${old.classId}/sessions/${old.id}/late`, {});
    expect(r.status, r.text).toBe(200);
    const j = (await gv.get(`/schools/${SID}/classes/${old.classId}/journey`)).data;
    const s = j.sessions.find((x: any) => x.id === old.id);
    expect([s.status, s.late]).toEqual(['done', true]);
  });

  it('giáo viên mở buổi kế tiếp, nhận mã vào buổi', async () => {
    const gv = await login(srv, 'gv.lan@demo.local');
    const qt = await login(srv, 'dieuhanh@demo.local');
    const k = (await qt.get(`/schools/${SID}/classes`)).data.find((x: any) => x.name === '3A');
    expect(await openLive(gv, SID, k.id)).toMatch(/^\d{6}$/);
  });

  it('nạp lại bước 3 xóa phần của bước cao; không đụng dữ liệu seed:server', async () => {
    const seed = await dev().post('/dev/seed', {});
    expect(seed.status).toBe(200);
    expect((await run(3)).status).toBe(200);
    const again = await run(3);
    const c = again.data.counts;
    expect([c.sessionsPlanned, c.sessionsDone, c.attendance, c.branches]).toEqual([0, 0, 0, 0]);
    const hv = await login(srv, 'hocvu@demo.local');
    expect(JSON.stringify((await hv.get('/lib/library')).data)).not.toContain('Starters 1');
    // Tài khoản và trường của dữ liệu thử vẫn còn.
    const gvA = await login(srv, seed.data.schools[0].users.teacher);
    expect((await gvA.get('/schools')).data.map((s: any) => s.id)).toContain('thu-a');
  });

  it('bước 6 (diễn tập): trường có người, chưa có lớp; 8 bài chờ duyệt', async () => {
    const r = await run(6);
    expect(r.status, r.text).toBe(200);
    expect(r.data.counts.classes).toBe(0);
    const hv = await login(srv, 'hocvu@demo.local');
    expect((await hv.get('/lib/queue')).data).toHaveLength(8);
  });
});
