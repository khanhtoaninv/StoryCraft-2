// Mốc 12 đợt 2 (thay `m11-kho.test.ts`: Kho bài theo trường của bản 2 thành thư viện chung ở `sys`):
// - Luồng Trình duyệt → Học vụ Trả lại (kèm ghi chú) → giáo viên sửa → Trình lại → Duyệt → giáo viên
//   trường khác thấy và mở được bài cùng tài nguyên (B2).
// - Bài chờ duyệt khóa, kể cả qua API; bài bị trả lại chủ bài vẫn mở được; Bản mới của bài Hệ thống.
// - "Của tôi" của người khác không thấy; Học vụ / Admin không đọc dữ liệu học sinh (K4).
// - Mẫu của tôi, Take note đi theo tài khoản (B1); mục ngoài app (P5), bài Storyline (B3); "Của lớp".
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strToU8 } from 'fflate';
import { enablePatches, produceWithPatches, type Patch } from 'immer';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Course } from '../../src/core/types';
import { startServer, type Server } from './serverKit';
import { login, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

enablePatches();
const PORT = 8806;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;
const SAMPLE: Course = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-tv-')));
  data = await seed(srv);
  [A, B] = data.schools;
});
afterAll(() => srv?.stop());

let n = 0;
const fresh = (title = 'Bài thư viện'): Course => ({
  ...structuredClone(SAMPLE),
  id: `c_tv${++n}`,
  title,
  status: 'draft',
  doneAt: null,
});
const put = (c: V1, course: Course, client = 'k') =>
  c.call('PUT', `/lib/courses/${course.id}`, { client, course });
const submit = (c: V1, id: string) => c.post(`/lib/items/${id}/submit`, { client: 'k' });
const review = (c: V1, id: string, decision: string, note = '') =>
  c.post(`/lib/items/${id}/review`, { decision, note });

const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const putBlob = (c: V1, bytes: Uint8Array, hash = sha(bytes)) =>
  fetch(`${srv.base}/api/v1/lib/blobs/${hash}`, {
    method: 'PUT',
    headers: { cookie: c.cookie, 'content-type': 'application/octet-stream' },
    body: bytes as BodyInit,
  });
async function uploadZip(c: V1, files: Record<string, Uint8Array>, title = 'SL') {
  const list = Object.entries(files).map(([path, b]) => ({ path, hash: sha(b), size: b.length }));
  const miss = (await c.post('/lib/blobs/check', { hashes: list.map((f) => f.hash) })).data
    .missing as string[];
  for (const [, b] of Object.entries(files))
    if (miss.includes(sha(b))) expect((await putBlob(c, b)).status).toBe(200);
  return { miss, res: await c.post('/lib/items', { kind: 'storyline', title, files: list }) };
}
const STORY = {
  'bai/story.html': strToU8(
    '<!doctype html><title>Bài Storyline mẫu</title><p id="t">Xin chào Storyline</p><script src="story_content/a.js"></script>',
  ),
  'bai/index_lms.html': strToU8('<p>LMS</p>'),
  'bai/story_content/a.js': strToU8('document.getElementById("t").dataset.ok = "1";'),
  'bai/story_content/a.png': strToU8('png?'),
};

