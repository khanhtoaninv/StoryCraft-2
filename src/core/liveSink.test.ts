// Mốc 8 đợt 4 (0.8.4): hàng đợi sự kiện gửi lên phòng (KIEN-TRUC mục 8.2 luật 2, 4).
// Đợt 5 (0.8.5): gửi lại hàng đợi trước `hello`; `LiveSession` ghi `net.connect` / `net.disconnect`.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionLog, type EventCtx, type LearnEvent } from './events';
import {
  LiveSession,
  LiveSink,
  MemoryLiveQueue,
  reconnectDelay,
  type LiveSocket,
} from './liveSink';

/** Ổ cắm giả: ghi lại tin đã gửi; kiểm điều khiển mở / đóng / tin đến. */
class FakeSocket implements LiveSocket {
  sent: Record<string, unknown>[] = [];
  closed = false;
  onopen: ((ev: unknown) => void) | null = null;
  onmessage: ((ev: { data: unknown }) => void) | null = null;
  onclose: ((ev: unknown) => void) | null = null;
  send(data: string) {
    this.sent.push(JSON.parse(data));
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    this.onclose?.({});
  }
  /** Phòng gửi một tin. */
  recv(m: Record<string, unknown>) {
    this.onmessage?.({ data: JSON.stringify(m) });
  }
  events() {
    return this.sent.filter((m) => m.type === 'event').map((m) => (m.e as { seq: number }).seq);
  }
}

const ctx: EventCtx = {
  actor: 'hs01',
  role: 'student',
  school: 'truong_thu',
  class: 'lop_thu',
  session: 'ses_1',
  course: 'thu_chon_mot',
  rev: 1,
};

