// Mốc 8 đợt 4 (0.8.4): kiểm máy chủ thử (DE-XUAT-KE-HOACH-MOC-8 mục 5, đợt 4).
// #2 vào D1 với `t` giờ máy chủ (H5), #4 PIN, #5 không trùng, #6 phòng khởi động lại (H8);
// cộng phần máy chủ của #1 (câu trả lời tới giáo viên đúng người, đúng lựa chọn).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { THU_CLASS, THU_STUDENTS } from '../src/roster';
import { api, Client, Emitter, startServer, studentCtx, type Server } from './serverKit';

/* eslint-disable @typescript-eslint/no-explicit-any -- tin JSON của phòng */

const PORT = 8791;
const persist = mkdtempSync(join(tmpdir(), 'sc-thu-'));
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

const hs = (n: number) => THU_STUDENTS[n - 1];
const wrongPin = (pin: string) => (pin === '0000' ? '1111' : '0000');
const openBuoi = async () => {
  const r = await api(srv, 'buoi', {});
  expect(r.status).toBe(200);
  return r.data;
};
const joinAs = async (n: number) => {
  const r = await api(srv, 'vao', { code: THU_CLASS.code, student: hs(n).id, pin: hs(n).pin });
  expect(r.status, JSON.stringify(r.data)).toBe(200);
  return r.data;
};
const rows = async (session: string) => (await api(srv, `kiem/su-kien?session=${session}`)).data;
/** Chờ D1 có đủ `n` dòng (phòng ghi thay `net.disconnect` có thể chậm hơn `ack` một nhịp). */
const rowsN = async (session: string, n: number) => {
  for (let i = 0; i < 40; i++) {
    const r = await rows(session);
    if (r.length >= n) return r;
    await new Promise((ok) => setTimeout(ok, 100));
  }
  return rows(session);
};

/** Một học sinh vào phòng, chọn rồi nộp câu FreeQuiz. Trả máy, bộ phát và các sự kiện đã gửi. */
async function answerAs(n: number, choice: string, skew = 0) {
  const joined = await joinAs(n);
  const c = await Client.open(srv, joined.sessionId, joined.token, 'student');
  const welcome = await c.wait((m) => m.type === 'welcome');
  const em = new Emitter(studentCtx(joined), skew);
  const evs = [
    em.next('slide.enter', { slide: 'thu_sl' }),
    em.next('answer', {
      slide: 'thu_sl',
      obj: 'thu_fq',
      q: 'q1',
      result: { resp: [choice] },
      attempt: 1,
    }),
    em.next('submit', {
      slide: 'thu_sl',
      obj: 'thu_fq',
      q: 'q1',
      result: { ok: choice === 'thu_a', score: choice === 'thu_a' ? 1 : 0, max: 1, resp: [choice] },
      attempt: 1,
      ms: 1500,
    }),
  ];
  for (const e of evs) c.send({ type: 'event', e });
  await c.waitAll((m) => m.type === 'ack', evs.length);
  return { joined, c, em, evs, welcome };
}

