// Mốc 12 bản 3.2 (KIEN-TRUC 12.8; DE-XUAT-KE-HOACH-MOC-12-BAN-3-2 mục 6): kiểm máy chủ cho các đợt
// `0.12.22`–`0.12.29`. Mỗi `describe` một đợt; dùng dữ liệu thử `seed` (hai trường).
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { accept, login, openLive, seed, unitOf, V1, type Seed } from './v1Kit';

const PORT = 8830;
let srv: Server;
let data: Seed;
beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-b32-')));
  data = await seed(srv);
});
afterAll(() => srv?.stop());

const A = () => data.schools[0];
const call = (c: V1, method: string, path: string, body?: unknown) => c.call(method, path, body);

describe('đợt 1 · Vận hành quản giáo viên (D10)', () => {
  it('Vận hành tạo, sửa, ngừng, mở lại, xóa giáo viên chưa có buổi', async () => {
    const ops = await login(srv, A().users.ops);
    const made = await ops.post(`/schools/${A().id}/teachers`, {
      name: 'Cô Mới',
      email: 'co.moi@thu.local',
    });
    expect(made.status).toBe(200);
    expect(made.data.existing).toBe(false);
    // Lời mời đang chờ hiện ở danh sách.
    const inv = await ops.get(`/schools/${A().id}/invites`);
    expect(inv.data.some((i: { email: string }) => i.email === 'co.moi@thu.local')).toBe(true);
    // Email đã có tài khoản (giáo viên trường B) thì thành giáo viên trường A ngay.
    const b = data.schools[1];
    const again = await ops.post(`/schools/${A().id}/teachers`, {
      name: '',
      email: b.users.teacher,
    });
    expect(again.data.existing).toBe(true);
    const uid = again.data.id as string;
    expect(
      (await call(ops, 'PATCH', `/schools/${A().id}/teachers/${uid}`, { name: 'Tên Mới' })).status,
    ).toBe(200);
    expect(
      (await ops.post(`/schools/${A().id}/teachers/${uid}/stop`, { stopped: true })).status,
    ).toBe(200);
    let members = (await ops.get(`/schools/${A().id}/members`)).data as {
      id: string;
      roles: string[];
      stopped: boolean;
    }[];
    let m = members.find((x) => x.id === uid)!;
    expect(m.stopped).toBe(true);
    expect(m.roles).not.toContain('teacher');
    // Đã ngừng thì không vào được trường A.
    const t = await login(srv, b.users.teacher);
    expect((await t.get(`/schools/${A().id}`)).status).toBe(404); // không còn là thành viên: không lộ trường
    await ops.post(`/schools/${A().id}/teachers/${uid}/stop`, { stopped: false });
    members = (await ops.get(`/schools/${A().id}/members`)).data;
    m = members.find((x) => x.id === uid)!;
    expect(m.roles).toContain('teacher');
    expect((await call(ops, 'DELETE', `/schools/${A().id}/teachers/${uid}`)).status).toBe(200);
    // Vẫn là giáo viên trường B.
    expect((await t.get(`/schools/${b.id}`)).status).toBe(200);
  });

  it('xóa giáo viên đã có buổi dạy vào Thùng rác (0.13.15), lịch sử dạy giữ nguyên', async () => {
    const teacher = await login(srv, A().users.teacher);
    await openLive(teacher, A().id, A().classId);
    await teacher.post(`/schools/${A().id}/classes/${A().classId}/live/end`);
    const ops = await login(srv, A().users.ops);
    const r = await call(ops, 'DELETE', `/schools/${A().id}/teachers/${A().userIds.teacher}`);
    expect(r.status).toBe(200);
    expect(r.data.taught).toBeGreaterThan(0);
    // Khôi phục từ Thùng rác để các ca sau vẫn có giáo viên này.
    const trash = (await ops.get(`/schools/${A().id}/trash`)).data as {
      id: string;
      kind: string;
    }[];
    const back = await ops.post(
      `/schools/${A().id}/trash/${trash.find((t) => t.kind === 'teacher')!.id}/restore`,
    );
    expect(back.status).toBe(200);
  });

  it('giáo viên và Học vụ gọi các đường quản giáo viên bị 403', async () => {
    const teacher = await login(srv, A().users.teacher2);
    const academic = await login(srv, data.academic);
    // Giáo viên cùng trường: 403; Học vụ không thuộc trường: 404 (không lộ trường).
    for (const [c, code] of [
      [teacher, 403],
      [academic, 404],
    ] as const) {
      expect(
        (await c.post(`/schools/${A().id}/teachers`, { name: 'X', email: 'x@thu.local' })).status,
      ).toBe(code);
      expect(
        (await c.post(`/schools/${A().id}/teachers/${A().userIds.teacher}/stop`, { stopped: true }))
          .status,
      ).toBe(code);
      expect(
        (await call(c, 'DELETE', `/schools/${A().id}/teachers/${A().userIds.teacher}`)).status,
      ).toBe(code);
    }
  });

  it('Admin bật "Cũng là giáo viên" cho người Vận hành: có vai giáo viên ở trường đó', async () => {
    const admin = await login(srv, data.sysAdmin);
    const uid = A().userIds.ops;
    expect((await call(admin, 'PATCH', `/sys/users/${uid}`, { teacher: true })).status).toBe(200);
    const ops = await login(srv, A().users.ops);
    const me = await ops.get('/me');
    const s = me.data.schools.find((x: { id: string }) => x.id === A().id);
    expect(s.roles).toEqual(['ops', 'teacher']);
    const people = await admin.get('/sys/people');
    expect(people.data.people.find((p: { id: string }) => p.id === uid).teacherSchools).toEqual([
      A().id,
    ]);
    await call(admin, 'PATCH', `/sys/users/${uid}`, { teacher: false });
  });
});

