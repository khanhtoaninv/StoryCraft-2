// Mốc 13a 0.13.9: Chốt buổi là dấu Xong duy nhất và là khóa. Thước đo:
// - nhập sổ (điểm danh, báo cáo) tự do ở buổi chưa dạy; không cần "ghi sổ bù";
// - Chốt buổi cần điểm danh đủ mọi học sinh và báo cáo không trống (409 `incomplete`);
// - chốt xong: `closedAt`, buổi sang `done`; mọi ghi vào buổi bị khóa (409 `locked`) tới khi "Mở buổi";
// - buổi live: chốt thì kết thúc, mã hết hiệu lực; buổi chưa chốt không có `closedAt`;
// - bỏ tự gán bài: buổi chỉ có bài khi chủ nhiệm chọn.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { localDate } from '../../src/core/schedule';
import { startServer, type Server } from './serverKit';
import { login, seed, type Seed, type SeedSchool } from './v1Kit';

const PORT = 8870;
const DAY = 86_400_000;
let srv: Server;
let data: Seed;
let A: SeedSchool;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m13a-chot-')));
  data = await seed(srv);
  A = data.schools[0];
});
afterAll(() => srv?.stop());

const S = () => `/schools/${A.id}`;

/** Lớp có 2 học sinh và lịch hằng ngày từ hôm nay (buổi đầu hôm nay lúc 00:05). */
async function klass(name: string) {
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
    mode: 'onsite',
    fromDate: today,
    toDate: localDate(Date.now() + 6 * DAY),
  }));
  await qt.call('PUT', `${S()}/classes/${k.id}/schedules`, { schedules });
  const list = (await qt.get(`${S()}/classes/${k.id}/sessions`)).data as any[];
  return { qt, k, list, base: `${S()}/classes/${k.id}/sessions` };
}
const mark = (id: string) => ({ studentId: id, state: 'present' });

describe('Chốt buổi và Mở buổi', () => {
  it('nhập sổ tự do ở buổi chưa dạy; chốt cần điểm danh đủ và báo cáo; chốt là khóa; Mở buổi sửa lại được', async () => {
    const { list, base } = await klass('Chốt 1');
    const gv = await login(srv, A.users.teacher);
    const id = list[0].id;
    expect(list[0].closedAt).toBeNull();
    // Chưa dạy vẫn ghi sổ được (không cần ghi bù).
    const [s1, s2] = A.students;
    expect(
      (await gv.call('PUT', `${base}/${id}/records`, { attendance: [mark(s1.id)] })).status,
    ).toBe(200);
    // Thiếu một học sinh và chưa có báo cáo: chưa chốt được.
    const no = await gv.call('PUT', `${base}/${id}/summary`, { close: true });
    expect(no.status).toBe(409);
    expect(no.data.error).toBe('incomplete');
    // Đủ điểm danh nhưng báo cáo trống: vẫn chưa.
    await gv.call('PUT', `${base}/${id}/records`, { attendance: [mark(s2.id)] });
    expect((await gv.call('PUT', `${base}/${id}/summary`, { close: true })).status).toBe(409);
    // Đủ cả hai: chốt được (kèm nhận xét trong cùng yêu cầu).
    const ok = await gv.call('PUT', `${base}/${id}/summary`, { text: 'Lớp học tốt.', close: true });
    expect(ok.status, ok.text).toBe(200);
    let one = ((await gv.get(base)).data as any[]).find((s) => s.id === id);
    expect(one.closedAt).toBeGreaterThan(0);
    expect(one.status).toBe('done');
    // Khóa: ghi sổ, báo cáo, chọn bài đều bị từ chối.
    for (const r of [
      await gv.call('PUT', `${base}/${id}/records`, {
        attendance: [{ ...mark(s1.id), state: 'absent' }],
      }),
      await gv.call('PUT', `${base}/${id}/summary`, { text: 'Sửa' }),
      await gv.call('PATCH', `${base}/${id}`, { lesson: 'review' }),
    ]) {
      expect(r.status, r.text).toBe(409);
      expect(r.data.error).toBe('locked');
    }
    // Mở buổi: dấu Xong mất, sửa được lại, chốt lại được.
    expect((await gv.call('PUT', `${base}/${id}/summary`, { close: false })).status).toBe(200);
    one = ((await gv.get(base)).data as any[]).find((s) => s.id === id);
    expect(one.closedAt).toBeNull();
    expect(
      (
        await gv.call('PUT', `${base}/${id}/records`, {
          attendance: [{ ...mark(s1.id), state: 'late' }],
        })
      ).status,
    ).toBe(200);
    expect((await gv.call('PUT', `${base}/${id}/summary`, { close: true })).status).toBe(200);
  });

  it('buổi live: chốt thì kết thúc, mã hết hiệu lực; kết thúc Live không tự chốt', async () => {
    const { list, base } = await klass('Chốt 2');
    const gv = await login(srv, A.users.teacher);
    const id = list[0].id;
    await gv.call('PATCH', `${base}/${id}`, { liveMode: 'live_course' });
    const start = await gv.post(`${base}/${id}/start`);
    expect(start.status, start.text).toBe(200);
    expect(start.data.joinCode).toMatch(/^\d{6}$/);
    // Kết thúc Live: buổi `done` nhưng chưa chốt (chưa Xong).
    await gv.post(`${base}/${id}/end`);
    let one = ((await gv.get(base)).data as any[]).find((s) => s.id === id);
    expect(one.status).toBe('done');
    expect(one.closedAt).toBeNull();
    // Chốt buổi live thứ hai: mã hết hiệu lực.
    const second = list[1].id;
    await gv.call('PATCH', `${base}/${second}`, { liveMode: 'live_course' });
    expect((await gv.post(`${base}/${second}/start`)).status).toBe(200);
    await gv.call('PUT', `${base}/${second}/records`, {
      attendance: A.students.slice(0, 2).map((s) => mark(s.id)),
    });
    expect(
      (await gv.call('PUT', `${base}/${second}/summary`, { text: 'Xong', close: true })).status,
    ).toBe(200);
    one = ((await gv.get(base)).data as any[]).find((s) => s.id === second);
    expect(one.status).toBe('done');
    expect(one.closedAt).toBeGreaterThan(0);
    expect(one.joinCode).toBeNull();
    // Buổi đã chốt không bắt đầu Live được.
    expect((await gv.post(`${base}/${second}/start`)).status).toBe(409);
  });

  it('Vận hành không chốt được buổi (chỉ xem)', async () => {
    const { qt, list, base } = await klass('Chốt 3');
    const r = await qt.call('PUT', `${base}/${list[0].id}/summary`, { text: 'x', close: true });
    expect(r.status).toBe(403);
  });
});
