// Mốc 12, bản 0.12.13; dựng lại theo bản 3.2 ở đợt 9 (0.12.30): dữ liệu demo theo tình huống
// (`POST /dev/demo { step }`). Thước đo:
// - bước 1 chỉ có Admin; bước 2 có trường, Học vụ, Vận hành (`vanhanh@`), Quản lý hai vai cũng là giáo viên,
//   4 giáo viên, 1 giáo viên chờ nhận lời mời; bước 3 có lớp, học sinh không PIN, học hai lớp, chuyển lớp hẹn
//   ngày, chuyển lớp chờ duyệt, bảo lưu, ngừng học;
// - bước 4: giáo trình Unit › Lesson có mã, định mức, một tài nguyên ở hai lesson; thư viện Chung, Hệ thống,
//   Tài nguyên mới; lịch theo giai đoạn;
// - bước 5: buổi đã dạy, điểm danh ba trạng thái, lesson dạy dở, Live Course / Live Quiz, nhiều sản phẩm một
//   em, mục thêm nhanh, báo cáo nháp / đã chốt;
// - nạp lại cho cùng kết quả; nạp bước thấp hơn xóa phần của bước cao; dữ liệu `seed:server` không bị đụng.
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

  it('bước 2: có trường, Học vụ, Vận hành, Quản lý hai vai, giáo viên, lời mời chờ; chưa có lớp', async () => {
    const r = await run(2);
    expect(r.status, r.text).toBe(200);
    expect(r.data.counts.classes).toBe(0);
    const qt = await login(srv, 'vanhanh@demo.local');
    const schools = (await qt.get('/schools')).data;
    expect(schools.map((s: any) => s.id)).toEqual([SID]);
    const members = (await qt.get(`/schools/${SID}/members`)).data;
    // 4 giáo viên + Quản lý "cũng là giáo viên".
    expect(members.filter((m: any) => m.roles.includes('teacher'))).toHaveLength(5);
    const boss = members.find((m: any) => m.email === 'quanly@demo.local');
    expect(boss.roles).toEqual(expect.arrayContaining(['ops', 'teacher']));
    const inv = (await qt.get(`/schools/${SID}/invites`)).data;
    expect(JSON.stringify(inv)).toContain('gv.tu@demo.local');
    expect(r.data.invited.map((u: any) => u.email)).toEqual(['gv.tu@demo.local']);
    expect((await qt.get(`/schools/${SID}/classes`)).data).toEqual([]);
    await login(srv, 'hocvu@demo.local');
  });

  it('bước 3: 2 khối, 3 lớp + CLB Nói; tình huống xếp lớp 3.2', async () => {
    const r = await run(3);
    expect(r.status, r.text).toBe(200);
    const qt = await login(srv, 'vanhanh@demo.local');
    const classes = (await qt.get(`/schools/${SID}/classes`)).data;
    expect(classes.map((k: any) => k.name).sort()).toEqual(['3A', '3B', '4A', 'CLB Nói']);
    for (const k of classes) expect(k.homeroomId).toBeTruthy();
    const c = r.data.counts;
    expect(c.students).toBe(24);
    expect(c.studentsStopped).toBe(1);
    expect(c.paused).toBe(1);
    expect(c.twoClasses).toBeGreaterThanOrEqual(2);
    expect(c.transfersPending).toBe(1);
    expect(c.transfersApproved).toBe(1);
    // Không PIN, không có đường xóa học sinh.
    expect(JSON.stringify(r.data.classes)).not.toContain('pin');
    const st = (await qt.get(`/schools/${SID}/students`)).data as any[];
    expect(st.find((x) => x.name === 'Lâm Việt Hùng').status).toBe('stopped');
    // 0.13.15: xóa học sinh vào Thùng rác, khôi phục lại để các ca sau giữ nguyên số liệu.
    expect((await qt.call('DELETE', `/schools/${SID}/students/${st[0].id}`)).status).toBe(200);
    const tr = (await qt.get(`/schools/${SID}/trash`)).data as any[];
    expect((await qt.post(`/schools/${SID}/trash/${tr[0].id}/restore`)).status).toBe(200);
    expect((await qt.get(`/schools/${SID}/grades`)).data).toHaveLength(2);
    // Chưa có buổi nào (lịch đến ở bước 4).
    expect(r.data.counts.sessionsPlanned).toBe(0);
  });

  it('0.13.16: hồ sơ học sinh, username giáo viên, Thùng rác và nhật ký có dữ liệu', async () => {
    expect((await run(3)).status).toBe(200);
    const admin = await login(srv, 'admin@demo.local');
    const sts = (await admin.get(`/schools/${SID}/students`)).data as any[];
    expect(sts.length).toBe(24);
    expect(sts.filter((x) => x.birth).length).toBeGreaterThanOrEqual(18);
    expect(sts.filter((x) => x.parent && x.phone).length).toBeGreaterThanOrEqual(18);
    expect(sts.some((x) => !x.parent)).toBe(true);
    const lan = await new V1(srv.base).post('/auth/login', { email: 'co.lan', password: PASSWORD });
    expect(lan.status, lan.text).toBe(200);
    const trash = (await admin.get('/sys/trash')).data as any[];
    expect(trash.map((t) => t.kind).sort()).toEqual(['class', 'student', 'teacher']);
    const log = (await admin.get('/sys/log')).data as any[];
    expect(log.some((l) => l.action === 'admin.act')).toBe(true);
    expect(log.some((l) => l.action === 'user.profile')).toBe(true);
  });

  it('bước 4: bài đã duyệt, giáo trình gán lớp, buổi theo lịch; giáo viên thấy lịch của mình', async () => {
    const r = await run(4);
    expect(r.status, r.text).toBe(200);
    const hv = await login(srv, 'hocvu@demo.local');
    const titles = JSON.stringify((await hv.get('/lib/library')).data);
    expect(titles).toContain('Starters 1: Hello!');
    expect(titles).toContain('Movers 6: Holidays');
    // Mục để riêng không hiện ở thư viện.
    expect(titles).not.toContain('Phonics 1');
    // Kiểm duyệt: mục thầy Minh tạo sau lượt chấp nhận còn ở Tài nguyên mới.
    const queue = (await hv.get('/lib/queue')).data;
    expect(queue.submitted).toEqual([]);
    expect(queue.fresh.map((x: any) => x.title)).toContain('Trò chơi từ vựng của thầy Minh');
    // Thư viện Chung chỉ mục công khai; mục "Theo giáo trình" nằm ở Hệ thống.
    const lib = (await hv.get('/lib/library')).data as any[];
    expect(new Set(lib.map((x) => x.visibility))).toEqual(new Set(['public']));
    const shelf = (await hv.get('/lib/library?scope=system')).data as any[];
    expect(shelf.map((x) => x.visibility)).toContain('curriculum');
    const minh = await login(srv, 'gv.minh@demo.local');
    const mine = JSON.stringify((await minh.get('/lib/mine')).data);
    expect(mine).toContain('Trò chơi từ vựng của thầy Minh');
    expect(mine).toContain('"tags":["phonics"]');
    // Set cha con: mục cha của cô Hoa có hai mục con.
    const parent = lib.find((x) => x.title.startsWith('Movers 1'));
    expect([parent.children, parent.allChildren]).toEqual([2, 2]);
    expect(new Set(lib.map((x) => x.kind))).toEqual(
      new Set(['course', 'audio', 'image', 'pdf', 'storyline', 'link']),
    );
    // Giáo trình Unit › Lesson: mã, định mức, một tài nguyên ở hai lesson.
    const cur = ((await hv.get('/curricula')).data as any[]).find((x) =>
      x.name.includes('Starters'),
    );
    expect(cur.units.map((u: any) => u.quota)).toEqual([4, 5, 6, 8]);
    expect(cur.units[0].code).toBe('ST-1');
    const [first, second] = cur.units[0].lessons;
    expect(first.code).toBe('ST-1-1');
    expect(first.items).toHaveLength(3);
    expect(second.items[1]).toBe(first.items[1]);
    expect(r.data.counts.branches).toBe(3);
    expect(r.data.counts.schedules).toBe(10);
    expect(r.data.counts.phases).toBe(5);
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
    expect(c.attendance).toBeGreaterThan(c.sessionsDone * 6);
    expect(c.attLate).toBeGreaterThan(0);
    expect(c.attAbsent).toBeGreaterThan(0);
    expect([c.liveCourse, c.liveQuiz]).toEqual([1, 1]);
    expect(c.lessonsOpen).toBe(0); // 0.13.9: không còn tự gán bài nên không có bài dạy dở
    expect(c.works).toBe(5);
    expect(c.items).toBeGreaterThanOrEqual(2);
    expect(c.summariesOpen).toBe(1);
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
    const qt = await login(srv, 'vanhanh@demo.local');
    const k = (await qt.get(`/schools/${SID}/classes`)).data.find((x: any) => x.name === '3A');
    expect(await openLive(gv, SID, k.id)).toMatch(/^\d{6}$/);
  });

  it('nạp lại bước 5 hai lần cho cùng số liệu', async () => {
    const a = (await run(5)).data.counts;
    const b = (await run(5)).data.counts;
    expect(b).toEqual(a);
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

  it('bước 6 (diễn tập): trường có người, chưa có lớp; 8 bài đã chia sẻ', async () => {
    const r = await run(6);
    expect(r.status, r.text).toBe(200);
    expect(r.data.counts.classes).toBe(0);
    const hv = await login(srv, 'hocvu@demo.local');
    const lib = (await hv.get('/lib/library')).data as any[];
    expect(lib.filter((x) => x.visibility === 'public')).toHaveLength(8);
  });
});
