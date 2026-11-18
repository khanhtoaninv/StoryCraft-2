// Sự kiện học tập (docs/SU-KIEN-HOC-TAP.md, mốc 8 đợt 1): khuôn, kiểm khuôn, nơi ghi.
// Hàm thuần, không đụng DOM. Nơi ghi bền (IndexedDB) ở core/storage.ts.
import { newId } from './ids';

/** Phiên bản khuôn (A2 mục 1.5). */
export const EVENT_V = 1;

export const VERBS = [
  'session.start',
  'session.end',
  'slide.enter',
  'slide.leave',
  'task.open',
  'task.close',
  'answer',
  'submit',
  'retry',
  'reveal',
  'media.play',
  'media.stop',
  'net.connect',
  'net.disconnect',
] as const;
export type Verb = (typeof VERBS)[number];

export interface EventResult {
  ok?: boolean;
  score?: number;
  max?: number;
  resp?: unknown;
}

/** Một sự kiện học tập (A2 mục 2.1). */
export interface LearnEvent {
  v: number;
  id: string;
  seq: number;
  tc: number;
  t: number | null;
  actor: string;
  role: 'teacher' | 'student';
  school: string | null;
  class: string | null;
  session: string;
  course: string;
  rev: number;
  slide: string | null;
  layer?: string | null;
  obj?: string | null;
  q?: string | null;
  verb: Verb;
  result: EventResult | null;
  attempt: number | null;
  ms: number | null;
  x?: Record<string, unknown>;
}

/** Ngữ cảnh chung của mọi sự kiện trong một buổi (A2 mục 2.2). */
export interface EventCtx {
  actor: string;
  role: 'teacher' | 'student';
  school: string | null;
  class: string | null;
  session: string;
  course: string;
  rev: number;
}

/** Phần riêng của từng sự kiện. */
export interface EventFields {
  slide?: string | null;
  layer?: string | null;
  obj?: string | null;
  q?: string | null;
  result?: EventResult | null;
  attempt?: number | null;
  ms?: number | null;
  x?: Record<string, unknown>;
}

type Need = 'slide' | 'layer' | 'obj' | 'q' | 'resp' | 'ok' | 'attempt' | 'ms' | 'objOrLayer';
/** Trường bắt buộc thêm theo `verb` (A2 mục 3). */
const NEEDS: Record<Verb, Need[]> = {
  'session.start': [],
  'session.end': [],
  'slide.enter': ['slide'],
  'slide.leave': ['slide', 'ms'],
  'task.open': ['slide', 'layer'],
  'task.close': ['slide', 'layer', 'ms'],
  answer: ['obj', 'q', 'resp', 'attempt'],
  submit: ['obj', 'q', 'ok', 'resp', 'attempt', 'ms'],
  retry: ['objOrLayer'],
  reveal: ['objOrLayer'],
  'media.play': ['obj'],
  'media.stop': ['obj', 'ms'],
  'net.connect': [],
  'net.disconnect': [],
};

const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const strOrNull = (v: unknown) => v === null || isStr(v);

