// Mốc 8 đợt 1 (0.8.1): lớp sự kiện cục bộ. Thước đo #1, #2, #6 (DE-XUAT-KE-HOACH-MOC-8 mục 5).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BatchSink,
  checkEvent,
  EVENT_KEEP_MS,
  makeEvent,
  MemoryEventSink,
  MemoryEventStore,
  SessionLog,
  VERBS,
  type EventCtx,
  type LearnEvent,
} from './events';

/** Các ví dụ JSON của chuẩn sự kiện (docs/SU-KIEN-HOC-TAP.md mục 5). */
function docExamples(): LearnEvent[] {
  const doc = readFileSync(join(process.cwd(), 'docs', 'SU-KIEN-HOC-TAP.md'), 'utf8');
  const sec = doc.slice(doc.indexOf('## 5.'));
  const block = sec.slice(
    sec.indexOf('```json') + 7,
    sec.indexOf('```', sec.indexOf('```json') + 7),
  );
  return block
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l) as LearnEvent);
}

const ctx: EventCtx = {
  actor: 'local',
  role: 'teacher',
  school: null,
  class: null,
  session: 'ses_1',
  course: 'crs_1',
  rev: 1,
};
const DAY = 24 * 60 * 60 * 1000;

describe('#1 khuôn sự kiện: checkEvent', () => {
  const examples = docExamples();
  it('đủ 14 ví dụ, mỗi verb một ví dụ, và cả 14 qua kiểm khuôn', () => {
    expect(examples).toHaveLength(14);
    expect(new Set(examples.map((e) => e.verb))).toEqual(new Set(VERBS));
    for (const e of examples) expect(checkEvent(e), e.verb).toBeNull();
  });

  /** Mỗi verb một ca từ chối: bỏ một trường bắt buộc. */
  const breakers: Record<string, (e: Record<string, unknown>) => void> = {
    'session.start': (e) => delete e.session,
    'session.end': (e) => (e.actor = ''),
    'slide.enter': (e) => (e.slide = null),
    'slide.leave': (e) => (e.ms = null),
    'task.open': (e) => (e.layer = null),
    'task.close': (e) => (e.ms = null),
    answer: (e) => (e.attempt = null),
    submit: (e) => ((e.result as Record<string, unknown>).ok = undefined),
    retry: (e) => {
      e.obj = null;
      e.layer = null;
    },
    reveal: (e) => {
      e.obj = null;
      e.layer = null;
    },
    'media.play': (e) => (e.obj = null),
    'media.stop': (e) => (e.ms = null),
    'net.connect': (e) => (e.role = 'guest'),
    'net.disconnect': (e) => (e.v = 2),
  };
  it('mỗi verb có ít nhất một ca bị từ chối khi thiếu / sai trường bắt buộc', () => {
    expect(Object.keys(breakers).sort()).toEqual([...VERBS].sort());
    for (const ex of examples) {
      const bad = structuredClone(ex) as unknown as Record<string, unknown>;
      breakers[ex.verb](bad);
      expect(checkEvent(bad), ex.verb).not.toBeNull();
    }
    expect(checkEvent({ ...examples[0], verb: 'jump' })).toBe('verb');
    expect(checkEvent(null)).not.toBeNull();
  });

  it('makeEvent dựng sự kiện hợp khuôn, t = null (máy chủ điền)', () => {
    const e = makeEvent(ctx, 1, 'slide.enter', { slide: 's1', x: { from: null } }, 1000);
    expect(checkEvent(e)).toBeNull();
    expect(e).toMatchObject({
      v: 1,
      seq: 1,
      tc: 1000,
      t: null,
      actor: 'local',
      verb: 'slide.enter',
    });
    expect(e.id).toMatch(/^ev_/);
  });
});

describe('#2 kho chỉ ghi thêm', () => {
  it('giao diện kho chỉ có ghi thêm, đọc, xóa theo hạn; không có sửa / xóa lẻ', () => {
    const names = (o: object) =>
      Object.getOwnPropertyNames(Object.getPrototypeOf(o)).filter((n) => n !== 'constructor');
    expect(names(new MemoryEventStore()).sort()).toEqual(['append', 'list', 'purgeExpired']);
  });
  it('ghi thêm giữ đúng thứ tự', async () => {
    const store = new MemoryEventStore();
    await store.append([makeEvent(ctx, 1, 'session.start', {}, 1)]);
    await store.append([makeEvent(ctx, 2, 'session.end', {}, 2)]);
    expect((await store.list()).map((e) => e.seq)).toEqual([1, 2]);
  });
});

describe('#6 hạn lưu 90 ngày', () => {
  it('buổi 91 ngày tuổi bị xóa, buổi 89 ngày còn; xóa theo cả buổi', async () => {
    const now = 1_800_000_000_000;
    const store = new MemoryEventStore();
    const at = (session: string, seq: number, tc: number) =>
      makeEvent({ ...ctx, session }, seq, 'slide.enter', { slide: 's1' }, tc);
    await store.append([
      at('old', 1, now - 92 * DAY),
      at('old', 2, now - 91 * DAY),
      at('young', 1, now - 89 * DAY),
      // Buổi kéo dài qua hạn: sự kiện cuối còn trong hạn nên giữ cả buổi.
      at('span', 1, now - 95 * DAY),
      at('span', 2, now - 10 * DAY),
    ]);
    expect(await store.purgeExpired(now)).toBe(2);
    expect((await store.list()).map((e) => e.session)).toEqual(['young', 'span', 'span']);
    expect(EVENT_KEEP_MS).toBe(90 * DAY);
  });
});

describe('ghi theo lô và nhật ký buổi', () => {
  afterEach(() => vi.useRealTimers());
  it('ghi theo lô: đủ 50 sự kiện thì ghi ngay, chưa đủ thì ghi sau 1 giây', async () => {
    vi.useFakeTimers();
    const store = new MemoryEventStore();
    const sink = new BatchSink(store);
    for (let i = 1; i <= 50; i++) sink.emit(makeEvent(ctx, i, 'slide.enter', { slide: 's' }));
    await vi.advanceTimersByTimeAsync(0);
    expect(await store.list()).toHaveLength(50);
    sink.emit(makeEvent(ctx, 51, 'slide.enter', { slide: 's' }));
    await vi.advanceTimersByTimeAsync(900);
    expect(await store.list()).toHaveLength(50);
    await vi.advanceTimersByTimeAsync(200);
    expect(await store.list()).toHaveLength(51);
  });
  it('nhật ký buổi: seq tăng từ 1; đóng buổi chạy việc trước rồi mới session.end; đóng một lần', async () => {
    let t = 100;
    const sink = new MemoryEventSink();
    const log = new SessionLog(ctx, sink, () => t);
    log.open('local');
    log.onBeforeClose(() => log.emit('slide.leave', { slide: 's1', ms: 5 }));
    t = 200;
    await log.close('user');
    await log.close('close');
    log.emit('slide.enter', { slide: 's1' });
    expect(sink.events.map((e) => [e.seq, e.verb, e.tc])).toEqual([
      [1, 'session.start', 100],
      [2, 'slide.leave', 200],
      [3, 'session.end', 200],
    ]);
    expect(sink.events[2].x).toEqual({ reason: 'user' });
    for (const e of sink.events) expect(checkEvent(e)).toBeNull();
  });
});
