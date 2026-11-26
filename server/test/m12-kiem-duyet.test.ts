// Kế hoạch Giáo trình, Thư viện và Kiểm duyệt (nghiệm thu mục 5, phần máy chủ): Trình duyệt, Vô hiệu, Tài nguyên
// mới, Từ chối; lesson lấy từ Hệ thống / Chung; buổi đi theo lesson; giáo viên chỉ nhận giáo trình của lớp mình.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, openLive, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

const PORT = 8827;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;
let gv: V1;
let gv2: V1;
let hv: V1;
let ops: V1;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-kd-')));
  data = await seed(srv);
  [A, B] = data.schools;
  gv = await login(srv, A.users.teacher);
  gv2 = await login(srv, A.users.teacher2);
  hv = await login(srv, data.academic);
  ops = await login(srv, A.users.ops);
});
afterAll(() => srv?.stop());

async function link(c: V1, title: string) {
  const r = await c.post('/lib/items', {
    kind: 'link',
    title,
    url: `https://example.com/${encodeURIComponent(title)}`,
  });
  expect(r.status, r.text).toBe(200);
  return r.data as { id: string; originId: string };
}
const share = (c: V1, id: string) => c.post(`/lib/items/${id}/share`, { shared: true });
const mine = async (c: V1) => ((await c.get('/lib/mine')).data as any[]).map((x) => x.id);
const base = () => `/schools/${A.id}/classes/${A.classId}`;
/** Buổi đang dạy của lớp (mở một lần). */
let session = '';
async function live() {
  if (!session) {
    await openLive(gv, A.id, A.classId);
    const j = (await gv.get(`${base()}/journey`)).data;
    session = j.sessions.find((x: any) => x.status === 'live').id;
  }
  return session;
}
const itemsNow = async () =>
  (await gv.get(`${base()}/journey`)).data.sessions.find((x: any) => x.id === session)
    .items as any[];

describe('Trình duyệt và Vô hiệu', () => {
  it('trình thì ẩn ngay, buổi đang dùng bị vô hiệu; trả lại thì dùng lại; duyệt chưa công khai / công khai', async () => {
    const it1 = await link(gv, 'Bài trình');
    await share(gv, it1.id);
    const se = await live();
    expect(
      (await gv.post(`${base()}/sessions/${se}/items`, { kind: 'item', ref: it1.id })).status,
    ).toBe(200);
    expect((await gv.post(`/lib/items/${it1.id}/submit`)).status).toBe(200);
    expect((await gv2.get(`/lib/items/${it1.id}`)).status).toBe(404);
    // Tác giả xem được mà không sửa được.
    expect((await gv.get(`/lib/items/${it1.id}`)).status).toBe(200);
    expect((await gv.call('PATCH', `/lib/items/${it1.id}`, { title: 'đổi' })).status).toBe(409);
    const find = async () => (await itemsNow()).find((x) => x.ref === it1.id);
    expect((await find()).disabled).toBe('off');
    // Trả lại cần ghi chú.
    expect((await hv.post(`/lib/items/${it1.id}/review`, { decision: 'fix' })).status).toBe(400);
    expect(
      (await hv.post(`/lib/items/${it1.id}/review`, { decision: 'fix', note: 'Sửa tên' })).status,
    ).toBe(200);
    expect((await find()).disabled).toBeNull();
    await gv.post(`/lib/items/${it1.id}/submit`);
    await hv.post(`/lib/items/${it1.id}/review`, { decision: 'curriculum' });
    expect(await mine(gv)).not.toContain(it1.id);
    expect((await find()).disabled).toBe('off');
    expect((await gv.get(`/lib/items/${it1.id}`)).status).toBe(404);
    await share(hv, it1.id);
    expect((await find()).disabled).toBeNull();
  });
});

describe('Tài nguyên mới và Từ chối', () => {
  it('chấp nhận đúng mục đã thấy; đổi tên không hiện lại, đổi link thì hiện lại', async () => {
    const x = await link(gv, 'Mục mới');
    const fresh = async () => (await hv.get('/lib/queue')).data.fresh as any[];
    const seen = (await fresh()).find((m) => m.id === x.id);
    expect(seen).toBeTruthy();
    const late = await link(gv, 'Tải sau khi mở trang');
    await hv.post('/lib/review/accept', { list: [{ originId: seen.originId, mark: seen.mark }] });
    expect((await fresh()).map((m) => m.id)).toContain(late.id);
    expect((await fresh()).map((m) => m.id)).not.toContain(x.id);
    await gv.call('PATCH', `/lib/items/${x.id}`, { title: 'Tên khác' });
    expect((await fresh()).map((m) => m.id)).not.toContain(x.id);
    await gv.call('PATCH', `/lib/items/${x.id}`, { url: 'https://example.com/moi' });
    expect((await fresh()).map((m) => m.id)).toContain(x.id);
  });

  it('từ chối cần lý do; tác giả không mở khóa lại được khi chưa sửa', async () => {
    const x = await link(gv, 'Mục xấu');
    await share(gv, x.id);
    expect((await hv.post(`/lib/items/${x.id}/reject`, {})).status).toBe(400);
    expect((await hv.post(`/lib/items/${x.id}/reject`, { reason: 'Sai' })).status).toBe(200);
    expect((await gv2.get(`/lib/items/${x.id}`)).status).toBe(404);
    expect((await share(gv, x.id)).status).toBe(409);
    await gv.call('PATCH', `/lib/items/${x.id}`, { url: 'https://example.com/da-sua' });
    expect((await share(gv, x.id)).status).toBe(200);
    expect((await gv2.get(`/lib/items/${x.id}`)).status).toBe(200);
  });

  it('Vận hành tạo được tệp, link (đang khóa); không vào được Hệ thống, Kiểm duyệt', async () => {
    const x = await link(ops, 'Của Vận hành');
    expect(await mine(ops)).toContain(x.id);
    expect((await gv.get(`/lib/items/${x.id}`)).status).toBe(404);
    for (const who of [ops, gv]) {
      expect((await who.get('/lib/library?scope=system')).status).toBe(403);
      expect((await who.get('/lib/queue')).status).toBe(403);
    }
  });
});

