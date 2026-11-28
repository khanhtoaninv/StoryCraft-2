// Dụng cụ cho kiểm máy chủ thử: chạy `wrangler dev` thật (Worker + LiveRoom + D1 + R2 giả lập) trong
// tiến trình con, gọi HTTP và WebSocket như máy giáo viên / học sinh.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  makeEvent,
  type EventCtx,
  type EventFields,
  type SessionLog,
  type Verb,
} from '../../src/core/events';
import {
  LiveSession,
  MemoryLiveQueue,
  type LiveSocket,
  type LiveStatus,
} from '../../src/core/liveSink';
import { THU_CLASS, THU_STUDENTS } from '../src/roster';

/**
 * Đường tới `wrangler`: `node_modules` của thư mục chạy, không có thì tìm ở các thư mục cha (worktree nằm trong
 * repo chính, dùng chung `node_modules`).
 */
function wranglerPath(): string {
  let dir = process.cwd();
  for (;;) {
    const p = join(dir, 'node_modules/wrangler/bin/wrangler.js');
    if (existsSync(p)) return p;
    const up = dirname(dir);
    if (up === dir) return resolve('node_modules/wrangler/bin/wrangler.js');
    dir = up;
  }
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const WINDOWS = process.platform === 'win32';

/** Gửi tín hiệu dừng cho cả cây tiến trình của máy chủ thử. Windows dùng `taskkill /T` (luôn dừng ngay). */
function signal(child: ChildProcess, name: 'SIGTERM' | 'SIGKILL') {
  try {
    if (!WINDOWS) process.kill(-child.pid!, name);
    else if (spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], HIDDEN).status !== 0)
      child.kill(name);
  } catch {
    child.kill(name);
  }
}
const HIDDEN = { stdio: 'ignore', windowsHide: true } as const;

export interface Server {
  base: string;
  ws: string;
  stop(): Promise<void>;
  output(): string;
}

/** Chạy máy chủ thử; `persist` là thư mục dữ liệu giả lập (giữ qua lần chạy lại). */
export async function startServer(
  port: number,
  persist: string,
  /** Biến thêm của Worker (ví dụ khóa và địa chỉ của dịch vụ giả). */
  vars: Record<string, string> = {},
): Promise<Server> {
  const child = spawn(
    process.execPath,
    [
      wranglerPath(),
      'dev',
      '--config',
      'server/wrangler.toml',
      '--ip',
      '127.0.0.1',
      '--port',
      String(port),
      '--persist-to',
      persist,
      '--var',
      'THU_KIEM:1',
      ...Object.entries(vars).flatMap(([k, v]) => ['--var', `${k}:${v}`]),
    ],
    {
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
      // Nhóm tiến trình riêng để dừng cả cây. Windows không có nhóm kiểu này, và `detached` ở đó mở một cửa sổ
      // console cho mỗi lần bật.
      detached: !WINDOWS,
      windowsHide: true,
    },
  );
  let out = '';
  child.stdout.on('data', (d) => (out += String(d)));
  child.stderr.on('data', (d) => (out += String(d)));
  let exited = false;
  const exit = new Promise<void>((r) =>
    child.once('exit', () => {
      exited = true;
      r();
    }),
  );
  const base = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 90_000;
  for (;;) {
    if (exited) throw new Error(`wrangler dev dừng sớm:\n${out}`);
    if (Date.now() > deadline) throw new Error(`wrangler dev không lên sau 90 giây:\n${out}`);
    try {
      if ((await fetch(`${base}/api/thu/ping`)).ok) break;
    } catch {
      /* chưa lên */
    }
    await sleep(300);
  }
  return {
    base,
    ws: `ws://127.0.0.1:${port}`,
    output: () => out,
    async stop() {
      if (exited) return;
      // Dừng cả nhóm tiến trình (wrangler + workerd) để giải phóng cổng.
      signal(child, 'SIGTERM');
      await Promise.race([exit, sleep(10_000)]);
      if (!exited) signal(child, 'SIGKILL');
      await exit;
    },
  };
}

/* eslint-disable @typescript-eslint/no-explicit-any -- tin JSON của phòng */

