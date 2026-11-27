// Audio tương tác (SPEC §11.7) ở máy chủ: quyền đọc / sửa theo vai và trạng thái mục, lưu, nhân bản, đổi tệp,
// đọc từng khúc, tạo script và gợi ý câu hỏi qua dịch vụ GIẢ (không gọi dịch vụ thật), khóa không lộ.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { createServer, type Server as Http } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

const PORT = 8826;
const FAKE_PORT = 8827;
const OPENAI_KEY = 'sk-test-openai-bimat';
const CLAUDE_KEY = 'sk-ant-test-bimat';
let srv: Server;
let fake: Http;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;
/** Yêu cầu dịch vụ giả đã nhận. */
const calls: { url: string; auth: string; body: string }[] = [];
let failNext = 0;

const QUESTIONS = {
  questions: [
    { question: 'Who is it?', options: ['Tom', 'Ann', 'Bob', 'Lan'], answer: 0, line: 0 },
    { question: 'Bad', options: ['a', 'a', 'b', 'c'], answer: 0, line: 0 },
    { question: 'Likes?', options: ['cats', 'dogs', 'fish', 'birds'], answer: 0, line: 1 },
  ],
};
const HEARD = {
  segments: [
    { start: 0, end: 2, text: ' Hello, I am Tom.' },
    { start: 2, end: 4, text: ' I like cats.' },
  ],
  words: ['Hello', 'I', 'am', 'Tom', 'I', 'like', 'cats'].map((word, i) => ({
    word,
    start: i * 0.5,
    end: i * 0.5 + 0.4,
  })),
};

beforeAll(async () => {
  fake = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      const url = req.url ?? '';
      calls.push({
        url,
        auth: String(req.headers.authorization ?? req.headers['x-api-key'] ?? ''),
        body: Buffer.concat(chunks).toString('utf8'),
      });
      const send = (status: number, body: unknown) => {
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(body));
      };
      if (failNext) {
        const s = failNext;
        failNext = 0;
        return send(s, { type: 'error', error: { type: 'x', message: 'lỗi giả' } });
      }
      if (url.startsWith('/v1/audio/transcriptions')) return send(200, HEARD);
      if (url.startsWith('/v1/chat/completions'))
        return send(200, { choices: [{ message: { content: JSON.stringify(QUESTIONS) } }] });
      if (url.startsWith('/v1/messages'))
        return send(200, {
          id: 'msg_1',
          type: 'message',
          role: 'assistant',
          model: 'claude-haiku-5-5',
          content: [{ type: 'text', text: JSON.stringify(QUESTIONS) }],
          stop_reason: 'end_turn',
          stop_sequence: null,
          usage: { input_tokens: 1, output_tokens: 1 },
        });
      send(404, {});
    });
  });
  await new Promise<void>((r) => fake.listen(FAKE_PORT, '127.0.0.1', r));
  const url = `http://127.0.0.1:${FAKE_PORT}`;
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-au-')), {
    OPENAI_API_KEY: OPENAI_KEY,
    OPENAI_BASE_URL: url,
    ANTHROPIC_API_KEY: CLAUDE_KEY,
    ANTHROPIC_BASE_URL: url,
  });
  data = await seed(srv);
  [A, B] = data.schools;
});
afterAll(async () => {
  await srv?.stop();
  await new Promise((r) => fake?.close(r));
});

const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const putBlob = (c: V1, bytes: Uint8Array) =>
  fetch(`${srv.base}/api/v1/lib/blobs/${sha(bytes)}`, {
    method: 'PUT',
    headers: { cookie: c.cookie, 'content-type': 'application/octet-stream' },
    body: bytes as BodyInit,
  });