const SAMPLE = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
let nCourse = 0;
/** Bài của giáo viên `c` (Riêng tư, chưa trình). Trả mã bài (= mã dòng bài). */
async function draft(c: V1, title: string) {
  const id = `c_b32_${++nCourse}`;
  const put = await c.call('PUT', `/lib/courses/${id}`, {
    client: 'k',
    course: { ...SAMPLE, id, title, status: 'draft', doneAt: null },
  });
  expect(put.status, put.text).toBe(200);
  return id;
}

describe('đợt 2 · chế độ hiển thị và ba quyết định duyệt (D1)', () => {
  it('Riêng tư → Trình duyệt → từng quyết định; người khác thấy đúng theo chế độ', async () => {
    const gvA = await login(srv, A().users.teacher);
    const hv = await login(srv, data.academic);
    const B = data.schools[1];
    const gvB = await login(srv, B.users.teacher);
    const opsB = await login(srv, B.users.ops);

    const pub = await draft(gvA, 'Bài công khai');
    const cur = await draft(gvA, 'Bài theo giáo trình');
    const fix = await draft(gvA, 'Bài trả sửa');
    // Riêng tư: giáo viên khác không thấy; Học vụ đọc được để lướt Tài nguyên mới.
    expect((await gvB.get(`/lib/items/${pub}`)).status).toBe(404);
    expect((await hv.get(`/lib/items/${pub}`)).status).toBe(200);
    for (const id of [pub, cur, fix])
      expect((await gvA.post(`/lib/items/${id}/submit`, { client: 'k' })).status).toBe(200);
    const mine = (await gvA.get('/lib/mine')).data as { id: string; submit: string }[];
    expect(mine.find((x) => x.id === pub)!.submit).toBe('wait');

    expect(
      (await hv.post(`/lib/items/${pub}/review`, { decision: 'approve' })).data.visibility,
    ).toBe('public');
    expect(
      (await hv.post(`/lib/items/${cur}/review`, { decision: 'curriculum' })).data.visibility,
    ).toBe('private');
    expect((await hv.post(`/lib/items/${fix}/review`, { decision: 'fix' })).status).toBe(400);
    expect(
      (await hv.post(`/lib/items/${fix}/review`, { decision: 'fix', note: 'Sửa ảnh' })).status,
    ).toBe(200);

    // Công khai: mọi giáo viên. Duyệt chưa công khai: giáo viên trường B không thấy.
    expect((await gvB.get(`/lib/items/${pub}`)).status).toBe(200);
    expect((await gvB.get(`/lib/items/${cur}`)).status).toBe(404);
    expect((await gvB.get(`/lib/items/${fix}`)).status).toBe(404);
    let sys = (await gvB.get('/lib/library')).data as { id: string }[];
    expect(sys.some((x) => x.id === pub)).toBe(true);
    expect(sys.some((x) => x.id === cur)).toBe(false);

    // Học vụ đưa bài vào một giáo trình, Vận hành B gán giáo trình cho lớp B: giáo viên lớp B thấy.
    const made = await hv.post('/curricula', { name: 'GT hiển thị' });
    const cuid = made.data.id as string;
    const put = await hv.call('PUT', `/curricula/${cuid}`, {
      name: 'GT hiển thị',
      units: [unitOf('u1', [cur])],
    });
    expect(put.status, put.text).toBe(200);
    expect(
      (
        await opsB.call('PUT', `/schools/${B.id}/classes/${B.classId}/curricula`, {
          curricula: [cuid],
        })
      ).status,
    ).toBe(200);
    expect((await gvB.get(`/lib/items/${cur}`)).status).toBe(200);
    // Mục "Theo giáo trình" không hiện ở Chung; Học vụ thấy ở Hệ thống, tác giả không còn ở "Của tôi".
    sys = (await gvB.get('/lib/library')).data;
    expect(sys.some((x) => x.id === cur)).toBe(false);
    const shelf = (await hv.get('/lib/library?scope=system')).data as { id: string }[];
    expect(shelf.find((x) => x.id === cur)).toMatchObject({ visibility: 'curriculum', lessons: 1 });
    const after = (await gvA.get('/lib/mine')).data as { id: string }[];
    expect(after.some((x) => x.id === cur)).toBe(false);
  });

  it('lesson chỉ nhận mục đã chấp nhận; mục của giáo viên vào lesson thành Hệ thống, chủ bài giữ nguyên', async () => {
    const gvA = await login(srv, A().users.teacher);
    const hv = await login(srv, data.academic);
    const id = await draft(gvA, 'Bài vào lesson');
    const made = await hv.post('/curricula', { name: 'GT riêng' });
    const put = () =>
      hv.call('PUT', `/curricula/${made.data.id}`, {
        name: 'GT riêng',
        units: [unitOf('u1', [id])],
      });
    expect((await put()).status).toBe(422);
    expect((await gvA.post(`/lib/items/${id}/share`, { shared: true, client: 'k' })).status).toBe(
      200,
    );
    await accept(hv, id);
    const ok = await put();
    expect(ok.status, ok.text).toBe(200);
    const it2 = await gvA.get(`/lib/items/${id}`);
    expect(it2.data).toMatchObject({
      visibility: 'public',
      system: true,
      ownerId: A().userIds.teacher,
      libStatus: 'approved',
    });
  });

  it('giáo viên không đổi được chế độ; Học vụ đổi được', async () => {
    const gvA = await login(srv, A().users.teacher);
    const hv = await login(srv, data.academic);
    const id = await draft(gvA, 'Bài đổi chế độ');
    expect(
      (await gvA.call('PATCH', `/lib/items/${id}/visibility`, { visibility: 'public' })).status,
    ).toBe(403);
    await gvA.post(`/lib/items/${id}/submit`, { client: 'k' });
    // Đang chờ duyệt: chưa đổi được chế độ, cũng không đổi bằng icon khóa.
    expect(
      (await hv.call('PATCH', `/lib/items/${id}/visibility`, { visibility: 'public' })).status,
    ).toBe(409);
    expect((await hv.post(`/lib/items/${id}/share`, { shared: true })).status).toBe(409);
    expect((await hv.post(`/lib/items/${id}/review`, { decision: 'curriculum' })).status).toBe(200);
    expect(
      (await hv.call('PATCH', `/lib/items/${id}/visibility`, { visibility: 'public' })).status,
    ).toBe(200);
    expect(
      (await (await login(srv, data.schools[1].users.teacher)).get(`/lib/items/${id}`)).status,
    ).toBe(200);
  });
});