export async function api(
  srv: Server,
  path: string,
  body?: unknown,
): Promise<{ status: number; data: any }> {
  const r = await fetch(`${srv.base}/api/thu/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: r.status, data: await r.json() };
}

/** Một máy nối vào phòng: giữ mọi tin nhận được, chờ được tin theo điều kiện. */
export class Client {
  msgs: any[] = [];
  /** Giờ nhận từng tin (`performance.now()`, cùng chỉ số với `msgs`): đo độ trễ. */
  at: number[] = [];
  private wake: (() => void)[] = [];
  closed = false;
  private constructor(readonly sock: WebSocket) {
    sock.addEventListener('message', (ev) => {
      this.at.push(performance.now());
      this.msgs.push(JSON.parse(String(ev.data)));
      for (const w of this.wake.splice(0)) w();
    });
    sock.addEventListener('close', () => {
      this.closed = true;
      for (const w of this.wake.splice(0)) w();
    });
  }
  /** Nối và gửi `hello`. Lỗi nếu phòng từ chối. */
  static open(srv: Server, sessionId: string, token: string, role: 'teacher' | 'student') {
    return new Promise<Client>((resolve, reject) => {
      const sock = new WebSocket(
        `${srv.ws}/api/thu/phong/${sessionId}?token=${encodeURIComponent(token)}`,
      );
      const c = new Client(sock);
      sock.addEventListener('open', () => {
        sock.send(JSON.stringify({ type: 'hello', role, lastAck: 0 }));
        resolve(c);
      });
      sock.addEventListener('error', () => reject(new Error('phòng từ chối kết nối')));
    });
  }
  send(m: unknown) {
    this.sock.send(JSON.stringify(m));
  }
  /** Các tin thỏa điều kiện; chờ tới khi đủ `n` tin (tối đa `ms`). */
  async waitAll(pred: (m: any) => boolean, n = 1, ms = 8000): Promise<any[]> {
    const end = Date.now() + ms;
    for (;;) {
      const got = this.msgs.filter(pred);
      if (got.length >= n) return got;
      if (this.closed || Date.now() > end)
        throw new Error(`chờ ${n} tin, có ${got.length}: ${JSON.stringify(this.msgs)}`);
      await new Promise<void>((r) => {
        this.wake.push(r);
        setTimeout(r, 200);
      });
    }
  }
  async wait(pred: (m: any) => boolean, ms?: number) {
    return (await this.waitAll(pred, 1, ms))[0];
  }
  close() {
    this.sock.close();
  }
  /** Đóng và chờ phòng xác nhận đóng (phòng đã chạy xong phần ghi nhận kết nối đóng). */
  async closeAndWait() {
    this.sock.close();
    for (let i = 0; i < 200 && !this.closed; i++) await sleep(25);
  }
}

/** Máy học sinh / giáo viên phát sự kiện theo khuôn (giờ máy có thể lệch). */
export class Emitter {
  seq = 0;
  constructor(
    readonly ctx: EventCtx,
    private skew = 0,
  ) {}
  next(verb: Verb, f: EventFields = {}) {
    this.seq += 1;
    return makeEvent(this.ctx, this.seq, verb, f, Date.now() + this.skew);
  }
}

export const studentCtx = (joined: any): EventCtx => ({
  actor: joined.actor,
  role: 'student',
  school: joined.school,
  class: joined.classId,
  session: joined.sessionId,
  course: joined.course,
  rev: joined.rev,
});

/**
 * Mạng giả của một máy: `cut()` cắt mọi kết nối đang mở và làm mọi lần nối sau hỏng ngay (như mất
 * Wi-Fi), `restore()` cho nối lại. Máy vẫn dùng WebSocket thật tới `wrangler dev`.
 */
export class Net {
  down = false;
  private socks: WebSocket[] = [];
  make = (url: string): LiveSocket => {
    if (this.down) {
      const dead: LiveSocket = {
        send() {},
        close() {},
        onopen: null,
        onmessage: null,
        onclose: null,
      };
      setTimeout(() => dead.onclose?.({}), 0);
      return dead;
    }
    const ws = new WebSocket(url);
    this.socks.push(ws);
    return ws as unknown as LiveSocket;
  };
  cut() {
    this.down = true;
    for (const s of this.socks.splice(0)) s.close();
  }
  restore() {
    this.down = false;
  }
}

/** Một máy học sinh dùng đúng mã của app (`LiveSession` + hàng đợi trong bộ nhớ). */
export interface LiveKid {
  n: number;
  actor: string;
  joined: any;
  live: LiveSession;
  net: Net;
  queue: MemoryLiveQueue;
  status: LiveStatus;
  /** Số lần phòng trả `welcome` (mỗi lần nối được). */
  welcomes: number;
  /** Có nhật ký buổi (sau `welcome` đầu tiên). */
  ready: Promise<SessionLog>;
  log(): SessionLog;
  /** Chờ trạng thái nối. */
  until(s: LiveStatus, ms?: number): Promise<void>;
  /** Chờ mọi sự kiện có `ack`. */
  drained(ms?: number): Promise<void>;
  /** Chờ tới lần nối được thứ `n` (đã có `welcome`) và mọi sự kiện có `ack`. */
  linked(n: number, ms?: number): Promise<void>;
}

/** Học sinh thứ `n` vào lớp (mã lớp + PIN) rồi nối phòng bằng `LiveSession`. */
export async function liveKid(
  srv: Server,
  n: number,
  o: { joined?: any; queue?: MemoryLiveQueue; net?: Net } = {},
): Promise<LiveKid> {
  const s = THU_STUDENTS[n - 1];
  let joined = o.joined;
  if (!joined) {
    const r = await api(srv, 'vao', { code: THU_CLASS.code, student: s.id, pin: s.pin });
    if (r.status !== 200) throw new Error(`vào lớp lỗi: ${JSON.stringify(r.data)}`);
    joined = r.data;
  }
  const net = o.net ?? new Net();
  const queue = o.queue ?? new MemoryLiveQueue();
  let resolveReady!: (l: SessionLog) => void;
  const ready = new Promise<SessionLog>((r) => (resolveReady = r));
  const kid: LiveKid = {
    n,
    actor: s.id,
    joined,
    net,
    queue,
    status: 'connecting',
    welcomes: 0,
    ready,
    live: new LiveSession({
      url: `${srv.ws}/api/thu/phong/${joined.sessionId}?token=${encodeURIComponent(joined.token)}`,
      queue,
      ctx: studentCtx(joined),
      makeSocket: net.make,
      onReady: (l) => resolveReady(l),
      onStatus: (st) => (kid.status = st),
      onMessage: (m) => {
        if (m.type === 'welcome') kid.welcomes += 1;
      },
    }),
    log() {
      if (!kid.live.log) throw new Error('chưa có nhật ký buổi');
      return kid.live.log;
    },
    async until(st, ms = 60_000) {
      const end = Date.now() + ms;
      while (kid.status !== st) {
        if (Date.now() > end) throw new Error(`${s.id}: chờ "${st}", đang "${kid.status}"`);
        await sleep(20);
      }
    },
    linked: async () => undefined,
    async drained(ms = 60_000) {
      const end = Date.now() + ms;
      while (kid.live.sink.unacked > 0) {
        if (Date.now() > end) throw new Error(`${s.id}: còn ${kid.live.sink.unacked} chưa ack`);
        await sleep(20);
      }
    },
  };
  kid.linked = async (n, ms = 60_000) => {
    const end = Date.now() + ms;
    while (kid.welcomes < n) {
      if (Date.now() > end) throw new Error(`${s.id}: chờ lần nối thứ ${n}, mới ${kid.welcomes}`);
      await sleep(20);
    }
    await kid.drained(ms);
  };
  await kid.live.start();
  return kid;
}

/** Câu FreeQuiz thử: chọn rồi nộp câu `q` (2 sự kiện như Player thật với câu có nút Nộp). */
export function answerQ(log: SessionLog, q: string, choice: string) {
  const base = { slide: 'thu_sl', obj: 'thu_fq', q, attempt: 1 };
  log.emit('answer', { ...base, result: { resp: [choice] } });
  log.emit('submit', {
    ...base,
    result: { ok: choice === 'thu_a', score: choice === 'thu_a' ? 1 : 0, max: 1, resp: [choice] },
    ms: 1500,
  });
}