describe('luồng duyệt và thư viện chung', () => {
  it('trường A soạn → Trình duyệt → Trả lại → sửa → Trình lại → Duyệt → trường B mở được bài cùng ảnh', async () => {
    const gv = await login(srv, A.users.teacher);
    const hv = await login(srv, data.academic);
    const gvB = await login(srv, B.users.teacher);
    const c = fresh('Zoo animals');
    c.library.a_png = { name: 'chấm.png', type: 'image', src: PNG };
    expect((await put(gv, c)).status).toBe(200);
    expect((await gv.get('/lib/mine')).data.find((m: any) => m.id === c.id).libStatus).toBe('my');
    // Chưa trình: giáo viên trường B không thấy; Học vụ đọc được để lướt Tài nguyên mới.
    expect((await hv.get(`/lib/courses/${c.id}`)).status).toBe(200);
    expect((await gvB.get(`/lib/courses/${c.id}`)).status).toBe(404);
    expect((await submit(gv, c.id)).status).toBe(200);
    const q = (await hv.get('/lib/queue')).data.submitted as any[];
    expect(q.find((x) => x.id === c.id)).toMatchObject({
      kind: 'course',
      ownerName: 'Giáo viên A',
    });
    // Học vụ xem trước được (chỉ đọc); Trả lại phải có ghi chú.
    expect((await hv.get(`/lib/courses/${c.id}`)).status).toBe(200);
    expect((await review(hv, c.id, 'fix')).status).toBe(400);
    expect((await review(hv, c.id, 'fix', 'Thêm phụ đề')).status).toBe(200);
    // Bài bị trả lại: chủ bài vẫn mở, sửa được; thấy ghi chú.
    const mine = (await gv.get('/lib/mine')).data.find((m: any) => m.id === c.id);
    expect(mine).toMatchObject({
      libStatus: 'my',
      submit: 'back',
      submitNote: 'Thêm phụ đề',
      status: 'draft',
    });
    const open = (await gv.get(`/lib/courses/${c.id}`)).data;
    expect(open.course.status).toBe('draft');
    expect((await put(gv, { ...open.course, title: 'Zoo animals · Lesson 1' })).status).toBe(200);
    expect((await submit(gv, c.id)).status).toBe(200);
    expect((await review(hv, c.id, 'approve')).status).toBe(200);
    // Trường B: thấy trong thư viện chung, mở được, đọc được ảnh.
    const lib = (await gvB.get('/lib/library')).data as any[];
    expect(lib.find((x) => x.id === c.id)).toMatchObject({
      kind: 'course',
      title: 'Zoo animals · Lesson 1',
      ownerName: 'Giáo viên A',
    });
    const got = await gvB.get(`/lib/courses/${c.id}`);
    expect(got.status).toBe(200);
    expect(got.data.course.status).toBe('done');
    const hash = String(got.data.course.library.a_png.src).slice(3);
    const img = await fetch(`${srv.base}/api/v1/lib/assets/${hash}`, {
      headers: { cookie: gvB.cookie },
    });
    expect(img.status).toBe(200);
    // Tìm theo tên, lọc theo loại.
    expect(((await gvB.get('/lib/library?q=zoo')).data as any[]).map((x) => x.id)).toContain(c.id);
    expect(
      ((await gvB.get('/lib/library?kind=pdf')).data as any[]).some((x) => x.id === c.id),
    ).toBe(false);
    // Vận hành đọc được thư viện chung (dạy thì không, nhưng xem được).
    const qt = await login(srv, A.users.ops);
    expect((await qt.get('/lib/library')).status).toBe(200);
  });

  it('bài chờ duyệt khóa, kể cả qua API; Rút lại; chỉ Học vụ / Admin duyệt', async () => {
    const gv = await login(srv, A.users.teacher);
    const gv2 = await login(srv, A.users.teacher2);
    const qt = await login(srv, A.users.ops);
    const sys = await login(srv, data.sysAdmin);
    const c = fresh('Bài sẽ khóa');
    expect((await put(gv, c)).status).toBe(200);
    // Đổi trạng thái qua gói bị từ chối.
    const [, sneak] = produceWithPatches(c, (d) => {
      d.status = 'done';
    }) as unknown as [Course, Patch[]];
    const bad = await gv.post(`/lib/courses/${c.id}/packs`, {
      client: 'k',
      base: 0,
      seq: 1,
      label: 'lén',
      patches: sneak,
    });
    expect(bad.status).toBe(422);
    // Người khác không trình được bài của mình.
    expect((await submit(gv2, c.id)).status).toBe(404);
    expect((await submit(gv, c.id)).status).toBe(200);
    const got = (await gv.get(`/lib/courses/${c.id}`)).data;
    const [, patches] = produceWithPatches(got.course as Course, (d) => {
      d.title = 'Sửa lén';
    }) as unknown as [Course, Patch[]];
    const pack = await gv.post(`/lib/courses/${c.id}/packs`, {
      client: 'k',
      base: got.seq,
      seq: got.seq + 1,
      label: 'sửa',
      patches,
    });
    expect(pack.status).toBe(409);
    expect((await put(gv, { ...got.course, title: 'Sửa lén' })).status).toBe(409);
    expect((await gv.post(`/lib/courses/${c.id}/trash`, { client: 'k' })).status).toBe(409);
    // Vận hành, giáo viên không duyệt được; Admin duyệt thay được.
    for (const who of [qt, gv2]) expect((await review(who, c.id, 'approve')).status).toBe(403);
    // Rút lại → sửa được.
    expect((await gv.post(`/lib/items/${c.id}/withdraw`, { client: 'k' })).status).toBe(200);
    const back = (await gv.get(`/lib/courses/${c.id}`)).data;
    expect(back.course.status).toBe('draft');
    expect((await put(gv, { ...back.course, title: 'Đã sửa' })).status).toBe(200);
    expect((await submit(gv, c.id)).status).toBe(200);
    expect((await review(sys, c.id, 'approve')).status).toBe(200);
    // Học vụ khóa lại: không còn trong thư viện, giáo viên khác không mở được.
    const hv = await login(srv, data.academic);
    expect((await hv.post(`/lib/items/${c.id}/share`, { shared: false })).status).toBe(200);
    expect(((await gv2.get('/lib/library')).data as any[]).some((x) => x.id === c.id)).toBe(false);
    expect((await gv2.get(`/lib/courses/${c.id}`)).status).toBe(404);
  });

  it('Bản mới của bài Hệ thống: Học vụ làm rev + 1; cho dùng thì thư viện đổi, bản cũ còn đọc được', async () => {
    const gv = await login(srv, A.users.teacher);
    const hv = await login(srv, data.academic);
    const c = fresh('Unit 1');
    expect((await put(gv, c)).status).toBe(200);
    expect((await gv.post(`/lib/courses/${c.id}/new-rev`, {})).status).toBe(409);
    await submit(gv, c.id);
    await review(hv, c.id, 'approve');
    // Đã thành Hệ thống: tác giả không làm bản mới được nữa.
    expect((await gv.post(`/lib/courses/${c.id}/new-rev`, {})).status).toBe(403);
    const r = await hv.post(`/lib/courses/${c.id}/new-rev`, { id: 'c_tv_rev2' });
    expect(r.status, r.text).toBe(200);
    expect(r.data).toMatchObject({ id: 'c_tv_rev2', rev: 2 });
    const next = (await hv.get('/lib/courses/c_tv_rev2')).data;
    expect(next.course).toMatchObject({ rev: 2, from: c.id, status: 'draft', title: 'Unit 1' });
    expect(next.item).toMatchObject({ libStatus: 'my', originId: c.id });
    let lib = (await gv.get('/lib/library')).data as any[];
    expect(lib.find((x) => x.originId === c.id)).toMatchObject({ id: c.id, rev: 1 });
    const apply = await hv.post('/lib/items/c_tv_rev2/apply');
    expect(apply.status, apply.text).toBe(200);
    lib = (await gv.get('/lib/library')).data as any[];
    expect(lib.filter((x) => x.originId === c.id).map((x) => x.id)).toEqual(['c_tv_rev2']);
    // Buổi cũ giữ bản 1: vẫn đọc được.
    expect((await gv.get(`/lib/courses/${c.id}`)).data.course.rev).toBe(1);
  });

  it('"Của tôi" của người khác không thấy; giáo viên trường B không đọc được bài chưa duyệt', async () => {
    const gv = await login(srv, A.users.teacher);
    const gv2 = await login(srv, A.users.teacher2);
    const gvB = await login(srv, B.users.teacher);
    const c = fresh('Nháp riêng');
    expect((await put(gv, c)).status).toBe(200);
    for (const other of [gv2, gvB]) {
      expect(((await other.get('/lib/mine')).data as any[]).some((x) => x.id === c.id)).toBe(false);
      expect((await other.get(`/lib/courses/${c.id}`)).status).toBe(404);
    }
  });

  it('Học vụ không đọc dữ liệu học sinh (K4) và không vào được trường; Admin vào được (bản 3.21)', async () => {
    for (const [who, want] of [
      [data.academic, 404],
      [data.sysAdmin, 200],
    ] as const) {
      const c = await login(srv, who);
      expect((await c.get(`/schools/${A.id}/classes/${A.classId}/students`)).status).toBe(want);
      expect((await c.get(`/schools/${A.id}/classes/${A.classId}/consents`)).status).toBe(want);
    }
  });
});

