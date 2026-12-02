// Mốc 11 đợt 5, 6 (máy chủ): bài giảng lưu trên máy chủ. Mốc 12 đợt 2: bài nằm ở "Của tôi" của tài khoản
// (thư viện chung ở `sys`, đường `/lib`); quyền theo bảng 12.4 (chỉ giáo viên soạn, chỉ bài của mình). Ghi cả bài, gói thay đổi theo `seq`, khóa sửa
// (`CourseLock`, hết sau 2 phút không tín hiệu), "lệch" có cờ người khác đã sửa (K2), bản chụp R2 mỗi
// 50 gói / khi đóng bài phát lại khớp `replayPacks`, tài nguyên nhúng tách ra R2 theo băm (không trùng,
// JSON không còn `data:`), quyền theo bảng 7.1 (giáo viên chỉ bài của mình), Thùng rác.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { enablePatches, produceWithPatches, type Patch } from 'immer';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { canon, replayPacks, type CoursePack } from '../../src/core/sync';
import type { Course } from '../../src/core/types';
import { startServer, type Server } from './serverKit';
import { login, seed, V1, type Seed, type SeedSchool } from './v1Kit';

enablePatches();
const PORT = 8805;
let srv: Server;
let data: Seed;
let A: SeedSchool;
const SAMPLE: Course = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
/** Ảnh nhỏ (PNG 1 × 1) nhúng base64. */
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

beforeAll(async () => {
  srv = await startServer(PORT, mkdtempSync(join(tmpdir(), 'sc-m11-bai-')));
  data = await seed(srv);
  A = data.schools[0];
});
afterAll(() => srv?.stop());

const put = (c: V1, sid: string, course: Course, client = 'k') =>
  c.call('PUT', `/lib/courses/${course.id}`, { client, course });
const raw = async (sid: string, id: string) =>
  (await new V1(srv.base).get(`/dev/course-raw?course=${id}`)).data;
const r2 = async (prefix: string) =>
  (await new V1(srv.base).get(`/dev/r2?prefix=${encodeURIComponent(prefix)}`)).data
    .keys as string[];

/** Một bước sửa trên máy: trả bản mới và gói. */
function step(c: Course, seq: number, recipe: (d: Course) => void): [Course, CoursePack] {
  const [next, patches] = produceWithPatches(c, recipe) as unknown as [Course, Patch[]];
  return [next, { courseId: c.id, seq, label: `bước ${seq}`, patches }];
}
const send = (c: V1, sid: string, p: CoursePack, client: string, base: number) =>
  c.post(`/lib/courses/${p.courseId}/packs`, { client, base, ...p });

let n = 0;
const fresh = (title = 'Bài thử'): Course => ({
  ...structuredClone(SAMPLE),
  id: `c_bg${++n}`,
  title,
});

