// Mốc 12, bản 0.12.12: dữ liệu demo theo tình huống (`POST /dev/demo { step }`). Thước đo:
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
import { PASSWORD, V1, login } from './v1Kit';

const PORT = 8816;
const SID = 'demo-hoasen';
let srv: Server;
const dev = () => new V1(srv.base);
const run = (step: number) => dev().post('/dev/demo', { step });
const tables = async () => (await dev().get(`/dev/school-tables?school=${SID}`)).data;
const count = (t: any, name: string) => t[name]?.rows?.length ?? 0;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-demo-')));
});
afterAll(() => srv?.stop());

describe('dữ liệu demo theo tình huống', () => {
  it('liệt kê 5 bước', async () => {
    const r = await dev().get('/dev/demo');
    expect(r.status).toBe(200);
    expect(r.data.steps.map((s: any) => s.step)).toEqual([1, 2, 3, 4, 5]);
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
    expect((await run(2)).status).toBe(200);
    const qt = await login(srv, 'dieuhanh@demo.local');
    const schools = (await qt.get('/schools')).data;
    expect(schools.map((s: any) => s.id)).toEqual([SID]);
    const members = (await qt.get(`/schools/${SID}/members`)).data;
    expect(members.filter((m: any) => m.role === 'teacher')).toHaveLength(4);
    expect((await qt.get(`/schools/${SID}/classes`)).data).toEqual([]);
    expect((await login(srv, 'hocvu@demo.local')).get).toBeTruthy();
  });

  it('bước 3: 2 khối, 3 lớp, mỗi lớp 8 học sinh, chủ nhiệm đã gán', async () => {
    expect((await run(3)).status).toBe(200);
    const qt = await login(srv, 'dieuhanh@demo.local');
    const classes = (await qt.get(`/schools/${SID}/classes`)).data;
    expect(classes.map((k: any) => k.name).sort()).toEqual(['3A', '3B', '4A']);
    for (const k of classes) {
      expect(k.students).toBe(8);
      expect(k.homeroomId).toBeTruthy();
    }
    expect((await qt.get(`/schools/${SID}/grades`)).data).toHaveLength(2);
    // Chưa có buổi nào (lịch đến ở bước 4).
    expect(count(await tables(), 'sessions')).toBe(0);
  });

  it('bước 4: bài đã duyệt, giáo trình gán lớp, buổi theo lịch; giáo viên thấy lịch của mình', async () => {
    expect((await run(4)).status).toBe(200);
    const hv = await login(srv, 'hocvu@demo.local');
    const lib = (await hv.get('/lib/library')).data;
    const titles = JSON.stringify(lib);
    expect(titles).toContain('Starters 1: Hello!');
    expect(titles).toContain('Movers 6: Holidays');
    const queue = JSON.stringify((await hv.get('/lib/queue')).data);
    expect(queue).toContain('Phonics 1: Letter sounds');
    const t = await tables();
    expect(count(t, 'class_curricula')).toBe(3);
    expect(count(t, 'class_schedules')).toBe(6);
    expect(count(t, 'sessions')).toBeGreaterThan(30);
    expect(t.sessions.rows.every((r: any[]) => r.includes('planned'))).toBe(true);
    const gv = await login(srv, 'gv.lan@demo.local');
    expect((await gv.get('/me/week')).status).toBe(200);
  });

  it('bước 5: buổi đã dạy có điểm danh, điểm, kết quả; buổi sau chưa dạy', async () => {
    const r = await run(5);
    expect(r.status, r.text).toBe(200);
    expect(r.data.classes).toHaveLength(3);
    const t = await tables();
    const si = t.sessions.columns.indexOf('status');
    const status = t.sessions.rows.map((x: any[]) => x[si]);
    expect(status.filter((s: string) => s === 'done')).toHaveLength(12);
    expect(status).toContain('planned');
    expect(status).not.toContain('live');
    expect(count(t, 'attendance')).toBeGreaterThan(80);
    expect(count(t, 'session_results')).toBeGreaterThan(200);
    expect(count(t, 'session_points')).toBeGreaterThan(70);
  });

  it('học sinh vào buổi bằng PIN cố định', async () => {
    const gv = await login(srv, 'gv.lan@demo.local');
    const qt = await login(srv, 'dieuhanh@demo.local');
    const k = (await qt.get(`/schools/${SID}/classes`)).data.find((x: any) => x.name === '3A');
    const planned = (await gv.get(`/schools/${SID}/classes/${k.id}/sessions`)).data;
    const next = (Array.isArray(planned) ? planned : planned.sessions).find(
      (s: any) => s.status === 'planned',
    );
    expect(
      (await gv.post(`/schools/${SID}/classes/${k.id}/sessions/${next.id}/start`)).status,
    ).toBe(200);
    const live = (await gv.get(`/schools/${SID}/classes/${k.id}/live`)).data;
    const code = live.joinCode ?? live.session?.joinCode ?? next.joinCode;
    expect(code).toBeTruthy();
  });

  it('nạp lại bước 3 xóa phần của bước cao; không đụng dữ liệu seed:server', async () => {
    const seed = await dev().post('/dev/seed', {});
    expect(seed.status).toBe(200);
    expect((await run(3)).status).toBe(200);
    const t = await tables();
    expect(count(t, 'sessions')).toBe(0);
    expect(count(t, 'attendance')).toBe(0);
    expect(count(t, 'class_curricula')).toBe(0);
    const hv = await login(srv, 'hocvu@demo.local');
    expect(JSON.stringify((await hv.get('/lib/library')).data)).not.toContain('Starters 1');
    // Tài khoản và trường của dữ liệu thử vẫn còn.
    const gvA = await login(srv, seed.data.schools[0].users.teacher);
    expect((await gvA.get('/schools')).data.map((s: any) => s.id)).toContain('thu-a');
  });
});
