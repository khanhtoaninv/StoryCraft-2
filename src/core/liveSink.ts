// Gửi sự kiện học tập lên phòng buổi dạy (docs/KIEN-TRUC.md mục 8, mốc 8 đợt 4).
// Sự kiện chưa có `ack` nằm trong hàng đợi, giữ cả trong IndexedDB; mất kết nối thì tự nối lại
// sau 1, 2, 4… tối đa 10 giây rồi gửi lại theo thứ tự `seq`. Không đụng DOM ngoài WebSocket / IndexedDB.
import { SessionLog, type EventCtx, type EventSink, type LearnEvent } from './events';

/** Hàng đợi bền của các sự kiện chưa được phòng xác nhận (một buổi). */
export interface LiveQueue {
  /** Các sự kiện còn chờ của buổi, theo thứ tự `seq`. */
  load(): Promise<LearnEvent[]>;
  put(e: LearnEvent): Promise<void>;
  /** Bỏ các sự kiện đã có `ack`. */
  drop(seqs: number[]): Promise<void>;
}

/** Hàng đợi trong bộ nhớ: kiểm đơn vị, hoặc khi trình duyệt không có IndexedDB. */
export class MemoryLiveQueue implements LiveQueue {
  rows = new Map<number, LearnEvent>();
  async load() {
    return [...this.rows.values()].sort((a, b) => a.seq - b.seq).map((e) => structuredClone(e));
  }
  async put(e: LearnEvent) {
    this.rows.set(e.seq, structuredClone(e));
  }
  async drop(seqs: number[]) {
    for (const s of seqs) this.rows.delete(s);
  }
}

