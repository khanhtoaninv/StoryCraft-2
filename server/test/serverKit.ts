// Dụng cụ cho kiểm máy chủ thử: chạy `wrangler dev` thật (Worker + LiveRoom + D1 + R2 giả lập) trong
// tiến trình con, gọi HTTP và WebSocket như máy giáo viên / học sinh.
import { spawn } from 'node:child_process';
import { makeEvent, type EventCtx, type EventFields, type Verb } from '../../src/core/events';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface Server {
  base: string;
  ws: string;
  stop(): Promise<void>;
  output(): string;
}

/** Chạy máy chủ thử; `persist` là thư mục dữ liệu giả lập (giữ qua lần chạy lại). */
export async function startServer(port: number, persist: string): Promise<Server> {
  const child = spawn(
    process.execPath,
    [
      'node_modules/wrangler/bin/wrangler.js',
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
    ],
    {
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true,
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
      try {
        process.kill(-child.pid!, 'SIGTERM');
      } catch {
        child.kill('SIGTERM');
      }
      await Promise.race([exit, sleep(10_000)]);
      if (!exited)
        try {
          process.kill(-child.pid!, 'SIGKILL');
        } catch {
          /* đã dừng */
        }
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
  private wake: (() => void)[] = [];
  closed = false;
  private constructor(readonly sock: WebSocket) {
    sock.addEventListener('message', (ev) => {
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
