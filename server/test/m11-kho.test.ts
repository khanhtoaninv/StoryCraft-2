// Mốc 11 đợt 7 (máy chủ): Kho bài (Hoàn thành khóa bài, cả qua API; Mở khóa; Bản mới), Giáo trình, Mẫu (của
// tôi / của trường), Take note theo tài khoản (chỉ chủ note), bài Storyline (tải tệp theo băm, tìm tệp khởi
// chạy, đường chiếu có mã).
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
import { login, seed, V1, type Seed, type SeedSchool } from './v1Kit';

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
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m11-kho-')));
  data = await seed(srv);
  [A, B] = data.schools;
});
afterAll(() => srv?.stop());

let n = 0;
const fresh = (title = 'Bài kho'): Course => ({
  ...structuredClone(SAMPLE),
  id: `c_kho${++n}`,
  title,
  status: 'draft',
  doneAt: null,
});
const put = (c: V1, sid: string, course: Course, client = 'k') =>
  c.call('PUT', `/schools/${sid}/courses/${course.id}`, { client, course });
const status = (c: V1, sid: string, id: string, to: string) =>
  c.post(`/schools/${sid}/courses/${id}/status`, { to, client: 'k' });

const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
/** Tải tệp thô (như trình duyệt), giữ cookie của `c`. */
const putBlob = (c: V1, sid: string, bytes: Uint8Array, hash = sha(bytes)) =>
  fetch(`${srv.base}/api/v1/schools/${sid}/blobs/${hash}`, {
    method: 'PUT',
    headers: { cookie: c.cookie, 'content-type': 'application/octet-stream' },
    body: bytes as BodyInit,
  });
/** Giải nén giả như app: danh sách tệp + băm; tải hết lên rồi ghi bài. */
async function uploadZip(c: V1, sid: string, files: Record<string, Uint8Array>, title = 'SL') {
  const list = Object.entries(files).map(([path, b]) => ({ path, hash: sha(b), size: b.length }));
  const miss = (await c.post(`/schools/${sid}/blobs/check`, { hashes: list.map((f) => f.hash) }))
    .data.missing as string[];
  for (const [, b] of Object.entries(files))
    if (miss.includes(sha(b))) expect((await putBlob(c, sid, b)).status).toBe(200);
  return { miss, res: await c.post(`/schools/${sid}/storylines`, { title, files: list }) };
}
const STORY = {
  'bai/story.html': strToU8(
    '<!doctype html><title>Bài Storyline mẫu</title><p id="t">Xin chào Storyline</p><script src="story_content/a.js"></script>',
  ),
  'bai/index_lms.html': strToU8('<p>LMS</p>'),
  'bai/story_content/a.js': strToU8('document.getElementById("t").dataset.ok = "1";'),
  'bai/story_content/a.png': strToU8('png?'),
};

