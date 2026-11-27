// Mốc 12 đợt 5: lịch lớp, buổi tự sinh, lộ trình nhiều nhánh, buổi nghỉ, dạy thay (KIEN-TRUC 12.2 B5, B6,
// 12.4; SPEC §11.4 bản 3.0). Thước đo của đợt:
// - các bảng khung đủ cột theo 12.2; tệp di chuyển chạy lần hai không đổi;
// - lớp 2 nhánh, lịch 2 buổi / tuần → 20 buổi đúng ngày, lesson đúng thứ tự mỗi nhánh;
// - nghỉ buổi 3 → bài của buổi 3 dời sang buổi kế tiếp của nhánh, buổi `done` không đổi;
// - dạy thay: quyền mở khi phân công, còn ở ngày +3, mất ở ngày +4 (đồng hồ giả); giáo viên không được
//   phân không thấy buổi.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Course } from '../../src/core/types';
import { localDate, localWeekday } from '../../src/core/schedule';
import { startServer, type Server } from './serverKit';
import { login, seed, unitOf, V1, type Seed, type SeedSchool } from './v1Kit';

const PORT = 8812;
const DAY = 86_400_000;
let srv: Server;
let data: Seed;
let A: SeedSchool;
const SAMPLE: Course = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-lich-')));
  data = await seed(srv);
  A = data.schools[0];
});
afterAll(() => srv?.stop());

const S = () => `/schools/${A.id}`;
let n = 0;
/** Bài của giáo viên `c` đã được Học vụ `hv` duyệt; trả mã dòng bài. */
async function approved(c: V1, hv: V1, title: string) {
  const id = `c_lich${++n}`;
  const put = await c.call('PUT', `/lib/courses/${id}`, {
    client: 'k',
    course: { ...SAMPLE, id, title, status: 'draft', doneAt: null },
  });
  expect(put.status, put.text).toBe(200);
  expect((await c.post(`/lib/items/${id}/submit`, { client: 'k' })).status).toBe(200);
  expect((await hv.post(`/lib/items/${id}/review`, { decision: 'approve' })).status).toBe(200);
  return id;
}

/** Lớp 2 nhánh (Starters 10 bài mặc định, Phonics 10 bài), chủ nhiệm là giáo viên A. */
async function twoBranchClass(name: string) {
  const gv = await login(srv, A.users.teacher);
  const hv = await login(srv, data.academic);
  const qt = await login(srv, A.users.ops);
  const st: string[] = [];
  const ph: string[] = [];
  for (let i = 1; i <= 10; i++) st.push(await approved(gv, hv, `Starters ${i}`));
  for (let i = 1; i <= 10; i++) ph.push(await approved(gv, hv, `Phonics ${i}`));
  const c1 = (await hv.post('/curricula', { name: `Starters ${name}` })).data;
  const c2 = (await hv.post('/curricula', { name: `Phonics ${name}` })).data;
  for (const [c, list, label] of [
    [c1, st, 'Starters'],
    [c2, ph, 'Phonics'],
  ] as const)
    expect(
      (
        await hv.call('PUT', `/curricula/${c.id}`, {
          name: c.name,
          units: [
            unitOf(
              'u1',
              list,
              list.map((_, i) => `${label} ${i + 1}`),
            ),
          ],
        })
      ).status,
    ).toBe(200);
  const k = (
    await qt.post(`${S()}/classes`, {
      name,
      homeroomId: A.userIds.teacher,
      curricula: [{ curriculumId: c1.id, isDefault: true }, c2.id],
    })
  ).data;
  const sch = (await qt.get(`${S()}/classes/${k.id}/schedules`)).data;
  const [b1, b2] = sch.branches.map((b: any) => b.id);
  return { qt, gv, hv, k, st, ph, b1, b2 };
}

