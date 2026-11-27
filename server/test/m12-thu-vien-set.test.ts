// Thư viện (docs/KE-HOACH-THU-VIEN.md): chủ mục chia sẻ bằng khóa; set một cha nhiều con, cùng chủ; Học vụ đổi
// khóa mục cha thì con theo; tag; mục đã gắn vào buổi vẫn đọc được; "Dùng cho buổi" thêm cả set; Thùng rác.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { localDate, localWeekday } from '../../src/core/schedule';
import { startServer, type Server } from './serverKit';
import { login, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

const PORT = 8818;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-set-')));
  data = await seed(srv);
  [A, B] = data.schools;
});
afterAll(() => srv?.stop());

async function link(c: V1, title: string) {
  const r = await c.post('/lib/items', { kind: 'link', title, url: 'https://example.com/a' });
  expect(r.status, r.text).toBe(200);
  return r.data as { id: string; originId: string };
}
const share = (c: V1, id: string, shared: boolean, set = false) =>
  c.post(`/lib/items/${id}/share`, { shared, set });
const children = (c: V1, id: string, list: string[]) =>
  c.call('PUT', `/lib/items/${id}/set`, { children: list });
const mine = async (c: V1, id: string) =>
  ((await c.get('/lib/mine')).data as any[]).find((x) => x.id === id);

describe('khóa, tag, set', () => {
  it('chủ mục mở khóa thì đồng nghiệp thấy; khóa lại thì không; người khác không đổi được', async () => {
    const gv = await login(srv, A.users.teacher);
    const gvB = await login(srv, B.users.teacher);
    const x = await link(gv, 'Khóa mở');
    expect((await gvB.get(`/lib/items/${x.id}`)).status).toBe(404);
    expect((await share(gv, x.id, true)).data.visibility).toBe('public');
    expect((await gvB.get(`/lib/items/${x.id}`)).status).toBe(200);
    expect((await share(gvB, x.id, false)).status).toBe(403);
    expect((await share(gv, x.id, false)).data.visibility).toBe('private');
    expect((await gvB.get(`/lib/items/${x.id}`)).status).toBe(404);
  });

  it('chủ mục sửa thông tin mô tả của mình; người khác không; Học vụ sửa được', async () => {
    const gv = await login(srv, A.users.teacher);
    const gvB = await login(srv, B.users.teacher);
    const hv = await login(srv, data.academic);
    const x = await link(gv, 'Thông tin');
    const info = (c: V1, description: string) =>
      c.call('PATCH', `/lib/items/${x.id}/info`, { description, grade: 'Khối 3', minutes: 20 });
    expect((await info(gv, 'Của chủ')).status).toBe(200);
    const got = (await gv.get(`/lib/items/${x.id}`)).data;
    expect([got.description, got.grade, got.minutes]).toEqual(['Của chủ', 'Khối 3', 20]);
    // Mục riêng tư: người khác không thấy; mở khóa rồi thì thấy nhưng không sửa được.
    expect((await info(gvB, 'Lạ')).status).toBe(404);
    await share(gv, x.id, true);
    expect((await info(gvB, 'Lạ')).status).toBe(403);
    expect((await info(hv, 'Của Học vụ')).status).toBe(200);
  });

  it('tag viết thường, không trùng, tối đa 10; tìm thư viện theo tag', async () => {
    const gv = await login(srv, A.users.teacher);
    const x = await link(gv, 'Có tag');
    await share(gv, x.id, true);
    const r = await gv.call('PUT', `/lib/items/${x.id}/tags`, {
      tags: ['#Animals', 'animals ', 'Warm-up'],
    });
    expect(r.data.tags).toEqual(['animals', 'warm-up']);
    const many = Array.from({ length: 11 }, (_, i) => `t${i}`);
    expect((await gv.call('PUT', `/lib/items/${x.id}/tags`, { tags: many })).status).toBe(400);
    const found = (await gv.get('/lib/library?q=warm')).data as any[];
    expect(found.map((i) => i.id)).toContain(x.id);
  });

  it('một con một cha, một cấp, cha và con cùng chủ', async () => {
    const gv = await login(srv, A.users.teacher);
    const gv2 = await login(srv, A.users.teacher2);
    const p1 = await link(gv, 'Cha 1');
    const p2 = await link(gv, 'Cha 2');
    const k = await link(gv, 'Con');
    const other = await link(gv2, 'Của người khác');
    await share(gv2, other.id, true);
    expect((await children(gv, p1.id, [k.originId])).status).toBe(200);
    expect((await children(gv, p2.id, [k.originId])).status).toBe(200);
    // Mục đang là con không có hai cha: chuyển sang cha mới.
    expect((await mine(gv, p1.id)).allChildren).toBe(0);
    expect((await mine(gv, k.id)).parent.id).toBe(p2.id);
    expect((await children(gv, k.id, [p1.originId])).status).toBe(409);
    expect((await children(gv, p1.id, [p2.originId])).status).toBe(409);
    expect((await children(gv, p1.id, [other.originId])).status).toBe(400);
    expect((await children(gv2, p2.id, [])).status).toBe(404);
  });

  it('chủ set chọn mở cả set hoặc chỉ mục cha; Học vụ đổi mục cha thì con theo và chủ không tự đổi', async () => {
    const gv = await login(srv, A.users.teacher);
    const gvB = await login(srv, B.users.teacher);
    const hv = await login(srv, data.academic);
    const p = await link(gv, 'Set cha');
    const k = await link(gv, 'Set con');
    await children(gv, p.id, [k.originId]);
    await share(gv, p.id, true);
    expect((await mine(gv, k.id)).visibility).toBe('private');
    const seen = (await gvB.get(`/lib/items/${p.id}/set`)).data;
    expect([seen.children.length, seen.hidden]).toEqual([0, 1]);
    await share(gv, p.id, true, true);
    expect((await mine(gv, k.id)).visibility).toBe('public');
    expect((await share(hv, p.id, false)).data.changed).toBe(2);
    expect((await mine(gv, k.id)).visibility).toBe('private');
    expect((await share(gv, p.id, true)).status).toBe(409);
    expect((await share(gv, k.id, true)).status).toBe(409);
    expect((await share(hv, k.id, true)).status).toBe(409);
    expect((await share(hv, p.id, true)).status).toBe(200);
    expect((await gvB.get(`/lib/items/${k.id}`)).status).toBe(200);
  });

  it('Thùng rác: xóa, khôi phục, xóa hẳn mất liên kết set', async () => {
    const gv = await login(srv, A.users.teacher);
    const p = await link(gv, 'Cha rác');
    const k = await link(gv, 'Con rác');
    await children(gv, p.id, [k.originId]);
    expect((await gv.call('DELETE', `/lib/items/${k.id}`)).status).toBe(200);
    expect((await mine(gv, p.id)).allChildren).toBe(0);
    expect(((await gv.get('/lib/trash')).data as any[]).map((x) => x.id)).toContain(k.id);
    expect((await gv.call('POST', `/lib/items/${k.id}/restore`, {})).status).toBe(200);
    expect((await mine(gv, p.id)).allChildren).toBe(1);
    expect((await gv.call('DELETE', `/lib/items/${k.id}/purge`)).status).toBe(409);
    await gv.call('DELETE', `/lib/items/${k.id}`);
    expect((await gv.call('DELETE', `/lib/items/${k.id}/purge`)).status).toBe(200);
    expect((await mine(gv, p.id)).allChildren).toBe(0);
  });
});

