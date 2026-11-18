// Mốc 8 đợt 4 (0.8.4): hàng đợi sự kiện gửi lên phòng (KIEN-TRUC mục 8.2 luật 2, 4).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionLog, type EventCtx } from './events';
import { LiveSink, MemoryLiveQueue, reconnectDelay, type LiveSocket } from './liveSink';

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

  it('mất kết nối: sự kiện xếp hàng, nối lại gửi lại đúng thứ tự seq, không mất', async () => {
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
    expect(last().sent[0]).toEqual({ type: 'hello', role: 'student', lastAck: 1 });
    expect(last().events()).toEqual([2, 3]);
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