/** Kiểm một sự kiện theo khuôn A2. Trả lỗi đầu tiên gặp, hoặc null nếu hợp lệ. */
export function checkEvent(e: unknown): string | null {
  if (!e || typeof e !== 'object') return 'không phải đối tượng';
  const r = e as Record<string, unknown>;
  if (r.v !== EVENT_V) return 'v';
  if (!isStr(r.id)) return 'id';
  if (!isNum(r.seq) || r.seq < 1) return 'seq';
  if (!isNum(r.tc)) return 'tc';
  if (r.t !== null && r.t !== undefined && !isNum(r.t)) return 't';
  if (!isStr(r.actor)) return 'actor';
  if (r.role !== 'teacher' && r.role !== 'student') return 'role';
  if (!strOrNull(r.school)) return 'school';
  if (!strOrNull(r.class)) return 'class';
  if (!isStr(r.session)) return 'session';
  if (!isStr(r.course)) return 'course';
  if (!isNum(r.rev)) return 'rev';
  if (!strOrNull(r.slide)) return 'slide';
  for (const k of ['layer', 'obj', 'q']) if (r[k] !== undefined && !strOrNull(r[k])) return k;
  if (!VERBS.includes(r.verb as Verb)) return 'verb';
  if (r.result !== null && (typeof r.result !== 'object' || Array.isArray(r.result)))
    return 'result';
  if (r.attempt !== null && !(isNum(r.attempt) && r.attempt >= 1)) return 'attempt';
  if (r.ms !== null && !(isNum(r.ms) && r.ms >= 0)) return 'ms';
  if (r.x !== undefined && (typeof r.x !== 'object' || r.x === null)) return 'x';
  const res = (r.result ?? {}) as EventResult;
  for (const need of NEEDS[r.verb as Verb]) {
    const bad =
      (need === 'slide' && !isStr(r.slide)) ||
      (need === 'layer' && !isStr(r.layer)) ||
      (need === 'obj' && !isStr(r.obj)) ||
      (need === 'q' && !isStr(r.q)) ||
      (need === 'resp' && !Array.isArray(res.resp)) ||
      (need === 'ok' && typeof res.ok !== 'boolean') ||
      (need === 'attempt' && r.attempt === null) ||
      (need === 'ms' && r.ms === null) ||
      (need === 'objOrLayer' && !isStr(r.obj) && !isStr(r.layer));
    if (bad) return `${r.verb}: thiếu ${need}`;
  }
  return null;
}

/** Dựng một sự kiện từ ngữ cảnh buổi. `t` để null: máy chủ điền khi nhận (A2 mục 2.1). */
export function makeEvent(
  ctx: EventCtx,
  seq: number,
  verb: Verb,
  f: EventFields = {},
  tc: number = Date.now(),
): LearnEvent {
  const e: LearnEvent = {
    v: EVENT_V,
    id: newId('ev'),
    seq,
    tc,
    t: null,
    ...ctx,
    slide: f.slide ?? null,
    layer: f.layer ?? null,
    obj: f.obj ?? null,
    q: f.q ?? null,
    verb,
    result: f.result ?? null,
    attempt: f.attempt ?? null,
    ms: f.ms ?? null,
  };
  if (f.x) e.x = f.x;
  return e;
}

/** Nơi nhận sự kiện (thay được: IndexedDB trên máy, sau này phòng buổi dạy trên máy chủ). */
export interface EventSink {
  emit(e: LearnEvent): void;
  /** Ghi ngay các sự kiện đang chờ trong lô. */
  flush(): Promise<void>;
}

/**
 * Kho sự kiện trên máy: chỉ ghi thêm (A2 mục 1.2). Không có hàm sửa hay xóa lẻ; xóa chỉ theo hạn lưu,
 * theo cả buổi.
 */
export interface EventStore {
  append(events: LearnEvent[]): Promise<void>;
  /** Mọi sự kiện, theo thứ tự đã ghi. */
  list(): Promise<LearnEvent[]>;
  /** Xóa các buổi có sự kiện cuối cũ hơn hạn lưu. Trả số sự kiện đã xóa. */
  purgeExpired(now?: number): Promise<number>;
}

/** Hạn lưu sự kiện của bản cục bộ (A2 mục 6). */
export const EVENT_KEEP_DAYS = 90;
export const EVENT_KEEP_MS = EVENT_KEEP_DAYS * 24 * 60 * 60 * 1000;

/** Các buổi đã quá hạn: buổi có sự kiện mới nhất cũ hơn 90 ngày. */
export function expiredSessions(events: Pick<LearnEvent, 'session' | 'tc'>[], now: number) {
  const last = new Map<string, number>();
  for (const e of events) last.set(e.session, Math.max(last.get(e.session) ?? 0, e.tc));
  return new Set([...last].filter(([, tc]) => now - tc > EVENT_KEEP_MS).map(([s]) => s));
}