describe('#4 mã lớp và PIN', () => {
  it('mã lớp sai báo rõ; lớp chưa có buổi thì mã lớp không mở được gì', async () => {
    const bad = await api(srv, 'lop/000000');
    expect(bad.status).toBe(404);
    expect(bad.data.message).toBe('Mã lớp không đúng. Kiểm tra lại 6 số.');
    const idle = await api(srv, `lop/${THU_CLASS.code}`);
    expect(idle.status).toBe(409);
    expect(idle.data.message).toMatch(/chưa vào buổi/);
    const vao = await api(srv, 'vao', { code: THU_CLASS.code, student: hs(1).id, pin: hs(1).pin });
    expect(vao.status).toBe(409);
  });

  it('có buổi: mã lớp ra danh sách 30 tên (không có PIN)', async () => {
    await openBuoi();
    const r = await api(srv, `lop/${THU_CLASS.code}`);
    expect(r.status).toBe(200);
    expect(r.data.students).toHaveLength(30);
    expect(r.data.students[0]).toEqual({ id: 'hs01', name: 'Học sinh 01' });
    expect(JSON.stringify(r.data)).not.toMatch(/pin/i);
  });

  it('sai PIN bị từ chối; sai 5 lần khóa 1 phút (PIN đúng cũng bị chặn); hết khóa thì vào được', async () => {
    await openBuoi();
    const s = hs(10);
    const lefts: number[] = [];
    for (let i = 0; i < 4; i++) {
      const r = await api(srv, 'vao', {
        code: THU_CLASS.code,
        student: s.id,
        pin: wrongPin(s.pin),
      });
      expect(r.status).toBe(401);
      lefts.push(r.data.left);
    }
    expect(lefts).toEqual([4, 3, 2, 1]);
    const t0 = Date.now();
    const fifth = await api(srv, 'vao', {
      code: THU_CLASS.code,
      student: s.id,
      pin: wrongPin(s.pin),
    });
    expect(fifth.status).toBe(423);
    expect(fifth.data.message).toBe('Sai PIN 5 lần. Thử lại sau 1 phút.');
    expect(Math.abs(fifth.data.until - (t0 + 60_000))).toBeLessThan(5000);
    const right = await api(srv, 'vao', { code: THU_CLASS.code, student: s.id, pin: s.pin });
    expect(right.status).toBe(423);
    // Em khác không bị ảnh hưởng.
    expect(
      (await api(srv, 'vao', { code: THU_CLASS.code, student: hs(11).id, pin: hs(11).pin })).status,
    ).toBe(200);
    // Giả đã qua 1 phút.
    await api(srv, 'kiem/het-khoa', { student: s.id });
    const after = await api(srv, 'vao', { code: THU_CLASS.code, student: s.id, pin: s.pin });
    expect(after.status).toBe(200);
    expect(after.data.token).toMatch(/^[0-9a-f]{32}$/);
    // Vào được thì đếm sai làm lại từ đầu.
    const again = await api(srv, 'vao', {
      code: THU_CLASS.code,
      student: s.id,
      pin: wrongPin(s.pin),
    });
    expect(again.data.left).toBe(4);
  });

  it('PIN không đủ 4 số, tên không thuộc lớp: bị từ chối', async () => {
    await openBuoi();
    expect(
      (await api(srv, 'vao', { code: THU_CLASS.code, student: hs(12).id, pin: '12' })).status,
    ).toBe(401);
    expect(
      (await api(srv, 'vao', { code: THU_CLASS.code, student: 'hs99', pin: '1234' })).status,
    ).toBe(404);
  });
});