function setup(queue = new MemoryLiveQueue()) {
  const sockets: FakeSocket[] = [];
  const sink = new LiveSink({
    url: 'ws://phong',
    role: 'student',
    queue,
    makeSocket: () => {
      const s = new FakeSocket();
      sockets.push(s);
      return s;
    },
  });
  const log = new SessionLog(ctx, sink, () => 1000);
  const last = () => sockets[sockets.length - 1];
  return { sink, log, queue, sockets, last };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('LiveSink', () => {
  it('nối xong gửi hello rồi sự kiện; ack mới gỡ khỏi hàng đợi bền', async () => {
    const { sink, log, queue, last } = setup();
    await sink.start();
    last().onopen?.({});
    expect(last().sent[0]).toEqual({ type: 'hello', role: 'student', lastAck: 0 });
    log.emit('slide.enter', { slide: 's1' });
    log.emit('answer', { slide: 's1', obj: 'fq', q: 'q1', result: { resp: ['a'] }, attempt: 1 });
    await sink.flush();
    expect(last().events()).toEqual([1, 2]);
    expect([...queue.rows.keys()]).toEqual([1, 2]);
    last().recv({ type: 'ack', seq: 1 });
    await sink.flush();
    expect(sink.unacked).toBe(1);
    expect([...queue.rows.keys()]).toEqual([2]);
    expect(sink.lastAck).toBe(1);
  });

  it('mất kết nối: sự kiện xếp hàng, nối lại gửi lại đúng thứ tự seq rồi mới hello, không mất', async () => {
    const { sink, log, last, sockets } = setup();
    await sink.start();
    last().onopen?.({});
    log.emit('slide.enter', { slide: 's1' });
    last().recv({ type: 'ack', seq: 1 });
    last().close(); // mất mạng
    log.emit('answer', { slide: 's1', obj: 'fq', q: 'q1', result: { resp: ['b'] }, attempt: 1 });
    log.emit('submit', {
      slide: 's1',
      obj: 'fq',
      q: 'q1',
      result: { ok: false, resp: ['b'] },
      attempt: 1,
      ms: 10,
    });
    expect(sink.unacked).toBe(2);
    vi.advanceTimersByTime(1000);
    expect(sockets).toHaveLength(2);
    last().onopen?.({});
    expect(last().events()).toEqual([2, 3]);
    expect(last().sent.map((m) => m.type)).toEqual(['event', 'event', 'hello']);
    expect(last().sent[2]).toEqual({ type: 'hello', role: 'student', lastAck: 1 });
  });

  it('nối lại sau 1, 2, 4, 8 rồi tối đa 10 giây; nối được thì đếm lại từ 1 giây', async () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(reconnectDelay)).toEqual([
      1000, 2000, 4000, 8000, 10000, 10000, 10000,
    ]);
    const { sink, sockets, last } = setup();
    await sink.start();
    const waits: number[] = [];
    for (let i = 0; i < 6; i++) {
      last().close();
      const n = sockets.length;
      let ms = 0;
      while (sockets.length === n) {
        vi.advanceTimersByTime(500);
        ms += 500;
      }
      waits.push(ms);
    }
    expect(waits).toEqual([1000, 2000, 4000, 8000, 10000, 10000]);
    last().onopen?.({});
    last().close();
    vi.advanceTimersByTime(999);
    const n = sockets.length;
    vi.advanceTimersByTime(1);
    expect(sockets.length).toBe(n + 1);
  });

  it('tải lại trang: hàng đợi bền nạp lại và gửi khi nối; seq mới đánh tiếp', async () => {
    const queue = new MemoryLiveQueue();
    const first = setup(queue);
    await first.sink.start();
    first.log.emit('slide.enter', { slide: 's1' });
    first.log.emit('slide.leave', { slide: 's1', ms: 5 });
    await first.sink.flush();
    first.sink.stop();

    const again = setup(queue);
    await again.sink.start();
    expect(again.sink.unacked).toBe(2);
    expect(again.sink.maxSeq).toBe(2);
    again.last().onopen?.({});
    expect(again.last().events()).toEqual([1, 2]);
    const log = new SessionLog(ctx, again.sink, () => 1000, again.sink.maxSeq);
    log.emit('slide.enter', { slide: 's1' });
    expect(again.last().events()).toEqual([1, 2, 3]);
  });

  it('dừng hẳn thì không nối lại', async () => {
    const { sink, sockets, last } = setup();
    await sink.start();
    last().onopen?.({});
    sink.stop();
    vi.advanceTimersByTime(60_000);
    expect(sockets).toHaveLength(1);
  });

  it('tin khác ack chuyển cho màn hình', async () => {
    const got: unknown[] = [];
    const s = new FakeSocket();
    const sink = new LiveSink({
      url: 'ws://phong',
      role: 'teacher',
      queue: new MemoryLiveQueue(),
      makeSocket: () => s,
      onMessage: (m) => got.push(m.type),
    });
    await sink.start();
    s.onopen?.({});
    s.recv({ type: 'welcome', serverTime: 1, sessionId: 'ses_1', lastSeq: 0 });
    s.recv({ type: 'answer', student: 'hs01' });
    expect(got).toEqual(['welcome', 'answer']);
  });
});