/** Ghi theo lô: mỗi `ms` mili giây hoặc mỗi `size` sự kiện, lúc nào tới trước (A2 mục 6). */
export class BatchSink implements EventSink {
  private buf: LearnEvent[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private writing: Promise<void> = Promise.resolve();
  constructor(
    readonly store: EventStore,
    private size = 50,
    private ms = 1000,
  ) {}
  emit(e: LearnEvent) {
    this.buf.push(e);
    if (this.buf.length >= this.size) void this.flush();
    else this.timer ??= setTimeout(() => void this.flush(), this.ms);
  }
  flush(): Promise<void> {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const batch = this.buf;
    this.buf = [];
    // Lô sau chờ lô trước để giữ đúng thứ tự ghi.
    if (batch.length)
      this.writing = this.writing.then(() => this.store.append(batch)).catch(() => undefined);
    return this.writing;
  }
}

/** Kho sự kiện trong bộ nhớ: dùng cho kiểm đơn vị và khi trình duyệt không có IndexedDB. */
export class MemoryEventStore implements EventStore {
  private rows: LearnEvent[] = [];
  async append(events: LearnEvent[]) {
    this.rows.push(...events.map((e) => structuredClone(e)));
  }
  async list() {
    return this.rows.map((e) => structuredClone(e));
  }
  async purgeExpired(now = Date.now()) {
    const old = expiredSessions(this.rows, now);
    const before = this.rows.length;
    this.rows = this.rows.filter((e) => !old.has(e.session));
    return before - this.rows.length;
  }
}

/** Sink ghi thẳng vào bộ nhớ, không theo lô: dùng cho kiểm đơn vị. */
export class MemoryEventSink implements EventSink {
  events: LearnEvent[] = [];
  emit(e: LearnEvent) {
    this.events.push(e);
  }
  async flush() {}
}

/**
 * Nhật ký một buổi: giữ ngữ cảnh, đánh `seq`, đo giờ. Player gọi `emit`; `close` phát `session.end`
 * sau khi chạy các việc cần làm trước khi kết thúc (đóng Task, rời slide).
 */
export class SessionLog {
  private seq = 0;
  private closed = false;
  private beforeClose: (() => void)[] = [];
  constructor(
    readonly ctx: EventCtx,
    private sink: EventSink,
    /** Đồng hồ (ms); kiểm tự động thay bằng đồng hồ giả. */
    readonly now: () => number = Date.now,
    /** `seq` đã dùng trước đó trong buổi (vào lại buổi trực tiếp): sự kiện mới đánh tiếp từ số này. */
    startSeq = 0,
  ) {
    this.seq = startSeq;
  }
  get isClosed() {
    return this.closed;
  }
  emit(verb: Verb, f: EventFields = {}) {
    if (this.closed) return;
    this.seq += 1;
    this.sink.emit(makeEvent(this.ctx, this.seq, verb, f, this.now()));
  }
  /** Bắt đầu buổi (A2 mục 3). */
  open(mode: 'local' | 'live') {
    this.emit('session.start', { x: { mode } });
  }
  /** Đăng ký việc chạy ngay trước `session.end`. Trả hàm hủy đăng ký. */
  onBeforeClose(fn: () => void) {
    this.beforeClose.push(fn);
    return () => {
      this.beforeClose = this.beforeClose.filter((f) => f !== fn);
    };
  }
  /** Kết thúc buổi: chỉ một lần. */
  close(reason: 'user' | 'close' | 'timeout') {
    if (this.closed) return Promise.resolve();
    for (const fn of this.beforeClose) fn();
    this.emit('session.end', { x: { reason } });
    this.closed = true;
    return this.sink.flush();
  }
}

/** Ngữ cảnh của app cục bộ (A2 mục 2.2): người dùng cục bộ, vai giáo viên, chưa có trường / lớp. */
export function localCtx(course: { id: string; rev?: number }): EventCtx {
  return {
    actor: 'local',
    role: 'teacher',
    school: null,
    class: null,
    session: newId('ses'),
    course: course.id,
    rev: course.rev ?? 1,
  };
}
