// PDF tương tác (SPEC §11.7 "PDF") ở máy chủ: lưu và đọc phần tương tác theo quyền, dữ liệu sai bị từ chối,
// media đăng ký vào kho của mục, nhân bản mang theo, đổi tệp bỏ phần tương tác.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

const PORT = 8843;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-pdf-')), {});
  data = await seed(srv);
  [A, B] = data.schools;
});
afterAll(async () => {
  await srv?.stop();
});

const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const bytesOf = (s: string) => new TextEncoder().encode(s);
async function fileOf(c: V1, text: string, name: string, mime: string) {
  const b = bytesOf(text);
  const r = await fetch(`${srv.base}/api/v1/lib/blobs/${sha(b)}`, {
    method: 'PUT',
    headers: { cookie: c.cookie, 'content-type': 'application/octet-stream' },
    body: b as BodyInit,
  });
  expect(r.status).toBe(200);
  return { hash: sha(b), size: b.length, name, mime };
}
let n = 0;
async function pdf(c: V1) {
  const file = await fileOf(c, `%PDF-1.4 phiếu ${++n}`, 'phieu.pdf', 'application/pdf');
  const r = await c.post('/lib/items', { kind: 'pdf', title: `Phiếu ${n}`, file });
  expect(r.status).toBe(200);
  return { id: r.data.id as string, file };
}
const read = (c: V1, id: string) => c.get(`/lib/items/${id}/interactive`);
const save = (c: V1, id: string, d: unknown) =>
  c.call('PUT', `/lib/items/${id}/interactive`, { data: d });
const PAGE = {
  n: 1,
  views: [{ id: 'v_1', x: 0.02, y: 0.05, w: 0.96, h: 0.3 }],
  regions: [
    { id: 'r_1', kind: 'fill', x: 0.1, y: 0.2, w: 0.2, h: 0.02, step: 1, text: 'has lived' },
    { id: 'r_2', kind: 'ring', x: 0.1, y: 0.3, w: 0.1, h: 0.02, step: 2 },
    { id: 'r_3', kind: 'link', x: 0.5, y: 0.5, w: 0.1, h: 0.1, step: 3, d: 'up', fl: true },
  ],
  media: [],
};
const DATA = { v: 1, pages: [PAGE] };

describe('PDF tương tác ở máy chủ', () => {
  it('mới tải lên chưa có phần tương tác; lưu rồi đọc lại đúng', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await pdf(gv);
    const r = await read(gv, id);
    expect(r.status).toBe(200);
    expect(r.data).toMatchObject({ canEdit: true, data: { v: 1, pages: [] } });
    expect(r.data.pdf.url).toContain(`/lib/items/${id}/file`);
    expect((await save(gv, id, DATA)).status).toBe(200);
    const back = (await read(gv, id)).data.data;
    expect(back.pages[0].regions.map((x: any) => x.text ?? x.kind)).toEqual([
      'has lived',
      'ring',
      'link',
    ]);
    expect(back.pages[0].views).toHaveLength(1);
  });

  it('dữ liệu sai bị từ chối', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await pdf(gv);
    const bad = (region: unknown) =>
      save(gv, id, { v: 1, pages: [{ ...PAGE, regions: [region] }] });
    expect((await bad({ id: 'r', kind: 'nope', x: 0, y: 0, w: 0.1, h: 0.1, step: 1 })).status).toBe(
      422,
    );
    expect((await bad({ id: 'r', kind: 'fill', x: 0, y: 0, w: 0, h: 0.1, step: 1 })).status).toBe(
      422,
    );
    expect((await save(gv, id, { v: 2, pages: [] })).status).toBe(422);
    expect((await save(gv, id, { v: 1, pages: [{ ...PAGE, n: 0 }] })).status).toBe(422);
  });

  it('quyền: người khác không thấy mục khóa; đang chia sẻ thì không ai sửa', async () => {
    const gv = await login(srv, A.users.teacher);
    const other = await login(srv, B.users.teacher);
    const { id } = await pdf(gv);
    expect((await read(other, id)).status).toBe(404);
    expect((await save(other, id, DATA)).status).toBe(404);
    expect((await gv.post(`/lib/items/${id}/share`, { shared: true })).status).toBe(200);
    expect((await save(gv, id, DATA)).status).toBe(409);
    expect((await save(other, id, DATA)).status).toBe(403);
    await gv.post(`/lib/items/${id}/share`, { shared: false });
    expect((await save(gv, id, DATA)).status).toBe(200);
  });

  it('media: tệp chưa tải lên bị từ chối; đã tải thì đọc được qua phần của mục', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await pdf(gv);
    const audio = { id: 'm_1', kind: 'audio', x: 0.4, y: 0.02, w: 0.06, h: 0.04 };
    const ghost = { hash: 'e'.repeat(64), size: 1, name: 'x.mp3', mime: 'audio/mpeg' };
    const withFile = (file: unknown) => ({
      v: 1,
      pages: [{ ...PAGE, media: [{ ...audio, file }] }],
    });
    expect((await save(gv, id, withFile(ghost))).status).toBe(422);
    const file = await fileOf(gv, `ID3-âm-${id}`, 'bai.mp3', 'audio/mpeg');
    const script = { lines: [{ t0: 0, t1: 2, html: 'Hello' }] };
    expect(
      (await save(gv, id, { v: 1, pages: [{ ...PAGE, media: [{ ...audio, file, script }] }] }))
        .status,
    ).toBe(200);
    const part = await fetch(`${srv.base}/api/v1/lib/items/${id}/part/${file.hash}`, {
      headers: { cookie: gv.cookie },
    });
    expect(part.status).toBe(200);
    expect(await part.text()).toBe(`ID3-âm-${id}`);
    const back = (await read(gv, id)).data.data;
    expect(back.pages[0].media[0].script).toEqual(script);
  });

  it('nhân bản mang theo phần tương tác; đổi tệp PDF thì bỏ hết', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id, file } = await pdf(gv);
    await save(gv, id, DATA);
    expect((await gv.post(`/lib/items/${id}/copy`)).status).toBe(200);
    const copy = (await gv.get('/lib/mine')).data.find(
      (m: any) => m.title.includes('(bản sao)') && m.kind === 'pdf',
    );
    expect((await read(gv, copy.id)).data.data.pages[0].regions).toHaveLength(3);
    // Gắn lại đúng tệp cũ thì giữ.
    expect((await gv.call('PATCH', `/lib/items/${id}`, { file })).status).toBe(200);
    expect((await read(gv, id)).data.data.pages).toHaveLength(1);
    const next = await fileOf(gv, `%PDF-1.4 khác ${id}`, 'moi.pdf', 'application/pdf');
    expect((await gv.call('PATCH', `/lib/items/${id}`, { file: next })).status).toBe(200);
    expect((await read(gv, id)).data.data.pages).toEqual([]);
  });

  it('màn sửa lưu một lần cùng tên và phần tương tác', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await pdf(gv);
    expect(
      (await gv.call('PATCH', `/lib/items/${id}`, { title: 'Phiếu mới', interactive: DATA }))
        .status,
    ).toBe(200);
    const r = (await read(gv, id)).data;
    expect(r.title).toBe('Phiếu mới');
    expect(r.data.pages[0].regions).toHaveLength(3);
  });
});