/** Bài của giáo viên `c`, đã trình và được Học vụ duyệt Công khai. */
async function approvedCourse(c: V1, hv: V1, title: string) {
  const id = await draft(c, title);
  await c.post(`/lib/items/${id}/submit`, { client: 'k' });
  await hv.post(`/lib/items/${id}/review`, { decision: 'approve' });
  return id;
}

describe('đợt 3 · kho giáo trình Unit › Lesson, tài nguyên là con trỏ', () => {
  it('mã, định mức Unit; một tài nguyên ở hai lesson chỉ một dòng; sửa một chỗ cả hai đổi', async () => {
    const gv = await login(srv, A().users.teacher);
    const hv = await login(srv, data.academic);
    const main1 = await approvedCourse(gv, hv, 'Lesson chính 1');
    const main2 = await approvedCourse(gv, hv, 'Lesson chính 2');
    const shared = await approvedCourse(gv, hv, 'Tài nguyên dùng chung');
    const cu = (await hv.post('/curricula', { name: 'Oxford World' })).data;
    expect(cu.code).toBe('OW');
    const unit = (n: number, quota: number, main: string) => ({
      id: `u${n}`,
      code: `OW-${n}`,
      name: `Unit ${n}`,
      quota,
      lessons: [{ id: main, code: `OW-${n}-1`, name: `Lesson ${n}`, items: [main, shared] }],
    });
    const put = await hv.call('PUT', `/curricula/${cu.id}`, {
      name: 'Oxford World',
      code: 'OW',
      units: [unit(1, 6, main1), unit(2, 4, main2)],
    });
    expect(put.status, put.text).toBe(200);
    expect(put.data.units.map((u: { quota: number }) => u.quota)).toEqual([6, 4]);
    expect(put.data.units.map((u: { lessons: { code: string }[] }) => u.lessons[0].code)).toEqual([
      'OW-1-1',
      'OW-2-1',
    ]);
    // Một dòng thư viện cho tài nguyên ở hai lesson.
    const lib = (await gv.get('/lib/library')).data as { originId: string }[];
    expect(lib.filter((r) => r.originId === shared)).toHaveLength(1);
    // Học vụ làm bản mới của tài nguyên Hệ thống rồi cho lớp dùng: cả hai lesson dùng bản mới.
    const rev2 = await hv.post(`/lib/courses/${shared}/new-rev`, { id: `${shared}_r2` });
    expect(rev2.status, rev2.text).toBe(200);
    const apply = await hv.post(`/lib/items/${shared}_r2/apply`);
    expect(apply.status, apply.text).toBe(200);
    const now = (
      (await hv.get('/curricula')).data as { id: string; items: Record<string, { rev: number }> }[]
    ).find((x) => x.id === cu.id)!;
    expect(now.items[shared].rev).toBe(2);
  });

  it('mã lesson trùng bị từ chối; giáo viên và Vận hành không sửa được giáo trình', async () => {
    const gv = await login(srv, A().users.teacher);
    const ops = await login(srv, A().users.ops);
    const hv = await login(srv, data.academic);
    const a = await approvedCourse(gv, hv, 'Trùng mã 1');
    const b = await approvedCourse(gv, hv, 'Trùng mã 2');
    const cu = (await hv.post('/curricula', { name: 'Trùng' })).data;
    const unit = unitOf('u1', [a, b]);
    unit.lessons[1].code = unit.lessons[0].code;
    const bad = await hv.call('PUT', `/curricula/${cu.id}`, { name: 'Trùng', units: [unit] });
    expect(bad.status).toBe(400);
    expect(bad.data.error).toBe('code');
    for (const c of [gv, ops])
      expect((await c.call('PUT', `/curricula/${cu.id}`, { name: 'X', units: [] })).status).toBe(
        403,
      );
    expect((await gv.get(`/curricula/${cu.id}/classes`)).status).toBe(403);
    expect((await hv.get(`/curricula/${cu.id}/classes`)).status).toBe(200);
  });
});

