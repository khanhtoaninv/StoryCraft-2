// Mốc 12 đợt 3: cây giáo trình chung ở `sys` (SPEC §11.5 bản 3.0; KIEN-TRUC 12.2). Thay phần giáo trình theo
// trường của `m11-kho.test.ts`.
// - Một mục nằm ở 2 lesson của 2 giáo trình mà chỉ một dòng `library_items` (tham chiếu, không chép).
// - Giáo viên, Vận hành gọi đường sửa giáo trình bị 403; chỉ gắn được bài đã duyệt.
// - Gỡ mục khỏi thư viện thì giáo trình báo lesson thiếu bài, không lỗi; duyệt bản mới thì lesson dùng bản mới.
// - Mốc giữa / cuối kỳ sau một unit.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Course } from '../../src/core/types';
import { startServer, type Server } from './serverKit';
import { login, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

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
      units: [
        { id: 'u1', name: 'Unit 1 · Hello', lessons: [c1, c2] },
        { id: 'u2', name: 'Unit 2', lessons: [] },
      ],
    });
    expect(save1.status, save1.text).toBe(200);
    // Lesson nhận cả dạng `{ ref }` như dữ liệu lưu.
    const save2 = await hv.call('PUT', `/curricula/${s2.id}`, {
      name: 'Phonics',
      units: [{ id: 'p1', name: 'Phonics 1', lessons: [{ ref: c1 }] }],
    });
    expect(save2.status, save2.text).toBe(200);
    // Mọi người lớn đọc được, kể cả giáo viên trường khác.
    for (const who of [gv, qt, gvB]) {
      const list = (await who.get('/curricula')).data as any[];
      const st = list.find((x) => x.id === s1.id);
      expect(st.units[0].lessons).toEqual([c1, c2]);
      expect(st.items[c1]).toMatchObject({ id: c1, title: 'Hello song', kind: 'course', rev: 1 });
      expect(list.find((x) => x.id === s2.id).units[0].lessons).toEqual([c1]);
    }
    // Một mục ở 2 lesson của 2 giáo trình: chỉ một dòng library_items.
    expect(
      ((await gv.get('/lib/mine')).data as any[]).filter((x) => x.originId === c1),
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

  it('chỉ gắn được bài đã duyệt; gỡ khỏi thư viện thì báo thiếu bài, không lỗi; bản mới thay bản cũ', async () => {
    const gv = await login(srv, A.users.teacher);
    const hv = await login(srv, data.academic);
    const ok = await approved(gv, hv, 'My family');
    const draft = `c_gt_nhap${++n}`;
    await gv.call('PUT', `/lib/courses/${draft}`, {
      client: 'k',
      course: { ...SAMPLE, id: draft, title: 'Nháp', status: 'draft', doneAt: null },
    });
    // Bản 3.2 D1: bài Riêng tư đưa được vào lesson (thành Theo giáo trình, `m12-ban32`); bài đang chờ duyệt
    // thì không.
    await gv.post(`/lib/items/${draft}/submit`, { client: 'k' });
    const cu = (await hv.post('/curricula', { name: 'Movers' })).data;
    const bad = await hv.call('PUT', `/curricula/${cu.id}`, {
      name: 'Movers',
      units: [{ id: 'u1', name: 'U1', lessons: [ok, draft] }],
    });
    expect(bad.status).toBe(422);
    expect(bad.data.miss).toEqual([draft]);
    const units = [{ id: 'u1', name: 'U1', lessons: [ok] }];
    expect((await hv.call('PUT', `/curricula/${cu.id}`, { name: 'Movers', units })).status).toBe(
      200,
    );
    // Học vụ gỡ bài khỏi thư viện: giáo trình còn lesson, báo thiếu bài.
    expect(
      (await hv.post(`/lib/items/${ok}/review`, { decision: 'unpublish', note: 'Sai ảnh' })).status,
    ).toBe(200);
    const after = ((await gv.get('/curricula')).data as any[]).find((x) => x.id === cu.id);
    expect(after.units[0].lessons).toEqual([ok]);
    expect(after.items[ok]).toBeNull();
    // Lưu lại giáo trình vẫn được (lesson cũ thiếu bài không chặn lưu).
    expect((await hv.call('PUT', `/curricula/${cu.id}`, { name: 'Movers 2', units })).status).toBe(
      200,
    );
    // Giáo viên sửa, trình lại, duyệt: lesson có bài lại. Rồi Bản mới duyệt xong thay bản cũ.
    await gv.post(`/lib/items/${ok}/submit`, { client: 'k' });
    await hv.post(`/lib/items/${ok}/review`, { decision: 'approve' });
    const rev2 = await gv.post(`/lib/courses/${ok}/new-rev`, { id: `${ok}_r2` });
    expect(rev2.status, rev2.text).toBe(200);
    await gv.post(`/lib/items/${ok}_r2/submit`, { client: 'k' });
    await hv.post(`/lib/items/${ok}_r2/review`, { decision: 'approve' });
    const now = ((await gv.get('/curricula')).data as any[]).find((x) => x.id === cu.id);
    expect(now.items[ok]).toMatchObject({ id: `${ok}_r2`, rev: 2 });
  });

  it('mốc giữa / cuối kỳ sau một unit; mỗi loại một mốc; xóa unit thì bỏ mốc của nó', async () => {
    const hv = await login(srv, data.academic);
    const cu = (await hv.post('/curricula', { name: 'Flyers' })).data;
    const units = [
      { id: 'u1', name: 'U1', lessons: [] },
      { id: 'u2', name: 'U2', lessons: [] },
      { id: 'u3', name: 'U3', lessons: [] },
    ];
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
    expect((await hv.call('DELETE', `/curricula/${cu.id}`)).status).toBe(200);
  });
});