const bytesOf = (s: string) => new TextEncoder().encode(s);
async function fileOf(c: V1, text: string, name: string, mime: string) {
  const b = bytesOf(text);
  expect((await putBlob(c, b)).status).toBe(200);
  return { hash: sha(b), size: b.length, name, mime };
}
let n = 0;
async function audio(c: V1) {
  const file = await fileOf(c, `ID3-âm-${++n}-0123456789`, 'bai.mp3', 'audio/mpeg');
  const r = await c.post('/lib/items', { kind: 'audio', title: `Nghe ${n}`, file });
  expect(r.status).toBe(200);
  return { id: r.data.id as string, file };
}
const read = (c: V1, id: string) => c.get(`/lib/items/${id}/interactive`);
const save = (c: V1, id: string, d: unknown) =>
  c.call('PUT', `/lib/items/${id}/interactive`, { data: d });
const QUIZ = [{ id: 'q_1', q: 'A?', options: ['1', '2', '3', '4'], answer: 1 }];
const SCRIPT = { lines: [{ t0: 0, t1: 1, html: 'Hello' }] };

describe('lưu và quyền', () => {
  it('mới tải lên chưa có gì và không gọi dịch vụ nào', async () => {
    const gv = await login(srv, A.users.teacher);
    const before = calls.length;
    const { id } = await audio(gv);
    const r = await read(gv, id);
    expect(r.status).toBe(200);
    expect(r.data).toMatchObject({ data: { v: 1 }, canEdit: true, imageUrl: null });
    expect(r.data.services).toEqual({ stt: true, openai: true, claude: true });
    expect(calls.length).toBe(before);
    expect(r.text).not.toContain(OPENAI_KEY);
    expect(r.text).not.toContain(CLAUDE_KEY);
  });

  it('chủ mục lưu ảnh, script, quiz; người khác không thấy mục đang khóa', async () => {
    const gv = await login(srv, A.users.teacher);
    const other = await login(srv, B.users.teacher);
    const { id } = await audio(gv);
    const img = await fileOf(gv, `ảnh-${id}`, 'a.png', 'image/png');
    expect((await save(gv, id, { v: 1, image: img, script: SCRIPT, quiz: QUIZ })).status).toBe(200);
    const r = (await read(gv, id)).data;
    expect(r.data).toMatchObject({ script: SCRIPT, quiz: QUIZ, image: { name: 'a.png' } });
    const pic = await fetch(`${srv.base}${r.imageUrl}`, { headers: { cookie: gv.cookie } });
    expect(await pic.text()).toBe(`ảnh-${id}`);
    expect((await read(other, id)).status).toBe(404);
    expect((await save(other, id, { v: 1 })).status).toBe(404);
    expect((await save(gv, id, { v: 1, quiz: [{ ...QUIZ[0], answer: 9 }] })).status).toBe(422);
    expect((await save(gv, id, { v: 1, image: { ...img, hash: 'f'.repeat(64) } })).status).toBe(
      422,
    );
  });

  it('đang chia sẻ: người khác đọc được, không ai sửa; khóa lại thì chủ mục sửa tiếp', async () => {
    const gv = await login(srv, A.users.teacher);
    const other = await login(srv, B.users.teacher);
    const { id } = await audio(gv);
    expect((await gv.post(`/lib/items/${id}/share`, { shared: true })).status).toBe(200);
    const mine = (await read(gv, id)).data;
    expect(mine.canEdit).toBe(false);
    expect(mine.editReason).toContain('khóa lại');
    expect((await save(gv, id, { v: 1, quiz: QUIZ })).status).toBe(409);
    const theirs = (await read(other, id)).data;
    expect(theirs).toMatchObject({ canEdit: false, editReason: null, services: null });
    expect((await save(other, id, { v: 1 })).status).toBe(403);
    expect((await other.post(`/lib/items/${id}/script`, { mode: 'auto' })).status).toBe(403);
    await gv.post(`/lib/items/${id}/share`, { shared: false });
    expect((await save(gv, id, { v: 1, quiz: QUIZ })).status).toBe(200);
  });

  it('chờ duyệt thì khóa; mục Hệ thống do Học vụ sửa, tác giả không', async () => {
    const gv = await login(srv, A.users.teacher);
    const hv = await login(srv, data.academic);
    const { id } = await audio(gv);
    expect((await gv.post(`/lib/items/${id}/submit`, { client: 'k' })).status).toBe(200);
    expect((await save(gv, id, { v: 1, quiz: QUIZ })).status).toBe(409);
    await gv.post(`/lib/items/${id}/withdraw`);
    const own = await audio(hv);
    expect((await hv.post(`/lib/items/${own.id}/system`)).status).toBe(200);
    expect((await save(hv, own.id, { v: 1, quiz: QUIZ })).status).toBe(200);
    expect((await save(gv, own.id, { v: 1 })).status).toBeGreaterThanOrEqual(403);
  });

  it('nhân bản mang theo phần tương tác; đổi tệp âm thì bỏ hết', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id, file } = await audio(gv);
    await save(gv, id, { v: 1, script: SCRIPT, quiz: QUIZ });
    expect((await gv.post(`/lib/items/${id}/copy`)).status).toBe(200);
    const copy = (await gv.get('/lib/mine')).data.find(
      (m: any) => m.title.includes('(bản sao)') && m.kind === 'audio',
    );
    expect((await read(gv, copy.id)).data.data.quiz).toEqual(QUIZ);
    // Gắn lại đúng tệp cũ thì giữ.
    expect((await gv.call('PATCH', `/lib/items/${id}`, { file })).status).toBe(200);
    expect((await read(gv, id)).data.data.quiz).toEqual(QUIZ);
    const next = await fileOf(gv, `tệp-khác-${id}`, 'moi.mp3', 'audio/mpeg');
    expect((await gv.call('PATCH', `/lib/items/${id}`, { file: next })).status).toBe(200);
    expect((await read(gv, id)).data.data).toEqual({ v: 1 });
  });

  it('màn sửa lưu một lần: tên, tệp, phần tương tác; dữ liệu sai thì không đổi gì', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await audio(gv);
    const next = await fileOf(gv, `tệp-mới-${id}`, 'moi.mp3', 'audio/mpeg');
    const patch = (body: unknown) => gv.call('PATCH', `/lib/items/${id}`, body);
    const bad = { v: 1, quiz: [{ ...QUIZ[0], answer: 9 }] };
    expect((await patch({ title: 'Mới', file: next, interactive: bad })).status).toBe(422);
    expect((await read(gv, id)).data.title).not.toBe('Mới');
    const interactive = { v: 1, script: SCRIPT, quiz: QUIZ };
    expect((await patch({ title: 'Mới', file: next, interactive })).status).toBe(200);
    const r = (await read(gv, id)).data;
    expect(r).toMatchObject({ title: 'Mới', audio: { name: 'moi.mp3' }, data: interactive });
    await gv.post(`/lib/items/${id}/share`, { shared: true });
    expect((await patch({ interactive })).status).toBe(409);
  });

  it('tệp âm đọc được từng khúc (tua giữa tệp)', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id, file } = await audio(gv);
    const get = (range?: string) =>
      fetch(`${srv.base}/api/v1/lib/items/${id}/file`, {
        headers: { cookie: gv.cookie, ...(range ? { range } : {}) },
      });
    const all = await get();
    expect(all.status).toBe(200);
    expect(all.headers.get('accept-ranges')).toBe('bytes');
    const bytes = Buffer.from(await all.arrayBuffer());
    const part = await get('bytes=2-5');
    expect(part.status).toBe(206);
    expect(part.headers.get('content-range')).toBe(`bytes 2-5/${file.size}`);
    expect(Buffer.from(await part.arrayBuffer())).toEqual(bytes.subarray(2, 6));
    const tail = await get('bytes=-3');
    expect(Buffer.from(await tail.arrayBuffer())).toEqual(bytes.subarray(file.size - 3));
    expect((await get(`bytes=${file.size}-`)).status).toBe(416);
  });
});