describe('đợt 4 · xếp lớp ở mục Học sinh (D3, D4)', () => {
  const day = (n: number) => {
    const d = new Date(Date.now() + n * 86_400_000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  it('gán hai lớp; chuyển lớp hẹn ngày tương lai: hôm nay vẫn ở lớp cũ; bảo lưu một lớp; ngừng học tất cả giữ hồ sơ', async () => {
    const ops = await login(srv, A().users.ops);
    const k2 = (await ops.post(`/schools/${A().id}/classes`, { name: 'CLB Nói' })).data
      .id as string;
    const k3 = (await ops.post(`/schools/${A().id}/classes`, { name: '3B mới' })).data.id as string;
    const [s1, s2] = A().students;
    // Gán thêm lớp không làm mất lớp cũ.
    const en = await ops.post(`/schools/${A().id}/enroll`, {
      studentIds: [s1.id, s2.id],
      classId: k2,
    });
    expect(en.data.added).toBe(2);
    let all = (await ops.get(`/schools/${A().id}/students`)).data as {
      id: string;
      classes: string[];
      classStatus: Record<string, string>;
      status: string;
    }[];
    expect(all.find((x) => x.id === s1.id)!.classes.sort()).toEqual([A().classId, k2].sort());
    // Chuyển s2 từ lớp gốc sang 3B mới từ ngày mai (Vận hành đăng ký: hiệu lực ngay theo ngày).
    const tr = await ops.post(`/schools/${A().id}/classes/${A().classId}/transfers`, {
      studentId: s2.id,
      toClass: k3,
      date: day(1),
    });
    expect(tr.data.status).toBe('approved');
    all = (await ops.get(`/schools/${A().id}/students`)).data;
    expect(all.find((x) => x.id === s2.id)!.classes).toContain(A().classId);
    expect(all.find((x) => x.id === s2.id)!.classes).not.toContain(k3);
    // Bảo lưu s1 ở CLB Nói: lớp gốc không đổi.
    await ops.post(`/schools/${A().id}/enroll/status`, {
      studentIds: [s1.id],
      classId: k2,
      status: 'paused',
      reason: 'Ốm',
    });
    all = (await ops.get(`/schools/${A().id}/students`)).data;
    expect(all.find((x) => x.id === s1.id)!.classStatus[k2]).toBe('paused');
    expect(all.find((x) => x.id === s1.id)!.classStatus[A().classId]).toBe('active');
    const roster = (await ops.get(`/schools/${A().id}/classes/${k2}/students`)).data.students as {
      id: string;
    }[];
    expect(roster.some((x) => x.id === s1.id)).toBe(false);
    // Lịch sử xếp lớp có dòng bảo lưu kèm lý do.
    const hist = (await ops.get(`/schools/${A().id}/students/${s1.id}/history`)).data;
    expect(
      hist.rows.some(
        (r: { status: string; note: string }) => r.status === 'paused' && r.note === 'Ốm',
      ),
    ).toBe(true);
    // Ngừng học tất cả: hồ sơ còn, trạng thái "stopped".
    await ops.post(`/schools/${A().id}/enroll/status`, {
      studentIds: [s1.id],
      classId: 'all',
      status: 'stopped',
    });
    all = (await ops.get(`/schools/${A().id}/students`)).data;
    expect(all.find((x) => x.id === s1.id)!.status).toBe('stopped');
    expect(all.find((x) => x.id === s1.id)!.classes).toEqual([]);
  });

  it('giáo viên đăng ký chuyển lớp thì chờ Vận hành duyệt; xóa học sinh vào Thùng rác', async () => {
    const gv = await login(srv, A().users.teacher);
    const ops = await login(srv, A().users.ops);
    const k = (await ops.post(`/schools/${A().id}/classes`, { name: 'Lớp nhận' })).data
      .id as string;
    const st = A().students[2];
    const r = await gv.post(`/schools/${A().id}/classes/${A().classId}/transfers`, {
      studentId: st.id,
      toClass: k,
    });
    expect(r.status, r.text).toBe(200);
    expect(r.data.status).toBe('pending');
    const pending = (await ops.get(`/schools/${A().id}/transfers`)).data as { id: string }[];
    expect(pending.some((x) => x.id === r.data.id)).toBe(true);
    expect(
      (await gv.post(`/schools/${A().id}/transfers/${r.data.id}`, { approve: true })).status,
    ).toBe(403);
    expect(
      (await ops.post(`/schools/${A().id}/transfers/${r.data.id}`, { approve: true })).data.status,
    ).toBe('approved');
    const roster = (await ops.get(`/schools/${A().id}/classes/${k}/students`)).data.students as {
      id: string;
    }[];
    expect(roster.some((x) => x.id === st.id)).toBe(true);
    // 0.13.15: xóa học sinh là chuyển vào Thùng rác (khôi phục được), không mất hồ sơ.
    expect((await ops.call('DELETE', `/schools/${A().id}/students/${st.id}`)).status).toBe(200);
    const tr = (await ops.get(`/schools/${A().id}/trash`)).data as { id: string; kind: string }[];
    expect(
      (
        await ops.post(
          `/schools/${A().id}/trash/${tr.find((t) => t.kind === 'student')!.id}/restore`,
        )
      ).status,
    ).toBe(200);
  });
});

describe('đợt 5 · "Cần biết trước khi dạy" (D5; 0.13.9: bỏ tiến độ và gợi ý bài)', () => {
  it('không còn gợi ý bài; buổi được chọn bài mới có bài và đếm Unit', async () => {
    const gv = await login(srv, A().users.teacher);
    const hv = await login(srv, data.academic);
    const ops = await login(srv, A().users.ops);
    const l1 = await approvedCourse(gv, hv, 'Tiến độ 1');
    const l2 = await approvedCourse(gv, hv, 'Tiến độ 2');
    const cu = (await hv.post('/curricula', { name: 'GT tiến độ' })).data;
    await hv.call('PUT', `/curricula/${cu.id}`, {
      name: 'GT tiến độ',
      units: [{ ...unitOf('u1', [l1, l2]), quota: 4 }],
    });
    const k = (
      await ops.post(`/schools/${A().id}/classes`, {
        name: 'Lớp tiến độ',
        homeroomId: A().userIds.teacher,
        curricula: [cu.id],
      })
    ).data;
    const S = `/schools/${A().id}/classes/${k.id}`;
    await ops.call('PUT', `${S}/schedules`, {
      schedules: [
        {
          weekday: 3,
          start: '08:00',
          minutes: 60,
          branchIds: [],
          mode: 'onsite',
          fromDate: '2027-03-01',
          toDate: '2027-03-31',
          phase: 1,
        },
      ],
    });
    const branch = (await ops.get(`${S}/schedules`)).data.branches[0].id as string;
    const sessions = (await gv.get(`${S}/sessions`)).data as {
      id: string;
      lesson: { items: { ref: string | null; unit: { n: number; quota: number } | null }[] };
    }[];
    // 0.13.9: bỏ tự gán bài; buổi sinh từ lịch chưa có bài.
    expect(sessions.every((x) => x.lesson.items.length === 0)).toBe(true);
    let brief = (await gv.get(`${S}/brief`)).data;
    expect(brief.suggest).toBeUndefined();
    expect(brief.next.items).toEqual([]);
    // Chủ nhiệm chọn bài cho buổi đầu: buổi đó có bài và đếm "Unit · buổi n/định mức".
    const pick = await gv.call('PATCH', `${S}/sessions/${sessions[0].id}`, {
      lesson: { items: [{ branch, ref: l1 }] },
    });
    expect(pick.status, pick.text).toBe(200);
    const after = (await gv.get(`${S}/sessions`)).data as typeof sessions;
    expect(after[0].lesson.items[0].unit).toMatchObject({ n: 1, quota: 4 });
    expect(after[1].lesson.items).toEqual([]);
    brief = (await gv.get(`${S}/brief`)).data;
    expect(brief.next.items[0].ref).toBe(l1);
    expect(l2).toBeTruthy();
    // Giáo viên khác lớp không xem được.
    const gv2 = await login(srv, A().users.teacher2);
    expect((await gv2.get(`${S}/brief`)).status).toBe(403);
  });
});

describe('đợt 6 · chuẩn bị buổi ba nhóm, chế độ buổi (D7, D8)', () => {
  it('thêm mục; nhóm Giáo trình đi theo lesson; thứ tự giữ; một em hai sản phẩm; chế độ Live Quiz lưu vào buổi', async () => {
    const gv = await login(srv, A().users.teacher);
    const hv = await login(srv, data.academic);
    const ops = await login(srv, A().users.ops);
    const c1 = await approvedCourse(gv, hv, 'Chuẩn bị 1');
    const gt = (await hv.post('/curricula', { name: 'GT chuẩn bị' })).data;
    const saved = await hv.call('PUT', `/curricula/${gt.id}`, {
      name: 'GT chuẩn bị',
      units: [unitOf('u1', [c1])],
    });
    expect(saved.status, saved.text).toBe(200);
    const k = (
      await ops.post(`/schools/${A().id}/classes`, {
        name: 'Lớp chuẩn bị',
        homeroomId: A().userIds.teacher,
        curricula: [gt.id],
      })
    ).data;
    await ops.post(`/schools/${A().id}/enroll`, {
      studentIds: [A().students[0].id],
      classId: k.id,
    });
    const S = `/schools/${A().id}/classes/${k.id}`;
    await ops.call('PUT', `${S}/schedules`, {
      schedules: [
        {
          weekday: 2,
          start: '08:00',
          minutes: 60,
          branchIds: [],
          mode: 'onsite',
          fromDate: '2027-04-01',
          toDate: '2027-04-30',
          phase: 1,
        },
      ],
    });
    const ses = ((await gv.get(`${S}/sessions`)).data as { id: string; liveMode: string }[])[0];
    expect(ses.liveMode).toBe('present');
    const base = `${S}/sessions/${ses.id}`;
    const a = await gv.post(`${base}/items`, {
      kind: 'lesson',
      ref: c1,
      title: 'Bài thư viện',
      group: 'library',
    });
    expect(a.status, a.text).toBe(200);
    const b = await gv.post(`${base}/items`, {
      kind: 'link',
      ref: 'https://vi.wikipedia.org',
      title: 'Link',
      group: 'library',
    });
    expect(b.data.group).toBe('library');
    // Thêm lẻ vào nhóm Giáo trình thì rơi về nhóm Thư viện.
    const x = await gv.post(`${base}/items`, {
      kind: 'link',
      ref: 'https://x.vn',
      title: 'X',
      group: 'curriculum',
    });
    expect(x.data.group).toBe('library');
    expect(
      (await gv.post(`${base}/lesson-links`, { curriculumId: gt.id, lessonId: c1 })).status,
    ).toBe(200);
    // Đổi thứ tự trong nhóm Thư viện: giữ sau khi tải lại.
    await gv.call('PUT', `${base}/items`, { order: [x.data.id, b.data.id, a.data.id] });
    const j = (await gv.get(`${S}/journey`)).data.sessions.find(
      (s: { id: string }) => s.id === ses.id,
    );
    const group = (g: string) => j.items.filter((i: { group: string }) => i.group === g);
    expect(group('library').map((i: { id: string }) => i.id)).toEqual([
      x.data.id,
      b.data.id,
      a.data.id,
    ]);
    expect(group('curriculum')).toMatchObject([{ ref: c1, lessonRef: c1 }]);
    // Một em hai sản phẩm (buổi chưa dạy).
    const st = A().students[0].id;
    for (const t of ['Tranh', 'Bài nói'])
      expect(
        (
          await gv.post(`${base}/works`, {
            rows: [{ studentId: st, url: 'https://drive.google.com/x', title: t }],
          })
        ).status,
      ).toBe(200);
    const works = (await gv.get(`${base}/works`)).data as { studentId: string; title: string }[];
    expect(
      works
        .filter((w) => w.studentId === st)
        .map((w) => w.title)
        .sort(),
    ).toEqual(['Bài nói', 'Tranh']);
    // Chế độ buổi.
    expect((await gv.call('PATCH', base, { liveMode: 'live_quiz' })).status).toBe(200);
    expect((await gv.call('PATCH', base, { liveMode: 'xx' })).status).toBe(400);
    const again = ((await gv.get(`${S}/sessions`)).data as { id: string; liveMode: string }[]).find(
      (x) => x.id === ses.id,
    )!;
    expect(again.liveMode).toBe('live_quiz');
  });
});

describe('0.12.171 · hồ sơ tài khoản', () => {
  it('mình xem / sửa hồ sơ mình; người khác không xem được; Admin xem / sửa mọi người', async () => {
    const t = await login(srv, A().users.teacher);
    const admin = await login(srv, data.sysAdmin);
    const mine = await t.get('/profile/me');
    expect(mine.status).toBe(200);
    expect(mine.data.email).toBe(A().users.teacher);
    expect(mine.data.self).toBe(true);
    const put = await call(t, 'PATCH', '/profile/me', {
      displayName: 'Cô Lan',
      phone: '0901 234 567',
      timezone: 'Asia/Ho_Chi_Minh',
      bio: 'Dạy tiếng Anh thiếu nhi.',
    });
    expect(put.status, put.text).toBe(200);
    expect(put.data.displayName).toBe('Cô Lan');
    expect((await t.get('/me')).data.user.displayName).toBe('Cô Lan');
    // Không sửa được email / vai qua hồ sơ; số điện thoại và múi giờ sai bị từ chối.
    expect((await call(t, 'PATCH', '/profile/me', { phone: 'abc' })).status).toBe(400);
    expect((await call(t, 'PATCH', '/profile/me', { timezone: 'khong hop le!' })).status).toBe(400);
    expect((await call(t, 'PATCH', '/profile/me', { name: '   ' })).status).toBe(400);
    // Ảnh đại diện: chỉ nhận ảnh nhỏ dạng data URL.
    expect((await call(t, 'PATCH', '/profile/me', { avatar: 'http://x/y.png' })).status).toBe(400);
    const png =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    expect((await call(t, 'PATCH', '/profile/me', { avatar: png })).data.avatar).toBe(png);
    expect((await call(t, 'PATCH', '/profile/me', { avatar: null })).data.avatar).toBeNull();
    // Người khác không xem / sửa được; Admin được.
    const other = await login(srv, A().users.ops);
    expect((await other.get(`/profile/${mine.data.id}`)).status).toBe(403);
    expect((await call(other, 'PATCH', `/profile/${mine.data.id}`, { bio: 'x' })).status).toBe(403);
    const seen = await admin.get(`/profile/${mine.data.id}`);
    expect(seen.status).toBe(200);
    expect(seen.data.self).toBe(false);
    expect(seen.data.bio).toBe('Dạy tiếng Anh thiếu nhi.');
    expect(
      (await call(admin, 'PATCH', `/profile/${mine.data.id}`, { bio: 'Do Admin sửa' })).status,
    ).toBe(200);
    expect((await t.get('/profile/me')).data.bio).toBe('Do Admin sửa');
  });

  it('Admin xem cả danh sách tài khoản theo trang; người thường không gọi được', async () => {
    const admin = await login(srv, data.sysAdmin);
    const all = await admin.get('/sys/users?q=&page=0&size=2');
    expect(all.status).toBe(200);
    expect(all.data.rows).toHaveLength(2);
    expect(all.data.total).toBeGreaterThan(2);
    const next = await admin.get('/sys/users?q=&page=1&size=2');
    expect(next.data.rows[0].id).not.toBe(all.data.rows[0].id);
    const t = await login(srv, A().users.teacher);
    expect((await t.get('/sys/users?q=&page=0')).status).toBe(403);
  });

  it('0.12.172 · tìm tài khoản không phân biệt hoa thường và dấu; lấy ảnh theo lô', async () => {
    const t = await login(srv, A().users.teacher);
    const admin = await login(srv, data.sysAdmin);
    const me = (await t.get('/profile/me')).data;
    expect((await call(t, 'PATCH', '/profile/me', { name: 'Lê Thị Hoa Đặng' })).status).toBe(200);
    for (const q of ['le thi hoa dang', 'LÊ THỊ HOA ĐẶNG', 'Lê thi Hoa', 'hoa dang']) {
      const r = await admin.get(`/sys/users?q=${encodeURIComponent(q)}&page=0&size=25`);
      expect(
        r.data.rows.some((u: { id: string }) => u.id === me.id),
        q,
      ).toBe(true);
    }
    // Ảnh theo lô: chỉ người có ảnh; mọi tài khoản đăng nhập đều gọi được.
    const png =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    await call(t, 'PATCH', '/profile/me', { avatar: png });
    const other = await login(srv, A().users.ops);
    const got = await other.get(`/avatars?ids=${me.id},khong-co`);
    expect(got.status).toBe(200);
    expect(got.data).toEqual({ [me.id]: png });
    expect((await other.get('/avatars')).data).toEqual({});
  });
});
