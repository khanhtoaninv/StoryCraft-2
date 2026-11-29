// Thư mục trong Thư viện (docs/KE-HOACH-THU-MUC-THU-VIEN.md): của ai người đó quản; tối đa 3 cấp; tên không
// trùng cùng cấp; xóa thư mục thì mục dời lên một cấp; mục con của set theo cha; Hệ thống do Học vụ quản;
// Thùng rác giữ chỗ cũ; nhân bản về gốc.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

const PORT = 8850;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-folder-')));
  data = await seed(srv);
  [A, B] = data.schools;
});
afterAll(() => srv?.stop());

async function link(c: V1, title: string, system = false) {
  const r = await c.post('/lib/items', {
    kind: 'link',
    title,
    url: 'https://example.com/a',
    ...(system ? { system: true } : {}),
  });
  expect(r.status, r.text).toBe(200);
  return r.data as { id: string; originId: string };
}
const mk = async (c: V1, name: string, parent: string | null = null, scope = 'mine') => {
  const r = await c.post('/lib/folders', { name, parent, scope });
  expect(r.status, r.text).toBe(200);
  return r.data as { id: string };
};
const move = (c: V1, ids: string[], folder: string | null) =>
  c.post('/lib/folders/move-items', { ids, folder });
const tree = async (c: V1, scope = 'mine') =>
  (await c.get(`/lib/folders?scope=${scope}`)).data as any[];
const where = async (c: V1, id: string) =>
  ((await c.get('/lib/mine')).data as any[]).find((x) => x.id === id)?.folder ?? null;

describe('thư mục "Của tôi"', () => {
  it('tạo, đổi tên, dời; mục chuyển vào và ra; người khác không thấy', async () => {
    const gv = await login(srv, A.users.teacher);
    const gvB = await login(srv, B.users.teacher);
    const u3 = await mk(gv, 'Unit 3');
    const rd = await mk(gv, 'Reading', u3.id);
    const x = await link(gv, 'Bài 1');
    expect(await where(gv, x.id)).toBeNull();
    expect((await move(gv, [x.id], rd.id)).status).toBe(200);
    expect(await where(gv, x.id)).toBe(rd.id);
    const t = await tree(gv);
    expect(t.find((f) => f.id === rd.id)).toMatchObject({ parent: u3.id, items: 1 });
    expect((await gv.call('PATCH', `/lib/folders/${rd.id}`, { name: 'Đọc hiểu' })).status).toBe(
      200,
    );
    expect((await tree(gv)).find((f) => f.id === rd.id).name).toBe('Đọc hiểu');
    // Người khác không thấy, không đổi, không xóa, không chuyển vào.
    expect(await tree(gvB)).toEqual([]);
    expect((await gvB.call('PATCH', `/lib/folders/${rd.id}`, { name: 'Đổi' })).status).toBe(404);
    expect((await gvB.call('DELETE', `/lib/folders/${rd.id}`)).status).toBe(404);
    const y = await link(gvB, 'Của B');
    expect((await move(gvB, [y.id], rd.id)).status).toBe(404);
    expect((await move(gvB, [x.id], null)).status).toBe(403);
    expect((await move(gv, [x.id], null)).status).toBe(200);
    expect(await where(gv, x.id)).toBeNull();
  });

  it('tối đa 3 cấp, không vòng, tên không trùng cùng cấp, tên hợp lệ', async () => {
    const gv = await login(srv, A.users.teacher);
    const a = await mk(gv, 'Cấp 1');
    const b = await mk(gv, 'Cấp 2', a.id);
    const c3 = await mk(gv, 'Cấp 3', b.id);
    expect((await gv.post('/lib/folders', { name: 'Cấp 4', parent: c3.id })).status).toBe(409);
    expect((await gv.post('/lib/folders', { name: 'cấp 1' })).status).toBe(409);
    expect((await gv.post('/lib/folders', { name: '' })).status).toBe(400);
    expect((await gv.post('/lib/folders', { name: 'a/b' })).status).toBe(400);
    expect((await gv.post('/lib/folders', { name: 'x'.repeat(61) })).status).toBe(400);
    expect((await gv.post('/lib/folders', { name: 'Con', parent: 'fo_khong_co' })).status).toBe(
      404,
    );
    const dup = await gv.call('PATCH', `/lib/folders/${a.id}`, { parent: c3.id });
    expect(dup.status).toBe(409);
    expect(dup.data.error).toBe('cycle');
    // Dời cây cao 3 vào thư mục khác thành 4 cấp thì bị chặn.
    const z = await mk(gv, 'Khác');
    expect((await gv.call('PATCH', `/lib/folders/${a.id}`, { parent: z.id })).status).toBe(409);
    expect((await gv.call('PATCH', `/lib/folders/${c3.id}`, { parent: z.id })).status).toBe(200);
  });

  it('xóa thư mục: mục và thư mục con dời lên một cấp, mục không bị xóa; trùng tên thì thêm số', async () => {
    const gv = await login(srv, A.users.teacher);
    const top = await mk(gv, 'Trên');
    const mid = await mk(gv, 'Giữa', top.id);
    const kid = await mk(gv, 'Con', mid.id);
    await mk(gv, 'Con', top.id);
    const x = await link(gv, 'Trong giữa');
    const y = await link(gv, 'Trong con');
    await move(gv, [x.id], mid.id);
    await move(gv, [y.id], kid.id);
    const del = await gv.call('DELETE', `/lib/folders/${mid.id}`);
    expect(del.status).toBe(200);
    expect(del.data).toMatchObject({ moved: 1, folders: 1 });
    expect(await where(gv, x.id)).toBe(top.id);
    expect(await where(gv, y.id)).toBe(kid.id);
    const t = await tree(gv);
    expect(t.find((f) => f.id === mid.id)).toBeUndefined();
    const k = t.find((f) => f.id === kid.id);
    expect(k.parent).toBe(top.id);
    expect(k.name).toBe('Con (2)');
    // Xóa thư mục ở gốc: mục ra gốc.
    expect((await gv.call('DELETE', `/lib/folders/${top.id}`)).status).toBe(200);
    expect(await where(gv, x.id)).toBeNull();
    expect((await gv.get(`/lib/items/${x.id}`)).status).toBe(200);
  });

  it('mục con của set theo mục cha; vào set thì rời thư mục; mục chia sẻ, đã khóa vẫn chuyển được', async () => {
    const gv = await login(srv, A.users.teacher);
    const f = await mk(gv, 'Set');
    const p = await link(gv, 'Cha');
    const k = await link(gv, 'Con');
    await move(gv, [k.id], f.id);
    expect(
      (await gv.call('PUT', `/lib/items/${p.id}/set`, { children: [k.originId] })).status,
    ).toBe(200);
    expect(await where(gv, k.id)).toBeNull();
    expect((await move(gv, [k.id], f.id)).status).toBe(409);
    expect((await move(gv, [p.id], f.id)).status).toBe(200);
    // Khóa mở rồi vẫn chuyển được.
    expect((await gv.post(`/lib/items/${p.id}/share`, { shared: true, set: true })).status).toBe(
      200,
    );
    expect((await move(gv, [p.id], null)).status).toBe(200);
    expect((await move(gv, [p.id], f.id)).status).toBe(200);
  });

  it('Thùng rác giữ chỗ cũ; nhân bản về gốc; xóa hẳn dọn vị trí; mục ở Thùng rác không chuyển', async () => {
    const gv = await login(srv, A.users.teacher);
    const f = await mk(gv, 'Rác');
    const x = await link(gv, 'Sẽ xóa');
    await move(gv, [x.id], f.id);
    const cp = await gv.post(`/lib/items/${x.id}/copy`);
    expect(cp.status).toBe(200);
    expect(await where(gv, cp.data.id)).toBeNull();
    expect((await gv.call('DELETE', `/lib/items/${x.id}`)).status).toBe(200);
    expect((await tree(gv)).find((t) => t.id === f.id).items).toBe(0);
    expect((await move(gv, [x.id], null)).status).toBe(409);
    expect((await gv.post(`/lib/items/${x.id}/restore`)).status).toBe(200);
    expect(await where(gv, x.id)).toBe(f.id);
    // Thư mục bị xóa lúc mục ở Thùng rác: khôi phục về gốc.
    await gv.call('DELETE', `/lib/items/${x.id}`);
    await gv.call('DELETE', `/lib/folders/${f.id}`);
    await gv.post(`/lib/items/${x.id}/restore`);
    expect(await where(gv, x.id)).toBeNull();
  });

  it('chuyển nhiều mục một lần; giới hạn 100 mục; mã sai bị từ chối trọn gói', async () => {
    const gv = await login(srv, A.users.teacher);
    const f = await mk(gv, 'Nhiều');
    const a = await link(gv, 'N1');
    const b = await link(gv, 'N2');
    expect((await move(gv, [a.id, b.id], f.id)).data.moved).toBe(2);
    expect((await move(gv, [a.id, 'it_khong_co'], null)).status).toBe(404);
    expect(await where(gv, a.id)).toBe(f.id);
    expect((await move(gv, [], null)).status).toBe(400);
    expect(
      (
        await move(
          gv,
          Array.from({ length: 101 }, (_, i) => `x${i}`),
          null,
        )
      ).status,
    ).toBe(400);
  });
});

