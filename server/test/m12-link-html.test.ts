// Bản đang sửa của Link và HTML ở máy chủ (SPEC §11.8; bước 11): tên, địa chỉ, gói tệp. Tự lưu không đổi bản đang
// dùng; địa chỉ chưa đúng tự lưu được nhưng chưa áp dụng được; đổi gói đổi đường chiếu khi áp dụng; mục đang chia sẻ
// sửa không cần khóa; người khác không thấy, không ghi được; "Bỏ" bài mới xóa hẳn bài.
import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

const PORT = 8863;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-link-html-')), {});
  data = await seed(srv);
  [A, B] = data.schools;
});
afterAll(async () => {
  await srv?.stop();
});

const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
/** Tải một tệp lên kho, trả mô tả để ghi vào gói. */
async function blob(c: V1, path: string, text: string) {
  const b = new TextEncoder().encode(text);
  const r = await fetch(`${srv.base}/api/v1/lib/blobs/${sha(b)}`, {
    method: 'PUT',
    headers: { cookie: c.cookie, 'content-type': 'application/octet-stream' },
    body: b as BodyInit,
  });
  expect(r.status).toBe(200);
  return { path, hash: sha(b), size: b.length };
}
let n = 0;
async function link(c: V1, url: string | undefined = 'https://example.com/a', fresh = false) {
  const r = await c.post('/lib/items', {
    kind: 'link',
    title: `Link ${++n}`,
    ...(url === undefined ? {} : { url }),
    ...(fresh ? { fresh: true } : {}),
  });
  expect(r.status).toBe(200);
  return r.data.id as string;
}
async function html(c: V1, text = `<p>bài ${++n}</p>`, fresh = false) {
  const files = [await blob(c, 'index.html', text)];
  const r = await c.post('/lib/items', {
    kind: 'storyline',
    title: `HTML ${++n}`,
    files,
    ...(fresh ? { fresh: true } : {}),
  });
  expect(r.status).toBe(200);
  return { id: r.data.id as string, files, launchUrl: r.data.launchUrl as string };
}
const item = (c: V1, id: string) => c.get(`/lib/items/${id}`);
const draft = (c: V1, id: string) => c.get(`/lib/items/${id}/draft`);
const put = (c: V1, id: string, body: unknown) => c.call('PUT', `/lib/items/${id}/draft`, body);
const apply = (c: V1, id: string, editRev: number) =>
  c.post(`/lib/items/${id}/draft/apply`, { editRev });
const drop = (c: V1, id: string, editRev: number) =>
  c.call('DELETE', `/lib/items/${id}/draft`, { editRev });

describe('bản đang sửa của Link', () => {
  it('tự lưu không đổi bản đang dùng; "Áp dụng" đổi, gọi lại không áp hai lần', async () => {
    const gv = await login(srv, A.users.teacher);
    const id = await link(gv);
    const body = { editRev: 0, title: 'Tên mới', url: 'https://example.com/b' };
    expect((await put(gv, id, body)).data).toMatchObject({ editRev: 1, pending: true });
    expect((await item(gv, id)).data).toMatchObject({
      url: 'https://example.com/a',
      pending: true,
      editRev: 1,
    });
    expect((await draft(gv, id)).data).toMatchObject({
      kind: 'link',
      title: 'Tên mới',
      url: 'https://example.com/b',
      pending: true,
      packed: false,
    });
    expect((await apply(gv, id, 1)).data).toMatchObject({ applied: true, editRev: 2 });
    expect((await item(gv, id)).data).toMatchObject({
      title: 'Tên mới',
      url: 'https://example.com/b',
    });
    expect((await apply(gv, id, 1)).data).toMatchObject({ applied: false, editRev: 2 });
  });

  it('địa chỉ chưa đúng tự lưu được, áp dụng thì báo thiếu; "Bỏ" về bản đang dùng', async () => {
    const gv = await login(srv, A.users.teacher);
    const id = await link(gv);
    expect((await put(gv, id, { editRev: 0, url: 'htt' })).status).toBe(200);
    const bad = await apply(gv, id, 1);
    expect(bad.status).toBe(422);
    expect(bad.data.message).toContain('http');
    expect((await draft(gv, id)).data.url).toBe('htt');
    expect((await drop(gv, id, 1)).status).toBe(200);
    expect((await draft(gv, id)).data).toMatchObject({
      url: 'https://example.com/a',
      pending: false,
    });
  });

  it('trả về đúng như bản đang dùng thì không còn gì chờ; số phiên bản cũ bị từ chối', async () => {
    const gv = await login(srv, A.users.teacher);
    const id = await link(gv);
    await put(gv, id, { editRev: 0, url: 'https://example.com/khac' });
    const back = await put(gv, id, { editRev: 1, url: 'https://example.com/a' });
    expect(back.data.pending).toBe(false);
    const old = await put(gv, id, { editRev: 0, title: 'Hai' });
    expect(old.status).toBe(409);
    expect(old.data.error).toBe('stale');
  });

  it('đang chia sẻ vẫn sửa được, giữ trạng thái; người khác không thấy, không ghi được', async () => {
    const gv = await login(srv, A.users.teacher);
    const other = await login(srv, B.users.teacher);
    const id = await link(gv);
    expect((await gv.post(`/lib/items/${id}/share`, { shared: true })).status).toBe(200);
    expect((await put(gv, id, { editRev: 0, url: 'https://example.com/moi' })).status).toBe(200);
    expect((await draft(other, id)).status).toBe(403);
    expect((await put(other, id, { editRev: 1, title: 'x' })).status).toBe(403);
    expect((await other.get(`/lib/items/${id}`)).data.url).toBe('https://example.com/a');
    await apply(gv, id, 1);
    expect((await other.get(`/lib/items/${id}`)).data).toMatchObject({
      url: 'https://example.com/moi',
      visibility: 'public',
    });
  });

  it('Link mới chưa có địa chỉ: chưa đến ai; "Bỏ" xóa hẳn bài', async () => {
    const gv = await login(srv, A.users.teacher);
    const other = await login(srv, B.users.teacher);
    const id = await link(gv, undefined, true);
    expect((await draft(gv, id)).data).toMatchObject({ url: '', fresh: true, pending: true });
    expect((await apply(gv, id, 0)).status).toBe(422);
    expect((await drop(gv, id, 0)).data).toMatchObject({ removed: true });
    expect((await item(gv, id)).status).toBe(404);
    expect((await other.get(`/lib/items/${id}`)).status).not.toBe(200);
  });

  it('Link mới nhập địa chỉ rồi áp dụng thì thành bài thường', async () => {
    const gv = await login(srv, A.users.teacher);
    const id = await link(gv, undefined, true);
    await put(gv, id, { editRev: 0, url: 'https://example.com/ok' });
    expect((await apply(gv, id, 1)).data).toMatchObject({ applied: true });
    const now = (await item(gv, id)).data;
    expect(now).toMatchObject({ url: 'https://example.com/ok' });
    expect(now.fresh).toBeUndefined();
  });
});

