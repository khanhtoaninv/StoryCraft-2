// Map tour (SPEC §11.7) ở máy chủ: tạo không tệp (cả Vận hành), lưu và đọc theo quyền, dữ liệu sai bị từ chối, tệp
// của điểm vào kho của mục, nhân bản mang theo, tạo âm và gợi ý câu hỏi theo mục.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { createServer, type Server as Http } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, V1, type Seed, type SeedSchool } from './v1Kit';

const PORT = 8848;
const FAKE_PORT = 8849;
let srv: Server;
let fake: Http;
let data: Seed;
let A: SeedSchool;

beforeAll(async () => {
  fake = createServer((req, res) => {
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
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-tour-')), {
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

async function fileOf(c: V1, text: string) {
  const b = new TextEncoder().encode(text);
  const hash = createHash('sha256').update(b).digest('hex');
  const r = await fetch(`${srv.base}/api/v1/lib/blobs/${hash}`, {
    method: 'PUT',
    headers: { cookie: c.cookie, 'content-type': 'application/octet-stream' },
    body: b as BodyInit,
  });
  expect(r.status).toBe(200);
  return { hash, size: b.length, name: 'a.png', mime: 'image/png' };
}
async function tour(c: V1) {
  const r = await c.post('/lib/items', { kind: 'maptour', title: 'Map tour mới' });
  expect(r.status).toBe(200);
  return r.data.id as string;
}
const read = (c: V1, id: string) => c.get(`/lib/items/${id}/interactive`);
const save = (c: V1, id: string, d: unknown) =>
  c.call('PUT', `/lib/items/${id}/interactive`, { data: d });
const view = { lat: 21, lng: 105, zoom: 17, bearing: 0, pitch: 60 };
const body = (file?: object) => ({
  v: 1,
  qtype: 'one',
  stops: [
    {
      id: 'a',
      name: 'A',
      pin: { lat: 21, lng: 105 },
      view,
      info: { title: 'T', content: 'C', ...(file ? { media: { type: 'image', file } } : {}) },
    },
  ],
  quiz: [{ id: 'q1', stop: 'a', q: '?', options: ['a', 'b', 'c', 'd'], answer: 0 }],
});

describe('Map tour ở máy chủ', () => {
  it('tạo không cần tệp; lưu rồi đọc lại; tệp của điểm đọc qua đường của mục', async () => {
    const gv = await login(srv, A.users.teacher);
    const id = await tour(gv);
    expect((await read(gv, id)).data).toMatchObject({ canEdit: true, data: { v: 1, stops: [] } });
    const file = await fileOf(gv, 'anh diem');
    expect((await save(gv, id, body(file))).status).toBe(200);
    expect((await read(gv, id)).data.data.stops).toHaveLength(1);
    expect((await gv.get(`/lib/items/${id}/part/${file.hash}`)).status).toBe(200);
    const patch = await gv.call('PATCH', `/lib/items/${id}`, {
      title: 'Tour',
      interactive: body(),
    });
    expect(patch.status).toBe(200);
  });

  it('dữ liệu sai, tệp chưa tải lên bị từ chối', async () => {
    const gv = await login(srv, A.users.teacher);
    const id = await tour(gv);
    const lost = { hash: '1'.repeat(64), name: 'x', mime: 'image/png', size: 1 };
    expect((await save(gv, id, body(lost))).status).toBe(422);
    const orphan = { ...body(), quiz: [{ ...body().quiz[0], stop: 'x' }] };
    expect((await save(gv, id, orphan)).status).toBe(422);
  });

  it('Vận hành tạo, sửa, tạo âm; chưa đăng nhập không đọc được; người khác không tạo âm', async () => {
    const ops = await login(srv, A.users.ops);
    const id = await tour(ops);
    expect((await save(ops, id, body())).status).toBe(200);
    expect(
      (await ops.call('POST', `/lib/items/${id}/speech`, { text: 'Hi', voice: 'alloy' })).status,
    ).toBe(200);
    // Học sinh không có tài khoản Thư viện: người ngoài bị từ chối.
    expect([401, 403]).toContain((await read(new V1(srv.base), id)).status);
    const gv = await login(srv, A.users.teacher);
    const other = await gv.call('POST', `/lib/items/${id}/speech`, { text: 'Hi', voice: 'alloy' });
    expect([403, 404, 409]).toContain(other.status);
  });

  it('gợi ý câu hỏi từ chữ của điểm; chưa có chữ thì báo; nhân bản chép đủ', async () => {
    const gv = await login(srv, A.users.teacher);
    const id = await tour(gv);
    const ask = (text: string) =>
      gv.call('POST', `/lib/items/${id}/map-quiz`, {
        text,
        count: 3,
        level: 'easy',
        type: 'one',
        avoid: [],
      });
    expect((await ask('')).status).toBe(400);
    expect((await ask('A gate.')).data.questions[0]).toMatchObject({ q: 'Q?', answer: 1 });
    const file = await fileOf(gv, 'anh nhan ban');
    await save(gv, id, body(file));
    const copy = await gv.post(`/lib/items/${id}/copy`, {});
    expect(copy.status).toBe(200);
    const mine = (await gv.get('/lib/mine')).data as any[];
    const made = mine.find(
      (x) => x.kind === 'maptour' && x.id !== id && x.title.includes('bản sao'),
    );
    expect((await read(gv, made.id)).data.data.stops).toHaveLength(1);
    expect((await gv.get(`/lib/items/${made.id}/part/${file.hash}`)).status).toBe(200);
  });
});