describe('lesson và buổi', () => {
  it('chỉ thêm mục đã chấp nhận; mục vào Hệ thống; buổi đổi theo; xóa lesson buổi vẫn giữ', async () => {
    const a = await link(gv, 'Lesson A');
    const b = await link(gv, 'Lesson B');
    await share(gv, a.id);
    await share(gv, b.id);
    const cu = (await hv.post('/curricula', { name: 'Kiểm duyệt' })).data;
    const put = (items: string[], lessons = true) =>
      hv.call('PUT', `/curricula/${cu.id}`, {
        name: cu.name,
        code: 'KD',
        units: [
          {
            id: 'u1',
            code: 'KD-1',
            name: 'U1',
            lessons: lessons ? [{ id: 'ls1', code: 'KD-1-1', name: 'L1', items }] : [],
          },
        ],
      });
    expect((await put([a.originId])).status).toBe(422);
    const fresh = (await hv.get('/lib/queue')).data.fresh as any[];
    await hv.post('/lib/review/accept', {
      list: fresh.map((m) => ({ originId: m.originId, mark: m.mark })),
    });
    const saved = await put([a.originId, b.originId]);
    expect(saved.status, saved.text).toBe(200);
    expect(await mine(gv)).not.toContain(a.id);
    // Giáo viên chỉ nhận giáo trình của lớp mình.
    const gvB = await login(srv, B.users.teacher);
    expect(
      (
        await ops.call('PUT', `${base()}/curricula`, {
          curricula: [{ curriculumId: cu.id, isDefault: true }],
        })
      ).status,
    ).toBe(200);
    expect((await gv.get('/curricula')).data.map((x: any) => x.id)).toContain(cu.id);
    expect((await gvB.get('/curricula')).data.map((x: any) => x.id)).not.toContain(cu.id);

    const se = await live();
    const at = `${base()}/sessions/${se}`;
    const add = () => gv.post(`${at}/lesson-links`, { curriculumId: cu.id, lessonId: 'ls1' });
    expect((await add()).status).toBe(200);
    const ofLesson = async () => (await itemsNow()).filter((x) => x.lessonRef === 'ls1');
    expect((await ofLesson()).map((x) => x.ref)).toEqual([a.id, b.id]);
    // Bỏ riêng một mục rồi thêm lại.
    const drop = (await ofLesson())[1].id;
    expect((await gv.call('DELETE', `${at}/items/${drop}`)).status).toBe(200);
    expect(await ofLesson()).toHaveLength(1);
    await add();
    expect(await ofLesson()).toHaveLength(2);
    // "@" chỉ lấy Thông tin.
    expect(
      (
        await gv.call('PUT', `${at}/info-refs`, {
          refs: [{ curriculumId: cu.id, lessonId: 'ls1' }],
        })
      ).status,
    ).toBe(200);
    expect((await gv.get(`${at}/info-refs`)).data[0]).toMatchObject({ code: 'KD-1-1' });
    await put([a.originId]);
    expect(await ofLesson()).toHaveLength(1);
    await put([], false);
    const kept = await ofLesson();
    expect(kept.map((x) => x.ref)).toEqual([a.id]);
    const s = (await gv.get(`${base()}/journey`)).data.sessions.find((x: any) => x.id === se);
    expect(s.lessons[0]).toMatchObject({ gone: true, name: 'L1' });
  });

  it('mã trùng bị báo; cho phép tác giả sửa bị chặn khi mục còn ở lesson', async () => {
    const x = await link(gv, 'Còn trong lesson');
    await share(gv, x.id);
    const fresh = (await hv.get('/lib/queue')).data.fresh as any[];
    await hv.post('/lib/review/accept', {
      list: fresh.map((m) => ({ originId: m.originId, mark: m.mark })),
    });
    const cu = (await hv.post('/curricula', { name: 'Mã trùng' })).data;
    const lesson = (id: string, code: string, items: string[] = []) => ({
      id,
      code,
      name: id,
      items,
    });
    const put = (lessons: unknown[]) =>
      hv.call('PUT', `/curricula/${cu.id}`, {
        name: cu.name,
        units: [{ id: 'u1', code: 'M-1', name: 'U1', lessons }],
      });
    expect((await put([lesson('a', 'X'), lesson('b', 'X')])).status).toBe(400);
    expect((await put([lesson('a', 'X', [x.originId])])).status).toBe(200);
    expect((await hv.post(`/lib/items/${x.id}/release`)).status).toBe(409);
    await put([lesson('a', 'X')]);
    expect((await hv.post(`/lib/items/${x.id}/release`)).status).toBe(200);
    expect(await mine(gv)).toContain(x.id);
  });
});
