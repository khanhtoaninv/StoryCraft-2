// Mốc 12 đợt 3: cây giáo trình chung ở `sys` (SPEC §11.5 bản 3.0; KIEN-TRUC 12.2). Thay phần giáo trình theo
// trường của `m11-kho.test.ts`.
// - Một mục nằm ở 2 lesson của 2 giáo trình mà chỉ một dòng `library_items` (tham chiếu, không chép).
// - Giáo viên, Vận hành gọi đường sửa giáo trình bị 403; giáo viên chỉ nhận giáo trình của lớp mình; mục đang
//   chờ duyệt không vào lesson được.
// - Xóa mục thì giáo trình báo lesson thiếu bài, không lỗi; bản mới được cho dùng thì lesson dùng bản mới.
// - Mốc giữa / cuối kỳ sau một unit.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Course } from '../../src/core/types';
import { startServer, type Server } from './serverKit';
import { login, seed, unitOf, type Seed, type SeedSchool, type V1 } from './v1Kit';

const PORT = 8810;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;
const SAMPLE: Course = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-gt-')));
  data = await seed(srv);
  [A, B] = data.schools;
});
afterAll(() => srv?.stop());

let n = 0;
/** Bài của giáo viên `c`, đã trình và được Học vụ `hv` duyệt. Trả mã bài (= mã dòng bài). */
async function approved(c: V1, hv: V1, title: string) {
  const id = `c_gt${++n}`;
  const put = await c.call('PUT', `/lib/courses/${id}`, {
    client: 'k',
    course: { ...SAMPLE, id, title, status: 'draft', doneAt: null },
  });
  expect(put.status, put.text).toBe(200);
  expect((await c.post(`/lib/items/${id}/submit`, { client: 'k' })).status).toBe(200);
  expect((await hv.post(`/lib/items/${id}/review`, { decision: 'approve' })).status).toBe(200);
  return id;
}

