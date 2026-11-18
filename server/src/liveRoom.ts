// Phòng buổi dạy (KIEN-TRUC mục 8; mốc 8 đợt 4, bản chạy thử). Mỗi buổi một Durable Object.
// - Nhận sự kiện của máy học sinh / giáo viên qua WebSocket (ngủ đông được: Hibernation API).
// - Gán `t` theo giờ phòng (H5), ghi vào bộ nhớ bền SQLite của phòng rồi mới trả `ack` (H8).
// - Bỏ trùng theo `actor + seq` nhưng vẫn trả `ack` (luật 8.2.1). Báo câu trả lời cho giáo viên ngay.
import { DurableObject } from 'cloudflare:workers';
import { checkEvent, type LearnEvent } from '../../src/core/events';
import { THU_COURSE } from './roster';
import type { Env } from './index';

interface Att {
  role: 'teacher' | 'student';
  actor: string;
}

/** Hẹn giờ tự xóa phòng sau khi buổi kết thúc (KIEN-TRUC mục 4.4). */
const KEEP_AFTER_END_MS = 7 * 24 * 60 * 60 * 1000;

const ANSWER_VERBS = new Set(['answer', 'submit']);

export class LiveRoom extends DurableObject<Env> {
  private sql: SqlStorage;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    this.sql.exec(
      `CREATE TABLE IF NOT EXISTS events (actor TEXT NOT NULL, seq INTEGER NOT NULL, t INTEGER NOT NULL,
         verb TEXT NOT NULL, obj TEXT, q TEXT, json TEXT NOT NULL, PRIMARY KEY (actor, seq))`,
    );
  }

  private meta(k: string): string | null {
    const rows = this.sql.exec<{ v: string }>('SELECT v FROM meta WHERE k = ?', k).toArray();
    return rows[0]?.v ?? null;
  }
  private setMeta(k: string, v: string) {
    this.sql.exec('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)', k, v);
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const session = req.headers.get('x-sc-session');
    if (session && !this.meta('session')) {
      this.setMeta('session', session);
      this.setMeta('class', req.headers.get('x-sc-class') ?? '');
    }
    if (url.pathname === '/end') return Response.json(await this.end());
    if (this.meta('ended')) return new Response('Buổi đã kết thúc.', { status: 410 });
    if (req.headers.get('Upgrade') !== 'websocket')
      return new Response('Cần WebSocket.', { status: 426 });
    const role = req.headers.get('x-sc-role') === 'teacher' ? 'teacher' : 'student';
    const actor = req.headers.get('x-sc-actor') ?? '';
    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    this.ctx.acceptWebSocket(server, [role]);
    server.serializeAttachment({ role, actor } satisfies Att);
    if (role === 'student') await this.pushRoster();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const att = ws.deserializeAttachment() as Att;
    let m: { type?: string; e?: unknown };
    try {
      m = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw));
    } catch {
      return;
    }
    if (m.type === 'hello') await this.hello(ws, att);
    else if (m.type === 'event') await this.onEvent(ws, att, m.e);
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string) {
    const att = ws.deserializeAttachment() as Att | null;
    try {
      ws.close(code === 1005 ? 1000 : code, reason);
    } catch {
      /* đã đóng */
    }
    if (att?.role === 'student') await this.pushRoster(ws);
  }

  /** Vào hoặc nối lại: báo giờ phòng và `seq` lớn nhất phòng đã giữ của người này. */
  private async hello(ws: WebSocket, att: Att) {
    const last = this.sql
      .exec<{ m: number | null }>('SELECT MAX(seq) AS m FROM events WHERE actor = ?', att.actor)
      .one().m;
    ws.send(
      JSON.stringify({
        type: 'welcome',
        serverTime: Date.now(),
        sessionId: this.meta('session'),
        course: THU_COURSE.id,
        rev: THU_COURSE.rev,
        lastSeq: last ?? 0,
      }),
    );
    if (att.role === 'teacher') {
      ws.send(JSON.stringify(await this.rosterMsg()));
      ws.send(JSON.stringify({ type: 'answers', list: this.answers() }));
    }
  }

  private async onEvent(ws: WebSocket, att: Att, raw: unknown) {
    const e = raw as LearnEvent;
    const why =
      checkEvent(raw) ??
      (e.actor !== att.actor
        ? 'actor'
        : e.role !== att.role
          ? 'role'
          : e.session !== this.meta('session')
            ? 'session'
            : null);
    if (why) {
      const seq = raw && typeof raw === 'object' ? ((raw as { seq?: unknown }).seq ?? null) : null;
      ws.send(JSON.stringify({ type: 'reject', seq, why }));
      return;
    }
    const t = Date.now();
    const stored: LearnEvent = { ...e, t };
    // Ghi bền trước: các tin gửi đi (ack) bị giữ lại tới khi bộ nhớ bền xác nhận ghi (output gate).
    const cur = this.sql.exec(
      'INSERT OR IGNORE INTO events (actor, seq, t, verb, obj, q, json) VALUES (?, ?, ?, ?, ?, ?, ?)',
      e.actor,
      e.seq,
      t,
      e.verb,
      e.obj ?? null,
      e.q ?? null,
      JSON.stringify(stored),
    );
    const fresh = cur.rowsWritten > 0;
    ws.send(JSON.stringify({ type: 'ack', seq: e.seq }));
    if (!fresh) return; // trùng: đã ghi, chỉ trả ack
    if (ANSWER_VERBS.has(e.verb)) {
      const msg = JSON.stringify({ type: 'answer', ...answerOf(stored) });
      for (const t of this.ctx.getWebSockets('teacher')) t.send(msg);
    }
    // Bản thử ghi từng sự kiện vào D1 để kiểm; D1 lỗi thì sự kiện vẫn còn trong phòng.
    await this.env.DB.prepare(
      `INSERT OR IGNORE INTO events (session_id, actor, seq, verb, t, tc, obj, q, data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        e.session,
        e.actor,
        e.seq,
        e.verb,
        t,
        e.tc,
        e.obj ?? null,
        e.q ?? null,
        JSON.stringify(stored),
      )
      .run()
      .catch(() => undefined);
  }

  /** Mọi câu trả lời đã nhận, theo thứ tự nhận (giáo viên vào / nối lại thấy đủ). */
  private answers() {
    return this.sql
      .exec<{ json: string }>(
        `SELECT json FROM events WHERE verb IN ('answer', 'submit') ORDER BY t, rowid`,
      )
      .toArray()
      .map((r) => answerOf(JSON.parse(r.json) as LearnEvent));
  }

  private async rosterMsg(skip?: WebSocket) {
    const online = new Set(
      this.ctx
        .getWebSockets('student')
        .filter((w) => w !== skip)
        .map((w) => (w.deserializeAttachment() as Att).actor),
    );
    const rows = await this.env.DB.prepare(
      'SELECT id, display_name AS name FROM students WHERE class_id = ? ORDER BY id',
    )
      .bind(this.meta('class') ?? '')
      .all<{ id: string; name: string }>();
    return {
      type: 'roster',
      students: rows.results.map((r) => ({ id: r.id, name: r.name, online: online.has(r.id) })),
    };
  }

  private async pushRoster(skip?: WebSocket) {
    const teachers = this.ctx.getWebSockets('teacher');
    if (!teachers.length) return;
    const msg = JSON.stringify(await this.rosterMsg(skip));
    for (const t of teachers) t.send(msg);
  }

  /** Kết thúc buổi: chép nhật ký thô sang R2, đóng mọi kết nối, hẹn giờ xóa phòng. */
  private async end() {
    const session = this.meta('session') ?? 'khong-ro';
    const key = `events/thu/${session}.ndjson.gz`;
    if (!this.meta('ended')) {
      const rows = this.sql
        .exec<{ json: string }>('SELECT json FROM events ORDER BY t, rowid')
        .toArray();
      const text = rows.map((r) => r.json).join('\n') + (rows.length ? '\n' : '');
      const gz = await new Response(
        new Blob([text]).stream().pipeThrough(new CompressionStream('gzip')),
      ).arrayBuffer();
      await this.env.R2.put(key, gz, {
        httpMetadata: { contentType: 'application/x-ndjson', contentEncoding: 'gzip' },
      });
      this.setMeta('ended', String(Date.now()));
      await this.ctx.storage.setAlarm(Date.now() + KEEP_AFTER_END_MS);
      for (const w of this.ctx.getWebSockets()) {
        w.send(JSON.stringify({ type: 'ended' }));
        w.close(1000, 'Buổi đã kết thúc.');
      }
    }
    const count = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM events').one().n;
    return { r2Key: key, count };
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}

/** Phần câu trả lời giáo viên cần xem (KIEN-TRUC mục 8.1, tin `answer`). */
function answerOf(e: LearnEvent) {
  return {
    student: e.actor,
    verb: e.verb,
    obj: e.obj ?? null,
    q: e.q ?? null,
    resp: e.result?.resp ?? null,
    ok: e.result?.ok ?? null,
    attempt: e.attempt,
    t: e.t,
  };
}
