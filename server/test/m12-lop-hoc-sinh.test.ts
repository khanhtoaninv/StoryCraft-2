// Mốc 12 đợt 4: lớp và hồ sơ học sinh (KIEN-TRUC 12.2; SPEC §15 bản 3.0). Thước đo của đợt:
// - nhập 40 học sinh → 40 hồ sơ, PIN 4 số; dòng trùng (họ tên + ngày sinh) gộp thành một hồ sơ hai lớp;
// - một học sinh ở 2 lớp dùng một PIN;
// - đổi chủ nhiệm → giáo viên cũ gọi API lớp bị 403 ngay;
// - chuyển lớp giữ hồ sơ, dữ liệu buổi lớp cũ không đổi;
// - lớp lưu trữ: mọi ghi trả 409 (đọc vẫn được), mã lớp không vào được.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, V1, type Seed, type SeedSchool } from './v1Kit';

const PORT = 8811;
let srv: Server;
let data: Seed;
let A: SeedSchool;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-lop-')));
  data = await seed(srv);
  A = data.schools[0];
});
afterAll(() => srv?.stop());

const S = () => `/schools/${A.id}`;

describe('hồ sơ học sinh theo trường', () => {
  it('nhập 40 học sinh từ tệp → 40 hồ sơ, PIN 4 số; dòng trùng gộp một hồ sơ hai lớp; lớp không bắt buộc', async () => {
    const qt = await login(srv, A.users.ops);
    const m = (await qt.post(`${S()}/classes`, { name: 'Movers B2' })).data;
    const p = (await qt.post(`${S()}/classes`, { name: 'Phonics P1' })).data;
    const rows = Array.from({ length: 40 }, (_, i) => ({
      name: `Hồ sơ ${i + 1}`,
      birth: `${(i % 28) + 1}/3/2017`,
      parent: `Phụ huynh ${i + 1}`,
      phone: '0900000000',
      className: i < 20 ? 'Movers B2' : '',
      line: i + 2,
    }));
    // Lỗi một dòng thì không ghi dòng nào.
    const bad = await qt.post(`${S()}/students/import`, {
      rows: [...rows, { name: '', birth: '01/01/2017', className: 'Movers B2', line: 42 }],
    });
    expect(bad.status).toBe(400);
    expect(bad.data.errors.map((e: any) => e.row)).toEqual([42]);
    const wrongClass = await qt.post(`${S()}/students/import`, {
      rows: [{ name: 'X', birth: '', className: 'Lớp lạ', line: 2 }],
    });
    expect(wrongClass.status).toBe(400);
    expect(
      ((await qt.get(`${S()}/students`)).data as any[]).some((s) => s.name === 'Hồ sơ 1'),
    ).toBe(false);
    // Dòng 43 trùng dòng 2 (cùng tên, ngày sinh): gộp, thêm lớp Phonics.
    const ok = await qt.post(`${S()}/students/import`, {
      rows: [...rows, { ...rows[0], className: 'Phonics P1', line: 43 }],
    });
    expect(ok.status, ok.text).toBe(200);
    expect(ok.data.created).toHaveLength(40);
    for (const s of ok.data.created) expect(s.pin).toMatch(/^\d{4}$/);
    expect(ok.data.enrolled).toBe(21);
    const all = (await qt.get(`${S()}/students`)).data as any[];
    const one = all.find((s) => s.name === 'Hồ sơ 1');
    expect(one.classes.sort()).toEqual([m.id, p.id].sort());
    expect(all.find((s) => s.name === 'Hồ sơ 30').classes).toEqual([]);
    expect(((await qt.get(`${S()}/classes/${m.id}/students`)).data.students as any[]).length).toBe(
      20,
    );
    // Nhập lại cùng tệp: dùng lại hồ sơ, không tạo thêm.
    const again = await qt.post(`${S()}/students/import`, { rows: rows.slice(0, 3) });
    expect(again.data.created).toEqual([]);
    expect(again.data.reused).toBe(3);
    // Hồ sơ: liên hệ phụ huynh, ngày sinh; sửa được.
    const prof = (await qt.get(`${S()}/students/${one.id}`)).data;
    expect(prof).toMatchObject({
      name: 'Hồ sơ 1',
      profile: { birth: '01/03/2017' },
      parentContact: { name: 'Phụ huynh 1', phone: '0900000000' },
    });
    const upd = await qt.call('PATCH', `${S()}/students/${one.id}`, {
      profile: { nickname: 'Bin' },
      parentContact: { other: 'zalo: 09xx' },
    });
    expect(upd.status, upd.text).toBe(200);
    expect((await qt.get(`${S()}/students/${one.id}`)).data).toMatchObject({
      profile: { birth: '01/03/2017', nickname: 'Bin' },
      parentContact: { name: 'Phụ huynh 1', other: 'zalo: 09xx' },
    });
    expect(
      (await qt.call('PATCH', `${S()}/students/${one.id}`, { profile: { birth: '31/02/2017' } }))
        .status,
    ).toBe(400);
  });

  it('một học sinh ở 2 lớp dùng một PIN (vào buổi của cả hai lớp)', async () => {
    const qt = await login(srv, A.users.ops);
    const gv2 = await login(srv, A.users.teacher2);
    const k = (await qt.post(`${S()}/classes`, { name: 'Lớp hai', homeroomId: A.userIds.teacher2 }))
      .data;
    const who = A.students[0];
    // Thêm hồ sơ có sẵn (đang học 3A) vào lớp hai.
    const add = await qt.post(`${S()}/classes/${k.id}/students`, { studentIds: [who.id] });
    expect(add.status, add.text).toBe(200);
    expect(add.data).toMatchObject({ enrolled: 1, students: [] });
    const gv = await login(srv, A.users.teacher);
    expect((await gv.post(`${S()}/classes/${A.classId}/live`)).status).toBe(200);
    expect((await gv2.post(`${S()}/classes/${k.id}/live`)).status).toBe(200);
    const anon = new V1(srv.base);
    for (const code of [A.joinCode, k.joinCode]) {
      const j = await anon.post('/hoc/vao', { code, student: who.id, pin: who.pin });
      expect(j.status, `${code}: ${j.text}`).toBe(200);
    }
    await gv.post(`${S()}/classes/${A.classId}/live/end`);
    await gv2.post(`${S()}/classes/${k.id}/live/end`);
    // Giáo viên lớp hai xem được hồ sơ (chỉ thấy lớp của mình), giáo viên lớp khác thì không.
    const pr = await gv2.get(`${S()}/students/${who.id}`);
    expect(pr.status).toBe(200);
    expect(pr.data.classes.map((c: any) => c.classId)).toEqual([k.id]);
    const lone = (await qt.post(`${S()}/students/import`, { rows: [{ name: 'Em lẻ', birth: '' }] }))
      .data.created[0];
    expect((await gv2.get(`${S()}/students/${lone.id}`)).status).toBe(403);
    // Giáo viên không xem danh sách hồ sơ cả trường, không nhập.
    expect((await gv2.get(`${S()}/students`)).status).toBe(403);
    expect((await gv2.post(`${S()}/students/import`, { rows: [{ name: 'X' }] })).status).toBe(403);
  });

  it('đổi chủ nhiệm: giáo viên cũ gọi API lớp bị 403 ngay, giáo viên mới được', async () => {
    const qt = await login(srv, A.users.ops);
    const oldT = await login(srv, A.users.teacher);
    const newT = await login(srv, A.users.teacher2);
    const k = (
      await qt.post(`${S()}/classes`, { name: 'Đổi chủ nhiệm', homeroomId: A.userIds.teacher })
    ).data;
    expect((await oldT.get(`${S()}/classes/${k.id}/students`)).status).toBe(200);
    expect((await newT.get(`${S()}/classes/${k.id}/students`)).status).toBe(403);
    // Chỉ giao được cho giáo viên của trường.
    expect(
      (await qt.call('PUT', `${S()}/classes/${k.id}/homeroom`, { userId: A.userIds.ops })).status,
    ).toBe(400);
    const r = await qt.call('PUT', `${S()}/classes/${k.id}/homeroom`, {
      userId: A.userIds.teacher2,
    });
    expect(r.status, r.text).toBe(200);
    expect((await oldT.get(`${S()}/classes/${k.id}/students`)).status).toBe(403);
    expect((await oldT.post(`${S()}/classes/${k.id}/live`)).status).toBe(403);
    expect((await newT.get(`${S()}/classes/${k.id}/students`)).status).toBe(200);
    const list = (await qt.get(`${S()}/classes`)).data as any[];
    expect(list.find((x) => x.id === k.id)).toMatchObject({ homeroomId: A.userIds.teacher2 });
    // Giáo viên không đổi được chủ nhiệm.
    expect(
      (await newT.call('PUT', `${S()}/classes/${k.id}/homeroom`, { userId: A.userIds.teacher }))
        .status,
    ).toBe(403);
  });

  it('chuyển lớp: hồ sơ, PIN đi theo; buổi đã vào ở lớp cũ giữ nguyên', async () => {
    const qt = await login(srv, A.users.ops);
    const gv = await login(srv, A.users.teacher);
    const to = (await qt.post(`${S()}/classes`, { name: 'Lớp mới', homeroomId: A.userIds.teacher }))
      .data;
    const who = A.students[3];
    expect((await gv.post(`${S()}/classes/${A.classId}/live`)).status).toBe(200);
    const j = await new V1(srv.base).post('/hoc/vao', {
      code: A.joinCode,
      student: who.id,
      pin: who.pin,
    });
    expect(j.status, j.text).toBe(200);
    const mv = await qt.post(`${S()}/students/${who.id}/move`, { from: A.classId, to: to.id });
    expect(mv.status, mv.text).toBe(200);
    // Buổi đang dạy ở lớp cũ: phiên của em vẫn còn.
    const me = new V1(srv.base, { 'x-sc-student': j.data.token });
    expect((await me.get('/hoc/phien')).data).toMatchObject({ name: who.name, className: '3A' });
    await gv.post(`${S()}/classes/${A.classId}/live/end`);
    const oldList = (await gv.get(`${S()}/classes/${A.classId}/students`)).data.students as any[];
    expect(oldList.some((s) => s.id === who.id)).toBe(false);
    const newList = (await gv.get(`${S()}/classes/${to.id}/students`)).data.students as any[];
    expect(newList.some((s) => s.id === who.id)).toBe(true);
    const prof = (await qt.get(`${S()}/students/${who.id}`)).data;
    expect(prof.classes.map((c: any) => [c.classId, c.to === null])).toEqual([
      [A.classId, false],
      [to.id, true],
    ]);
    // PIN không đổi: vào buổi lớp mới bằng PIN cũ.
    expect((await gv.post(`${S()}/classes/${to.id}/live`)).status).toBe(200);
    const j2 = await new V1(srv.base).post('/hoc/vao', {
      code: to.joinCode,
      student: who.id,
      pin: who.pin,
    });
    expect(j2.status, j2.text).toBe(200);
    await gv.post(`${S()}/classes/${to.id}/live/end`);
    // Trả em về lớp cũ cho các kiểm khác.
    await qt.post(`${S()}/students/${who.id}/move`, { from: to.id, to: A.classId });
  });

  it('lưu trữ lớp: mọi ghi trả 409, đọc vẫn được, mã lớp không vào được; mở lại được', async () => {
    const qt = await login(srv, A.users.ops);
    const gv = await login(srv, A.users.teacher);
    const k = (
      await qt.post(`${S()}/classes`, { name: 'Lớp lưu trữ', homeroomId: A.userIds.teacher })
    ).data;
    const add = await qt.post(`${S()}/classes/${k.id}/students`, { names: ['Em lưu trữ'] });
    const st = add.data.students[0];
    expect((await qt.post(`${S()}/classes/${k.id}/archive`, { archived: true })).status).toBe(200);
    const writes: [V1, string, string, unknown][] = [
      [qt, 'POST', `${S()}/classes/${k.id}/students`, { names: ['Lạ'] }],
      [qt, 'PATCH', `${S()}/classes/${k.id}`, { name: 'Đổi' }],
      [qt, 'PUT', `${S()}/classes/${k.id}/homeroom`, { userId: A.userIds.teacher2 }],
      [qt, 'PUT', `${S()}/classes/${k.id}/curricula`, { curricula: [] }],
      [qt, 'POST', `${S()}/classes/${k.id}/pins`, {}],
      [gv, 'POST', `${S()}/classes/${k.id}/live`, {}],
      [
        gv,
        'POST',
        `${S()}/classes/${k.id}/files`,
        { kind: 'link', title: 'x', url: 'https://a.vn' },
      ],
    ];
    for (const [c, m, p, b] of writes)
      expect((await c.call(m, p, b)).status, `${m} ${p}`).toBe(409);
    expect((await qt.get(`${S()}/classes/${k.id}/students`)).data.students).toHaveLength(1);
    expect((await gv.get(`${S()}/classes/${k.id}/students`)).status).toBe(200);
    expect((await new V1(srv.base).get(`/hoc/lop/${k.joinCode}`)).status).toBe(404);
    // Không chuyển / thêm em vào lớp lưu trữ.
    expect(
      (await qt.post(`${S()}/students/${A.students[1].id}/classes`, { classId: k.id })).status,
    ).toBe(409);
    expect((await qt.post(`${S()}/classes/${k.id}/archive`, { archived: false })).status).toBe(200);
    expect((await gv.post(`${S()}/classes/${k.id}/live`)).status).toBe(200);
    await gv.post(`${S()}/classes/${k.id}/live/end`);
    expect(st.pin).toMatch(/^\d{4}$/);
  });

  it('nhánh giáo trình của lớp: mỗi giáo trình một nhánh, một nhánh mặc định', async () => {
    const qt = await login(srv, A.users.ops);
    const hv = await login(srv, data.academic);
    const c1 = (await hv.post('/curricula', { name: 'Movers' })).data;
    const c2 = (await hv.post('/curricula', { name: 'Phonics' })).data;
    const k = (
      await qt.post(`${S()}/classes`, {
        name: 'Lớp hai nhánh',
        homeroomId: A.userIds.teacher,
        curricula: [c1.id, { curriculumId: c2.id, isDefault: true }],
      })
    ).data;
    let cls = ((await qt.get(`${S()}/classes`)).data as any[]).find((x) => x.id === k.id);
    expect(cls.curricula).toEqual([
      { branchId: 'b1', curriculumId: c1.id, isDefault: false },
      { branchId: 'b2', curriculumId: c2.id, isDefault: true },
    ]);
    expect(
      (await qt.call('PUT', `${S()}/classes/${k.id}/curricula`, { curricula: ['cu_khong_co'] }))
        .status,
    ).toBe(400);
    expect(
      (await qt.call('PUT', `${S()}/classes/${k.id}/curricula`, { curricula: [c1.id, c1.id] }))
        .status,
    ).toBe(400);
    await qt.call('PUT', `${S()}/classes/${k.id}/curricula`, { curricula: [c2.id] });
    cls = ((await qt.get(`${S()}/classes`)).data as any[]).find((x) => x.id === k.id);
    // Mã nhánh giữ nguyên khi bỏ nhánh khác (đợt 5: lịch và buổi trỏ tới mã nhánh).
    expect(cls.curricula).toEqual([{ branchId: 'b2', curriculumId: c2.id, isDefault: true }]);
    const gv = await login(srv, A.users.teacher);
    expect(
      (await gv.call('PUT', `${S()}/classes/${k.id}/curricula`, { curricula: [] })).status,
    ).toBe(403);
  });
});
