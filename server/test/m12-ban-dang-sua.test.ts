// Bản đang sửa của Audio ở máy chủ (SPEC §11.8): người khác chỉ thấy bản đang dùng; mục chưa đủ tự lưu được
// nhưng chưa áp dụng được; "Áp dụng" không lặp; "Bỏ"; không đè bản đã đổi; quyền sửa không cần khóa; chờ duyệt
// thì chặn; còn thay đổi thì chưa trình duyệt được; nhân bản chép bản đang dùng.
import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer, type Server } from './serverKit';
import { login, openLive, seed, type Seed, type SeedSchool, type V1 } from './v1Kit';

const PORT = 8862;
let srv: Server;
let data: Seed;
let A: SeedSchool;
let B: SeedSchool;

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m12-ban-dang-sua-')), {});
  data = await seed(srv);
  [A, B] = data.schools;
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
async function audio(c: V1) {
  const file = await fileOf(c, `âm ${++n}`, 'a.mp3', 'audio/mpeg');
  const r = await c.post('/lib/items', { kind: 'audio', title: `Bài ${n}`, file });
  expect(r.status).toBe(200);
  return { id: r.data.id as string, file };
}
const live = (c: V1, id: string) => c.get(`/lib/items/${id}/interactive`);
const draft = (c: V1, id: string) => c.get(`/lib/items/${id}/draft`);
const put = (c: V1, id: string, body: unknown) => c.call('PUT', `/lib/items/${id}/draft`, body);
const apply = (c: V1, id: string, editRev: number) =>
  c.post(`/lib/items/${id}/draft/apply`, { editRev });
const FULL = { id: 'q_1', q: 'Ai?', options: ['a', 'b', 'c', 'd'], answer: 1 };
const HALF = { id: 'q_2', q: '', options: ['', '', '', ''], answer: 0 };

describe('bản đang sửa của Audio', () => {
  it('tự lưu không đổi bản đang dùng; "Áp dụng" đổi, gọi lại không áp hai lần', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await audio(gv);
    const body = { editRev: 0, title: 'Tên mới', data: { v: 1, quiz: [FULL] } };
    expect((await put(gv, id, body)).data).toMatchObject({ editRev: 1, pending: true });
    expect((await live(gv, id)).data).toMatchObject({ data: { v: 1 }, pending: true });
    expect((await draft(gv, id)).data).toMatchObject({ title: 'Tên mới', pending: true });
    expect((await gv.get(`/lib/items/${id}`)).data).toMatchObject({ pending: true, editRev: 1 });
    expect((await apply(gv, id, 1)).data).toMatchObject({ applied: true, editRev: 2 });
    const now = (await live(gv, id)).data;
    expect(now.title).toBe('Tên mới');
    expect(now.data.quiz).toHaveLength(1);
    expect(now.pending).toBe(false);
    expect((await apply(gv, id, 1)).data).toMatchObject({ applied: false, editRev: 2 });
  });

  it('câu chưa đủ tự lưu được, áp dụng thì báo thiếu; "Bỏ" trở về bản đang dùng', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await audio(gv);
    const body = { editRev: 0, data: { v: 1, quiz: [FULL, HALF] } };
    expect((await put(gv, id, body)).status).toBe(200);
    const bad = await apply(gv, id, 1);
    expect(bad.status).toBe(422);
    expect(bad.data.message).toContain('Câu 2');
    expect((await draft(gv, id)).data.data.quiz).toHaveLength(2);
    expect((await gv.call('DELETE', `/lib/items/${id}/draft`, { editRev: 1 })).status).toBe(200);
    expect((await draft(gv, id)).data).toMatchObject({ data: { v: 1 }, pending: false });
  });

  it('trả về đúng như bản đang dùng thì không còn gì chờ', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id, file } = await audio(gv);
    await put(gv, id, { editRev: 0, title: 'Khác', file, data: { v: 1 } });
    const back = await put(gv, id, { editRev: 1, file, data: { v: 1 } });
    expect(back.data.pending).toBe(false);
  });

  it('số phiên bản cũ bị từ chối', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await audio(gv);
    await put(gv, id, { editRev: 0, title: 'Một' });
    const old = await put(gv, id, { editRev: 0, title: 'Hai' });
    expect(old.status).toBe(409);
    expect(old.data.error).toBe('stale');
    expect((await apply(gv, id, 0)).status).toBe(409);
    expect((await draft(gv, id)).data.title).toBe('Một');
  });

  it('đổi tệp trong bản đang sửa: người khác nghe tệp cũ, người sửa nghe tệp mới', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await audio(gv);
    const next = await fileOf(gv, `tệp mới ${id}`, 'moi.mp3', 'audio/mpeg');
    await put(gv, id, { editRev: 0, file: next, data: { v: 1 } });
    const mine = (await draft(gv, id)).data;
    expect(mine.audio.name).toBe('moi.mp3');
    expect((await live(gv, id)).data.audio.name).toBe('a.mp3');
    const got = await fetch(`${srv.base}${mine.audio.url}`, { headers: { cookie: gv.cookie } });
    expect(await got.text()).toBe(`tệp mới ${id}`);
    await apply(gv, id, 1);
    expect((await live(gv, id)).data.audio.name).toBe('moi.mp3');
  });

  it('đang chia sẻ vẫn sửa được, giữ trạng thái; người khác không thấy bản đang sửa', async () => {
    const gv = await login(srv, A.users.teacher);
    const other = await login(srv, B.users.teacher);
    const { id } = await audio(gv);
    expect((await gv.post(`/lib/items/${id}/share`, { shared: true })).status).toBe(200);
    expect((await put(gv, id, { editRev: 0, title: 'Sửa khi chia sẻ' })).status).toBe(200);
    expect((await draft(other, id)).status).toBe(403);
    expect((await put(other, id, { editRev: 1, title: 'x' })).status).toBe(403);
    const theirs = (await other.get(`/lib/items/${id}`)).data;
    expect(theirs.pending).toBeUndefined();
    expect(theirs.title).not.toBe('Sửa khi chia sẻ');
    await apply(gv, id, 1);
    const after = (await other.get(`/lib/items/${id}`)).data;
    expect(after).toMatchObject({ title: 'Sửa khi chia sẻ', visibility: 'public' });
  });

  it('còn thay đổi thì chưa trình duyệt được; nhân bản chép bản đang dùng; chờ duyệt thì chặn', async () => {
    const gv = await login(srv, A.users.teacher);
    const { id } = await audio(gv);
    await put(gv, id, { editRev: 0, title: 'Đang sửa' });
    const no = await gv.post(`/lib/items/${id}/submit`, { client: 'k' });
    expect(no.status).toBe(409);
    expect(no.data.error).toBe('draft');
    const copy = (await gv.post(`/lib/items/${id}/copy`)).data;
    expect((await draft(gv, copy.id)).data).toMatchObject({ pending: false });
    expect(copy.title).not.toContain('Đang sửa');
    await apply(gv, id, 1);
    expect((await gv.post(`/lib/items/${id}/submit`, { client: 'k' })).status).toBe(200);
    expect((await put(gv, id, { editRev: 2, title: 'x' })).status).toBe(409);
  });
});