describe('bảng khung, tệp di chuyển', () => {
  it('bảng khung đủ cột theo 12.2; khởi động lại không chạy lại tệp di chuyển', async () => {
    const mig = (await new V1(srv.base).get(`/dev/migrations?school=${A.id}`)).data;
    expect(mig.school.applied).toContain('0006_sessions');
    expect(mig.sys).toContain('0005_sessions');
    const dump = (await new V1(srv.base).get(`/dev/school-tables?school=${A.id}`)).data;
    const need: Record<string, string[]> = {
      sessions: [
        'kind',
        'status',
        'scheduled_at',
        'branch_ids',
        'lesson_ref',
        'mode',
        'meet_link',
        'substitute_id',
        'edit_until',
        'is_exam',
        'class_id',
      ],
      class_schedules: [
        'id',
        'class_id',
        'weekday',
        'start',
        'minutes',
        'branch_ids',
        'mode',
        'from_date',
        'to_date',
      ],
      session_students: ['session_id', 'student_id'],
      attendance: ['session_id', 'student_id', 'state', 'mode', 'by', 'at'],
      student_notes: ['id', 'student_id', 'by', 'at', 'text'],
      homework_results: ['session_id', 'student_id', 'state', 'score', 'note'],
      exam_scores: ['session_id', 'student_id', 'score', 'max'],
      reports: [
        'id',
        'scope',
        'class_id',
        'student_id',
        'template_id',
        'status',
        'data',
        'reviewed_by',
        'created_at',
      ],
      remedial_nominations: ['id', 'student_id', 'goal', 'by', 'at', 'status'],
      remedial_results: ['session_id', 'student_id', 'outcome', 'note'],
    };
    for (const [t, cols] of Object.entries(need))
      for (const col of cols) expect(dump[t], `${t}.${col}`).toContain(col);
    const sysCols = (await new V1(srv.base).get('/dev/sys-tables')).data;
    expect(sysCols.report_templates).toEqual(['id', 'kind', 'name', 'data']);
    expect(sysCols.comment_snippets).toEqual(['id', 'label', 'text']);
    expect(sysCols.join_codes).toContain('session_id');
    // Chạy lần hai không đổi: `m11-truong.test.ts` khởi động lại máy chủ và so danh sách tệp đã chạy.
  });
});