describe('Kho bài: Hoàn thành / Mở khóa / Bản mới', () => {
  it('bài Hoàn thành không sửa được, kể cả qua API (gói, ghi cả bài, đổi trạng thái qua gói)', async () => {
    const gv = await login(srv, A.users.teacher);
    const c = fresh('Bài sẽ khóa');
    expect((await put(gv, A.id, c)).status).toBe(200);
    // Đổi trạng thái qua gói bị từ chối (chỉ qua nút Hoàn thành).
    const [, sneak] = produceWithPatches(c, (d) => {
      d.status = 'done';
    }) as unknown as [Course, Patch[]];
    const bad = await gv.post(`/schools/${A.id}/courses/${c.id}/packs`, {
      client: 'k',
      base: 0,
      seq: 1,
      label: 'lén',
      patches: sneak,
    });
    expect(bad.status).toBe(422);
    expect((await status(gv, A.id, c.id, 'done')).status).toBe(200);
    const got = (await gv.get(`/schools/${A.id}/courses/${c.id}`)).data;
    expect(got.course.status).toBe('done');
    expect(typeof got.course.doneAt).toBe('number');
    const [, patches] = produceWithPatches(got.course as Course, (d) => {
      d.title = 'Sửa lén';
    }) as unknown as [Course, Patch[]];
    const pack = await gv.post(`/schools/${A.id}/courses/${c.id}/packs`, {
      client: 'k',
      base: got.seq,
      seq: got.seq + 1,
      label: 'sửa',
      patches,
    });
    expect(pack.status).toBe(409);
    expect(pack.data.error).toBe('done');
    const whole = await put(gv, A.id, { ...got.course, title: 'Sửa lén' });
    expect(whole.status).toBe(409);
    expect((await gv.get(`/schools/${A.id}/courses/${c.id}`)).data.course.title).toBe(
      'Bài sẽ khóa',
    );
    // Mở khóa → sửa được.
    expect((await status(gv, A.id, c.id, 'draft')).status).toBe(200);
    const open = (await gv.get(`/schools/${A.id}/courses/${c.id}`)).data;
    expect(open.course.status).toBe('draft');
    expect((await put(gv, A.id, { ...open.course, title: 'Đã sửa' })).status).toBe(200);
  });

  it('chỉ chủ bài (hoặc quản trị trường) Hoàn thành / Mở khóa / Bản mới (bảng 7.1)', async () => {
    const au = await login(srv, A.users.author);
    const gv = await login(srv, A.users.teacher);
    const qt = await login(srv, A.users.school_admin);
    const c = fresh('Bài của người soạn');
    expect((await put(au, A.id, c)).status).toBe(200);
    expect((await status(gv, A.id, c.id, 'done')).status).toBe(403);
    expect((await status(au, A.id, c.id, 'done')).status).toBe(200);
    expect((await gv.post(`/schools/${A.id}/courses/${c.id}/new-rev`, {})).status).toBe(403);
    expect((await status(gv, A.id, c.id, 'draft')).status).toBe(403);
    expect((await status(qt, A.id, c.id, 'draft')).status).toBe(200);
    expect((await status(qt, A.id, c.id, 'done')).status).toBe(200);
  });

  it('Bản mới: bài mới rev + 1, from = bản trước, về nháp; bản cũ giữ nguyên trong Kho bài', async () => {
    const au = await login(srv, A.users.author);
    const c = fresh('Unit 1');
    expect((await put(au, A.id, c)).status).toBe(200);
    expect((await au.post(`/schools/${A.id}/courses/${c.id}/new-rev`, {})).status).toBe(409);
    expect((await status(au, A.id, c.id, 'done')).status).toBe(200);
    const r = await au.post(`/schools/${A.id}/courses/${c.id}/new-rev`, { id: 'c_kho_rev2' });
    expect(r.status, r.text).toBe(200);
    expect(r.data).toMatchObject({ id: 'c_kho_rev2', rev: 2 });
    const next = (await au.get(`/schools/${A.id}/courses/c_kho_rev2`)).data.course;
    expect(next).toMatchObject({
      rev: 2,
      from: c.id,
      status: 'draft',
      doneAt: null,
      title: 'Unit 1',
    });
    const old = (await au.get(`/schools/${A.id}/courses/${c.id}`)).data.course;
    expect(old.status).toBe('done');
    const kho = (await au.get(`/schools/${A.id}/kho`)).data as any[];
    expect(kho.find((k) => k.id === c.id)).toMatchObject({ kind: 'course', rev: 1 });
    expect(kho.some((k) => k.id === 'c_kho_rev2')).toBe(false);
  });

  it('Kho bài dùng chung: giáo viên thấy và mở (chỉ đọc) bài Hoàn thành của người khác, không thấy nháp', async () => {
    const au = await login(srv, A.users.author);
    const gv = await login(srv, A.users.teacher);
    const done = fresh('Bài chung của trường');
    const draft = fresh('Nháp riêng của người soạn');
    for (const x of [done, draft]) expect((await put(au, A.id, x)).status).toBe(200);
    expect((await status(au, A.id, done.id, 'done')).status).toBe(200);
    const kho = (await gv.get(`/schools/${A.id}/kho`)).data as any[];
    expect(kho.map((k) => k.id)).toContain(done.id);
    expect(kho.map((k) => k.id)).not.toContain(draft.id);
    expect((await gv.get(`/schools/${A.id}/courses/${done.id}`)).status).toBe(200);
    expect((await gv.get(`/schools/${A.id}/courses/${draft.id}`)).status).toBe(403);
    // Giáo viên trường B không thấy Kho bài trường A.
    const gvB = await login(srv, B.users.teacher);
    expect((await gvB.get(`/schools/${A.id}/kho`)).status).toBe(404);
    const khoB = (await gvB.get(`/schools/${B.id}/kho`)).data as any[];
    expect(khoB.some((k) => k.id === done.id)).toBe(false);
  });
});

