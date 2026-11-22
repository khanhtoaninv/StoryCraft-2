// Mốc 11 đợt 5, 6: đồng bộ bài với máy chủ (máy chủ giả trong bộ nhớ). Mất mạng thì giữ gói trên máy
// (qua cả lần tải lại trang), có mạng thì gửi đủ, đúng thứ tự; lệch không có người khác sửa thì áp lại
// gói chưa gửi; người khác đã sửa thì lưu thành bài mới "(bản của …)", bài gốc không bị đè (K2).
import { enablePatches, produceWithPatches, type Patch } from 'immer';
import { describe, expect, it } from 'vitest';
import sample from '../../docs/vi-du/course-mau.json';
import type { ApiResult } from './apiClient';
import { ServerCourses, type CallApi, type ServerEvents } from './serverCourses';
import { MemoryOutbox } from './storage';
import { replayPacks, type CoursePack } from './sync';
import type { Course } from './types';

enablePatches();
const base = sample as unknown as Course;

/** Máy chủ giả: một bài, khóa, gói theo seq (luật như `server/src/v1/courses.ts`). */
class FakeServer {
  online = true;
  courses = new Map<string, { course: Course; seq: number; clients: string[] }>();
  holder: { client: string; name: string } | null = null;
  packs: { seq: number; client: string; label: string }[] = [];
  puts: Course[] = [];
  constructor() {
    this.courses.set(base.id, { course: base, seq: 0, clients: [] });
  }
  call: CallApi = async <T>(method: string, path: string, body?: unknown) => {
    const res = <R>(data: R) => ({ ok: true, data }) as unknown as ApiResult<T>;
    const err = (status: number, error: string, extra: Record<string, unknown> = {}) =>
      ({ ok: false, status, error, message: error, extra }) as ApiResult<T>;
    if (!this.online) return err(0, 'network');
    const b = (body ?? {}) as Record<string, unknown>;
    const m = /\/courses\/([^/]+)(?:\/(\w+))?$/.exec(path)!;
    const id = decodeURIComponent(m[1]);
    const row = this.courses.get(id);
    const act = m[2];
    if (method === 'PUT') {
      const c = b.course as Course;
      this.puts.push(c);
      this.courses.set(id, { course: c, seq: (row?.seq ?? -1) + 1, clients: [] });
      return res({ ok: true });
    }
    if (!row) return err(404, 'course');
    if (method === 'GET') return res({ course: row.course, seq: row.seq, holder: null });
    if (act === 'lock') {
      if (this.holder && this.holder.client !== b.client)
        return res({ ok: false, holder: { name: this.holder.name } });
      this.holder = { client: String(b.client), name: 'Tôi' };
      return res({ ok: true });
    }
    if (act === 'unlock') return res({ ok: true });
    if (act === 'packs') {
      const seq = Number(b.seq);
      if (seq !== row.seq + 1) {
        const since = row.clients.slice(Number(b.base));
        const foreign = since.some((c) => c !== b.client);
        return err(409, 'seq', { lastSeq: row.seq, foreign });
      }
      if (this.holder && this.holder.client !== b.client) return err(409, 'lock');
      row.course = replayPacks(row.course, [
        { courseId: id, seq, label: '', patches: b.patches as Patch[] },
      ]);
      row.seq = seq;
      row.clients.push(String(b.client));
      this.packs.push({ seq, client: String(b.client), label: String(b.label) });
      return res({ ok: true, seq });
    }
    return err(400, 'path');
  };
}

function edits(from: Course, n: number, seq0 = 0): { packs: CoursePack[]; last: Course } {
  let c = from;
  const packs: CoursePack[] = [];
  for (let i = 1; i <= n; i++) {
    const [next, patches] = produceWithPatches(c, (d: Course) => {
      d.scenes[0].slides[0].name = `Sửa ${seq0 + i}`;
    }) as unknown as [Course, Patch[]];
    packs.push({ courseId: c.id, seq: seq0 + i, label: `Sửa ${seq0 + i}`, patches });
    c = next;
  }
  return { packs, last: c };
}

const settle = async (s: ServerCourses) => {
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 5));
    if (!s.pending()) break;
  }
  await s.flushed();
};