describe('#1 #2 buổi trọn vẹn: 3 học sinh, câu trả lời tới giáo viên, sự kiện vào D1', () => {
  it('giáo viên thấy đủ 3 câu trả lời đúng người, đúng lựa chọn; D1 có đủ sự kiện, t theo giờ máy chủ', async () => {
    const b = await openBuoi();
    const gv = await Client.open(srv, b.sessionId, b.token, 'teacher');
    const roster = await gv.wait((m) => m.type === 'roster');
    expect(roster.students).toHaveLength(30);
    expect(await gv.wait((m) => m.type === 'answers')).toEqual({ type: 'answers', list: [] });

    const before = Date.now();
    // Giờ máy học sinh lệch 1 giờ: `t` vẫn phải theo giờ máy chủ.
    const skew = -3_600_000;
    const picks: [number, string][] = [
      [1, 'thu_a'],
      [2, 'thu_b'],
      [3, 'thu_c'],
    ];
    const done = await Promise.all(picks.map(([n, ch]) => answerAs(n, ch, skew)));
    const after = Date.now();

    const subs = await gv.waitAll((m) => m.type === 'answer' && m.verb === 'submit', 3);
    expect(
      subs.map((m) => [m.student, m.resp[0], m.ok]).sort((a, b) => a[0].localeCompare(b[0])),
    ).toEqual([
      ['hs01', 'thu_a', true],
      ['hs02', 'thu_b', false],
      ['hs03', 'thu_c', false],
    ]);
    // Bảng giáo viên ghép tên từ roster của phòng (tên chỉ ở máy chủ).
    const names = new Map(roster.students.map((s: any) => [s.id, s.name]));
    expect(subs.map((m) => names.get(m.student)).sort()).toEqual([
      'Học sinh 01',
      'Học sinh 02',
      'Học sinh 03',
    ]);

    const d1 = await rows(b.sessionId);
    expect(d1).toHaveLength(9);
    for (const n of [1, 2, 3])
      expect(d1.filter((r: any) => r.actor === hs(n).id).map((r: any) => r.verb)).toEqual([
        'slide.enter',
        'answer',
        'submit',
      ]);
    for (const r of d1) {
      expect(r.t).toBeGreaterThanOrEqual(before);
      expect(r.t).toBeLessThanOrEqual(after);
      expect(r.t - r.tc).toBeGreaterThan(3_500_000);
      expect(JSON.parse(r.data).t).toBe(r.t);
    }
    for (const d of done) d.c.close();
    gv.close();
  });

  it('giáo viên vào sau vẫn thấy đủ câu trả lời đã nhận; học sinh vào / ra cập nhật danh sách', async () => {
    const b = await openBuoi();
    const a = await answerAs(4, 'thu_a');
    const gv = await Client.open(srv, b.sessionId, b.token, 'teacher');
    const snap = await gv.wait((m) => m.type === 'answers');
    expect(snap.list.map((x: any) => [x.student, x.verb])).toEqual([
      ['hs04', 'answer'],
      ['hs04', 'submit'],
    ]);
    const on = await gv.wait((m) => m.type === 'roster');
    expect(on.students.find((s: any) => s.id === 'hs04').online).toBe(true);
    a.c.close();
    await gv.wait(
      (m) => m.type === 'roster' && m.students.find((s: any) => s.id === 'hs04').online === false,
    );
    gv.close();
  });
});

describe('#5 không trùng', () => {
  it('gửi cùng một sự kiện 3 lần: 3 ack, ghi 1 lần, giáo viên nhận 1 lần', async () => {
    const b = await openBuoi();
    const gv = await Client.open(srv, b.sessionId, b.token, 'teacher');
    await gv.wait((m) => m.type === 'answers');
    const joined = await joinAs(5);
    const c = await Client.open(srv, joined.sessionId, joined.token, 'student');
    await c.wait((m) => m.type === 'welcome');
    const e = new Emitter(studentCtx(joined)).next('answer', {
      slide: 'thu_sl',
      obj: 'thu_fq',
      q: 'q1',
      result: { resp: ['thu_b'] },
      attempt: 1,
    });
    for (let i = 0; i < 3; i++) c.send({ type: 'event', e });
    expect(await c.waitAll((m) => m.type === 'ack' && m.seq === 1, 3)).toHaveLength(3);
    // Gửi lại sau khi nối lại (như mất ack): vẫn không ghi thêm.
    await c.closeAndWait();
    const c2 = await Client.open(srv, joined.sessionId, joined.token, 'student');
    const w = await c2.wait((m) => m.type === 'welcome');
    expect(w.lastSeq).toBe(1);
    c2.send({ type: 'event', e });
    await c2.wait((m) => m.type === 'ack' && m.seq === 1);
    // Máy không báo mất kết nối nên phòng ghi thay một `net.disconnect` (đợt 5); câu trả lời vẫn 1.
    const d1 = await rowsN(b.sessionId, 2);
    expect(d1.map((r: any) => r.verb)).toEqual(['answer', 'net.disconnect']);
    expect(JSON.parse(d1[1].data).x).toEqual({ by: 'server' });
    await new Promise((r) => setTimeout(r, 300));
    expect(gv.msgs.filter((m) => m.type === 'answer')).toHaveLength(1);
    c2.close();
    gv.close();
  });

  it('sự kiện sai khuôn hoặc mạo danh em khác bị từ chối, không ghi', async () => {
    const b = await openBuoi();
    const joined = await joinAs(6);
    const c = await Client.open(srv, joined.sessionId, joined.token, 'student');
    await c.wait((m) => m.type === 'welcome');
    const fake = new Emitter({ ...studentCtx(joined), actor: 'hs07' }).next('slide.enter', {
      slide: 'thu_sl',
    });
    c.send({ type: 'event', e: fake });
    expect((await c.wait((m) => m.type === 'reject')).why).toBe('actor');
    const bad = { ...new Emitter(studentCtx(joined)).next('slide.enter', { slide: 'x' }), seq: 0 };
    c.send({ type: 'event', e: bad });
    expect((await c.waitAll((m) => m.type === 'reject', 2))[1].why).toBe('seq');
    expect(await rows(b.sessionId)).toHaveLength(0);
    c.close();
  });

  it('mã vào phòng sai thì không nối được', async () => {
    const b = await openBuoi();
    await expect(Client.open(srv, b.sessionId, 'sai', 'student')).rejects.toThrow();
  });
});

