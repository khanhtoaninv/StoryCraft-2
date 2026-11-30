// Ảnh tương tác (SPEC §11.7) ở máy chủ: lưu và đọc theo quyền (cả Vận hành), dữ liệu sai bị từ chối, tệp của icon
// vào kho của mục, nhân bản mang theo, đổi ảnh giữ hoặc bỏ icon, tạo âm theo mục (cả PDF), nguồn bản đồ.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { createServer, type Server as Http } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

const PORT = 8846;
const FAKE_PORT = 8847;
let srv: Server;
let fake: Http;
let data: Seed;
let A: SeedSchool;
const asked: string[] = [];

beforeAll(async () => {
  // Dịch vụ giả: giọng đọc trả vài byte, viết chữ trả một câu hỏi.
  fake = createServer((req, res) => {
    asked.push(req.url ?? '');
    req.resume();
    req.on('end', () => {
      if (req.url?.endsWith('/audio/speech')) {
        res.writeHead(200, { 'content-type': 'audio/mpeg' });
        return res.end('mp3');
      }
      const questions = [{ question: 'Q?', options: ['a', 'b', 'c', 'd'], answer: 1 }];
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(
        JSON.stringify({ choices: [{ message: { content: JSON.stringify({ questions }) } }] }),
      );
    });
  });
  await new Promise<void>((r) => fake.listen(FAKE_PORT, '127.0.0.1', r));
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-anh-')), {
    SETTINGS_KEY: 'bi-mat-may-chu-kiem-0123456789',
    OPENAI_BASE_URL: `http://127.0.0.1:${FAKE_PORT}`,
  });
  data = await seed(srv);
  [A] = data.schools;
  const admin = await login(srv, data.sysAdmin);
  const put = await admin.call('PUT', '/sys/settings/api', { key: 'sk-kiem-0123456789' });
  if (put.status !== 200) throw new Error(`Không lưu được khóa thử: ${put.text}`);
});
afterAll(async () => {
  await srv?.stop();
  await new Promise((r) => fake?.close(r));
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
async function image(c: V1) {
  const file = await fileOf(c, `PNG ${++n}`, 'a.png', 'image/png');
  const r = await c.post('/lib/items', { kind: 'image', title: `Ảnh ${n}`, file });
  expect(r.status).toBe(200);
  return { id: r.data.id as string, file };
}
const read = (c: V1, id: string) => c.get(`/lib/items/${id}/interactive`);
const save = (c: V1, id: string, d: unknown) =>
  c.call('PUT', `/lib/items/${id}/interactive`, { data: d });
const pins = (duck?: object) => ({
  v: 1,
  pins: [
    {
      id: 'i',
      kind: 'info',
      x: 10,
      y: 10,
      name: 'A',
      info: { title: 'T', content: 'C', ...(duck ? { media: { type: 'image', file: duck } } : {}) },
    },
    { id: 'q', kind: 'quiz', x: 20, y: 20, name: '' },
  ],
  quiz: [{ id: 'q1', pin: 'q', q: '?', options: ['a', 'b', 'c', 'd'], answer: 0 }],
});

describe('ảnh tương tác ở máy chủ', () => {
  it('mới tải lên chưa có icon; lưu rồi đọc lại; tệp của icon đọc qua đường của mục', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await image(gv);
    expect((await read(gv, id)).data).toMatchObject({ canEdit: true, data: { v: 1, pins: [] } });
    const duck = await fileOf(gv, 'duck', 'd.png', 'image/png');
    expect((await save(gv, id, pins(duck))).status).toBe(200);
    expect((await read(gv, id)).data.data.pins).toHaveLength(2);
    expect((await gv.get(`/lib/items/${id}/part/${duck.hash}`)).status).toBe(200);
    expect((await gv.get(`/lib/items/${id}/part/${'0'.repeat(64)}`)).status).toBe(404);
  });

  it('dữ liệu sai, tệp chưa tải lên bị từ chối', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await image(gv);
    const lost = { hash: '1'.repeat(64), name: 'x', mime: 'image/png', size: 1 };
    expect((await save(gv, id, pins(lost))).status).toBe(422);
    const orphan = { ...pins(), quiz: [{ ...pins().quiz[0], pin: 'i' }] };
    expect((await save(gv, id, orphan)).status).toBe(422);
  });

  it('Vận hành sửa được mục của mình và tạo được âm cho ảnh, PDF; người khác không', async () => {
    const ops = await login(srv, A.users.ops);
    const { id } = await image(ops);
    expect((await save(ops, id, pins())).status).toBe(200);
    expect(
      (await ops.call('POST', `/lib/items/${id}/speech`, { text: 'Hi', voice: 'alloy' })).status,
    ).toBe(200);
    const sheet = await fileOf(ops, '%PDF-1.4', 'p.pdf', 'application/pdf');
    const pdf = await ops.post('/lib/items', { kind: 'pdf', title: 'P', file: sheet });
    expect(
      (await ops.call('POST', `/lib/items/${pdf.data.id}/speech`, { text: 'Hi', voice: 'alloy' }))
        .status,
    ).toBe(200);
    const gv = await login(srv, A.users.teacher);
    const other = await gv.call('POST', `/lib/items/${id}/speech`, { text: 'Hi', voice: 'alloy' });
    expect([403, 404, 409]).toContain(other.status);
  });

  it('gợi ý câu hỏi từ chữ của icon Thông tin; chưa có chữ thì báo', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await image(gv);
    const ask = (texts: string[]) =>
      gv.call('POST', `/lib/items/${id}/image-quiz`, {
        texts,
        count: 3,
        level: 'easy',
        type: 'one',
        avoid: [],
      });
    expect((await ask([])).status).toBe(400);
    const r = await ask(['A duck.']);
    expect(r.status).toBe(200);
    expect(r.data.questions[0]).toMatchObject({ q: 'Q?', answer: 1 });
  });

  it('đổi ảnh: gửi kèm icon thì giữ, không gửi thì bỏ; nhân bản mang theo', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await image(gv);
    await save(gv, id, pins());
    expect((await gv.post(`/lib/items/${id}/copy`, {})).status).toBe(200);
    const mine = (await gv.get('/lib/mine')).data as any[];
    const copy = mine.find(
      (x) => x.kind === 'image' && x.id !== id && x.title.includes(`Ảnh ${n}`),
    );
    expect((await read(gv, copy.id)).data.data.pins).toHaveLength(2);
    const next = await fileOf(gv, `PNG mới ${n}`, 'b.png', 'image/png');
    expect(
      (await gv.call('PATCH', `/lib/items/${id}`, { file: next, interactive: pins() })).status,
    ).toBe(200);
    expect((await read(gv, id)).data.data.pins).toHaveLength(2);
    const last = await fileOf(gv, `PNG cuối ${n}`, 'c.png', 'image/png');
    expect((await gv.call('PATCH', `/lib/items/${id}`, { file: last })).status).toBe(200);
    expect((await read(gv, id)).data.data.pins).toHaveLength(0);
  });

  it('nguồn bản đồ: ai đăng nhập cũng đọc, chỉ Admin đổi, chỉ nhận https', async () => {
    const gv = await login(srv, A.users.teacher);
    const admin = await login(srv, data.sysAdmin);
    expect((await gv.get('/map')).data).toEqual({ url: null });
    expect((await gv.call('PUT', '/sys/settings/map', { url: 'https://a.vn/s' })).status).toBe(403);
    expect((await admin.call('PUT', '/sys/settings/map', { url: 'http://a.vn/s' })).status).toBe(
      400,
    );
    expect((await admin.call('PUT', '/sys/settings/map', { url: 'https://a.vn/s' })).status).toBe(
      200,
    );
    expect((await gv.get('/map')).data).toEqual({ url: 'https://a.vn/s' });
    expect((await admin.call('PUT', '/sys/settings/map', { url: '' })).data).toEqual({ url: null });
  });
});
