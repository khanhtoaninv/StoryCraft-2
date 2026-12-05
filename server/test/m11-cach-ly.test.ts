// Mốc 11 đợt 1, mốc 12 đợt 1–2, 8 (tiêu chí "người dùng trường A không thấy dữ liệu trường B, trừ thư viện chung và giáo trình; kiểm tự động theo từng vai
// trò"): ma trận mọi vai trò của trường A × mọi đường dẫn dữ liệu trường (sinh từ ROUTES, T5) gọi vào
// trường B đều bị từ chối, không lộ dữ liệu, và dữ liệu B không đổi.
import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ROUTES } from '../src/v1/routeList';
import { startServer, type Server } from './serverKit';
import { login, openLive, seed, V1, type Seed, type SeedSchool } from './v1Kit';

const PORT = 8801;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;
/**
 * Mỗi trường một tệp "Của lớp" (có tài nguyên R2) để ma trận chạm cả đường tệp của lớp (mốc 12 đợt 2).
 * Bài giảng, mẫu, Storyline của mốc 11 đã lên thư viện chung (`/lib`, không theo trường): cách ly ở đó là
 * "Của tôi" theo tài khoản (`m12-thu-vien.test.ts`).
 */
const made: Record<string, { fid: string; title: string }> = {};

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m11-cachly-')));
  data = await seed(srv);
  [A, B] = data.schools;
  for (const s of [A, B]) {
    const gv = await login(srv, s.users.teacher);
    const bytes = new TextEncoder().encode(`Tệp lớp ${s.id}`);
    const hash = createHash('sha256').update(bytes).digest('hex');
    const up = await fetch(`${srv.base}/api/v1/lib/blobs/${hash}`, {
      method: 'PUT',
      headers: { cookie: gv.cookie },
      body: bytes as BodyInit,
    });
    expect(up.status).toBe(200);
    const title = `Tệp riêng ${s.id}`;
    const f = await gv.post(`/schools/${s.id}/classes/${s.classId}/files`, {
      kind: 'pdf',
      title,
      file: { hash, size: bytes.length, name: 'a.pdf', mime: 'application/pdf' },
    });
    expect(f.status, f.text).toBe(200);
    made[s.id] = { fid: f.data.id, title };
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
    .replace(':cuid', 'cu_khong_co')
    .replace(':seid', 'ses_khong_co')
    .replace(':fid', made[s.id].fid);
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
    Admin: await login(srv, data.sysAdmin),
    'Học vụ': await login(srv, data.academic),
    'Vận hành A': await login(srv, A.users.ops),
    'giáo viên hai A': await login(srv, A.users.teacher2),
    'giáo viên A': await login(srv, A.users.teacher),
    'chưa đăng nhập': new V1(srv.base),
  };
  // Học sinh A đã vào buổi của lớp mình.
  const gv = ids['giáo viên A'];
  const code = await openLive(gv, A.id, A.classId);
  const j = await new V1(srv.base).post('/hoc/vao', {
    code,
    student: A.students[0].id,
    pin: A.students[0].pin,
  });
  expect(j.status).toBe(200);
  ids['học sinh A'] = new V1(srv.base, { 'x-sc-student': j.data.token });
  return ids;
}

/** Ảnh chụp dữ liệu trường B (đọc bằng quản trị trường B). */
async function snapshotB() {
  const qt = await login(srv, B.users.ops);
  const pick = async (p: string) => (await qt.get(p)).text;
  return [
    await pick(`/schools/${B.id}`),
    await pick(`/schools/${B.id}/grades`),
    await pick(`/schools/${B.id}/classes`),
    await pick(`/schools/${B.id}/classes/${B.classId}/students`),
    (await pick(`/schools/${B.id}/members`)).replace(/"classes":\[[^\]]*\]/g, ''),
    await pick(`/schools/${B.id}/invites`),
    (await pick(`/schools/${B.id}/curricula`)).replace(/"updatedAt":\d+/g, ''),
    await pick(`/schools/${B.id}/classes/${B.classId}/files`),
  ];
}

describe('cách ly trường (ma trận vai trò × đường dẫn)', () => {
  it('có đủ đường dữ liệu trường trong ma trận', () => {
    expect(schoolRoutes.length).toBeGreaterThanOrEqual(20);
    for (const r of schoolRoutes) expect(r.action, r.key).toBeTruthy();
  });

  it('Vận hành A đọc được mọi đường GET của trường A (đối chứng)', async () => {
    const qt = await login(srv, A.users.ops);
    // Trừ: buổi đang dạy (chỉ giáo viên lớp, bảng 12.4) và đường đọc theo mã buổi (ma trận dùng mã giả: 404).
    const skip = (x: (typeof schoolRoutes)[number]) =>
      [
        'liveGet',
        'sessionJoined',
        'sessionWorks',
        'sessionSummaryGet',
        'sessionPrepGet',
        'sessionInfoRefs',
      ].includes(x.key);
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
    ];
    let cells = 0;
    // Bản 3.21 (0.13.14): Admin vào được mọi trường (làm tất), nên không nằm trong ma trận từ chối.
    for (const [who, c] of Object.entries(ids).filter(([k]) => k !== 'Admin'))
      for (const r of schoolRoutes) {
        const res = await c.call(r.method, fill(r.path, B), BODY);
        const tag = `${who}: ${r.method} ${r.path} → ${res.status}`;
        expect([401, 403, 404], tag).toContain(res.status);
        for (const s of secrets) expect(res.text.includes(s), `${tag} lộ "${s}"`).toBe(false);
        cells++;
      }
    expect(cells).toBe((Object.keys(ids).length - 1) * schoolRoutes.length);
    expect(await snapshotB()).toEqual(before);
  });

  it('học sinh A không vào được buổi của lớp B; mã buổi B không mở tên học sinh A', async () => {
    const gvB = await login(srv, B.users.teacher);
    const codeB = await openLive(gvB, B.id, B.classId);
    const anon = new V1(srv.base);
    const cross = await anon.post('/hoc/vao', {
      code: codeB,
      student: A.students[1].id,
      pin: A.students[1].pin,
    });
    expect(cross.status).toBe(404);
    const roster = await anon.get(`/hoc/buoi/${codeB}`);
    expect(roster.status).toBe(200);
    expect(roster.text.includes(A.students[1].name)).toBe(false);
  });

  it('Admin đọc được dữ liệu của trường (bản 3.21: bỏ K4 cho Admin)', async () => {
    const sys = await login(srv, data.sysAdmin);
    for (const p of [
      `/schools/${A.id}/classes`,
      `/schools/${A.id}/classes/${A.classId}/students`,
      `/schools/${A.id}/members`,
    ])
      expect((await sys.get(p)).status, p).toBe(200);
    // Nhưng thấy danh sách trường và mời được Vận hành.
    expect((await sys.get('/schools')).data.length).toBeGreaterThanOrEqual(2);
    const inv = await sys.post(`/schools/${A.id}/invites`, {
      name: 'Quản trị mới',
      email: 'qt-moi@thu.local',
      role: 'ops',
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
