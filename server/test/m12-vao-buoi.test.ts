// Mốc 12 đợt 6: học sinh vào buổi bằng mã buổi (K13, KIEN-TRUC 12.3; SPEC §15 bản 3.0). Thước đo của đợt:
// - mã buổi chỉ có khi buổi `live`; buổi `planned` / `done` không vào được; mã hết khi kết thúc;
// - học sinh không có tên trong buổi, học sinh trường khác không vào được;
// - vào xong có dòng điểm danh `present`, hình thức theo buổi (buổi kết hợp: theo máy);
// - giáo viên bắt đầu / kết thúc buổi một chạm; lesson ghi cố định khi bắt đầu; người dạy thay bắt đầu được
//   buổi mình được phân.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { localDate, localWeekday } from '../../src/core/schedule';
import { startServer, type Server } from './serverKit';
import { login, seed, V1, type Seed, type SeedSchool } from './v1Kit';

const PORT = 8813;
const DAY = 86_400_000;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-vao-')));
  data = await seed(srv);
  [A, B] = data.schools;
});
afterAll(() => srv?.stop());

const S = () => `/schools/${A.id}`;
const dev = () => new V1(srv.base);

/** Lớp mới của trường A (chủ nhiệm giáo viên A) có 2 học sinh của 3A và lịch hằng ngày từ hôm nay. */
async function scheduled(name: string, mode: 'onsite' | 'remote' | 'hybrid' = 'onsite') {
  const qt = await login(srv, A.users.ops);
  const k = (
    await qt.post(`${S()}/classes`, {
      name,
      homeroomId: A.userIds.teacher,
      studentIds: [A.students[0].id, A.students[1].id],
    })
  ).data;
  const today = localDate(Date.now());
  const schedules = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
    weekday,
    start: '00:05',
    minutes: 60,
    branchIds: [],
    mode,
    fromDate: today,
    toDate: localDate(Date.now() + 6 * DAY),
  }));
  expect((await qt.call('PUT', `${S()}/classes/${k.id}/schedules`, { schedules })).data.added).toBe(
    7,
  );
  const list = (await qt.get(`${S()}/classes/${k.id}/sessions`)).data as any[];
  expect(localWeekday(list[0].scheduledAt)).toBe(localWeekday(Date.now()));
  return { qt, k, list, base: `${S()}/classes/${k.id}/sessions` };
}

