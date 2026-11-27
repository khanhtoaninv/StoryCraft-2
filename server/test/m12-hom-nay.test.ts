// Mốc 12 đợt 7: màn Hôm nay và lịch tuần (SPEC §15 bản 3.0). Thước đo của đợt (phía máy chủ):
// - giáo viên dạy 2 trường thấy đủ buổi của cả hai trong một lần gọi, kể cả buổi dạy thay;
// - buổi dạy thay hết hạn không hiện; buổi của lớp không phải của mình không hiện;
// - bài bị trả lại hiện ở "Của tôi"; việc tồn: buổi đã qua chưa chốt; lịch tuần của trường cho Vận hành.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { localDate, localWeekday } from '../../src/core/schedule';
import type { Course } from '../../src/core/types';
import { startServer, type Server } from './serverKit';
import { login, PASSWORD, seed, V1, type Seed, type SeedSchool } from './v1Kit';

const PORT = 8814;
const DAY = 86_400_000;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;
const SAMPLE: Course = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-homnay-')));
  data = await seed(srv);
  [A, B] = data.schools;
});
afterAll(() => srv?.stop());

/** Lịch hôm nay (một buổi lúc `start`) cho lớp `classId` của trường `s`. */
async function todayAt(s: SeedSchool, classId: string, start: string) {
  const qt = await login(srv, s.users.ops);
  const today = localDate(Date.now());
  const r = await qt.call('PUT', `/schools/${s.id}/classes/${classId}/schedules`, {
    schedules: [
      {
        weekday: localWeekday(Date.now()),
        start,
        minutes: 60,
        branchIds: [],
        mode: 'onsite',
        fromDate: today,
        toDate: today,
      },
    ],
  });
  expect(r.status, r.text).toBe(200);
  const list = (await qt.get(`/schools/${s.id}/classes/${classId}/sessions`)).data as any[];
  return { qt, ses: list.find((x) => localDate(x.scheduledAt) === today) };
}

describe('Hôm nay của giáo viên dạy 2 trường', () => {
  it('thấy buổi lớp chủ nhiệm trường A và buổi dạy thay trường B trong một lần gọi; hết hạn thì mất', async () => {
    // Giáo viên A nhận lời mời làm giáo viên trường B (một tài khoản, hai trường).
    const qtB = await login(srv, B.users.ops);
    const inv = await qtB.post(`/schools/${B.id}/invites`, {
      name: 'Giáo viên A',
      email: A.users.teacher,
      role: 'teacher',
    });
    expect(inv.status, inv.text).toBe(200);
    const acc = await new V1(srv.base).post(`/invites/${inv.data.invites[0].token}/accept`, {
      password: PASSWORD,
    });
    expect(acc.status, acc.text).toBe(200);
    const gvA = await login(srv, A.users.teacher);
    const me = (await gvA.get('/me')).data;
    expect(me.schools.map((s: any) => s.id).sort()).toEqual([A.id, B.id]);

    const a = await todayAt(A, A.classId, '07:00');
    const b = await todayAt(B, B.classId, '09:30');
    // Chưa phân dạy thay: chỉ thấy buổi trường A.
    let week = (await gvA.get('/me/week?days=1')).data;
    expect(week.sessions.map((s: any) => s.id)).toEqual([a.ses.id]);
    expect(
      (
        await b.qt.call(
          'PUT',
          `/schools/${B.id}/classes/${B.classId}/sessions/${b.ses.id}/substitute`,
          {
            userId: acc.data.user.id,
          },
        )
      ).status,
    ).toBe(200);
    week = (await gvA.get('/me/week?days=1')).data;
    expect(week.sessions.map((s: any) => [s.schoolId, s.role, s.className])).toEqual([
      [A.id, 'homeroom', '3A'],
      [B.id, 'substitute', '3A'],
    ]);
    expect(week.sessions[1].schoolName).toBe(B.name);
    // Bắt đầu buổi dạy thay ở trường B từ Hôm nay: mã buổi.
    const st = await gvA.post(`/schools/${B.id}/classes/${B.classId}/sessions/${b.ses.id}/start`);
    expect(st.status, st.text).toBe(200);
    week = (await gvA.get('/me/week?days=1')).data;
    expect(week.sessions[1]).toMatchObject({ status: 'live', joinCode: st.data.joinCode });
    await gvA.post(`/schools/${B.id}/classes/${B.classId}/sessions/${b.ses.id}/end`);
    // Giáo viên hai trường A (không chủ nhiệm, không dạy thay) không thấy buổi nào.
    const gv2 = await login(srv, A.users.teacher2);
    expect((await gv2.get('/me/week?days=1')).data.sessions).toEqual([]);
    // Dạy thay hết hạn (4 ngày sau buổi): buổi đó không hiện nữa.
    await new V1(srv.base).post('/dev/session-shift', {
      school: B.id,
      session: b.ses.id,
      ms: 4 * DAY,
    });
    const from = localDate(Date.now() - 5 * DAY);
    week = (await gvA.get(`/me/week?from=${from}&days=7`)).data;
    expect(week.sessions.some((s: any) => s.id === b.ses.id)).toBe(false);
    expect(week.sessions.some((s: any) => s.id === a.ses.id)).toBe(true);
  });

  it('bài bị trả lại; việc tồn: buổi đã qua chưa dạy; Vận hành xem lịch tuần của trường', async () => {
    const gv = await login(srv, A.users.teacher);
    const hv = await login(srv, data.academic);
    const id = 'c_homnay1';
    await gv.call('PUT', `/lib/courses/${id}`, {
      client: 'k',
      course: { ...SAMPLE, id, title: 'Bài cần sửa', status: 'draft', doneAt: null },
    });
    await gv.post(`/lib/items/${id}/submit`, { client: 'k' });
    expect(
      (await hv.post(`/lib/items/${id}/review`, { decision: 'fix', note: 'Thiếu ảnh' })).status,
    ).toBe(200);
    // Buổi hôm qua chưa dạy, chưa ghi nghỉ.
    const qt = await login(srv, A.users.ops);
    const k = (
      await qt.post(`/schools/${A.id}/classes`, { name: 'Lớp tồn', homeroomId: A.userIds.teacher })
    ).data;
    const y = localDate(Date.now() - DAY);
    await qt.call('PUT', `/schools/${A.id}/classes/${k.id}/schedules`, {
      schedules: [
        {
          weekday: localWeekday(Date.now() - DAY),
          start: '08:00',
          minutes: 60,
          branchIds: [],
          mode: 'onsite',
          fromDate: y,
          toDate: y,
        },
      ],
    });
    const week = (await gv.get('/me/week?days=1')).data;
    // Bài bị trả lại chỉ hiện trên thẻ ở "Của tôi", không thành việc tồn.
    expect(week.needsFix).toEqual([]);
    const mine = (await gv.get('/lib/mine')).data as any[];
    expect(mine.find((x) => x.id === id)).toMatchObject({
      submit: 'back',
      submitNote: 'Thiếu ảnh',
    });
    expect(week.pending.map((s: any) => [s.className, s.status])).toEqual([['Lớp tồn', 'planned']]);
    // Lịch tuần của trường: Vận hành thấy mọi lớp; giáo viên không gọi được.
    const sw = await qt.get(`/schools/${A.id}/week?from=${y}&days=2`);
    expect(sw.status).toBe(200);
    expect(sw.data.sessions.some((s: any) => s.className === 'Lớp tồn')).toBe(true);
    expect((await gv.get(`/schools/${A.id}/week`)).status).toBe(403);
  });
});