describe('thư mục Hệ thống', () => {
  it('Học vụ quản; giáo viên không thấy, không tạo; mục Hệ thống chỉ vào thư mục Hệ thống', async () => {
    const hv = await login(srv, data.academic);
    const gv = await login(srv, A.users.teacher);
    expect((await gv.get('/lib/folders?scope=system')).status).toBe(403);
    expect((await gv.post('/lib/folders', { name: 'HT', scope: 'system' })).status).toBe(403);
    const f = await mk(hv, 'Khối 3', null, 'system');
    const sys1 = await link(hv, 'Tài nguyên HT', true);
    const mine = await link(hv, 'Của Học vụ');
    expect((await move(hv, [sys1.id], f.id)).status).toBe(200);
    expect((await move(hv, [mine.id], f.id)).status).toBe(409);
    expect((await move(hv, [sys1.id], (await mk(hv, 'Cá nhân')).id)).status).toBe(409);
    const list = (await hv.get('/lib/library?scope=system')).data as any[];
    expect(list.find((x) => x.id === sys1.id).folder).toBe(f.id);
    expect((await tree(hv, 'system')).find((t) => t.id === f.id).items).toBe(1);
    // Thư mục Hệ thống không lẫn vào "Của tôi".
    expect((await tree(hv)).find((t) => t.id === f.id)).toBeUndefined();
    // Giáo viên không chuyển mục Hệ thống.
    expect((await move(gv, [sys1.id], null)).status).toBe(403);
  });

  it('mục đưa vào Hệ thống rời thư mục "Của tôi" về gốc', async () => {
    const hv = await login(srv, data.academic);
    const f = await mk(hv, 'Nháp');
    const x = await link(hv, 'Sắp vào HT');
    await move(hv, [x.id], f.id);
    expect(await where(hv, x.id)).toBe(f.id);
    expect((await hv.post(`/lib/items/${x.id}/system`)).status).toBe(200);
    const sysList = (await hv.get('/lib/library?scope=system')).data as any[];
    expect(sysList.find((y) => y.id === x.id).folder).toBeNull();
    expect((await tree(hv)).find((t) => t.id === f.id).items).toBe(0);
  });
});
