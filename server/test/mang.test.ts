// Mốc 8 đợt 5 (0.8.5): sự kiện mạng trên máy chủ thử (DE-XUAT-KE-HOACH-MOC-8 mục 5, đợt 5 #3).
// Bản nhanh (mất mạng vài giây) chạy trong `npm run test:server`; bản 30 giây ở `npm run test:load`.
// Máy học sinh dùng đúng mã của app (`LiveSession`), WebSocket thật tới `wrangler dev`.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ROOM_SEQ } from '../src/roster';
import { answerQ, api, Client, liveKid, sleep, startServer, type Server } from './serverKit';

/* eslint-disable @typescript-eslint/no-explicit-any -- dòng D1, tin JSON của phòng */

const PORT = 8792;
const persist = mkdtempSync(join(tmpdir(), 'sc-mang-'));
let srv: Server;

beforeAll(async () => {
  srv = await startServer(PORT, persist);
});
afterAll(async () => {
  await srv?.stop();
  // Windows còn giữ tệp một lúc sau khi máy chủ dừng: thử lại; vẫn kẹt thì để hệ điều hành dọn.
  try {
    rmSync(persist, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  } catch {
    /* thư mục tạm */
  }
});

const openBuoi = async () => (await api(srv, 'buoi', {})).data;
/** Sự kiện D1 của một em, theo giờ phòng nhận. */
const eventsOf = async (session: string, actor: string) =>
  ((await api(srv, `kiem/su-kien?session=${session}`)).data as any[])
    .filter((r) => r.actor === actor)
    .map((r) => JSON.parse(r.data))
    .sort((a, b) => a.t - b.t || a.seq - b.seq);
const netOf = (evs: any[]) =>
  evs.filter((e) => e.verb.startsWith('net.')).map((e) => [e.verb, e.x]);

describe('đợt 5 #3 sự kiện mạng', () => {
  it('mất mạng ngắn 2 lần: máy tự ghi đúng một net.disconnect mỗi lần; nối lại đúng một net.connect', async () => {
    const b = await openBuoi();
    const gv = await Client.open(srv, b.sessionId, b.token, 'teacher');
    await gv.wait((m) => m.type === 'answers');
    const k = await liveKid(srv, 14);
    await k.linked(1);
    for (const [i, q] of ['q1', 'q2'].entries()) {
      k.net.cut();
      await k.until('closed');
      answerQ(k.log(), q, i ? 'thu_b' : 'thu_a'); // trả lời lúc mất mạng
      await sleep(1500);
      k.net.restore();
      await k.linked(i + 2);
    }
    const subs = await gv.waitAll((m) => m.type === 'answer' && m.verb === 'submit', 2);
    expect(subs.map((m) => [m.student, m.q, m.resp[0]])).toEqual([
      ['hs14', 'q1', 'thu_a'],
      ['hs14', 'q2', 'thu_b'],
    ]);
    const evs = await eventsOf(b.sessionId, 'hs14');
    expect(netOf(evs)).toEqual([
      ['net.connect', { again: false }],
      ['net.disconnect', { by: 'client' }],
      ['net.connect', { again: true }],
      ['net.disconnect', { by: 'client' }],
      ['net.connect', { again: true }],
    ]);
    expect(evs.map((e) => e.seq)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    k.live.stop();
    gv.close();
  });

  it('tải lại trang (máy chết không báo): phòng ghi thay một net.disconnect (server), seq dải riêng; trang mới đánh tiếp seq', async () => {
    const b = await openBuoi();
    const page1 = await liveKid(srv, 15);
    await page1.linked(1);
    answerQ(page1.log(), 'q1', 'thu_c');
    await page1.drained();
    page1.live.stop(); // trang đóng: máy không kịp báo
    await page1.until('closed');
    const page2 = await liveKid(srv, 15, { joined: page1.joined, queue: page1.queue });
    await page2.linked(1);
    // Phòng có thể thấy kết nối cũ đóng trước hoặc sau khi trang mới vào: cả hai cách đều ghi đúng
    // một lần, nên chỉ so theo seq.
    for (let i = 0; i < 50; i++) {
      if ((await eventsOf(b.sessionId, 'hs15')).length === 5) break;
      await sleep(100);
    }
    const evs = (await eventsOf(b.sessionId, 'hs15')).sort((a, b) => a.seq - b.seq);
    expect(evs.map((e) => [e.seq, e.verb, e.x ?? null])).toEqual([
      [1, 'net.connect', { again: false }],
      [2, 'answer', null],
      [3, 'submit', null],
      [4, 'net.connect', { again: true }],
      [ROOM_SEQ + 1, 'net.disconnect', { by: 'server' }],
    ]);
    const dc = evs[4];
    expect(dc).toMatchObject({ role: 'student', class: 'lop_thu', course: 'thu_chon_mot', rev: 1 });
    expect(dc.t).toBe(dc.tc);
    page2.live.stop();
  });

  it('em mất kết nối không quay lại: kết thúc buổi thì phòng ghi thay; em đang nối lúc kết thúc thì không ghi', async () => {
    const b = await openBuoi();
    const gv = await Client.open(srv, b.sessionId, b.token, 'teacher');
    await gv.wait((m) => m.type === 'answers');
    const gone = await liveKid(srv, 16);
    const stay = await liveKid(srv, 17);
    await Promise.all([gone.linked(1), stay.linked(1)]);
    gone.live.stop();
    // Chờ phòng ghi nhận kết nối đóng (danh sách lớp báo em 16 không còn nối).
    await gv.wait(
      (m) =>
        m.type === 'roster' &&
        m.students.find((x: any) => x.id === 'hs16').online === false &&
        m.students.find((x: any) => x.id === 'hs17').online === true,
    );
    const r = await api(srv, `buoi/${b.sessionId}/ket-thuc`, { token: b.token });
    expect(r.status).toBe(200);
    expect(r.data.count).toBe(3);
    expect(r.data.raw).toBeGreaterThan(r.data.gz);
    await stay.until('closed');
    expect(netOf(await eventsOf(b.sessionId, 'hs16'))).toEqual([
      ['net.connect', { again: false }],
      ['net.disconnect', { by: 'server' }],
    ]);
    expect(netOf(await eventsOf(b.sessionId, 'hs17'))).toEqual([['net.connect', { again: false }]]);
    // Máy còn nối nhận "ended" thì dừng hẳn, không nối lại, không ghi thêm.
    await sleep(1500);
    expect(stay.live.sink.isStopped).toBe(true);
  });
});