const LIVE_DB = 'storycraft-live';
let liveDb: Promise<IDBDatabase> | null = null;
function openLiveDb(): Promise<IDBDatabase> {
  liveDb ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(LIVE_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('queue', { keyPath: 'key' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return liveDb;
}

/**
 * Hàng đợi trong IndexedDB, cơ sở dữ liệu riêng `storycraft-live` (không nâng bản cơ sở dữ liệu của
 * trình soạn). Khóa `<buổi>|<người>|<seq>`; mỗi bản ghi chỉ có sự kiện, không có tên người.
 */
export class IdbLiveQueue implements LiveQueue {
  constructor(
    private session: string,
    private actor: string,
  ) {}
  private key(seq: number) {
    return `${this.session}|${this.actor}|${String(seq).padStart(9, '0')}`;
  }
  private async tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void) {
    const db = await openLiveDb();
    return new Promise<T | undefined>((resolve, reject) => {
      const t = db.transaction('queue', mode);
      const req = fn(t.objectStore('queue'));
      t.oncomplete = () => resolve(req ? req.result : undefined);
      t.onerror = () => reject(t.error);
    });
  }
  async load() {
    const lo = this.key(0);
    const hi = this.key(999999999);
    const rows = await this.tx<{ e: LearnEvent }[]>('readonly', (s) =>
      s.getAll(IDBKeyRange.bound(lo, hi)),
    );
    return (rows ?? []).map((r) => r.e).sort((a, b) => a.seq - b.seq);
  }
  async put(e: LearnEvent) {
    await this.tx('readwrite', (s) => void s.put({ key: this.key(e.seq), e }));
  }
  async drop(seqs: number[]) {
    if (!seqs.length) return;
    await this.tx('readwrite', (s) => {
      for (const q of seqs) s.delete(this.key(q));
    });
  }
}

/** Phần WebSocket cần dùng (thay được bằng ổ cắm giả khi kiểm đơn vị). */
export interface LiveSocket {
  send(data: string): void;
  close(): void;
  onopen: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onclose: ((ev: unknown) => void) | null;
}

/** Tin phòng gửi về (KIEN-TRUC mục 8.1). Tin khác ngoài `ack` chuyển cho màn hình qua `onMessage`. */
export type RoomMessage =
  | {
      type: 'welcome';
      serverTime: number;
      sessionId: string;
      lastSeq: number;
      [k: string]: unknown;
    }
  | { type: 'ack'; seq: number }
  | { type: 'reject'; seq: number; why: string }
  | { type: string; [k: string]: unknown };

export type LiveStatus = 'connecting' | 'open' | 'closed';

/** Chờ trước lần nối lại thứ `n` (đếm từ 0): 1, 2, 4, 8 rồi 10 giây (KIEN-TRUC mục 8.2 luật 4). */
export const reconnectDelay = (n: number) => Math.min(1000 * 2 ** n, 10_000);

export interface LiveSinkOptions {
  /** Địa chỉ WebSocket của phòng (gồm mã vào phòng). */
  url: string;
  /** Vai trò, gửi trong tin `hello`. */
  role: 'teacher' | 'student';
  queue: LiveQueue;
  makeSocket?: (url: string) => LiveSocket;
  onMessage?: (m: RoomMessage) => void;
  onStatus?: (s: LiveStatus) => void;
  /** Số sự kiện chờ `ack` vừa đổi. */
  onPending?: (n: number) => void;
  /** Hẹn giờ (kiểm đơn vị thay bằng đồng hồ giả). */
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (t: unknown) => void;
}

/**
 * Nơi nhận sự kiện của một buổi trực tiếp. `emit` đưa sự kiện vào hàng đợi (bộ nhớ + bền) và gửi
 * nếu đang nối; `ack` của phòng mới gỡ sự kiện khỏi hàng đợi.
 */
export class LiveSink implements EventSink {
  private pending = new Map<number, LearnEvent>();
  private ws: LiveSocket | null = null;
  private open = false;
  private stopped = false;
  private tries = 0;
  private timer: unknown = null;
  private saving: Promise<void> = Promise.resolve();
  /** `seq` lớn nhất đã có `ack`. */
  lastAck = 0;
  status: LiveStatus = 'closed';
  constructor(private o: LiveSinkOptions) {}

  /** Nạp lại hàng đợi bền (sự kiện chưa gửi của lần trước) rồi nối. */
  async start() {
    try {
      for (const e of await this.o.queue.load()) this.pending.set(e.seq, e);
    } catch {
      /* không đọc được hàng đợi bền (trình duyệt chặn IndexedDB): chỉ giữ trong bộ nhớ */
    }
    this.o.onPending?.(this.pending.size);
    this.connect();
  }

  /** Số sự kiện còn chờ `ack`. */
  get unacked() {
    return this.pending.size;
  }
  /** Đã dừng hẳn (không nối lại nữa). */
  get isStopped() {
    return this.stopped;
  }
  /** `seq` lớn nhất đang có trong hàng đợi (0 nếu trống). */
  get maxSeq() {
    return Math.max(0, ...this.pending.keys());
  }

  emit(e: LearnEvent) {
    this.pending.set(e.seq, e);
    this.saving = this.saving.then(() => this.o.queue.put(e)).catch(() => undefined);
    this.o.onPending?.(this.pending.size);
    if (this.open) this.send(e);
  }

  /** Chờ hàng đợi ghi bền xong (không chờ `ack`). */
  flush() {
    return this.saving;
  }

  /** Dừng hẳn: không nối lại nữa. Hàng đợi bền giữ nguyên. */
  stop() {
    this.stopped = true;
    if (this.timer !== null) (this.o.clearTimer ?? clearTimeout)(this.timer as number);
    this.timer = null;
    this.ws?.close();
  }

  /** Gửi một tin bất kỳ lên phòng (khi đang nối). Trả false nếu chưa nối. */
  post(msg: Record<string, unknown>) {
    if (!this.open || !this.ws) return false;
    this.ws.send(JSON.stringify(msg));
    return true;
  }

  private send(e: LearnEvent) {
    this.ws?.send(JSON.stringify({ type: 'event', e }));
  }

  private setStatus(s: LiveStatus) {
    this.status = s;
    this.o.onStatus?.(s);
  }

  private connect() {
    if (this.stopped) return;
    this.setStatus('connecting');
    const make = this.o.makeSocket ?? ((u: string) => new WebSocket(u) as unknown as LiveSocket);
    let ws: LiveSocket;
    try {
      ws = make(this.o.url);
    } catch {
      this.retry();
      return;
    }
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.open = true;
      this.tries = 0;
      // Gửi lại mọi sự kiện chưa có ack theo đúng thứ tự seq, rồi mới `hello`: lúc trả `welcome`
      // phòng đã nhận đủ hàng đợi (kể cả `net.disconnect` máy tự ghi lúc mất mạng).
      for (const seq of [...this.pending.keys()].sort((a, b) => a - b))
        this.send(this.pending.get(seq)!);
      ws.send(JSON.stringify({ type: 'hello', role: this.o.role, lastAck: this.lastAck }));
      this.setStatus('open');
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      let m: RoomMessage;
      try {
        m = JSON.parse(String(ev.data)) as RoomMessage;
      } catch {
        return;
      }
      if (m.type === 'ack') {
        const seq = (m as { seq: number }).seq;
        if (this.pending.delete(seq)) {
          this.saving = this.saving.then(() => this.o.queue.drop([seq])).catch(() => undefined);
          this.o.onPending?.(this.pending.size);
        }
        this.lastAck = Math.max(this.lastAck, seq);
      }
      this.o.onMessage?.(m);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.open = false;
      this.setStatus('closed');
      this.retry();
    };
  }

  private retry() {
    if (this.stopped) return;
    const ms = reconnectDelay(this.tries);
    this.tries += 1;
    this.timer = (this.o.setTimer ?? setTimeout)(() => {
      this.timer = null;
      this.connect();
    }, ms);
  }
}

export interface LiveSessionOptions extends Omit<LiveSinkOptions, 'role'> {
  /** Ngữ cảnh buổi của máy này (vai trò lấy từ đây). */
  ctx: EventCtx;
  /** Nhật ký buổi sẵn sàng (sau `welcome` đầu tiên). `resumed`: vào lại buổi đã có sự kiện. */
  onReady?: (log: SessionLog, resumed: boolean) => void;
  /** Đồng hồ của nhật ký (kiểm đơn vị thay bằng đồng hồ giả). */
  now?: () => number;
}

/**
 * Một máy trong buổi trực tiếp: `LiveSink` + nhật ký buổi + sự kiện mạng (SU-KIEN-HOC-TAP mục 3).
 * - `welcome` đầu tiên dựng `SessionLog`, `seq` đánh tiếp từ số lớn nhất phòng đã giữ hoặc còn chờ.
 * - Mỗi `welcome` (nối được) ghi đúng một `net.connect` (`again`: đã từng nối trong buổi).
 * - Mỗi lần mất kết nối sau khi đã nối ghi đúng một `net.disconnect` (`by: "client"`), xếp hàng và gửi
 *   khi nối lại. Máy chết hẳn (đóng tab, hết pin) thì phòng ghi thay (`by: "server"`).
 * - Tin `ended` (buổi kết thúc): dừng hẳn, không ghi mất kết nối.
 */
export class LiveSession {
  readonly sink: LiveSink;
  log: SessionLog | null = null;
  private linked = false;
  private ended = false;
  constructor(private o: LiveSessionOptions) {
    this.sink = new LiveSink({
      ...o,
      role: o.ctx.role,
      onMessage: (m) => this.onMessage(m),
      onStatus: (s) => this.onStatus(s),
    });
  }

  start() {
    return this.sink.start();
  }
  stop() {
    this.sink.stop();
  }

  private onMessage(m: RoomMessage) {
    if (m.type === 'welcome') {
      let again = true;
      if (!this.log) {
        const last = Math.max(Number(m.lastSeq) || 0, this.sink.maxSeq);
        this.log = new SessionLog(this.o.ctx, this.sink, this.o.now ?? Date.now, last);
        again = last > 0;
        this.o.onReady?.(this.log, again);
      }
      this.linked = true;
      this.log.emit('net.connect', { x: { again } });
    }
    if (m.type === 'ended') {
      this.ended = true;
      this.sink.stop();
    }
    this.o.onMessage?.(m);
  }

  private onStatus(s: LiveStatus) {
    if (s === 'closed' && this.linked) {
      this.linked = false;
      if (!this.ended && !this.sink.isStopped)
        this.log?.emit('net.disconnect', { x: { by: 'client' } });
    }
    this.o.onStatus?.(s);
  }
}