describe('#6 phòng khởi động lại (H8)', () => {
  it('dựng lại máy chủ giữa buổi: câu trả lời đã ack vẫn còn, giáo viên nối lại thấy đủ', async () => {
    const b = await openBuoi();
    const a1 = await answerAs(8, 'thu_a');
    const a2 = await answerAs(9, 'thu_c');
    await a1.c.closeAndWait();
    await a2.c.closeAndWait();
    await srv.stop();
    srv = await startServer(PORT, persist);

    const gv = await Client.open(srv, b.sessionId, b.token, 'teacher');
    const snap = await gv.wait((m) => m.type === 'answers');
    const subs = snap.list.filter((x: any) => x.verb === 'submit');
    expect(subs.map((x: any) => [x.student, x.resp[0]])).toEqual([
      ['hs08', 'thu_a'],
      ['hs09', 'thu_c'],
    ]);
    // Học sinh nối lại: phòng còn nhớ seq đã nhận, gửi tiếp không trùng.
    const c = await Client.open(srv, a1.joined.sessionId, a1.joined.token, 'student');
    expect((await c.wait((m) => m.type === 'welcome')).lastSeq).toBe(3);
    c.send({ type: 'event', e: a1.em.next('slide.leave', { slide: 'thu_sl', ms: 4000 }) });
    await c.wait((m) => m.type === 'ack' && m.seq === 4);
    // 6 sự kiện trước khi dựng lại + `net.disconnect` phòng ghi thay hs08 (máy không báo) + 1 mới.
    const d1 = await rowsN(b.sessionId, 8);
    expect(d1).toHaveLength(8);
    expect(d1.filter((r: any) => r.verb === 'net.disconnect').map((r: any) => r.actor)).toEqual([
      'hs08',
    ]);
    c.close();
    gv.close();
  });
});

describe('kết thúc buổi', () => {
  it('kết thúc: máy đang nối nhận "ended"; không vào lại được; mã lớp hết hiệu lực', async () => {
    const b = await openBuoi();
    const a = await answerAs(13, 'thu_a');
    const r = await api(srv, `buoi/${b.sessionId}/ket-thuc`, { token: b.token });
    expect(r.status).toBe(200);
    expect(r.data.r2Key).toBe(`events/thu/${b.sessionId}.ndjson.gz`);
    expect(r.data.count).toBe(3);
    await a.c.wait((m) => m.type === 'ended');
    await expect(Client.open(srv, b.sessionId, b.token, 'teacher')).rejects.toThrow();
    expect((await api(srv, `lop/${THU_CLASS.code}`)).status).toBe(409);
    expect((await api(srv, `buoi/${b.sessionId}/ket-thuc`, { token: 'sai' })).status).toBe(401);
  });

  it('mở buổi mới thì buổi cũ của lớp tự kết thúc', async () => {
    const b1 = await openBuoi();
    const b2 = await openBuoi();
    expect(b2.sessionId).not.toBe(b1.sessionId);
    await expect(Client.open(srv, b1.sessionId, b1.token, 'teacher')).rejects.toThrow();
    const gv = await Client.open(srv, b2.sessionId, b2.token, 'teacher');
    await gv.wait((m) => m.type === 'welcome');
    gv.close();
  });
});
