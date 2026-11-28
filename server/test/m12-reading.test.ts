// Reading tương tác (SPEC §11.7) ở máy chủ: tạo mục trống, lưu, quyền, tệp của bài, Nguồn bắt buộc khi chia sẻ, các
// đường AI qua dịch vụ GIẢ (không gọi dịch vụ thật), khóa không lộ.

import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { createServer, type Server as Http } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

const PORT = 8836;
const FAKE_PORT = 8837;
const OPENAI_KEY = 'sk-test-openai-bimat';
let srv: Server;
let fake: Http;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;
const calls: { url: string; body: string }[] = [];

/** Câu trả lời của mô hình viết chữ theo tên dạng JSON được yêu cầu. */
const ANSWERS: Record<string, unknown> = {
  level: { level: 'B2' },
  compose: {
    blocks: [
      { type: 'title', text: 'A garden' },
      { type: 'paragraph', text: 'We grow beans.' },
    ],
    missing: [],
  },
  review: {
    issues: [],
    from: [{ sentence: 1, sources: [1] }],
    missing: [],
    conflicts: [],
    offTopic: [],
  },
  page: { text: 'Beans grow fast.' },
  punctuate: { text: 'We grow beans.' },
  vocabulary: { items: [{ index: 0, ipa: '/biːn/', explain: 'A small seed you can eat.' }] },
  quiz: {
    questions: [{ question: 'About?', options: ['a', 'b', 'c', 'd'], answer: 0, evidence: [0] }],
  },
  grade: {
    criteria: ['c1', 'c2', 'c3'].map((id) => ({ id, score: 9, why: 'ok', quote: '', fix: '' })),
    flags: [],
    elements: [],
    targets: [],
    questions: [],
  },
};

beforeAll(async () => {
  fake = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      const url = req.url ?? '';
      const body = Buffer.concat(chunks).toString('utf8');
      calls.push({ url, body });
      // Trang web và tệp âm giả cho đường tải link.
      if (url === '/bai') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        return res.end('<html><body><p>Bean news</p></body></html>');
      }
      if (url === '/vong') {
        res.writeHead(302, { location: 'http://127.0.0.1:1/bi-mat' });
        return res.end();
      }
      if (url === '/am.mp3') {
        res.writeHead(200, { 'content-type': 'audio/mpeg' });
        return res.end('ID3-giả');
      }
      if (url.startsWith('/dns')) {
        res.writeHead(200, { 'content-type': 'application/dns-json' });
        return res.end(JSON.stringify({ Answer: [{ type: 1, data: '127.0.0.1' }] }));
      }
      const send = (status: number, out: unknown) => {
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(out));
      };
      if (url.startsWith('/v1/chat/completions')) {
        const name = JSON.parse(body).response_format.json_schema.name as string;
        return send(200, { choices: [{ message: { content: JSON.stringify(ANSWERS[name]) } }] });
      }
      if (url.startsWith('/v1/audio/speech')) return send(200, 'ID3-giả');
      if (url.startsWith('/v1/audio/transcriptions'))
        return send(200, {
          segments: [{ start: 0, end: 1, text: ' We grow beans.' }],
          words: [{ word: 'We', start: 0, end: 0.3 }],
        });
      if (url.startsWith('/v1/images/generations'))
        return send(200, { data: [{ b64_json: Buffer.from('ảnh-giả').toString('base64') }] });
      if (url === '/v1/models') return send(200, { data: [] });
      send(404, {});
    });
  });
  await new Promise<void>((r) => fake.listen(FAKE_PORT, '127.0.0.1', r));
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-rd-')), {
    SETTINGS_KEY: 'bi-mat-may-chu-kiem-0123456789',
    OPENAI_BASE_URL: `http://127.0.0.1:${FAKE_PORT}`,
    FETCH_ALLOW: `127.0.0.1:${FAKE_PORT}`,
    DNS_URL: `http://127.0.0.1:${FAKE_PORT}/dns`,
  });
  data = await seed(srv);
  [A, B] = data.schools;
  const admin = await login(srv, data.sysAdmin);
  const put = await admin.call('PUT', '/sys/settings/api', { key: OPENAI_KEY });
  if (put.status !== 200) throw new Error(`Không lưu được khóa thử: ${put.text}`);
});
afterAll(async () => {
  await srv?.stop();
  await new Promise((r) => fake?.close(r));
});

