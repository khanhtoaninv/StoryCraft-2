// Mốc 11 đợt 1 (tiêu chí "người dùng trường A không thấy dữ liệu trường B, kiểm tự động theo từng vai
// trò"): ma trận mọi vai trò của trường A × mọi đường dẫn dữ liệu trường (sinh từ ROUTES, T5) gọi vào
// trường B đều bị từ chối, không lộ dữ liệu, và dữ liệu B không đổi.
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ROUTES } from '../src/v1/routeList';
import { startServer, type Server } from './serverKit';
import { login, seed, V1, type Seed, type SeedSchool } from './v1Kit';

const PORT = 8801;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;
/**
 * Mỗi trường một bài (có ảnh nhúng, nên có tài nguyên R2) để ma trận chạm cả đường bài giảng (đợt 5); một
 * giáo trình, một mẫu, một bài Storyline (đợt 7).
 */
const made: Record<
  string,
  { course: string; asset: string; title: string; cuid: string; tid: string; slid: string }
> = {};
const SAMPLE = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m11-cachly-')));
  data = await seed(srv);
  [A, B] = data.schools;
  for (const s of [A, B]) {
    const au = await login(srv, s.users.author);
    const id = `c_cachly_${s.id}`;
    const title = `Bài riêng ${s.id}`;
    const r = await au.call('PUT', `/schools/${s.id}/courses/${id}`, {
      client: 'k1',
      course: { ...SAMPLE, id, title },
    });
    expect(r.status, r.text).toBe(200);
    const got = await au.get(`/schools/${s.id}/courses/${id}`);
    const asset = String(
      Object.values(got.data.course.library as Record<string, { src: string }>)[0].src,
    ).slice(3);
    const cu = await au.post(`/schools/${s.id}/curricula`, { name: `Giáo trình ${s.id}` });
    expect(cu.status, cu.text).toBe(200);
    const tid = `t_cachly_${s.id}`;
    const tp = await au.call('PUT', `/schools/${s.id}/templates/${tid}`, {
      template: { id: tid, name: `Mẫu ${s.id}`, kind: 'object', objects: [] },
      scope: 'school',
    });
    expect(tp.status, tp.text).toBe(200);
    const html = new TextEncoder().encode(`<p>Storyline ${s.id}</p>`);
    const hash = createHash('sha256').update(html).digest('hex');
    const up = await fetch(`${srv.base}/api/v1/schools/${s.id}/blobs/${hash}`, {
      method: 'PUT',
      headers: { cookie: au.cookie },
      body: html as BodyInit,
    });
    expect(up.status).toBe(200);
    const sl = await au.post(`/schools/${s.id}/storylines`, {
      title: `Storyline ${s.id}`,
      files: [{ path: 'story.html', hash, size: html.length }],
    });
    expect(sl.status, sl.text).toBe(200);
    made[s.id] = { course: id, asset, title, cuid: cu.data.id, tid, slid: sl.data.id };
  }
});
afterAll(() => srv?.stop());

/** Thay tham số đường bằng id của một trường. */
function fill(path: string, s: SeedSchool) {
  return path
    .replace(':sid', s.id)
    .replace(':cid', s.classId)
    .replace(':gid', s.gradeId)
    .replace(':stid', s.students[0].id)
    .replace(':uid', s.userIds.teacher)
    .replace(':crid', made[s.id].course)
    .replace(':hash', made[s.id].asset)
    .replace(':cuid', made[s.id].cuid)
    .replace(':tid', made[s.id].tid)
    .replace(':slid', made[s.id].slid);
}
/** Thân yêu cầu đủ hợp lệ để nếu thiếu kiểm quyền thì yêu cầu sẽ thật sự đổi dữ liệu. */
const BODY = {
  name: 'Đổi tên thử',
  names: ['Người lạ'],
  rows: [{ name: 'Người lạ', email: 'la@thu.local', role: 'teacher' }],
  email: 'la@thu.local',
  role: 'teacher',
  userIds: [],
  gradeId: null,
};

const schoolRoutes = ROUTES.filter((r) => r.scope === 'school');

async function identities() {
  const ids: Record<string, V1> = {
    'quản trị hệ thống': await login(srv, data.sysAdmin),
    'quản trị trường A': await login(srv, A.users.school_admin),
    'người soạn A': await login(srv, A.users.author),
    'giáo viên A': await login(srv, A.users.teacher),
    'chưa đăng nhập': new V1(srv.base),
  };
  // Học sinh A đã vào buổi của lớp mình.
  const gv = ids['giáo viên A'];
  expect((await gv.post(`/schools/${A.id}/classes/${A.classId}/live`)).status).toBe(200);
  const j = await new V1(srv.base).post('/hoc/vao', {
    code: A.joinCode,
    student: A.students[0].id,
    pin: A.students[0].pin,
  });
  expect(j.status).toBe(200);
  ids['học sinh A'] = new V1(srv.base, { 'x-sc-student': j.data.token });
  return ids;
}