describe('buổi học', () => {
  it('thêm mục cha vào buổi là thêm cả set; chủ mục khóa lại thì buổi vẫn mở được', async () => {
    const author = await login(srv, A.users.teacher2);
    const gv = await login(srv, A.users.teacher);
    const ops = await login(srv, A.users.ops);
    const today = localDate(Date.now());
    const base = `/schools/${A.id}/classes/${A.classId}`;
    await ops.call('PUT', `${base}/schedules`, {
      schedules: [
        {
          weekday: localWeekday(Date.now()),
          start: '23:00',
          minutes: 30,
          branchIds: [],
          mode: 'onsite',
          fromDate: today,
          toDate: today,
        },
      ],
    });
    const ses = ((await ops.get(`${base}/sessions`)).data as any[])[0];
    const p = await link(author, 'Cha vào buổi');
    const k = await link(author, 'Con vào buổi');
    await children(author, p.id, [k.originId]);
    await share(author, p.id, true, true);
    // "Đang dùng ở" nhớ trường nào dùng mục (`school_refs`): hỏi trước rồi thêm thì số vẫn phải đổi.
    const used = async () => (await author.get(`/lib/items/${p.id}/usage`)).data.sessionCount;
    expect(await used()).toBe(0);
    const add = await gv.post(`${base}/sessions/${ses.id}/items`, { kind: 'item', ref: p.id });
    expect(add.status, add.text).toBe(200);
    expect(add.data.added).toBe(1);
    expect(await used()).toBe(1);
    // Hộp chọn (`only`): chỉ mục đã tick, không kéo theo set.
    const p2 = await link(author, 'Cha chỉ một');
    const k2 = await link(author, 'Con không kèm');
    await children(author, p2.id, [k2.originId]);
    await share(author, p2.id, true, true);
    const one = await gv.post(`${base}/sessions/${ses.id}/items`, {
      kind: 'item',
      ref: p2.id,
      only: true,
    });
    expect(one.status, one.text).toBe(200);
    expect(one.data.added).toBe(0);
    await share(author, p.id, false);
    await share(author, k.id, false);
    expect((await gv.get(`/lib/items/${p.id}`)).status).toBe(200);
    expect((await gv.get(`/lib/items/${k.id}`)).status).toBe(200);
    // Không thêm được vào buổi khác khi đã khóa.
    const again = await gv.post(`${base}/sessions/${ses.id}/items`, { kind: 'item', ref: p.id });
    expect(again.status).toBe(404);
    const gvB = await login(srv, B.users.teacher);
    expect((await gvB.get(`/lib/items/${p.id}`)).status).toBe(404);
  });
});