const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
async function fileOf(c: V1, text: string, name: string, mime: string) {
  const b = new TextEncoder().encode(text);
  const put = await fetch(`${srv.base}/api/v1/lib/blobs/${sha(b)}`, {
    method: 'PUT',
    headers: { cookie: c.cookie, 'content-type': 'application/octet-stream' },
    body: b as BodyInit,
  });
  expect(put.status).toBe(200);
  return { hash: sha(b), size: b.length, name, mime };
}
async function reading(c: V1) {
  const r = await c.post('/lib/items', { kind: 'reading', title: 'Reading mới' });
  expect(r.status).toBe(200);
  return r.data.id as string;
}
const save = (c: V1, id: string, d: unknown) =>
  c.call('PUT', `/lib/items/${id}/interactive`, { data: d });
const base = (extra: object = {}) => ({
  v: 2,
  materials: [{ id: 'm1', type: 'paste', name: 'Dán chữ', text: 'We grow beans.' }],
  images: [],
  source: '',
  blocks: [{ runs: [{ t: 'We grow [[beans]].' }] }],
  vocab: [],
  ...extra,
});

describe('Reading ở máy chủ', () => {
  it('tạo mục trống, lưu, đọc lại; người khác không thấy; tệp chỉ phát khi bài dùng', async () => {
    const gv = await login(srv, A.users.teacher);
    const other = await login(srv, B.users.teacher);
    const id = await reading(gv);
    const first = await gv.get(`/lib/items/${id}/interactive`);
    expect(first.data).toMatchObject({ data: { v: 3, materials: [], blocks: [] }, canEdit: true });
    expect(first.text).not.toContain(OPENAI_KEY);
    const file = await fileOf(gv, `ID3-${id}`, 'r.mp3', 'audio/mpeg');
    const part = () =>
      fetch(`${srv.base}/api/v1/lib/items/${id}/part/${file.hash}`, {
        headers: { cookie: gv.cookie },
      });
    expect((await part()).status).toBe(404);
    expect((await save(gv, id, base({ audio: { file, spoken: 'we grow beans' } }))).status).toBe(
      200,
    );
    expect(await (await part()).text()).toBe(`ID3-${id}`);
    expect((await other.get(`/lib/items/${id}/interactive`)).status).toBe(404);
    const long = [{ id: 'm1', type: 'paste', name: 'x', text: 'a'.repeat(60_001) }];
    expect((await save(gv, id, base({ materials: long }))).status).toBe(422);
    // Dữ liệu bản 2: ảnh giữ bề rộng; khung (tỷ lệ, tâm) lưu và đọc lại được.
    const photo = await fileOf(gv, `PNG-${id}`, 'a.png', 'image/png');
    const pic = { id: 'p1', file: photo, w: 400, h: 300, size: 's', after: 1 };
    expect((await save(gv, id, base({ images: [pic] }))).status).toBe(200);
    const read = async () => (await gv.get(`/lib/items/${id}/interactive`)).data.data;
    expect((await read()).images[0]).toMatchObject({ width: 40, after: 1 });
    const framed = { ...pic, width: 90, ratio: 1, crop: { x: 20, y: 50, zoom: 1.5 } };
    expect((await save(gv, id, { ...base({ images: [framed] }), v: 3 })).status).toBe(200);
    expect((await read()).images[0]).toMatchObject({
      width: 90,
      ratio: 1,
      crop: { x: 20, y: 50, zoom: 1.5 },
    });
    expect((await read()).images[0]).not.toHaveProperty('size');
    // Dữ liệu bản 1 vẫn lưu được, thành bản đang dùng.
    const old = { v: 1, original: 'Old text.', source: '', blocks: [], vocab: [] };
    expect((await save(gv, id, old)).status).toBe(200);
    expect((await gv.get(`/lib/items/${id}/interactive`)).data.data).toMatchObject({
      v: 3,
      materials: [{ text: 'Old text.' }],
    });
  });

  it('Nguồn bắt buộc khi chia sẻ và trình duyệt', async () => {
    const gv = await login(srv, A.users.teacher);
    const id = await reading(gv);
    await save(gv, id, base());
    const share = await gv.post(`/lib/items/${id}/share`, { shared: true });
    expect(share.status).toBe(409);
    expect(share.data).toMatchObject({ error: 'source', item: id });
    expect((await gv.post(`/lib/items/${id}/submit`, {})).data.error).toBe('source');
    await save(gv, id, base({ source: 'BBC, 2026' }));
    expect((await gv.post(`/lib/items/${id}/share`, { shared: true })).status).toBe(200);
  });

  it('tải link: lấy được trang, chặn địa chỉ nội bộ kể cả sau chuyển hướng', async () => {
    const gv = await login(srv, A.users.teacher);
    const id = await reading(gv);
    const ask = (what: string, url: string) => gv.post(`/lib/items/${id}/reading/${what}`, { url });
    const site = `http://127.0.0.1:${FAKE_PORT}`;
    expect((await ask('fetch', `${site}/bai`)).data.html).toContain('Bean news');
    expect((await ask('media', `${site}/am.mp3`)).data.text).toBe('We grow beans.');
    expect((await ask('media', `${site}/bai`)).status).toBe(422);
    for (const bad of [
      `${site}/vong`,
      'http://127.0.0.1:1/',
      'http://localhost/',
      'http://169.254.169.254/latest',
      // Tên miền trỏ vào mạng nội bộ.
      'http://ten-mien.example.com/',
      'file:///etc/passwd',
    ])
      expect((await ask('fetch', bad)).status, bad).toBe(422);
    const pdf = (body: string) =>
      fetch(`${srv.base}/api/v1/lib/items/${id}/reading/pdf`, {
        method: 'POST',
        headers: { cookie: gv.cookie, 'content-type': 'application/pdf' },
        body,
      });
    expect(await (await pdf('%PDF-1.7 x')).json()).toEqual({ text: 'Beans grow fast.' });
    expect((await pdf('không phải pdf')).status).toBe(400);
  });

  it('tiêu chí soạn bài: chỉ Admin sửa; giáo viên xem thể loại, độ dài', async () => {
    const gv = await login(srv, A.users.teacher);
    const admin = await login(srv, data.sysAdmin);
    expect((await gv.get('/sys/settings/reading')).status).toBe(403);
    const first = (await admin.get('/sys/settings/reading')).data;
    expect(first).toMatchObject({ isDefault: true, versions: [] });
    const criteria = {
      ...first.criteria,
      genres: first.criteria.genres.map((g: { id: string }) => ({ ...g, hidden: g.id !== 'info' })),
    };
    const put = (v: unknown) => admin.call('PUT', '/sys/settings/reading', { criteria: v });
    expect((await put({ ...criteria, rules: '' })).status).toBe(422);
    expect((await put(criteria)).data.isDefault).toBe(false);
    expect((await gv.get('/lib/reading/criteria')).data.genres).toEqual([
      {
        id: 'info',
        name: 'Thông tin, giải thích',
        // Bản lưu không khai mục này thì lấy mặc định; hộp "Chấm bài" cần để hiện cho giáo viên.
        elements: ['đối tượng được giới thiệu', 'ít nhất 2 khía cạnh'],
      },
    ]);
    const id = await reading(gv);
    const compose = await gv.post(`/lib/items/${id}/reading/compose`, {
      sources: [{ name: 'S', text: 'x' }],
      level: 'A2',
      genre: 'cause',
    });
    expect(compose.data.error).toBe('genre');
    const tried = await admin.post('/sys/settings/reading/try', {
      text: 'We grow beans.',
      level: 'A2',
      genre: 'info',
      criteria: null,
    });
    expect(tried.data.text).toContain('We grow beans.');
    expect((await put(null)).data).toMatchObject({ isDefault: true });
    expect((await admin.get('/sys/settings/reading')).data.versions).toHaveLength(2);
  });

  it('chấm bài: máy chủ lưu kết quả, trình duyệt không ghi được; bản chưa đổi không chấm lại', async () => {
    const gv = await login(srv, A.users.teacher);
    const id = await reading(gv);
    await save(gv, id, base());
    const ask = { level: 'A2', genre: 'info', targets: [] };
    const run = () => gv.post(`/lib/items/${id}/reading/grade`, ask);
    const read = async () => (await gv.get(`/lib/items/${id}/reading/grade`)).data;
    expect((await read()).current).toBeNull();
    expect((await run()).data.grade.score).toBeGreaterThan(1);
    expect((await run()).data.error).toBe('same');
    // Dữ liệu gửi lên kèm điểm bị bỏ.
    await save(gv, id, base({ grade: { score: 10 }, blocks: [{ runs: [{ t: 'New text.' }] }] }));
    expect((await read()).current).toMatchObject({ oldText: true });
    // Chấm bản đang soạn: chờ tới khi lưu đúng bản đó.
    const blocks = [{ runs: [{ t: 'Draft text.' }] }];
    await gv.post(`/lib/items/${id}/reading/grade`, { ...ask, blocks });
    expect((await read()).pending).toHaveLength(1);
    await save(gv, id, base({ blocks }));
    expect((await read()).current).toMatchObject({ oldText: false });
    // Nhân bản giữ kết quả; người trường khác không xem được.
    const other = await login(srv, B.users.teacher);
    expect((await other.get(`/lib/items/${id}/reading/grade`)).status).toBe(404);
    // Viết lại cần tư liệu và kết quả chấm của bản đang có.
    const rewrite = await gv.post(`/lib/items/${id}/reading/rewrite`, {
      ...ask,
      sources: [{ name: 'S', text: 'x' }],
      blocks: [{ runs: [{ t: 'Not graded.' }] }],
    });
    expect(rewrite.data.error).toBe('nograde');
  });

  it('các đường AI trả kết quả xem trước, không tự lưu', async () => {
    const gv = await login(srv, A.users.teacher);
    const id = await reading(gv);
    const ask = (what: string, body: unknown) => gv.post(`/lib/items/${id}/reading/${what}`, body);
    expect((await ask('level', { text: 'We grow beans.' })).data).toEqual({ level: 'B2' });
    const sources = [{ name: 'S', text: 'We grow beans.' }];
    expect(
      (await ask('compose', { sources, level: 'A2', genre: 'info', focus: '' })).data.text,
    ).toBe('# A garden\n\nWe grow beans.');
    expect(
      (await ask('check', { sources, sentences: ['A garden', 'We grow beans.'], genre: 'info' }))
        .data.review.from,
    ).toEqual([[], [1]]);
    expect((await ask('punctuate', { text: 'we grow beans' })).data.text).toBe('We grow beans.');
    expect((await ask('punctuate', { text: 'we grow peas' })).data.error).toBe('changed');
    expect(
      (await ask('vocab', { words: [{ word: 'beans', sentence: 'We grow [[beans]].' }] })).data
        .items[0].ipa,
    ).toBe('/biːn/');
    const quiz = await ask('quiz', {
      sentences: ['We grow [[beans]].'],
      count: 3,
      level: 'easy',
      type: 'one',
      avoid: [],
    });
    expect(quiz.data.questions[0].evidence).toEqual(['we grow beans']);
    expect(calls.at(-1)!.body).not.toContain('[[');
    expect((await ask('speech', { text: 'Hi', voice: 'alloy' })).status).toBe(200);
    expect((await ask('image', { word: 'bean', explain: '' })).status).toBe(200);
    const file = await fileOf(gv, `ID3-times-${id}`, 'r.mp3', 'audio/mpeg');
    expect((await ask('times', file)).data.words).toHaveLength(1);
    expect((await gv.get(`/lib/items/${id}/interactive`)).data.data.blocks).toEqual([]);
    const other = await login(srv, B.users.teacher);
    expect((await other.post(`/lib/items/${id}/reading/level`, { text: 'x' })).status).toBe(404);
  });
});