/** Ảnh chụp dữ liệu trường B (đọc bằng quản trị trường B). */
async function snapshotB() {
  const qt = await login(srv, B.users.school_admin);
  const pick = async (p: string) => (await qt.get(p)).text;
  return [
    await pick(`/schools/${B.id}`),
    await pick(`/schools/${B.id}/grades`),
    await pick(`/schools/${B.id}/classes`),
    await pick(`/schools/${B.id}/classes/${B.classId}/students`),
    (await pick(`/schools/${B.id}/members`)).replace(/"classes":\[[^\]]*\]/g, ''),
    (await pick(`/schools/${B.id}/courses`)).replace(/"updatedAt":\d+/g, ''),
    await pick(`/schools/${B.id}/courses/${made[B.id].course}`),
    await pick(`/schools/${B.id}/invites`),
    (await pick(`/schools/${B.id}/kho`)).replace(/"doneAt":\d+/g, ''),
    (await pick(`/schools/${B.id}/curricula`)).replace(/"updatedAt":\d+/g, ''),
    await pick(`/schools/${B.id}/templates`),
    await pick(`/schools/${B.id}/storylines/${made[B.id].slid}`),
  ];
}

describe('cách ly trường (ma trận vai trò × đường dẫn)', () => {
  it('có đủ đường dữ liệu trường trong ma trận', () => {
    expect(schoolRoutes.length).toBeGreaterThanOrEqual(20);
    for (const r of schoolRoutes) expect(r.action, r.key).toBeTruthy();
  });

  it('quản trị trường A đọc được mọi đường GET của trường A (đối chứng)', async () => {
    const qt = await login(srv, A.users.school_admin);
    // Trừ: buổi đang dạy (chỉ giáo viên lớp), Take note (bảng 7.1: quản trị trường không có note).
    const skip = (x: (typeof schoolRoutes)[number]) =>
      x.key === 'liveGet' || x.action === 'note.own';
    for (const r of schoolRoutes.filter((x) => x.method === 'GET' && !skip(x))) {
      const res = await qt.get(fill(r.path, A));
      expect(res.status, `${r.method} ${r.path}`).toBe(200);
    }
  });

  it('mọi vai trò của trường A gọi mọi đường của trường B đều bị từ chối', async () => {
    const before = await snapshotB();
    const ids = await identities();
    const secrets = [
      B.name,
      B.classId,
      ...B.students.map((s) => s.name),
      B.users.teacher,
      made[B.id].title,
      `Giáo trình ${B.id}`,
      `Mẫu ${B.id}`,
      `Storyline ${B.id}`,
    ];
    let cells = 0;
    for (const [who, c] of Object.entries(ids))
      for (const r of schoolRoutes) {
        const res = await c.call(r.method, fill(r.path, B), BODY);
        const tag = `${who}: ${r.method} ${r.path} → ${res.status}`;
        expect([401, 403, 404], tag).toContain(res.status);
        for (const s of secrets) expect(res.text.includes(s), `${tag} lộ "${s}"`).toBe(false);
        cells++;
      }
    expect(cells).toBe(Object.keys(ids).length * schoolRoutes.length);
    expect(await snapshotB()).toEqual(before);
  });

  it('học sinh A không vào được buổi của lớp B; mã lớp B không mở tên học sinh A', async () => {
    const gvB = await login(srv, B.users.teacher);
    expect((await gvB.post(`/schools/${B.id}/classes/${B.classId}/live`)).status).toBe(200);
    const anon = new V1(srv.base);
    const cross = await anon.post('/hoc/vao', {
      code: B.joinCode,
      student: A.students[1].id,
      pin: A.students[1].pin,
    });
    expect(cross.status).toBe(404);
    const roster = await anon.get(`/hoc/lop/${B.joinCode}`);
    expect(roster.status).toBe(200);
    expect(roster.text.includes(A.students[1].name)).toBe(false);
  });

  it('quản trị hệ thống không đọc dữ liệu học sinh của trường (K4)', async () => {
    const sys = await login(srv, data.sysAdmin);
    for (const p of [
      `/schools/${A.id}/classes`,
      `/schools/${A.id}/classes/${A.classId}/students`,
      `/schools/${A.id}/members`,
    ])
      expect((await sys.get(p)).status, p).toBe(404);
    // Nhưng thấy danh sách trường và mời được quản trị trường.
    expect((await sys.get('/schools')).data.length).toBeGreaterThanOrEqual(2);
    const inv = await sys.post(`/schools/${A.id}/invites`, {
      name: 'Quản trị mới',
      email: 'qt-moi@thu.local',
      role: 'school_admin',
    });
    expect(inv.status).toBe(200);
    const bad = await sys.post(`/schools/${A.id}/invites`, {
      name: 'Giáo viên',
      email: 'gv-moi@thu.local',
      role: 'teacher',
    });
    expect(bad.status).toBe(403);
  });
});