describe('đồng bộ bài với máy chủ', () => {
  it('mất mạng: gói giữ trên máy (qua lần tải lại), có mạng thì gửi đủ đúng thứ tự', async () => {
    const srv = new FakeServer();
    const box = new MemoryOutbox();
    const a = new ServerCourses('s1', 'Cô Lan', box, 'm1', {}, srv.call);
    await a.open(base.id);
    srv.online = false;
    const { packs, last } = edits(base, 20);
    for (let i = 0; i < packs.length; i++)
      a.sync.push(packs[i], replayPacks(base, packs.slice(0, i + 1)));
    await settle(a);
    expect(a.offline).toBe(true);
    expect([...box.rows.values()][0].packs).toHaveLength(20);
    // "Tải lại trang": đối tượng mới, cùng hàng chờ; mở bài là mở bản trên máy.
    const b = new ServerCourses('s1', 'Cô Lan', box, 'm1', {}, srv.call);
    const opened = await b.open(base.id);
    expect(opened!.seq).toBe(20);
    expect(opened!.course.scenes[0].slides[0].name).toBe(last.scenes[0].slides[0].name);
    srv.online = true;
    b.retry();
    await settle(b);
    expect(srv.packs.map((p) => p.seq)).toEqual(packs.map((p) => p.seq));
    expect(srv.courses.get(base.id)!.course.scenes[0].slides[0].name).toBe('Sửa 20');
    expect(box.rows.size).toBe(0);
  });

  it('người khác đã sửa trong lúc mất mạng: lưu thành bài mới "(bản của …)", bài gốc giữ nguyên (K2)', async () => {
    const srv = new FakeServer();
    const ev: string[] = [];
    const events: ServerEvents = {
      conflict: (id) => ev.push(`conflict:${id}`),
      forked: (from, to, title) => ev.push(`forked:${from}>${to}:${title}`),
    };
    const a = new ServerCourses('s1', 'Cô Lan', new MemoryOutbox(), 'm1', events, srv.call);
    await a.open(base.id);
    srv.online = false;
    const mine = edits(base, 3);
    for (const p of mine.packs) a.sync.push(p, mine.last);
    await settle(a);
    // Người khác (máy m2) sửa bài sau khi khóa của A hết.
    srv.online = true;
    srv.holder = null;
    const other = edits(base, 1);
    const row = srv.courses.get(base.id)!;
    row.course = other.last;
    row.seq = 1;
    row.clients.push('m2');
    a.retry();
    await settle(a);
    expect(ev[0]).toBe(`conflict:${base.id}`);
    expect(ev[1].startsWith(`forked:${base.id}>c_`)).toBe(true);
    expect(ev[1].endsWith(`:${base.title} (bản của Cô Lan)`)).toBe(true);
    expect(srv.puts).toHaveLength(1);
    expect(srv.puts[0].scenes[0].slides[0].name).toBe('Sửa 3');
    expect(srv.puts[0].status).toBe('draft');
    expect(srv.courses.get(base.id)!.course.scenes[0].slides[0].name).toBe('Sửa 1');
    expect(srv.courses.get(base.id)!.seq).toBe(1);
  });

  it('lệch mà không có người khác sửa: tải bản mới, áp lại gói chưa gửi, đánh số lại', async () => {
    const srv = new FakeServer();
    const got: { seq: number; name: string }[] = [];
    const events: ServerEvents = {
      rebased: (_id, c, seq) => got.push({ seq, name: c.scenes[0].slides[0].name }),
    };
    const a = new ServerCourses('s1', 'Cô Lan', new MemoryOutbox(), 'm1', events, srv.call);
    await a.open(base.id);
    // Máy chủ đã có gói 1–2 của chính máy này (mất trả lời), máy gửi lại từ "bản 0" với số 5–6.
    const first = edits(base, 2);
    const row = srv.courses.get(base.id)!;
    row.course = first.last;
    row.seq = 2;
    row.clients.push('m1', 'm1');
    const more = edits(first.last, 2, 4);
    for (const p of more.packs) a.sync.push(p, more.last);
    await settle(a);
    expect(got.at(-1)).toEqual({ seq: 4, name: 'Sửa 6' });
    expect(srv.packs.map((p) => p.seq)).toEqual([3, 4]);
    expect(srv.courses.get(base.id)!.course.scenes[0].slides[0].name).toBe('Sửa 6');
  });

  it('người khác đang giữ khóa: mở bài là chỉ xem, thấy tên người đó', async () => {
    const srv = new FakeServer();
    srv.holder = { client: 'm9', name: 'Thầy Minh' };
    const a = new ServerCourses('s1', 'Cô Lan', new MemoryOutbox(), 'm1', {}, srv.call);
    const o = await a.open(base.id);
    expect(o!.viewOnly).toBe('Thầy Minh');
    expect(a.holderOf(base.id)).toBe('Thầy Minh');
    await a.unlock(base.id);
  });
});