describe('gọi dịch vụ bằng khóa ở máy chủ', () => {
  const script = (c: V1, id: string, body: unknown) => c.post(`/lib/items/${id}/script`, body);
  const suggest = (c: V1, id: string, over: Record<string, unknown> = {}) =>
    c.post(`/lib/items/${id}/quiz-suggest`, {
      script: {
        lines: [
          { t0: 0, t1: 2, html: 'Hello, I am Tom.' },
          { t0: 2, t1: 4, html: 'I like cats.' },
        ],
      },
      count: 3,
      level: 'medium',
      provider: 'openai',
      avoid: [],
      ...over,
    });

  it('tạo script tự động và canh chữ dán; không tự lưu; khóa chỉ gửi tới dịch vụ', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await audio(gv);
    const auto = await script(gv, id, { mode: 'auto' });
    expect(auto.status).toBe(200);
    expect(auto.data.script.lines.map((l: any) => l.html)).toEqual([
      'Hello, I am Tom.',
      'I like cats.',
    ]);
    const last = calls.at(-1)!;
    expect(last.auth).toBe(`Bearer ${OPENAI_KEY}`);
    expect(last.body).toContain('whisper-1');
    const paste = await script(gv, id, { mode: 'paste', text: 'Hello I am Tom\nI like cats' });
    expect(paste.data.script.lines.map((l: any) => l.html)).toEqual([
      'Hello I am Tom',
      'I like cats',
    ]);
    expect((await script(gv, id, { mode: 'paste', text: 'hoàn toàn khác hẳn' })).status).toBe(422);
    expect((await read(gv, id)).data.data).toEqual({ v: 1 });
    for (const r of [auto, paste]) expect(r.text).not.toContain(OPENAI_KEY);
  });

  it('gợi ý câu hỏi bằng OpenAI và Claude Haiku 5.5; câu sai dạng bị loại; không tự lưu', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await audio(gv);
    for (const provider of ['openai', 'claude']) {
      const r = await suggest(gv, id, { provider });
      expect(r.status, r.text).toBe(200);
      expect(r.data.questions.map((x: any) => x.q)).toEqual(['Who is it?', 'Likes?']);
      expect(r.text).not.toContain(OPENAI_KEY);
      expect(r.text).not.toContain(CLAUDE_KEY);
      const sent = calls.at(-1)!;
      const body = JSON.parse(sent.body);
      if (provider === 'claude') {
        expect(sent.url).toContain('/v1/messages');
        expect(sent.auth).toContain(CLAUDE_KEY);
        expect(body.model).toBe('claude-haiku-5-5');
        expect(body.output_config.format.type).toBe('json_schema');
      } else {
        expect(sent.url).toContain('/v1/chat/completions');
        expect(body.model).toBe('gpt-6-luna');
        expect(body.response_format.type).toBe('json_schema');
      }
    }
    expect((await read(gv, id)).data.data).toEqual({ v: 1 });
    expect((await suggest(gv, id, { script: null })).status).toBe(400);
    expect((await suggest(gv, id, { provider: 'khac' })).status).toBe(400);
  });

  it('lỗi dịch vụ báo rõ, không kèm khóa', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await audio(gv);
    for (const [status, run] of [
      [500, () => script(gv, id, { mode: 'auto' })],
      [401, () => suggest(gv, id)],
      [401, () => suggest(gv, id, { provider: 'claude' })],
      [400, () => suggest(gv, id, { provider: 'claude' })],
    ] as const) {
      failNext = status;
      const r = await run();
      expect(r.status, r.text).toBe(502);
      expect(r.data.message).toMatch(/OpenAI|Claude/);
      expect(r.text).not.toContain(OPENAI_KEY);
      expect(r.text).not.toContain(CLAUDE_KEY);
    }
  });
});
