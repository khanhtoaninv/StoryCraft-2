// Phiên bản nội dung và tệp cũ 24 giờ ở máy chủ (SPEC §11.8): ghi kèm số phiên bản thì không đè bản đã đổi
// nơi khác; app cũ không gửi số vẫn ghi được; tệp vừa bị thay còn đọc được theo mã trong đường dẫn.
import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

const PORT = 8861;
let srv: Server;
let data: Seed;
let A: SeedSchool;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-phien-ban-')), {});
  data = await seed(srv);
  [A] = data.schools;
});
afterAll(async () => {
  await srv?.stop();
});

const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
async function fileOf(c: V1, text: string, name: string, mime: string) {
  const b = new TextEncoder().encode(text);
  const r = await fetch(`${srv.base}/api/v1/lib/blobs/${sha(b)}`, {
    method: 'PUT',
    headers: { cookie: c.cookie, 'content-type': 'application/octet-stream' },
    body: b as BodyInit,
  });
  expect(r.status).toBe(200);
  return { hash: sha(b), size: b.length, name, mime };
}
let n = 0;
async function make(c: V1, kind: 'audio' | 'pdf') {
  const mime = kind === 'pdf' ? 'application/pdf' : 'audio/mpeg';
  const file = await fileOf(c, `${kind} ${++n}`, kind === 'pdf' ? 'a.pdf' : 'a.mp3', mime);
  const r = await c.post('/lib/items', { kind, title: `Mục ${n}`, file });
  expect(r.status).toBe(200);
  return { id: r.data.id as string, file };
}
const raw = async (c: V1, path: string) => {
  const r = await fetch(`${srv.base}${path}`, { headers: { cookie: c.cookie } });
  return { status: r.status, text: await r.text() };
};

describe('phiên bản nội dung', () => {
  it('ghi đúng số phiên bản thì được; số cũ bị từ chối, nội dung giữ nguyên', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await make(gv, 'pdf');
    const page = { n: 1, views: [], regions: [], media: [] };
    const path = `/lib/items/${id}/interactive`;
    expect((await gv.get(path)).data.editRev).toBe(0);
    const one = await gv.call('PUT', path, { data: { v: 1, pages: [page] }, editRev: 0 });
    expect(one.data.editRev).toBe(1);
    const old = await gv.call('PUT', path, { data: { v: 1, pages: [] }, editRev: 0 });
    expect(old.status).toBe(409);
    expect(old.data.error).toBe('stale');
    expect((await gv.get(path)).data.data.pages).toHaveLength(1);
    // Đổi tệp, đổi link cũng kiểm; chỉ đổi tên thì không.
    const next = await fileOf(gv, 'tệp khác', 'b.pdf', 'application/pdf');
    const patch = (b: unknown) => gv.call('PATCH', `/lib/items/${id}`, b);
    expect((await patch({ file: next, editRev: 0 })).status).toBe(409);
    expect((await patch({ title: 'Tên mới' })).status).toBe(200);
    expect((await gv.get(`/lib/items/${id}`)).data.editRev).toBe(1);
    expect((await patch({ file: next, editRev: 1 })).data.editRev).toBe(2);
  });

  it('không gửi số phiên bản thì ghi như trước', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await make(gv, 'audio');
    const path = `/lib/items/${id}/interactive`;
    expect((await gv.call('PUT', path, { data: { v: 1 } })).status).toBe(200);
    expect((await gv.call('PUT', path, { data: { v: 1 } })).status).toBe(200);
  });
});

describe('tệp cũ còn đọc được', () => {
  it('đổi tệp chính, ảnh: đường dẫn mã cũ vẫn trả tệp cũ; đường mới trả tệp mới', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id, file } = await make(gv, 'audio');
    const image = await fileOf(gv, `ảnh cũ ${id}`, 'a.png', 'image/png');
    await gv.call('PUT', `/lib/items/${id}/interactive`, { data: { v: 1, image } });
    const before = (await gv.get(`/lib/items/${id}/interactive`)).data;
    expect(before.audio.url).toContain(file.hash.slice(0, 12));
    const next = await fileOf(gv, `âm mới ${id}`, 'b.mp3', 'audio/mpeg');
    expect((await gv.call('PATCH', `/lib/items/${id}`, { file: next })).status).toBe(200);
    const after = (await gv.get(`/lib/items/${id}/interactive`)).data;
    expect(after.audio.url).toContain(next.hash.slice(0, 12));
    expect((await raw(gv, after.audio.url)).text).toBe(`âm mới ${id}`);
    expect((await raw(gv, before.audio.url)).text).toContain('audio ');
    expect((await raw(gv, before.imageUrl)).text).toBe(`ảnh cũ ${id}`);
  });

  it('tệp của phần tương tác (PDF) vừa bị gỡ vẫn đọc được', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await make(gv, 'pdf');
    const file = await fileOf(gv, `âm của trang ${id}`, 'a.mp3', 'audio/mpeg');
    const media = { id: 'm_1', kind: 'audio', x: 0.4, y: 0.1, w: 0.06, h: 0.04, file };
    const path = `/lib/items/${id}/interactive`;
    const page = { n: 1, views: [], regions: [], media: [media] };
    await gv.call('PUT', path, { data: { v: 1, pages: [page] } });
    await gv.call('PUT', path, { data: { v: 1, pages: [] } });
    const part = await raw(gv, `/api/v1/lib/items/${id}/part/${file.hash}`);
    expect(part.text).toBe(`âm của trang ${id}`);
  });
});