describe('lịch, lộ trình, buổi nghỉ', () => {
  it('lớp 2 nhánh, lịch 2 buổi / tuần → 20 buổi đúng ngày, lesson đúng thứ tự mỗi nhánh', async () => {
    const { qt, gv, k, st, ph, b1, b2 } = await twoBranchClass('Lịch hai nhánh');
    const put = await qt.call('PUT', `${S()}/classes/${k.id}/schedules`, {
      schedules: [
        {
          weekday: 1,
          start: '08:00',
          minutes: 90,
          branchIds: [b1],
          mode: 'onsite',
          fromDate: '2027-01-11',
          toDate: '2027-03-18',
        },
        {
          weekday: 4,
          start: '17:30',
          minutes: 60,
          branchIds: [b2],
          mode: 'remote',
          fromDate: '2027-01-11',
          toDate: '2027-03-18',
        },
      ],
    });
    expect(put.status, put.text).toBe(200);
    expect(put.data.added).toBe(20);
    const list = (await gv.get(`${S()}/classes/${k.id}/sessions`)).data as any[];
    expect(list).toHaveLength(20);
    expect(list.every((s) => s.status === 'planned')).toBe(true);
    expect(localDate(list[0].scheduledAt)).toBe('2027-01-11');
    expect(localDate(list[19].scheduledAt)).toBe('2027-03-18');
    for (const s of list) expect(localWeekday(s.scheduledAt)).toBe(s.mode === 'onsite' ? 1 : 4);
    const mon = list.filter((s) => s.mode === 'onsite').map((s) => s.lesson.items[0].ref);
    const thu = list.filter((s) => s.mode === 'remote').map((s) => s.lesson.items[0].ref);
    expect(mon).toEqual(st);
    expect(thu).toEqual(ph);
    expect(list[0].lesson.items[0].title).toBe('Starters 1');
    // Lưu lại cùng lịch: không sinh trùng.
    const again = await qt.call('PUT', `${S()}/classes/${k.id}/schedules`, {
      schedules: (await qt.get(`${S()}/classes/${k.id}/schedules`)).data.schedules,
    });
    expect(again.data).toMatchObject({ removed: 20, added: 20 });
    expect((await gv.get(`${S()}/classes/${k.id}/sessions`)).data).toHaveLength(20);
    // Giáo viên không phải chủ nhiệm, không dạy thay: không thấy buổi, không lập lịch.
    const gv2 = await login(srv, A.users.teacher2);
    expect((await gv2.get(`${S()}/classes/${k.id}/sessions`)).status).toBe(403);
    expect(
      (await gv.call('PUT', `${S()}/classes/${k.id}/schedules`, { schedules: [] })).status,
    ).toBe(403);
  });

  it('nghỉ buổi 3 → bài của buổi 3 dời sang buổi kế tiếp của nhánh; buổi đã dạy không đổi; khôi phục được', async () => {
    const { qt, gv, k, st, b1 } = await twoBranchClass('Lịch nghỉ');
    await qt.call('PUT', `${S()}/classes/${k.id}/schedules`, {
      schedules: [
        {
          weekday: 1,
          start: '08:00',
          minutes: 60,
          branchIds: [b1],
          mode: 'onsite',
          fromDate: '2027-01-11',
          toDate: '2027-02-08',
        },
      ],
    });
    const base = `${S()}/classes/${k.id}/sessions`;
    let list = (await gv.get(base)).data as any[];
    expect(list.map((s) => s.lesson.items[0].ref)).toEqual(st.slice(0, 5));
    // Buổi 1 dạy xong (mở rồi kết thúc): lesson ghi cố định.
    await gv.post(`${S()}/classes/${k.id}/live`);
    await gv.post(`${S()}/classes/${k.id}/live/end`);
    // Bản 3.2 D6: chưa tick "Đã dạy xong lesson chính" thì lesson là dạy dở, buổi sau gợi ý lại.
    list = (await gv.get(base)).data as any[];
    const taught = list.find((s) => s.status === 'done');
    expect(list.find((s) => s.status === 'planned').lesson.items[0].ref).toBe(st[0]);
    expect(
      (
        await gv.call('PUT', `${base}/${taught.id}/lessons`, {
          items: [{ branch: b1, ref: st[0], role: 'main', done: true }],
        })
      ).status,
    ).toBe(200);
    const cancel = await qt.post(`${base}/${list[2].id}/cancel`, { cancelled: true });
    expect(cancel.status, cancel.text).toBe(200);
    list = (await gv.get(base)).data as any[];
    expect(list.find((s) => s.status === 'cancelled').lesson.items).toEqual([]);
    // Buổi đã dạy (mở tay hôm nay, đã tick xong) giữ bài đầu; buổi theo kế hoạch học tiếp, buổi nghỉ không lấy bài:
    // không nghỉ thì 4 buổi còn lại là bài 2, 3, 5, 6; có nghỉ thì 2, 3, 4, 5.
    expect(list.find((s) => s.status === 'done').lesson.items[0].ref).toBe(st[0]);
    const live = list.filter((s) => s.status === 'planned').map((s) => s.lesson.items[0].ref);
    expect(live).toEqual(st.slice(1, 5));
    const off = list.find((s) => s.status === 'cancelled').id;
    expect((await qt.post(`${base}/${off}/cancel`, { cancelled: true })).status).toBe(409);
    expect((await qt.post(`${base}/${off}/cancel`, { cancelled: false })).status).toBe(200);
    // Chủ nhiệm đổi lesson của buổi: ôn tập không lấy bài.
    const first = ((await gv.get(base)).data as any[]).find((s) => s.status === 'planned');
    expect((await gv.call('PATCH', `${base}/${first.id}`, { lesson: 'review' })).status).toBe(200);
    const after = ((await gv.get(base)).data as any[]).find((s) => s.id === first.id);
    expect(after.lesson).toEqual({ kind: 'review', items: [] });
    expect((await qt.call('PATCH', `${base}/${first.id}`, { lesson: 'free' })).status).toBe(403);
  });

  it('nhập lịch từ Excel: lỗi một dòng thì không ghi; đúng thì thay lịch các lớp trong tệp', async () => {
    const { qt, gv, k } = await twoBranchClass('Lịch Excel');
    const row = {
      className: 'Lịch Excel',
      weekday: '3',
      start: '9:00',
      minutes: '60',
      branch: '',
      mode: 'Kết hợp',
      fromDate: '04/01/2027',
      toDate: '31/01/2027',
      line: 2,
    };
    const bad = await qt.post(`${S()}/schedules/import`, {
      rows: [row, { ...row, className: 'Lớp lạ', line: 3 }],
    });
    expect(bad.status).toBe(400);
    expect(bad.data.errors.map((e: any) => e.row)).toEqual([3]);
    expect((await gv.get(`${S()}/classes/${k.id}/sessions`)).data).toHaveLength(0);
    const ok = await qt.post(`${S()}/schedules/import`, { rows: [row] });
    expect(ok.status, ok.text).toBe(200);
    const list = (await gv.get(`${S()}/classes/${k.id}/sessions`)).data as any[];
    expect(list).toHaveLength(4);
    expect(list.every((s) => s.mode === 'hybrid' && localWeekday(s.scheduledAt) === 2)).toBe(true);
  });
});