describe('bản đang sửa của HTML', () => {
  it('đổi gói: đường chiếu cũ giữ nguyên đến khi áp dụng; áp dụng cấp đường mới và tệp mới', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id, launchUrl } = await html(gv, '<p>cũ</p>');
    const next = [await blob(gv, 'trang.html', '<p>mới</p>'), await blob(gv, 'a.css', 'p{}')];
    const r = await put(gv, id, { editRev: 0, pack: { files: next, entry: 'trang.html' } });
    expect(r.data).toMatchObject({ pending: true });
    const view = (await draft(gv, id)).data;
    expect(view).toMatchObject({ kind: 'storyline', packed: true });
    expect(view.pack).toMatchObject({ count: 2, entry: 'trang.html', changed: true });
    expect(view.pack.files.map((f: { path: string }) => f.path).sort()).toEqual([
      'a.css',
      'trang.html',
    ]);
    // Bản đang dùng chưa đổi.
    expect((await item(gv, id)).data).toMatchObject({ launchUrl, entry: 'index.html' });
    expect((await apply(gv, id, 1)).data).toMatchObject({ applied: true });
    const now = (await item(gv, id)).data;
    expect(now.entry).toBe('trang.html');
    expect(now.launchUrl).not.toBe(launchUrl);
    const got = await fetch(`${srv.base}${now.launchUrl}`);
    expect(await got.text()).toBe('<p>mới</p>');
    // Đường chiếu cũ hết hiệu lực.
    expect((await fetch(`${srv.base}${launchUrl}`)).status).toBe(404);
  });

  it('gửi lại đúng gói đang chờ thì giữ; gửi `pack: null` thì về gói đang dùng', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await html(gv);
    const next = [await blob(gv, 'moi.html', '<p>m</p>')];
    const pack = { files: next, entry: 'moi.html' };
    await put(gv, id, { editRev: 0, pack });
    expect((await put(gv, id, { editRev: 1, title: 'Tên', pack })).data.pending).toBe(true);
    expect((await draft(gv, id)).data.pack).toMatchObject({ changed: true, entry: 'moi.html' });
    const back = await put(gv, id, { editRev: 2, pack: null });
    expect(back.data.pending).toBe(false);
    expect((await draft(gv, id)).data.pack).toMatchObject({ changed: false, entry: 'index.html' });
  });

  it('gói thiếu tệp chưa tải lên hoặc không có tệp mở bài thì từ chối', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await html(gv);
    const ghost = { path: 'x.html', hash: 'e'.repeat(64), size: 3 };
    expect(
      (await put(gv, id, { editRev: 0, pack: { files: [ghost], entry: 'x.html' } })).status,
    ).toBe(422);
    const css = [await blob(gv, 'a.css', 'p{}')];
    expect((await put(gv, id, { editRev: 0, pack: { files: css, entry: 'a.css' } })).status).toBe(
      422,
    );
  });

  it('HTML nguồn link: sửa địa chỉ như Link', async () => {
    const gv = await login(srv, A.users.teacher);
    const made = await gv.post('/lib/items', {
      kind: 'storyline',
      title: 'Trang',
      url: 'https://example.com/trang',
    });
    const id = made.data.id as string;
    await put(gv, id, { editRev: 0, url: 'https://example.com/khac' });
    expect((await draft(gv, id)).data).toMatchObject({
      packed: false,
      url: 'https://example.com/khac',
    });
    expect((await item(gv, id)).data.url).toBe('https://example.com/trang');
    expect((await apply(gv, id, 1)).data).toMatchObject({ applied: true });
    expect((await item(gv, id)).data).toMatchObject({
      url: 'https://example.com/khac',
      launchUrl: 'https://example.com/khac',
    });
  });

  it('HTML mới (gói) vào màn sửa: chưa đến ai; áp dụng thì thành bài thường', async () => {
    const gv = await login(srv, A.users.teacher);
    const other = await login(srv, B.users.teacher);
    const { id } = await html(gv, '<p>x</p>', true);
    expect((await draft(gv, id)).data).toMatchObject({ fresh: true, pending: true });
    expect((await other.get(`/lib/items/${id}`)).status).not.toBe(200);
    expect((await apply(gv, id, 0)).data).toMatchObject({ applied: true });
    expect((await draft(gv, id)).data).toMatchObject({ pending: false });
  });
});