describe('Mẫu của tôi, Take note theo tài khoản (B1)', () => {
  const tpl = (id: string, name: string) => ({
    id,
    name,
    kind: 'object',
    objects: [{ id: 'o1', type: 'image', name: 'Ảnh', x: 0, y: 0, w: 10, h: 10, src: 'asset:a1' }],
    assets: { a1: { id: 'a1', type: 'image', name: 'a.png', src: PNG } },
  });
  it('Mẫu của tôi chỉ chủ mẫu thấy; tài nguyên tách ra R2; không chia sẻ cho trường nữa', async () => {
    const gv = await login(srv, A.users.teacher);
    const gv2 = await login(srv, A.users.teacher2);
    const r = await gv.call('PUT', '/me/templates/t_tv1', { template: tpl('t_tv1', 'Mẫu riêng') });
    expect(r.status, r.text).toBe(200);
    expect(r.data.template.assets.a1.src).toMatch(/^r2:[0-9a-f]{64}$/);
    expect(JSON.stringify(r.data)).not.toContain('data:');
    expect(((await gv.get('/me/templates')).data as any[]).map((x) => x.template.id)).toContain(
      't_tv1',
    );
    expect(
      ((await gv2.get('/me/templates')).data as any[]).some((x) => x.template.id === 't_tv1'),
    ).toBe(false);
    expect(
      (await gv2.call('PUT', '/me/templates/t_tv1', { template: tpl('t_tv1', 'Đè') })).status,
    ).toBe(403);
    expect((await gv2.call('DELETE', '/me/templates/t_tv1')).status).toBe(404);
    // Ảnh của mẫu: chủ mẫu đọc được, người khác thì không.
    const hash = String(r.data.template.assets.a1.src).slice(3);
    const mine = await fetch(`${srv.base}/api/v1/lib/assets/${hash}`, {
      headers: { cookie: gv.cookie },
    });
    expect(mine.status).toBe(200);
    expect((await gv.call('DELETE', '/me/templates/t_tv1')).status).toBe(200);
  });

  it('note đi theo tài khoản; tài khoản khác (kể cả Vận hành) không đọc được', async () => {
    const gv = await login(srv, A.users.teacher);
    const gv2 = await login(srv, A.users.teacher2);
    const qt = await login(srv, A.users.ops);
    const p = '/me/notes/c_note1';
    expect((await gv.call('PUT', p, { lesson: 'ly_lesson', body: 'Ghi chú bí mật' })).status).toBe(
      200,
    );
    expect((await gv.get(p)).data.lessons).toEqual({ ly_lesson: 'Ghi chú bí mật' });
    const y = await gv2.get(p);
    expect(y.data.lessons).toEqual({});
    const admin = await qt.get(p);
    expect(admin.status).toBe(403);
    expect(admin.text).not.toContain('bí mật');
    expect((await gv.call('PUT', p, { lesson: 'ly_lesson', body: '' })).status).toBe(200);
    expect((await gv.get(p)).data.lessons).toEqual({});
  });
});

