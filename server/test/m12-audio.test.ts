// Audio tương tác (SPEC §11.7) ở máy chủ: quyền đọc / sửa theo vai và trạng thái mục, lưu, nhân bản, đổi tệp,
// đọc từng khúc, tạo script và gợi ý câu hỏi qua dịch vụ GIẢ (không gọi dịch vụ thật), khóa không lộ.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createServer, type Server as Http } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

const PORT = 8826;
const FAKE_PORT = 8827;
const OPENAI_KEY = 'sk-test-openai-bimat';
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
        auth: String(req.headers.authorization ?? ''),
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
      if (url.startsWith('/v1/audio/speech')) return send(200, 'ID3-giả');
      if (url === '/v1/models') return send(200, { data: [] });
      send(404, {});
    });
  });
  await new Promise<void>((r) => fake.listen(FAKE_PORT, '127.0.0.1', r));
  const url = `http://127.0.0.1:${FAKE_PORT}`;
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-au-')), {
    SETTINGS_KEY: 'bi-mat-may-chu-kiem-0123456789',
    OPENAI_BASE_URL: url,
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
    expect(r.data.services).toEqual({ ready: true });
    expect(calls.length).toBe(before);
    expect(r.text).not.toContain(OPENAI_KEY);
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

  it('đang chia sẻ: người khác đọc được; ghi thẳng bản đang dùng phải khóa lại', async () => {
    const gv = await login(srv, A.users.teacher);
    const other = await login(srv, B.users.teacher);
    const { id } = await audio(gv);
    expect((await gv.post(`/lib/items/${id}/share`, { shared: true })).status).toBe(200);
    const mine = (await read(gv, id)).data;
    // Chủ mục sửa qua bản đang sửa (§11.8), không cần khóa.
    expect(mine).toMatchObject({ canEdit: true, editReason: null, pending: false });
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

describe('khóa dịch vụ do Admin nhập', () => {
  const api = (c: V1, method: string, body?: unknown) => c.call(method, '/sys/settings/api', body);

  it('chỉ Admin đọc, lưu, thử, gỡ; không trả lại khóa; ghi nhật ký không kèm khóa', async () => {
    const admin = await login(srv, data.sysAdmin);
    for (const email of [A.users.teacher, A.users.ops, data.academic]) {
      const c = await login(srv, email);
      expect((await api(c, 'GET')).status).toBe(403);
      expect((await api(c, 'PUT', { key: OPENAI_KEY })).status).toBe(403);
      expect((await api(c, 'DELETE')).status).toBe(403);
      expect((await c.post('/sys/settings/api/test')).status).toBe(403);
    }
    expect((await api(admin, 'PUT', { key: 'có dấu cách' })).status).toBe(400);
    const got = await api(admin, 'GET');
    expect(got.data).toMatchObject({ ready: true, saved: true, last4: OPENAI_KEY.slice(-4) });
    expect(got.text).not.toContain(OPENAI_KEY);
    expect((await admin.post('/sys/settings/api/test')).status).toBe(200);
    expect(calls.at(-1)).toMatchObject({ url: '/v1/models', auth: `Bearer ${OPENAI_KEY}` });
    const log = await admin.get('/sys/log');
    expect(log.text).toContain('settings.openai.save');
    expect(log.text).not.toContain(OPENAI_KEY);
    // Trong D1 chỉ có bản mã hóa.
    const gv = await login(srv, A.users.teacher);
    expect((await read(gv, (await audio(gv)).id)).text).not.toContain(OPENAI_KEY);
  });

  it('chưa có khóa thì báo rõ, không gọi dịch vụ; gỡ khóa rồi nhập lại', async () => {
    const admin = await login(srv, data.sysAdmin);
    const gv = await login(srv, A.users.teacher);
    const { id } = await audio(gv);
    expect((await api(admin, 'DELETE')).data).toMatchObject({ saved: false, last4: null });
    const before = calls.length;
    expect((await read(gv, id)).data.services).toEqual({ ready: false });
    for (const r of [
      await gv.post(`/lib/items/${id}/script`, { mode: 'auto' }),
      await gv.post('/ai/speech', { text: 'Hi', voice: 'alloy' }),
    ]) {
      expect(r.status).toBe(503);
      expect(r.data.message).toContain('Admin chưa nhập khóa');
    }
    expect(calls.length).toBe(before);
    expect((await api(admin, 'PUT', { key: OPENAI_KEY })).status).toBe(200);
  });

  it('trình soạn: tạo script và tạo âm qua máy chủ; giới hạn chữ; không phải người soạn thì bị chặn', async () => {
    const gv = await login(srv, A.users.teacher);
    const send = (c: V1) =>
      fetch(`${srv.base}/api/v1/ai/transcribe?name=tom.mp3`, {
        method: 'POST',
        headers: { cookie: c.cookie, 'content-type': 'audio/mpeg' },
        body: bytesOf('ID3-tom') as BodyInit,
      });
    const r = await send(gv);
    expect(r.status).toBe(200);
    const text = await r.text();
    expect(JSON.parse(text).script.lines).toHaveLength(2);
    expect(text).not.toContain(OPENAI_KEY);
    expect(calls.at(-1)!.body).toContain('whisper-1');
    const speech = await gv.post('/ai/speech', { text: 'Hello', voice: 'nova' });
    expect(speech.status).toBe(200);
    expect(JSON.parse(calls.at(-1)!.body)).toMatchObject({ model: 'tts-1', input: 'Hello' });
    expect((await gv.post('/ai/speech', { text: 'a'.repeat(4097), voice: 'nova' })).status).toBe(
      413,
    );
    expect((await gv.post('/ai/speech', { text: 'Hi', voice: 'x' })).status).toBe(400);
    const ops = await login(srv, A.users.ops);
    expect((await send(ops)).status).toBe(403);
  });
});

describe('theme chung của hệ thống', () => {
  it('mọi tài khoản đọc, chỉ Admin ghi; theme sai bị từ chối; ghi nhật ký', async () => {
    const admin = await login(srv, data.sysAdmin);
    const gv = await login(srv, A.users.teacher);
    expect((await gv.get('/theme')).data).toEqual({ theme: null });
    const theme = JSON.parse(readFileSync('docs/theme-mac-dinh.json', 'utf8'));
    const put = (c: V1, t: unknown) => c.call('PUT', '/sys/settings/theme', { theme: t });
    expect((await put(gv, theme)).status).toBe(403);
    expect((await put(admin, { tokens: { color: { ink: 'x' } } })).status).toBe(422);
    expect((await put(admin, { ...theme, name: 'Tết', palette: 'Đỏ' })).status).toBe(200);
    expect((await gv.get('/theme')).data.theme).toMatchObject({ name: 'Tết', palette: 'Đỏ' });
    expect((await admin.get('/sys/log')).text).toContain('settings.theme.save');
  });
});

describe('gọi dịch vụ cho Audio', () => {
  const script = (c: V1, id: string, body: unknown) => c.post(`/lib/items/${id}/script`, body);
  const suggest = (c: V1, id: string, over: Record<string, unknown> = {}) =>
    c.post(`/lib/items/${id}/quiz-suggest`, {
      script: {
        lines: [
          { t0: 0, t1: 2, html: 'Hello, I am [Tom].' },
          { t0: 2, t1: 4, html: 'I like cats.' },
        ],
      },
      count: 3,
      level: 'medium',
      avoid: [],
      ...over,
    });

  it('tạo script tự động và canh chữ dán; không tự lưu; tệp vừa chọn chưa lưu cũng chạy', async () => {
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
    const paste = await script(gv, id, { mode: 'paste', text: 'Hello I am [Tom]\nI like cats' });
    expect(paste.data.script.lines.map((l: any) => l.html)).toEqual([
      'Hello I am [Tom]',
      'I like cats',
    ]);
    expect((await script(gv, id, { mode: 'paste', text: 'hoàn toàn khác hẳn' })).status).toBe(422);
    const next = await fileOf(gv, `tệp-chưa-lưu-${id}`, 'chua-luu.mp3', 'audio/mpeg');
    expect((await script(gv, id, { mode: 'auto', file: next })).status).toBe(200);
    expect(calls.at(-1)!.body).toContain(`tệp-chưa-lưu-${id}`);
    expect((await read(gv, id)).data.data).toEqual({ v: 1 });
    for (const r of [auto, paste]) expect(r.text).not.toContain(OPENAI_KEY);
  });

  it('gợi ý câu hỏi; không gửi dấu ngoặc; câu sai dạng bị loại; không tự lưu', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await audio(gv);
    const r = await suggest(gv, id);
    expect(r.status, r.text).toBe(200);
    expect(r.data.questions.map((x: any) => x.q)).toEqual(['Who is it?', 'Likes?']);
    expect(r.text).not.toContain(OPENAI_KEY);
    const sent = calls.at(-1)!;
    const body = JSON.parse(sent.body);
    expect(sent.url).toContain('/v1/chat/completions');
    expect(body.model).toBe('gpt-6-luna');
    expect(body.response_format.type).toBe('json_schema');
    expect(body.messages[1].content).toContain('I am Tom.');
    expect(body.messages[1].content).not.toContain('[Tom]');
    expect((await read(gv, id)).data.data).toEqual({ v: 1 });
    expect((await suggest(gv, id, { script: null })).status).toBe(400);
  });

  it('lỗi dịch vụ báo rõ, không kèm khóa', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await audio(gv);
    for (const [status, run] of [
      [500, () => script(gv, id, { mode: 'auto' })],
      [401, () => suggest(gv, id)],
      [400, () => suggest(gv, id)],
    ] as const) {
      failNext = status;
      const r = await run();
      expect(r.status, r.text).toBe(502);
      expect(r.data.message).toContain('OpenAI');
      expect(r.text).not.toContain(OPENAI_KEY);
    }
  });
});