describe('bài mới chưa áp dụng', () => {
  async function fresh(c: V1) {
    const file = await fileOf(c, `âm mới ${++n}`, 'm.mp3', 'audio/mpeg');
    const body = { kind: 'audio', title: `Mới ${n}`, file, fresh: true };
    const r = await c.post('/lib/items', body);
    expect(r.data).toMatchObject({ fresh: true, pending: true });
    return r.data.id as string;
  }

  it('chưa chia sẻ, trình duyệt, vào buổi, Kiểm duyệt; "Áp dụng" thì thành bài thường', async () => {
    const gv = await login(srv, A.users.teacher);
    const hv = await login(srv, data.academic);
    const id = await fresh(gv);
    await openLive(gv, A.id, A.classId);
    const room = `/schools/${A.id}/classes/${A.classId}`;
    const sessions = (await gv.get(`${room}/journey`)).data.sessions;
    const seid = sessions.find((s: { status: string }) => s.status === 'live').id as string;
    const toSession = () => gv.post(`${room}/sessions/${seid}/items`, { kind: 'item', ref: id });
    const queued = async () =>
      (await hv.get('/lib/queue')).data.fresh.some((x: { id: string }) => x.id === id);
    for (const r of [
      await gv.post(`/lib/items/${id}/share`, { shared: true }),
      await gv.post(`/lib/items/${id}/submit`, { client: 'k' }),
      await toSession(),
    ])
      expect(r.data.error).toBe('fresh');
    expect(await queued()).toBe(false);
    // Chưa sửa gì vẫn "Áp dụng" được.
    expect((await apply(gv, id, 0)).data).toMatchObject({ applied: true, editRev: 1 });
    const now = (await gv.get(`/lib/items/${id}`)).data;
    expect(now.fresh).toBeUndefined();
    expect(now.pending).toBeUndefined();
    expect((await toSession()).status).toBe(200);
    expect(await queued()).toBe(true);
  });

  it('tự lưu giữ là bài mới; "Bỏ" xóa hẳn', async () => {
    const gv = await login(srv, A.users.teacher);
    const id = await fresh(gv);
    expect((await put(gv, id, { editRev: 0, title: 'Đặt tên' })).data.pending).toBe(true);
    const gone = await gv.call('DELETE', `/lib/items/${id}/draft`, { editRev: 1 });
    expect(gone.data.removed).toBe(true);
    expect((await gv.get(`/lib/items/${id}`)).status).toBe(404);
    const trash = (await gv.get('/lib/trash')).data;
    expect(trash.some((x: { id: string }) => x.id === id)).toBe(false);
  });
});

describe('bản đang sửa của Video', () => {
  it('gỡ video: tự lưu được, chưa áp dụng được; tải lại tệp thì áp dụng; nhận quiz 2 đáp án', async () => {
    const gv = await login(srv, A.users.teacher);
    const file = await fileOf(gv, `video ${++n}`, 'a.webm', 'video/webm');
    const r = await gv.post('/lib/items', { kind: 'video', title: `Xem ${n}`, file });
    expect(r.status).toBe(200);
    const id = r.data.id as string;
    const none = { v: 1, quizMode: 'cue', qtype: 'one' };
    expect((await put(gv, id, { editRev: 0, file: null, data: none })).data.pending).toBe(true);
    const seen = (await draft(gv, id)).data;
    expect(seen).toMatchObject({ video: null, file: null });
    expect((await apply(gv, id, 1)).status).toBe(422);
    expect((await live(gv, id)).data.video.name).toBe('a.webm');
    const next = await fileOf(gv, `video mới ${id}`, 'b.webm', 'video/webm');
    const quiz = [{ id: 'q_1', q: 'Ai?', options: ['a', 'b'], answer: 1 }];
    expect((await put(gv, id, { editRev: 1, file: next, data: { ...none, quiz } })).status).toBe(
      200,
    );
    expect((await apply(gv, id, 2)).status).toBe(200);
    const now = (await live(gv, id)).data;
    expect(now.video.name).toBe('b.webm');
    expect(now.data.quiz).toHaveLength(1);
  });
});