describe('Giáo trình', () => {
  it('tạo, đổi tên, xếp Unit / bài, gỡ bài; giáo viên chỉ xem; bài phải có trong trường', async () => {
    const au = await login(srv, A.users.author);
    const gv = await login(srv, A.users.teacher);
    const c1 = fresh('GT bài 1');
    const c2 = fresh('GT bài 2');
    for (const x of [c1, c2]) {
      expect((await put(au, A.id, x)).status).toBe(200);
      expect((await status(au, A.id, x.id, 'done')).status).toBe(200);
    }
    expect((await gv.post(`/schools/${A.id}/curricula`, { name: 'Lén' })).status).toBe(403);
    const cu = (await au.post(`/schools/${A.id}/curricula`, { name: 'Tiếng Anh 3' })).data;
    const units = [
      { id: 'u1', name: 'Unit 1', lessons: [c1.id, c2.id] },
      { id: 'u2', name: 'Unit 2', lessons: [] },
    ];
    const saved = await au.call('PUT', `/schools/${A.id}/curricula/${cu.id}`, {
      name: 'Tiếng Anh lớp 3',
      units,
    });
    expect(saved.status, saved.text).toBe(200);
    // Kéo xếp: Unit 2 lên đầu, đảo bài, gỡ một bài.
    const moved = [
      { id: 'u2', name: 'Unit 2', lessons: [c2.id] },
      { id: 'u1', name: 'Unit 1', lessons: [c1.id] },
    ];
    expect(
      (
        await au.call('PUT', `/schools/${A.id}/curricula/${cu.id}`, {
          name: 'Tiếng Anh lớp 3',
          units: moved,
        })
      ).status,
    ).toBe(200);
    const list = (await gv.get(`/schools/${A.id}/curricula`)).data as any[];
    expect(list.find((x) => x.id === cu.id)).toMatchObject({
      name: 'Tiếng Anh lớp 3',
      units: moved,
    });
    expect(
      (await gv.call('PUT', `/schools/${A.id}/curricula/${cu.id}`, { name: 'x', units: [] }))
        .status,
    ).toBe(403);
    // Bài không có trong trường (bài của trường B) thì từ chối.
    const auB = await login(srv, B.users.author);
    const other = fresh('Bài trường B');
    expect((await put(auB, B.id, other)).status).toBe(200);
    const bad = await au.call('PUT', `/schools/${A.id}/curricula/${cu.id}`, {
      name: 'x',
      units: [{ id: 'u1', name: 'U', lessons: [other.id] }],
    });
    expect(bad.status).toBe(422);
    expect((await gv.call('DELETE', `/schools/${A.id}/curricula/${cu.id}`)).status).toBe(403);
    expect((await au.call('DELETE', `/schools/${A.id}/curricula/${cu.id}`)).status).toBe(200);
  });
});