describe('mã buổi', () => {
  it('buổi planned không có mã; bắt đầu một chạm → mã 6 số; kết thúc một chạm → mã hết', async () => {
    const { list, base } = await scheduled('Vào buổi 1');
    const gv = await login(srv, A.users.teacher);
    expect(list[0].joinCode).toBeNull();
    // Bản 3.2 D8: buổi trình chiếu (mặc định) bắt đầu không có mã.
    const pr = await gv.post(`${base}/${list[0].id}/start`);
    expect(pr.status, pr.text).toBe(200);
    expect(pr.data.joinCode).toBeNull();
    await gv.post(`${base}/${list[0].id}/end`);
    // Buổi ngày mai chế độ Live Course: bắt đầu một chạm thì có mã.
    expect(
      (await gv.call('PATCH', `${base}/${list[1].id}`, { liveMode: 'live_course' })).status,
    ).toBe(200);
    const st = await gv.post(`${base}/${list[1].id}/start`);
    expect(st.status, st.text).toBe(200);
    const code = st.data.joinCode as string;
    expect(code).toMatch(/^[1-9]\d{5}$/);
    expect(st.data.session.status).toBe('live');
    const roster = await dev().get(`/hoc/buoi/${code}`);
    expect(roster.status).toBe(200);
    expect(roster.data.students.map((x: any) => x.id)).toEqual([
      A.students[0].id,
      A.students[1].id,
    ]);
    expect(roster.data.schoolId).toBe(A.id);
    // 0.12.47 (màn 16A): em đã vào có cờ `joined` (làm mờ, ghi "đã vào"), em chưa vào thì không.
    expect(roster.data.students.every((x: any) => x.joined === false)).toBe(true);
    expect((await dev().post('/hoc/vao', { code, student: A.students[0].id })).status).toBe(200);
    const again = (await dev().get(`/hoc/buoi/${code}`)).data.students as any[];
    expect(again.find((x) => x.id === A.students[0].id).joined).toBe(true);
    expect(again.find((x) => x.id === A.students[1].id).joined).toBe(false);
    // Kết thúc: mã hết, buổi done không vào được nữa.
    expect((await gv.post(`${base}/${list[1].id}/end`)).status).toBe(200);
    expect((await dev().get(`/hoc/buoi/${code}`)).status).toBe(404);
    expect(
      (await dev().post('/hoc/vao', { code, student: A.students[0].id, pin: A.students[0].pin }))
        .status,
    ).toBe(404);
    expect((await gv.post(`${base}/${list[1].id}/end`)).status).toBe(409);
    expect((await gv.post(`${base}/${list[1].id}/start`)).status).toBe(409);
    const after = ((await gv.get(`${base}`)).data as any[]).find((x) => x.id === list[1].id);
    expect(after.status).toBe('done');
    expect(after.joinCode).toBeNull();
  });

  it('bắt đầu buổi mới khi buổi trước còn đang dạy: buổi cũ tự kết thúc, mã cũ hết', async () => {
    const { list, base } = await scheduled('Vào buổi thay');
    const gv = await login(srv, A.users.teacher);
    expect(
      (await gv.call('PATCH', `${base}/${list[0].id}`, { liveMode: 'live_course' })).status,
    ).toBe(200);
    const first = await gv.post(`${base}/${list[0].id}/start`);
    expect(first.status, first.text).toBe(200);
    const code = first.data.joinCode as string;
    // Buổi sau bắt đầu được dù buổi trước chưa kết thúc.
    const second = await gv.post(`${base}/${list[2].id}/start`);
    expect(second.status, second.text).toBe(200);
    const all = (await gv.get(base)).data as any[];
    expect(all.find((x) => x.id === list[0].id).status).toBe('done');
    expect(all.find((x) => x.id === list[2].id).status).toBe('live');
    expect(all.filter((x) => x.status === 'live')).toHaveLength(1);
    expect((await dev().get(`/hoc/buoi/${code}`)).status).toBe(404);
  });

  it('học sinh không có tên trong buổi, học sinh trường khác không vào được; vào xong có điểm danh', async () => {
    const { list, base } = await scheduled('Vào buổi 2', 'hybrid');
    const gv = await login(srv, A.users.teacher);
    await gv.call('PATCH', `${base}/${list[0].id}`, { liveMode: 'live_course' });
    const code = (await gv.post(`${base}/${list[0].id}/start`)).data.joinCode as string;
    const anon = dev();
    // Em của 3A không học lớp này.
    const out = await anon.post('/hoc/vao', {
      code,
      student: A.students[3].id,
      pin: A.students[3].pin,
    });
    expect(out.status).toBe(404);
    // Học sinh trường B (đúng PIN của em) không vào được buổi của trường A.
    const cross = await anon.post('/hoc/vao', {
      code,
      student: B.students[0].id,
      pin: B.students[0].pin,
    });
    expect(cross.status).toBe(404);
    // Vào được: điểm danh `present`; buổi kết hợp lấy hình thức theo máy.
    const j1 = await anon.post('/hoc/vao', {
      code,
      student: A.students[0].id,
      pin: A.students[0].pin,
      mode: 'remote',
    });
    expect(j1.status, j1.text).toBe(200);
    const j2 = await anon.post('/hoc/vao', {
      code,
      student: A.students[1].id,
      pin: A.students[1].pin,
    });
    expect(j2.status).toBe(200);
    // Vào lại (đổi máy) không ghi hai dòng.
    await anon.post('/hoc/vao', { code, student: A.students[0].id, pin: A.students[0].pin });
    const att = (await dev().get(`/dev/attendance?school=${A.id}&session=${list[0].id}`))
      .data as any[];
    expect(att.map((r) => [r.student_id, r.state, r.mode])).toEqual([
      [A.students[0].id, 'present', 'remote'],
      [A.students[1].id, 'present', 'onsite'],
    ]);
    await gv.post(`${base}/${list[0].id}/end`);
  });

  it('mở buổi một chạm ở "Lớp học" bắt đầu buổi theo kế hoạch hôm nay; lesson ghi cố định', async () => {
    const { list, base } = await scheduled('Vào buổi 3');
    const gv = await login(srv, A.users.teacher);
    const open = await gv.post(`${S()}/classes/${list[0].classId}/live`);
    expect(open.status, open.text).toBe(200);
    expect(open.data.live.sessionId).toBe(list[0].id);
    const now = ((await gv.get(base)).data as any[]).find((x) => x.id === list[0].id);
    expect(now.status).toBe('live');
    expect(now.lesson.kind).toBe('auto'); // 0.13.9: không tự gán bài, chủ nhiệm chọn bài mới có `lesson`
    expect((await gv.post(`${S()}/classes/${list[0].classId}/live/end`)).status).toBe(200);
  });

  it('người dạy thay bắt đầu được buổi mình được phân, không bắt đầu buổi khác', async () => {
    const { qt, list, base } = await scheduled('Vào buổi 4');
    expect(
      (await qt.call('PUT', `${base}/${list[2].id}/substitute`, { userId: A.userIds.teacher2 }))
        .status,
    ).toBe(200);
    const sub = await login(srv, A.users.teacher2);
    expect((await sub.post(`${base}/${list[3].id}/start`)).status).toBe(403);
    const st = await sub.post(`${base}/${list[2].id}/start`);
    expect(st.status, st.text).toBe(200);
    expect(st.data.session.teacherId).toBe(A.userIds.teacher2);
    expect((await sub.post(`${base}/${list[2].id}/end`)).status).toBe(200);
    // Vận hành không dạy buổi (bảng 12.4).
    expect((await qt.post(`${base}/${list[4].id}/start`)).status).toBe(403);
  });
});
