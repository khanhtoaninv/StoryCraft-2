// Mốc 8 đợt 5 (0.8.5): kiểm tải trên máy chủ thử (DE-XUAT-KE-HOACH-MOC-8 mục 5, đợt 5 #1–#3, #5).
// `npm run test:load`. Máy học sinh dùng đúng mã của app (`LiveSession`), WebSocket thật tới
// `wrangler dev`; máy giáo viên là WebSocket đo giờ nhận từng tin. Cùng một tiến trình nên giờ gửi và
// giờ nhận cùng một đồng hồ (`performance.now()`). Số in ra dùng cho KIEN-TRUC mục 10.
// Lưu ý: số đo trên máy kiểm chứng minh thiết kế, chưa phải số trên mạng trường (đo lại ở mốc 12).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { THU_STUDENTS } from '../src/roster';
import {
  answerQ,
  api,
  Client,
  liveKid,
  sleep,
  startServer,
  type LiveKid,
  type Server,
} from './serverKit';

/* eslint-disable @typescript-eslint/no-explicit-any -- dòng D1, tin JSON của phòng */

const PORT = 8793;
/** Thời gian mất mạng (mặc định 30 giây theo thước đo #2; đặt `THU_MAT_MANG_MS` để thử nhanh). */
const OUTAGE_MS = Number(process.env.THU_MAT_MANG_MS ?? 30_000);
const STUDENTS = 30;
const QUESTIONS = 5;
const ROUNDS = 3;
const CHOICES = ['thu_a', 'thu_b', 'thu_c'];

const persist = mkdtempSync(join(tmpdir(), 'sc-tai-'));
let srv: Server;

beforeAll(async () => {
  srv = await startServer(PORT, persist);
});
afterAll(async () => {
  await srv?.stop();
  rmSync(persist, { recursive: true, force: true });
});

const pct = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)];
};
const ms1 = (x: number) => Math.round(x * 10) / 10;
const d1Rows = async (session: string) =>
  (await api(srv, `kiem/su-kien?session=${session}`)).data as any[];

async function openRoom() {
  const b = (await api(srv, 'buoi', {})).data;
  const gv = await Client.open(srv, b.sessionId, b.token, 'teacher');
  await gv.wait((m) => m.type === 'answers');
  return { b, gv };
}

/** Kết thúc buổi; trả số sự kiện và cỡ nhật ký thô trước / sau nén. */
async function endRoom(b: any, gv: Client) {
  const r = await api(srv, `buoi/${b.sessionId}/ket-thuc`, { token: b.token });
  expect(r.status).toBe(200);
  gv.close();
  return r.data as { count: number; raw: number; gz: number };
}

/** Câu trả lời giáo viên đã nhận: khóa `em|verb|câu` → giờ nhận. Lỗi nếu có trùng. */
function teacherAnswers(gv: Client) {
  const got = new Map<string, number>();
  gv.msgs.forEach((m, i) => {
    if (m.type !== 'answer') return;
    const key = `${m.student}|${m.verb}|${m.q}`;
    if (got.has(key)) throw new Error(`giáo viên nhận trùng: ${key}`);
    got.set(key, gv.at[i]);
  });
  return got;
}

const summary: Record<string, unknown>[] = [];