describe('Mẫu của tôi / mẫu của trường', () => {
  const tpl = (id: string, name: string) => ({
    id,
    name,
    kind: 'object',
    objects: [{ id: 'o1', type: 'image', name: 'Ảnh', x: 0, y: 0, w: 10, h: 10, src: 'asset:a1' }],
    assets: { a1: { id: 'a1', type: 'image', name: 'a.png', src: PNG } },
  });
  it('Mẫu của tôi chỉ chủ mẫu thấy; tài nguyên tách ra R2; người soạn chia sẻ cho trường', async () => {
    const au = await login(srv, A.users.author);
    const gv = await login(srv, A.users.teacher);
    const qt = await login(srv, A.users.school_admin);
    const r = await au.call('PUT', `/schools/${A.id}/templates/t_au1`, {
      template: tpl('t_au1', 'Mẫu riêng'),
    });
    expect(r.status, r.text).toBe(200);
    expect(r.data.template.assets.a1.src).toMatch(/^r2:[0-9a-f]{64}$/);
    expect(JSON.stringify(r.data)).not.toContain('data:');
    const mine = (await au.get(`/schools/${A.id}/templates`)).data as any[];
    expect(mine.map((x) => x.template.id)).toContain('t_au1');
    for (const other of [gv, qt])
      expect(
        ((await other.get(`/schools/${A.id}/templates`)).data as any[]).some(
          (x) => x.template.id === 't_au1',
        ),
      ).toBe(false);
    // Người khác không ghi đè, không xóa được.
    expect(
      (await gv.call('PUT', `/schools/${A.id}/templates/t_au1`, { template: tpl('t_au1', 'Đè') }))
        .status,
    ).toBe(403);
    expect((await gv.call('DELETE', `/schools/${A.id}/templates/t_au1`)).status).toBe(404);
    // Giáo viên không chia sẻ cho trường được; người soạn thì được.
    expect(
      (
        await gv.call('PUT', `/schools/${A.id}/templates/t_gv1`, {
          template: tpl('t_gv1', 'Của GV'),
          scope: 'school',
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await au.call('PUT', `/schools/${A.id}/templates/t_au1`, {
          template: tpl('t_au1', 'Mẫu riêng'),
          scope: 'school',
        })
      ).status,
    ).toBe(200);
    const seen = ((await gv.get(`/schools/${A.id}/templates`)).data as any[]).find(
      (x) => x.template.id === 't_au1',
    );
    expect(seen).toMatchObject({ scope: 'school', mine: false });
    // Ảnh của mẫu trường đọc được bằng đường tài nguyên.
    const hash = String(seen.template.assets.a1.src).slice(3);
    expect((await gv.get(`/schools/${A.id}/assets/${hash}`)).status).toBe(200);
    // Trường B không thấy.
    const gvB = await login(srv, B.users.teacher);
    expect(
      ((await gvB.get(`/schools/${B.id}/templates`)).data as any[]).some(
        (x) => x.template.id === 't_au1',
      ),
    ).toBe(false);
    // Quản trị trường gỡ được mẫu trường.
    expect((await qt.call('DELETE', `/schools/${A.id}/templates/t_au1`)).status).toBe(200);
  });
});

describe('Take note theo tài khoản', () => {
  it('note của giáo viên X không đọc được bằng tài khoản Y, kể cả quản trị trường', async () => {
    const gv = await login(srv, A.users.teacher);
    const au = await login(srv, A.users.author);
    const qt = await login(srv, A.users.school_admin);
    const p = `/schools/${A.id}/notes/c_note1`;
    expect(
      (await gv.call('PUT', p, { lesson: 'ly_lesson', body: 'Ghi chú bí mật của X' })).status,
    ).toBe(200);
    expect((await gv.get(p)).data.lessons).toEqual({ ly_lesson: 'Ghi chú bí mật của X' });
    const y = await au.get(p);
    expect(y.status).toBe(200);
    expect(y.data.lessons).toEqual({});
    expect(y.text).not.toContain('bí mật');
    const admin = await qt.get(p);
    expect(admin.status).toBe(403);
    expect(admin.text).not.toContain('bí mật');
    expect((await qt.call('PUT', p, { lesson: 'ly_lesson', body: 'đè' })).status).toBe(403);
    // Xóa nội dung = xóa dòng.
    expect((await gv.call('PUT', p, { lesson: 'ly_lesson', body: '' })).status).toBe(200);
    expect((await gv.get(p)).data.lessons).toEqual({});
  });
});

describe('bài Storyline', () => {
  it('tải zip: tệp trùng băm không tải lại; tìm story.html; đường chiếu có mã, sai mã thì 404', async () => {
    const au = await login(srv, A.users.author);
    const gv = await login(srv, A.users.teacher);
    const first = await uploadZip(au, A.id, STORY, 'Bài Storyline mẫu');
    expect(first.res.status, first.res.text).toBe(200);
    expect(first.res.data.entry).toBe('bai/story.html');
    expect(first.miss.length).toBe(4);
    // Tải lại cùng nội dung: không còn tệp nào phải tải.
    const again = await uploadZip(au, A.id, STORY, 'Bản trùng');
    expect(again.miss).toEqual([]);
    const id = first.res.data.id;
    const kho = (await gv.get(`/schools/${A.id}/kho`)).data as any[];
    expect(kho.find((k) => k.id === id)).toMatchObject({
      kind: 'storyline',
      title: 'Bài Storyline mẫu',
    });
    const info = (await gv.get(`/schools/${A.id}/storylines/${id}`)).data;
    expect(info.url).toMatch(new RegExp(`^/api/v1/sl/${A.id}/${id}/[0-9a-f]{32}/bai/story.html$`));
    // Không cần cookie (khung sandbox), có CSP sandbox.
    const page = await fetch(`${srv.base}${info.url}`);
    expect(page.status).toBe(200);
    expect(page.headers.get('content-type')).toMatch(/text\/html/);
    expect(page.headers.get('content-security-policy')).toMatch(/sandbox/);
    expect(await page.text()).toContain('Xin chào Storyline');
    const js = await fetch(`${srv.base}${info.url.replace('story.html', 'story_content/a.js')}`);
    expect(js.status).toBe(200);
    expect(js.headers.get('content-type')).toMatch(/javascript/);
    const wrong = info.url.replace(/\/[0-9a-f]{32}\//, `/${'0'.repeat(32)}/`);
    expect((await fetch(`${srv.base}${wrong}`)).status).toBe(404);
    expect((await fetch(`${srv.base}${info.url.replace(A.id, B.id)}`)).status).toBe(404);
    expect(
      (await fetch(`${srv.base}${info.url.replace('story.html', '../story.html')}`)).status,
    ).toBe(404);
    // Giáo viên trường B không đọc được thông tin bài.
    const gvB = await login(srv, B.users.teacher);
    expect((await gvB.get(`/schools/${A.id}/storylines/${id}`)).status).toBe(404);
    // Giáo viên không xóa bài của người soạn; người soạn xóa được, bài rời giáo trình.
    const cu = (await au.post(`/schools/${A.id}/curricula`, { name: 'GT có Storyline' })).data;
    expect(
      (
        await au.call('PUT', `/schools/${A.id}/curricula/${cu.id}`, {
          name: cu.name,
          units: [{ id: 'u1', name: 'U', lessons: [id] }],
        })
      ).status,
    ).toBe(200);
    expect((await gv.call('DELETE', `/schools/${A.id}/storylines/${id}`)).status).toBe(403);
    expect((await au.call('DELETE', `/schools/${A.id}/storylines/${id}`)).status).toBe(200);
    const after = ((await au.get(`/schools/${A.id}/curricula`)).data as any[]).find(
      (x) => x.id === cu.id,
    );
    expect(after.units[0].lessons).toEqual([]);
  });

  it('zip thiếu tệp khởi chạy báo lỗi rõ; tệp sai băm bị từ chối; còn tệp chưa tải thì từ chối', async () => {
    const au = await login(srv, A.users.author);
    const noEntry = await uploadZip(au, A.id, {
      'a/khac.html': strToU8('x'),
      'a/b.js': strToU8('y'),
    });
    expect(noEntry.res.status).toBe(422);
    expect(noEntry.res.data.message).toMatch(/story\.html, index_lms\.html hoặc index\.html/);
    const b = strToU8('nội dung');
    expect((await putBlob(au, A.id, b, 'f'.repeat(64))).status).toBe(400);
    const notUp = await au.post(`/schools/${A.id}/storylines`, {
      title: 'Thiếu',
      files: [{ path: 'index.html', hash: 'e'.repeat(64), size: 3 }],
    });
    expect(notUp.status).toBe(422);
    // Giáo viên cũng tải được bài của mình (quyền soạn "M").
    const gv = await login(srv, A.users.teacher);
    const own = await uploadZip(gv, A.id, { 'index.html': strToU8('<p>GV</p>') }, 'Bài GV');
    expect(own.res.status).toBe(200);
    expect(own.res.data.entry).toBe('index.html');
  });
});