describe('cây giáo trình chung', () => {
  it('Học vụ dựng 2 giáo trình dùng chung một bài; chỉ một dòng library_items; giáo viên, Vận hành chỉ xem', async () => {
    const gv = await login(srv, A.users.teacher);
    const hv = await login(srv, data.academic);
    const qt = await login(srv, A.users.ops);
    const gvB = await login(srv, B.users.teacher);
    const c1 = await approved(gv, hv, 'Hello song');
    const c2 = await approved(gv, hv, 'Greetings');
    const s1 = (await hv.post('/curricula', { name: 'Starters' })).data;
    const s2 = (await hv.post('/curricula', { name: 'Phonics' })).data;
    expect(s1.units).toEqual([]);
    const save1 = await hv.call('PUT', `/curricula/${s1.id}`, {
      name: 'Starters',
      units: [unitOf('u1', [c1, c2]), unitOf('u2', [])],
    });
    expect(save1.status, save1.text).toBe(200);
    const save2 = await hv.call('PUT', `/curricula/${s2.id}`, {
      name: 'Phonics',
      units: [unitOf('p1', [c1])],
    });
    expect(save2.status, save2.text).toBe(200);
    const ids = (u: any) => u.lessons.map((k: any) => k.items);
    // Học vụ, Vận hành đọc mọi giáo trình; giáo viên chưa có lớp dùng thì không nhận.
    for (const who of [hv, qt]) {
      const list = (await who.get('/curricula')).data as any[];
      const st = list.find((x) => x.id === s1.id);
      expect(ids(st.units[0])).toEqual([[c1], [c2]]);
      expect(st.items[c1]).toMatchObject({ id: c1, title: 'Hello song', kind: 'course', rev: 1 });
      expect(ids(list.find((x) => x.id === s2.id).units[0])).toEqual([[c1]]);
    }
    for (const who of [gv, gvB])
      expect(((await who.get('/curricula')).data as any[]).map((x) => x.id)).not.toContain(s1.id);
    // Một mục ở 2 lesson của 2 giáo trình: chỉ một dòng library_items (nay ở Hệ thống).
    expect(
      ((await hv.get('/lib/library?scope=system')).data as any[]).filter((x) => x.originId === c1),
    ).toHaveLength(1);
    // Giáo viên, Vận hành không sửa được.
    for (const who of [gv, qt]) {
      expect((await who.post('/curricula', { name: 'Lén' })).status).toBe(403);
      expect((await who.call('PUT', `/curricula/${s1.id}`, { name: 'x', units: [] })).status).toBe(
        403,
      );
      expect((await who.call('DELETE', `/curricula/${s1.id}`)).status).toBe(403);
    }
    // Admin thay được.
    const sys = await login(srv, data.sysAdmin);
    expect(
      (await sys.call('PUT', `/curricula/${s2.id}`, { name: 'Phonics', units: [] })).status,
    ).toBe(200);
  });

  it('mục chờ duyệt không vào lesson; bản mới thay bản cũ; xóa mục thì báo thiếu bài, không lỗi', async () => {
    const gv = await login(srv, A.users.teacher);
    const hv = await login(srv, data.academic);
    const ok = await approved(gv, hv, 'My family');
    const draft = `c_gt_nhap${++n}`;
    await gv.call('PUT', `/lib/courses/${draft}`, {
      client: 'k',
      course: { ...SAMPLE, id: draft, title: 'Nháp', status: 'draft', doneAt: null },
    });
    await gv.post(`/lib/items/${draft}/submit`, { client: 'k' });
    const cu = (await hv.post('/curricula', { name: 'Movers' })).data;
    const bad = await hv.call('PUT', `/curricula/${cu.id}`, {
      name: 'Movers',
      units: [unitOf('u1', [ok, draft])],
    });
    expect(bad.status).toBe(422);
    expect(bad.data.miss).toEqual([draft]);
    const units = [unitOf('u1', [ok])];
    const save = (name: string) => hv.call('PUT', `/curricula/${cu.id}`, { name, units });
    expect((await save('Movers')).status).toBe(200);
    const read = async () =>
      ((await hv.get('/curricula')).data as any[]).find((x) => x.id === cu.id);
    // Học vụ làm bản mới rồi cho lớp dùng: lesson dùng bản mới.
    const rev2 = await hv.post(`/lib/courses/${ok}/new-rev`, { id: `${ok}_r2` });
    expect(rev2.status, rev2.text).toBe(200);
    expect((await read()).items[ok]).toMatchObject({ id: ok, rev: 1 });
    const apply = await hv.post(`/lib/items/${ok}_r2/apply`);
    expect(apply.status, apply.text).toBe(200);
    expect((await read()).items[ok]).toMatchObject({ id: `${ok}_r2`, rev: 2 });
    // Xóa cả hai bản: giáo trình còn lesson, báo thiếu bài.
    for (const id of [`${ok}_r2`, ok])
      expect((await hv.call('DELETE', `/lib/items/${id}`)).status).toBe(200);
    const after = await read();
    expect(after.units[0].lessons[0].items).toEqual([ok]);
    expect(after.items[ok]).toBeNull();
    // Học vụ khôi phục bài: lesson có bài lại. Xóa lại rồi xóa hẳn.
    expect((await hv.post(`/lib/courses/${ok}/restore`)).status).toBe(200);
    expect((await read()).items[ok]).toMatchObject({ id: ok });
    expect((await hv.call('DELETE', `/lib/items/${ok}`)).status).toBe(200);
    expect((await hv.call('DELETE', `/lib/courses/${ok}`)).status).toBe(200);
    expect((await read()).items[ok]).toBeNull();
    // Lưu lại giáo trình vẫn được (lesson cũ thiếu bài không chặn lưu).
    expect((await save('Movers 2')).status).toBe(200);
  });

  it('mốc giữa / cuối kỳ sau một unit; mỗi loại một mốc; xóa unit thì bỏ mốc của nó', async () => {
    const hv = await login(srv, data.academic);
    const cu = (await hv.post('/curricula', { name: 'Flyers' })).data;
    const units = [unitOf('u1', []), unitOf('u2', []), unitOf('u3', [])];
    const r = await hv.call('PUT', `/curricula/${cu.id}`, {
      name: 'Flyers',
      units,
      milestones: [
        { kind: 'mid', after: 'u1' },
        { kind: 'final', after: 'u3' },
      ],
    });
    expect(r.status, r.text).toBe(200);
    expect(r.data.milestones).toEqual([
      { kind: 'mid', after: 'u1' },
      { kind: 'final', after: 'u3' },
    ]);
    const dup = await hv.call('PUT', `/curricula/${cu.id}`, {
      name: 'Flyers',
      units,
      milestones: [
        { kind: 'mid', after: 'u1' },
        { kind: 'mid', after: 'u2' },
      ],
    });
    expect(dup.status).toBe(400);
    // Không gửi mốc thì giữ mốc cũ; xóa unit 3 thì mốc cuối kỳ mất theo.
    const cut = await hv.call('PUT', `/curricula/${cu.id}`, {
      name: 'Flyers',
      units: units.slice(0, 2),
    });
    expect(cut.data.milestones).toEqual([{ kind: 'mid', after: 'u1' }]);
    // Gửi danh sách rỗng thì bỏ hết mốc.
    const none = await hv.call('PUT', `/curricula/${cu.id}`, {
      name: 'Flyers',
      units: units.slice(0, 2),
      milestones: [],
    });
    expect(none.data.milestones).toEqual([]);
    expect((await hv.call('DELETE', `/curricula/${cu.id}`)).status).toBe(200);
  });
});