describe('LiveSession: sự kiện mạng (SU-KIEN-HOC-TAP mục 3, KIEN-TRUC 8.2 luật 5)', () => {
  function liveSetup(queue = new MemoryLiveQueue()) {
    const sockets: FakeSocket[] = [];
    const ready: boolean[] = [];
    const got: string[] = [];
    const live = new LiveSession({
      url: 'ws://phong',
      queue,
      ctx,
      now: () => 1000,
      makeSocket: () => {
        const s = new FakeSocket();
        sockets.push(s);
        return s;
      },
      onReady: (_l, resumed) => ready.push(resumed),
      onMessage: (m) => got.push(m.type),
    });
    const last = () => sockets[sockets.length - 1];
    /** Mọi sự kiện máy đã phát (theo hàng đợi + đã gửi), không lặp, theo seq. */
    const all = () => {
      const m = new Map<number, LearnEvent>();
      for (const s of sockets)
        for (const x of s.sent)
          if (x.type === 'event') m.set((x.e as LearnEvent).seq, x.e as LearnEvent);
      for (const e of queue.rows.values()) m.set(e.seq, e);
      return [...m.values()].sort((a, b) => a.seq - b.seq);
    };
    const net = () =>
      all()
        .filter((e) => e.verb.startsWith('net.'))
        .map((e) => [e.seq, e.verb, e.x]);
    const welcome = (lastSeq = 0) =>
      last().recv({ type: 'welcome', serverTime: 1, sessionId: 'ses_1', lastSeq });
    return { live, queue, sockets, last, ready, got, all, net, welcome };
  }

  it('vào phòng: welcome dựng nhật ký, ghi một net.connect (again = false)', async () => {
    const t = liveSetup();
    await t.live.start();
    t.last().onopen?.({});
    expect(t.live.log).toBeNull();
    t.welcome();
    expect(t.ready).toEqual([false]);
    expect(t.net()).toEqual([[1, 'net.connect', { again: false }]]);
    expect(t.got).toEqual(['welcome']);
  });

  it('mỗi lần mất mạng đúng một net.disconnect (client) dù nối hỏng nhiều lần; nối lại một net.connect (again)', async () => {
    const t = liveSetup();
    await t.live.start();
    t.last().onopen?.({});
    t.welcome();
    t.last().close(); // mất mạng lần 1
    t.live.log!.emit('answer', {
      slide: 's1',
      obj: 'fq',
      q: 'q1',
      result: { resp: ['a'] },
      attempt: 1,
    });
    vi.advanceTimersByTime(1000);
    t.last().close(); // nối lại hỏng
    vi.advanceTimersByTime(2000);
    t.last().onopen?.({});
    // Hàng đợi (net.disconnect lúc mất, câu trả lời lúc mất) gửi trước hello.
    expect(t.last().sent.map((m) => m.type)).toEqual(['event', 'event', 'event', 'hello']);
    t.welcome(3);
    t.last().close(); // mất mạng lần 2
    vi.advanceTimersByTime(1000);
    t.last().onopen?.({});
    t.welcome(5);
    expect(t.net()).toEqual([
      [1, 'net.connect', { again: false }],
      [2, 'net.disconnect', { by: 'client' }],
      [4, 'net.connect', { again: true }],
      [5, 'net.disconnect', { by: 'client' }],
      [6, 'net.connect', { again: true }],
    ]);
    expect(t.all().map((e) => e.seq)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(t.ready).toEqual([false]);
  });

  it('tải lại trang: seq đánh tiếp từ lastSeq của phòng, net.connect again = true', async () => {
    const t = liveSetup();
    await t.live.start();
    t.last().onopen?.({});
    t.welcome(7);
    expect(t.ready).toEqual([true]);
    expect(t.net()).toEqual([[8, 'net.connect', { again: true }]]);
  });

  it('nối được nhưng đóng trước welcome: không ghi gì', async () => {
    const t = liveSetup();
    await t.live.start();
    t.last().onopen?.({});
    t.last().close();
    vi.advanceTimersByTime(1000);
    t.last().onopen?.({});
    t.welcome();
    expect(t.net()).toEqual([[1, 'net.connect', { again: false }]]);
  });

  it('buổi kết thúc (tin ended) hoặc đóng màn: dừng, không ghi net.disconnect, không nối lại', async () => {
    const t = liveSetup();
    await t.live.start();
    t.last().onopen?.({});
    t.welcome();
    t.last().recv({ type: 'ended' });
    t.last().close();
    vi.advanceTimersByTime(60_000);
    expect(t.sockets).toHaveLength(1);
    expect(t.net()).toEqual([[1, 'net.connect', { again: false }]]);
    expect(t.got).toEqual(['welcome', 'ended']);

    const u = liveSetup();
    await u.live.start();
    u.last().onopen?.({});
    u.welcome();
    u.live.stop();
    vi.advanceTimersByTime(60_000);
    expect(u.sockets).toHaveLength(1);
    expect(u.net()).toEqual([[1, 'net.connect', { again: false }]]);
  });
});