describe('mục ngoài app (P5), bài Storyline (B3)', () => {
  it('link và PDF vào "Của tôi", qua luồng duyệt, mở được tệp', async () => {
    const gv = await login(srv, A.users.teacher);
    const hv = await login(srv, data.academic);
    const gvB = await login(srv, B.users.teacher);
    const link = await gv.post('/lib/items', {
      kind: 'link',
      title: 'Wordwall: Family words',
      url: 'https://wordwall.net/vi/resource/1',
    });
    expect(link.status, link.text).toBe(200);
    expect(
      (await gv.post('/lib/items', { kind: 'link', title: 'x', url: 'javascript:1' })).status,
    ).toBe(400);
    const pdf = strToU8('%PDF-1.4 thử');
    expect((await putBlob(gv, pdf)).status).toBe(200);
    const item = await gv.post('/lib/items', {
      kind: 'pdf',
      title: 'Phonics 5 worksheet',
      file: { hash: sha(pdf), size: pdf.length, name: 'phonics5.pdf', mime: 'application/pdf' },
    });
    expect(item.status, item.text).toBe(200);
    expect(item.data.fileUrl).toBe(`/api/v1/lib/items/${item.data.id}/file`);
    // Loại tệp không khớp: từ chối.
    expect(
      (
        await gv.post('/lib/items', {
          kind: 'video',
          title: 'x',
          file: { hash: sha(pdf), size: pdf.length, name: 'a.pdf', mime: 'application/pdf' },
        })
      ).status,
    ).toBe(400);
    // Trước khi duyệt trường B không mở được.
    const url = `${srv.base}${item.data.fileUrl}`;
    expect((await fetch(url, { headers: { cookie: gvB.cookie } })).status).toBe(404);
    for (const id of [link.data.id, item.data.id]) {
      expect((await submit(gv, id)).status).toBe(200);
      expect((await review(hv, id, 'approve')).status).toBe(200);
    }
    const f = await fetch(url, { headers: { cookie: gvB.cookie } });
    expect(f.status).toBe(200);
    expect(f.headers.get('content-type')).toBe('application/pdf');
    const lib = (await gvB.get('/lib/library')).data as any[];
    expect(lib.find((x) => x.id === link.data.id)).toMatchObject({
      kind: 'link',
      url: 'https://wordwall.net/vi/resource/1',
    });
    // Đã duyệt thành Hệ thống: tác giả không xóa được, Học vụ xóa được. Mục còn của mình thì tự xóa.
    expect((await gv.call('DELETE', `/lib/items/${item.data.id}`)).status).toBe(403);
    expect((await hv.call('DELETE', `/lib/items/${item.data.id}`)).status).toBe(200);
    expect((await gvB.get(`/lib/items/${item.data.id}`)).status).toBe(404);
    // Học vụ khôi phục, xóa hẳn được mục Hệ thống đã xóa; tác giả thì không.
    const bin = `/lib/items/${item.data.id}`;
    expect((await gv.post(`${bin}/restore`)).status).toBe(404);
    expect((await hv.post(`${bin}/restore`)).status).toBe(200);
    expect((await gvB.get(bin)).status).toBe(200);
    expect((await hv.call('DELETE', bin)).status).toBe(200);
    expect((await hv.call('DELETE', `${bin}/purge`)).status).toBe(200);
    expect((await hv.post(`${bin}/restore`)).status).toBe(404);
    const tmp = await gv.post('/lib/items', { kind: 'link', title: 'Tạm', url: 'https://a.vn' });
    expect((await gv.call('DELETE', `/lib/items/${tmp.data.id}`)).status).toBe(200);
  });

  it('Storyline: tệp trùng băm không tải lại; tìm story.html; đường chiếu có mã, sai mã thì 404', async () => {
    const gv = await login(srv, A.users.teacher);
    const first = await uploadZip(gv, STORY, 'Bài Storyline mẫu');
    expect(first.res.status, first.res.text).toBe(200);
    expect(first.res.data.entry).toBe('bai/story.html');
    expect(first.miss.length).toBe(4);
    const again = await uploadZip(gv, STORY, 'Bản trùng');
    expect(again.miss).toEqual([]);
    const id = first.res.data.id;
    const info = (await gv.get(`/lib/items/${id}`)).data;
    expect(info.launchUrl).toMatch(new RegExp(`^/api/v1/sl/${id}/[0-9a-f]{32}/bai/story.html$`));
    const page = await fetch(`${srv.base}${info.launchUrl}`);
    expect(page.status).toBe(200);
    expect(page.headers.get('content-security-policy')).toMatch(/sandbox/);
    expect(await page.text()).toContain('Xin chào Storyline');
    const js = await fetch(
      `${srv.base}${info.launchUrl.replace('story.html', 'story_content/a.js')}`,
    );
    expect(js.headers.get('content-type')).toMatch(/javascript/);
    const wrong = info.launchUrl.replace(/\/[0-9a-f]{32}\//, `/${'0'.repeat(32)}/`);
    expect((await fetch(`${srv.base}${wrong}`)).status).toBe(404);
    expect(
      (await fetch(`${srv.base}${info.launchUrl.replace('story.html', '../story.html')}`)).status,
    ).toBe(404);
    // Chưa duyệt: người khác không đọc được thông tin bài.
    const gvB = await login(srv, B.users.teacher);
    expect((await gvB.get(`/lib/items/${id}`)).status).toBe(404);
    // Thiếu tệp khởi chạy; tệp sai băm; tệp chưa tải.
    const two = { 'a/khac.html': strToU8('x'), 'a/nua.html': strToU8('z'), 'a/b.js': strToU8('y') };
    const noEntry = await uploadZip(gv, two);
    expect(noEntry.res.status).toBe(422);
    expect(noEntry.res.data.message).toMatch(
      /story\.html, index_lms\.html, index\.html hoặc index\.htm/,
    );
    // Gói chỉ có một tệp HTML (tên bất kỳ): dùng tệp đó. Nhiều tệp: người tải chọn, tệp chọn phải là HTML trong gói.
    const one = await uploadZip(gv, { 'a/khac.html': strToU8('x'), 'a/b.js': strToU8('y') });
    expect(one.res.data.entry).toBe('a/khac.html');
    const list = Object.entries(two).map(([path, b]) => ({ path, hash: sha(b), size: b.length }));
    expect(
      (
        await gv.post('/lib/items', {
          kind: 'storyline',
          title: 'Chọn',
          files: list,
          entry: 'a/b.js',
        })
      ).status,
    ).toBe(422);
    const picked = await gv.post('/lib/items', {
      kind: 'storyline',
      title: 'Chọn',
      files: list,
      entry: 'a/nua.html',
    });
    expect(picked.data.entry).toBe('a/nua.html');
    // HTML nguồn link: không có gói; khung chiếu mở thẳng địa chỉ.
    const link = await gv.post('/lib/items', {
      kind: 'storyline',
      title: 'Web',
      url: 'https://example.com/bai',
    });
    expect([link.data.launchUrl, link.data.url, link.data.entry]).toEqual([
      'https://example.com/bai',
      'https://example.com/bai',
      null,
    ]);
    expect(
      (await gv.post('/lib/items', { kind: 'storyline', title: 'Xấu', url: 'ftp://x' })).status,
    ).toBe(400);
    expect((await gv.post('/lib/items', { kind: 'html', title: 'Cũ', file: {} })).status).toBe(400);
    expect((await putBlob(gv, strToU8('nội dung'), 'f'.repeat(64))).status).toBe(400);
    const notUp = await gv.post('/lib/items', {
      kind: 'storyline',
      title: 'Thiếu',
      files: [{ path: 'index.html', hash: 'e'.repeat(64), size: 3 }],
    });
    expect(notUp.status).toBe(422);
  });
});

describe('"Của lớp" (SPEC §11.6)', () => {
  it('giáo viên lớp và Vận hành thấy; giáo viên khác, trường khác thì không; xóa được', async () => {
    const gv = await login(srv, A.users.teacher);
    const gv2 = await login(srv, A.users.teacher2);
    const qt = await login(srv, A.users.ops);
    const gvB = await login(srv, B.users.teacher);
    const base = `/schools/${A.id}/classes/${A.classId}/files`;
    const img = strToU8('ảnh bảng');
    expect((await putBlob(gv, img)).status).toBe(200);
    const add = await gv.post(base, {
      kind: 'image',
      title: 'Ảnh bảng từ vựng U6',
      file: { hash: sha(img), size: img.length, name: 'bang.png', mime: 'image/png' },
    });
    expect(add.status, add.text).toBe(200);
    const link = await qt.post(base, {
      kind: 'link',
      title: 'Canva nhóm 2',
      url: 'https://canva.com/x',
    });
    expect(link.status, link.text).toBe(200);
    expect(((await gv.get(base)).data as any[]).map((x) => x.title)).toEqual(
      expect.arrayContaining(['Ảnh bảng từ vựng U6', 'Canva nhóm 2']),
    );
    expect((await gv2.get(base)).status).toBe(403);
    expect((await gvB.get(base)).status).toBe(404);
    const raw = await fetch(`${srv.base}${add.data.fileUrl}`, { headers: { cookie: gv.cookie } });
    expect(raw.status).toBe(200);
    expect(raw.headers.get('content-type')).toBe('image/png');
    expect((await gv.call('DELETE', `${base}/${link.data.id}`)).status).toBe(200);
    expect(((await qt.get(base)).data as any[]).length).toBe(1);
  });
});