describe('Video (SPEC §11.7)', () => {
  const video = async (c: V1) => {
    const file = await fileOf(c, `WEBM-hình-${++n}-0123456789`, 'bai.webm', 'video/webm');
    const r = await c.post('/lib/items', { kind: 'video', title: `Xem ${n}`, file });
    expect(r.status).toBe(200);
    return { id: r.data.id as string, file };
  };
  const chunk = (c: V1, id: string) =>
    fetch(`${srv.base}/api/v1/lib/items/${id}/transcribe`, {
      method: 'POST',
      headers: { cookie: c.cookie, 'content-type': 'audio/wav' },
      body: bytesOf('RIFF-tiếng') as BodyInit,
    });
  const DATA = {
    v: 1,
    quizMode: 'cue',
    qtype: 'one',
    script: { lines: [{ t0: 0, t1: 1, html: 'Hello there', cc: [1] }] },
    cues: [{ id: 'c_1', t: 1 }],
    quiz: [{ ...QUIZ[0], cue: 'c_1' }],
  };

  it('lưu ảnh bìa, script, mốc; đổi tệp thì bỏ hết', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await video(gv);
    const first = await read(gv, id);
    expect(first.data).toMatchObject({ data: { v: 1, quizMode: 'cue' }, imageUrl: null });
    expect(first.data.video.name).toBe('bai.webm');
    const cover = await fileOf(gv, `bìa-${id}`, 'bia.png', 'image/png');
    expect((await save(gv, id, { ...DATA, cover })).status).toBe(200);
    const r = (await read(gv, id)).data;
    expect(r.data).toMatchObject(DATA);
    const pic = await fetch(`${srv.base}${r.imageUrl}`, { headers: { cookie: gv.cookie } });
    expect(await pic.text()).toBe(`bìa-${id}`);
    const next = await fileOf(gv, `video-khác-${id}`, 'moi.webm', 'video/webm');
    expect((await gv.call('PATCH', `/lib/items/${id}`, { file: next })).status).toBe(200);
    expect((await read(gv, id)).data.data).toEqual({ v: 1, quizMode: 'cue', qtype: 'one' });
  });

  it('chép lời một đoạn tiếng: quyền như sửa mục, không lưu gì', async () => {
    const gv = await login(srv, A.users.teacher);
    const ops = await login(srv, A.users.ops);
    const other = await login(srv, B.users.teacher);
    const { id } = await video(gv);
    const ok = await chunk(gv, id);
    expect(ok.status).toBe(200);
    expect(((await ok.json()) as any).script.lines).toHaveLength(2);
    expect((await read(gv, id)).data.data.script).toBeUndefined();
    expect((await chunk(other, id)).status).toBeGreaterThanOrEqual(403);
    // Vận hành không có quyền soạn bài nhưng tạo, sửa được Video của mình.
    const own = await video(ops);
    expect((await chunk(ops, own.id)).status).toBe(200);
  });
});