describe('bài giảng trên máy chủ', () => {
  it('ghi cả bài: tài nguyên nhúng tách ra R2 theo băm, JSON không còn data:, cùng tệp không ghi hai lần', async () => {
    const au = await login(srv, A.users.teacher2);
    const c1 = fresh();
    expect((await put(au, A.id, c1)).status).toBe(200);
    const got = await au.get(`/lib/courses/${c1.id}`);
    expect(got.status).toBe(200);
    expect(got.text.includes('data:')).toBe(false);
    const srcs = Object.values(got.data.course.library as Record<string, { src: string }>).map(
      (a) => a.src,
    );
    expect(srcs.every((s) => /^r2:[0-9a-f]{64}$/.test(s))).toBe(true);
    const before = await r2('assets/');
    for (const s of srcs) expect(before).toContain(`assets/${s.slice(3)}`);
    // Bài thứ hai cùng tài nguyên: không thêm tệp R2.
    expect((await put(au, A.id, fresh('Bài 2'))).status).toBe(200);
    expect((await r2('assets/')).length).toBe(before.length);
    // Đọc tài nguyên qua Worker.
    const img = await fetch(`${srv.base}/api/v1/lib/assets/${srcs[0].slice(3)}`, {
      headers: { cookie: au.cookie },
    });
    expect(img.status).toBe(200);
    expect(img.headers.get('content-type')).toBe('image/svg+xml');
    expect(img.headers.get('cache-control')).toContain('immutable');
  });

  it('gói theo seq: áp đúng, gửi lại không ghi hai lần, sai seq thì "lệch"; phát lại khớp replayPacks', async () => {
    const au = await login(srv, A.users.teacher2);
    let cur = fresh();
    expect((await put(au, A.id, cur)).status).toBe(200);
    const base = (await au.get(`/lib/courses/${cur.id}`)).data.course as Course;
    cur = base;
    expect((await au.post(`/lib/courses/${cur.id}/lock`, { client: 'a' })).data.ok).toBe(true);
    const packs: CoursePack[] = [];
    for (let i = 1; i <= 3; i++) {
      let p: CoursePack;
      [cur, p] = step(cur, i, (d) => {
        d.title = `Tên ${i}`;
        d.scenes[0].slides[0].name = `Slide ${i}`;
      });
      packs.push(p);
      const r = await send(au, A.id, p, 'a', i - 1);
      expect(r.status, r.text).toBe(200);
    }
    // Gửi lại gói 3 (mất trả lời lần trước): đạt, không ghi thêm.
    expect((await send(au, A.id, packs[2], 'a', 2)).data.dup).toBe(true);
    // Gói nhảy seq: lệch, không phải người khác sửa.
    const [, skip] = step(cur, 5, (d) => void (d.title = 'nhảy'));
    const bad = await send(au, A.id, skip, 'a', 3);
    expect(bad.status).toBe(409);
    expect(bad.data).toMatchObject({ error: 'seq', lastSeq: 3, foreign: false });
    const got = await au.get(`/lib/courses/${cur.id}`);
    expect(got.data.seq).toBe(3);
    expect(canon(got.data.course)).toBe(canon(replayPacks(base, packs)));
    expect((await raw(A.id, cur.id)).packs.map((p: any) => p.seq)).toEqual([1, 2, 3]);
  });

  it('khóa: máy khác chỉ xem, thấy tên; gói của máy kia bị từ chối; hết 2 phút không tín hiệu thì máy kia được sửa; lệch "foreign"', async () => {
    // Bản 3.0: chỉ chủ bài sửa bài của mình (bảng 12.4), nên "người khác" là chính chủ bài trên máy khác.
    const au = await login(srv, A.users.teacher2);
    const qt = await login(srv, A.users.teacher2);
    let cur = fresh();
    await put(au, A.id, cur);
    cur = (await au.get(`/lib/courses/${cur.id}`)).data.course;
    const url = `/lib/courses/${cur.id}`;
    expect((await au.post(`${url}/lock`, { client: 'a' })).data.ok).toBe(true);
    const b = await qt.post(`${url}/lock`, { client: 'b' });
    expect(b.data).toMatchObject({ ok: false, holder: { name: 'Giáo viên hai A' } });
    expect((await qt.get(url)).data.holder.name).toBe('Giáo viên hai A');
    const [, p1] = step(cur, 1, (d) => void (d.title = 'B sửa'));
    const rej = await send(qt, A.id, p1, 'b', 0);
    expect(rej.status).toBe(409);
    expect(rej.data.error).toBe('lock');
    // Ghi cả bài khi máy khác đang sửa: từ chối.
    expect((await put(qt, A.id, { ...cur, title: 'đè' }, 'b')).status).toBe(409);
    // A mất tín hiệu 2 phút (đồng hồ giả).
    await new V1(srv.base).post('/dev/course-lock-age', { course: cur.id, ms: 121_000 });
    expect((await qt.post(`${url}/lock`, { client: 'b' })).data.ok).toBe(true);
    expect((await send(qt, A.id, p1, 'b', 0)).status).toBe(200);
    // A có mạng lại, gửi gói của mình (seq 1, từ bản 0): lệch, có máy khác đã sửa.
    const [, a1] = step(cur, 1, (d) => void (d.title = 'A sửa khi mất mạng'));
    const late = await send(au, A.id, a1, 'a', 0);
    expect(late.status).toBe(409);
    expect(late.data).toMatchObject({ error: 'seq', lastSeq: 1, foreign: true });
    expect((await qt.get(url)).data.course.title).toBe('B sửa');
  });

  it('bản chụp R2 mỗi 50 gói và khi đóng bài; xóa gói cũ; nội dung vẫn khớp; không có data:', async () => {
    const au = await login(srv, A.users.teacher2);
    let cur = fresh();
    await put(au, A.id, cur);
    const base = (await au.get(`/lib/courses/${cur.id}`)).data.course as Course;
    cur = base;
    const url = `/lib/courses/${cur.id}`;
    await au.post(`${url}/lock`, { client: 'a' });
    const packs: CoursePack[] = [];
    for (let i = 1; i <= 53; i++) {
      let p: CoursePack;
      [cur, p] = step(cur, i, (d) => {
        d.scenes[0].slides[0].name = `S${i}`;
        // Gói 10 thêm một ảnh nhúng: máy chủ tách ra R2, gói lưu không còn data:.
        if (i === 10) d.library.a_png = { name: 'chấm.png', type: 'image', src: PNG };
      });
      packs.push(p);
      expect((await send(au, A.id, p, 'a', i - 1)).status).toBe(200);
    }
    let r = await raw(A.id, cur.id);
    expect(r.row.snap_seq).toBe(50);
    expect(r.packs.map((p: any) => p.seq)).toEqual([51, 52, 53]);
    expect(JSON.stringify(r).includes('data:')).toBe(false);
    const expectCanon = (c: Course) => {
      const want = replayPacks(base, packs);
      // Máy chủ giữ ảnh mới ở R2: so phần còn lại, ảnh so theo băm.
      const png = c.library.a_png;
      expect(png.src).toMatch(/^r2:[0-9a-f]{64}$/);
      expect(png.hash).toBe(png.src.slice(3));
      const strip = (x: Course) => ({ ...x, library: { ...x.library, a_png: null } });
      expect(canon(strip(c))).toBe(canon(strip(want)));
    };
    expectCanon((await au.get(url)).data.course);
    await au.post(`${url}/unlock`, { client: 'a' });
    r = await raw(A.id, cur.id);
    expect(r.row.snap_seq).toBe(53);
    expect(r.packs).toEqual([]);
    expectCanon(JSON.parse(r.snapshot));
    expect(r.snapshot.includes('data:')).toBe(false);
    expect((await r2(`library/${cur.id}/${cur.id}/`)).length).toBe(3); // 0, 50, 53: không ghi đè
  });

  it('gói làm bài không hợp lệ: từ chối, seq không đổi', async () => {
    const au = await login(srv, A.users.teacher2);
    const cur = fresh();
    await put(au, A.id, cur);
    const [, p] = step(cur, 1, (d) => void (d.scenes = []));
    const r = await send(au, A.id, p, 'a', 0);
    expect(r.status).toBe(422);
    expect((await au.get(`/lib/courses/${cur.id}`)).data.seq).toBe(0);
  });

  it('quyền (bảng 12.4): giáo viên chỉ thấy và sửa bài của mình; Vận hành không soạn bài, Học vụ soạn bài của mình', async () => {
    const au = await login(srv, A.users.teacher2);
    const gv = await login(srv, A.users.teacher);
    const qt = await login(srv, A.users.ops);
    const hv = await login(srv, data.academic);
    const mine = fresh('Bài của giáo viên hai');
    await put(au, A.id, mine);
    const own = fresh('Bài của giáo viên');
    expect((await put(gv, A.id, own)).status).toBe(200);
    const list = (await gv.get('/lib/mine')).data.map((m: any) => m.id);
    expect(list).toContain(own.id);
    expect(list).not.toContain(mine.id);
    // Bài "Của tôi" của người khác: không thấy (404), không ghi đè được.
    expect((await gv.get(`/lib/courses/${mine.id}`)).status).toBe(404);
    expect((await put(gv, A.id, { ...mine, title: 'đè' })).status).toBe(403);
    for (const c of [qt, hv]) {
      const theirs = await c.get('/lib/mine');
      expect(theirs.status).toBe(200);
      expect(theirs.data.map((m: any) => m.id)).not.toContain(own.id);
    }
    // Vận hành không soạn; Học vụ soạn được bài của mình (bản 0.12.155).
    expect((await put(qt, A.id, fresh('Không được soạn'))).status).toBe(403);
    expect((await put(hv, A.id, fresh('Học vụ soạn'))).status).toBe(200);
    // Bài chưa trình: Học vụ đọc được (lướt Tài nguyên mới), Vận hành thì không.
    expect((await hv.get(`/lib/courses/${own.id}`)).status).toBe(200);
    expect((await qt.get(`/lib/courses/${own.id}`)).status).toBe(404);
  });

  it('Thùng rác: xóa → khôi phục; xóa hẳn chỉ bài đã ở Thùng rác, gỡ cả bản chụp R2', async () => {
    const au = await login(srv, A.users.teacher2);
    const c1 = fresh('Bài sẽ xóa');
    await put(au, A.id, c1);
    const url = `/lib/courses/${c1.id}`;
    expect((await au.call('DELETE', url)).status).toBe(409);
    expect((await au.post(`${url}/trash`, { client: 'a' })).status).toBe(200);
    expect((await au.get('/lib/mine')).data.map((m: any) => m.id)).not.toContain(c1.id);
    expect((await au.get('/lib/trash')).data[0]).toMatchObject({ id: c1.id });
    expect((await au.get(url)).status).toBe(404);
    expect((await au.post(`${url}/restore`)).status).toBe(200);
    expect((await au.get(url)).status).toBe(200);
    await au.post(`${url}/trash`, { client: 'a' });
    expect((await au.call('DELETE', url)).status).toBe(200);
    expect(await r2(`library/${c1.id}/${c1.id}/`)).toEqual([]);
    expect((await au.get('/lib/trash')).data.map((m: any) => m.id)).not.toContain(c1.id);
  });
});