describe('dạy thay (K15)', () => {
  it('quyền mở khi phân công, còn ở ngày +3, mất ở ngày +4; chỉ thấy buổi mình được phân', async () => {
    const { qt, k, b1 } = await twoBranchClass('Lịch dạy thay');
    const today = localDate(Date.now() + 2 * DAY);
    await qt.call('PUT', `${S()}/classes/${k.id}/schedules`, {
      schedules: [
        {
          weekday: localWeekday(Date.now() + 2 * DAY),
          start: '08:00',
          minutes: 60,
          branchIds: [b1],
          mode: 'onsite',
          fromDate: today,
          toDate: localDate(Date.now() + 20 * DAY),
        },
      ],
    });
    const base = `${S()}/classes/${k.id}/sessions`;
    const all = (await qt.get(base)).data as any[];
    expect(all.length).toBeGreaterThanOrEqual(2);
    const sub = await login(srv, A.users.teacher2);
    // Chưa phân: không thấy.
    expect((await sub.get(base)).status).toBe(403);
    expect((await sub.get(`${S()}/classes/${k.id}/students`)).status).toBe(403);
    const put = await qt.call('PUT', `${base}/${all[0].id}/substitute`, {
      userId: A.userIds.teacher2,
    });
    expect(put.status, put.text).toBe(200);
    // Phân rồi: thấy đúng buổi được phân, xem được học sinh của lớp, đổi được lesson buổi đó.
    let mine = (await sub.get(base)).data as any[];
    expect(mine.map((s) => s.id)).toEqual([all[0].id]);
    expect((await sub.get(`${S()}/classes/${k.id}/students`)).status).toBe(200);
    expect((await sub.call('PATCH', `${base}/${all[0].id}`, { lesson: 'test' })).status).toBe(200);
    expect((await sub.call('PATCH', `${base}/${all[1].id}`, { lesson: 'test' })).status).toBe(403);
    // Đồng hồ giả: buổi đã qua 3 ngày (tính từ giờ kết thúc) → còn quyền.
    const shift = async (ms: number) =>
      new V1(srv.base).post('/dev/session-shift', { school: A.id, session: all[0].id, ms });
    const at = all[0].scheduledAt as number;
    const end = at + 60 * 60_000;
    await shift(end + 3 * DAY - 60 * 60_000 - Date.now()); // còn 1 giờ nữa mới hết hạn
    mine = (await sub.get(base)).data as any[];
    expect(mine.map((s) => s.id)).toEqual([all[0].id]);
    // Ngày +4: mất quyền.
    await shift(DAY);
    expect((await sub.get(base)).status).toBe(403);
    expect((await sub.get(`${S()}/classes/${k.id}/students`)).status).toBe(403);
    // Phân công cho người không phải giáo viên của trường: lỗi.
    expect(
      (await qt.call('PUT', `${base}/${all[1].id}/substitute`, { userId: A.userIds.ops })).status,
    ).toBe(400);
  });
});