describe('đợt 5 kiểm tải', () => {
  for (let round = 1; round <= ROUNDS; round++)
    it(`#1 độ trễ lần ${round}: ${STUDENTS} học sinh × ${QUESTIONS} câu cùng trả lời, mọi câu tới giáo viên dưới 1 giây`, async () => {
      const { b, gv } = await openRoom();
      const t0 = performance.now();
      const kids: LiveKid[] = await Promise.all(
        THU_STUDENTS.slice(0, STUDENTS).map((_, i) => liveKid(srv, i + 1)),
      );
      await Promise.all(kids.map((k) => k.linked(1)));
      const joinMs = performance.now() - t0;

      // Mỗi câu: cả lớp chọn rồi nộp cùng lúc (dồn nhất), các câu cách nhau 0,5 giây.
      const sent = new Map<string, number>();
      for (let q = 1; q <= QUESTIONS; q++) {
        for (const k of kids) {
          const now = performance.now();
          sent.set(`${k.actor}|answer|q${q}`, now);
          sent.set(`${k.actor}|submit|q${q}`, now);
          answerQ(k.log(), `q${q}`, CHOICES[(k.n + q) % 3]);
        }
        await sleep(500);
      }
      await gv.waitAll((m) => m.type === 'answer', sent.size, 20_000);
      await Promise.all(kids.map((k) => k.drained()));
      await sleep(300);

      const got = teacherAnswers(gv);
      expect(got.size).toBe(sent.size);
      const lag = (verb: string) =>
        [...sent]
          .filter(([key]) => key.includes(`|${verb}|`))
          .map(([key, at]) => got.get(key)! - at);
      const subs = lag('submit');
      const all = [...lag('answer'), ...subs];
      expect(subs).toHaveLength(STUDENTS * QUESTIONS);
      // Thước đo #1: mọi câu (cả chọn lẫn nộp) tới giáo viên dưới 1 giây.
      expect(Math.max(...all)).toBeLessThan(1000);

      // D1 đủ: mỗi em 1 net.connect + 2 sự kiện mỗi câu; không trùng (khóa chính buổi + em + seq).
      const rows = await d1Rows(b.sessionId);
      expect(rows).toHaveLength(STUDENTS * (1 + 2 * QUESTIONS));
      const end = await endRoom(b, gv);
      expect(end.count).toBe(rows.length);

      const line = {
        lan: round,
        cauNop: subs.length,
        p50: ms1(pct(subs, 50)),
        p95: ms1(pct(subs, 95)),
        lonNhat: ms1(Math.max(...subs)),
        lonNhatMoiTin: ms1(Math.max(...all)),
        vaoLop30Em: Math.round(joinMs),
        suKien: end.count,
        byteMoiSuKien: Math.round(end.raw / end.count),
        byteNenMoiSuKien: Math.round((end.gz / end.count) * 10) / 10,
        tiLeNen: Math.round((end.raw / end.gz) * 10) / 10,
      };
      summary.push(line);
      console.log(`[đo tải] ${JSON.stringify(line)}`);
    });

  it(`#2 #3 mất mạng ${OUTAGE_MS / 1000} giây: 3 học sinh, mỗi em 2 câu lúc mất; giáo viên đủ 6/6, không trùng, D1 đủ, mỗi lần mất / có lại đúng một net.*`, async () => {
    const { b, gv } = await openRoom();
    const kids = await Promise.all([18, 19, 20].map((n) => liveKid(srv, n)));
    await Promise.all(kids.map((k) => k.linked(1)));
    const cutAt = Date.now();
    for (const k of kids) k.net.cut();
    await Promise.all(kids.map((k) => k.until('closed')));
    for (const k of kids) {
      answerQ(k.log(), 'q1', 'thu_a');
      await sleep(200);
      answerQ(k.log(), 'q2', 'thu_b');
    }
    // Trong lúc mất mạng giáo viên chưa nhận gì.
    await sleep(Math.max(0, OUTAGE_MS - (Date.now() - cutAt)));
    expect(gv.msgs.filter((m) => m.type === 'answer')).toHaveLength(0);
    const backAt = Date.now();
    for (const k of kids) k.net.restore();
    await Promise.all(kids.map((k) => k.linked(2, 30_000)));
    const reconnectMs = Date.now() - backAt;
    await gv.waitAll((m) => m.type === 'answer' && m.verb === 'submit', 6);
    await sleep(500);

    const got = teacherAnswers(gv);
    const subs = [...got.keys()].filter((k) => k.includes('|submit|'));
    expect(subs.sort()).toEqual(
      kids.flatMap((k) => [`${k.actor}|submit|q1`, `${k.actor}|submit|q2`]).sort(),
    );
    expect(got.size).toBe(12); // 6 chọn + 6 nộp, không trùng

    const rows = await d1Rows(b.sessionId);
    for (const k of kids) {
      const evs = rows
        .filter((r) => r.actor === k.actor)
        .map((r) => JSON.parse(r.data))
        .sort((a, c) => a.seq - c.seq);
      expect(evs.map((e) => [e.seq, e.verb])).toEqual([
        [1, 'net.connect'],
        [2, 'net.disconnect'],
        [3, 'answer'],
        [4, 'submit'],
        [5, 'answer'],
        [6, 'submit'],
        [7, 'net.connect'],
      ]);
      expect(evs.filter((e) => e.verb.startsWith('net.')).map((e) => e.x)).toEqual([
        { again: false },
        { by: 'client' },
        { again: true },
      ]);
      // Câu trả lời lúc mất mạng: `tc` trong lúc mất, `t` sau khi có lại mạng.
      for (const e of evs.filter((x) => x.verb === 'answer' || x.verb === 'submit')) {
        expect(e.tc).toBeLessThan(backAt);
        expect(e.t).toBeGreaterThanOrEqual(backAt);
      }
    }
    const end = await endRoom(b, gv);
    expect(end.count).toBe(21);
    const line = { matMangGiay: OUTAGE_MS / 1000, noiLaiSauMs: reconnectMs, giaoVienNhan: '6/6' };
    summary.push(line);
    console.log(`[đo tải] ${JSON.stringify(line)}`);
  }, 180_000);

  it('in bảng tổng hợp', () => {
    console.table(summary);
    expect(summary.length).toBe(ROUNDS + 1);
  });
});
