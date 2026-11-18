// Phòng buổi dạy (KIEN-TRUC mục 8; mốc 8 đợt 4, bản chạy thử). Mỗi buổi một Durable Object.
// - Nhận sự kiện của máy học sinh / giáo viên qua WebSocket (ngủ đông được: Hibernation API).
// - Gán `t` theo giờ phòng (H5), ghi vào bộ nhớ bền SQLite của phòng rồi mới trả `ack` (H8).
// - Bỏ trùng theo `actor + seq` nhưng vẫn trả `ack` (luật 8.2.1). Báo câu trả lời cho giáo viên ngay.
// - Ghi thay `net.disconnect` cho học sinh khi máy không báo (luật 8.2.5; mốc 8 đợt 5).
import { DurableObject } from 'cloudflare:workers';
import { checkEvent, type LearnEvent } from '../../src/core/events';
import { ROOM_SEQ, THU_COURSE, THU_SCHOOL } from './roster';
import type { Env } from './index';

interface Att {
  role: 'teacher' | 'student';
  actor: string;
  /** Đã trả `welcome` trên kết nối này (máy chỉ tự báo mất kết nối với kết nối đã `welcome`). */
  welcomed?: boolean;
}

/** Hẹn giờ tự xóa phòng sau khi buổi kết thúc (KIEN-TRUC mục 4.4). */
const KEEP_AFTER_END_MS = 7 * 24 * 60 * 60 * 1000;

const ANSWER_VERBS = new Set(['answer', 'submit']);

/**
 * Sổ mất kết nối của một em (meta `gap:<id>`): `at` là giờ các kết nối đã `welcome` mà đóng, chưa
 * khớp với `net.disconnect` nào của máy; `credit` là số `net.disconnect` máy báo tới trước khi phòng
 * thấy kết nối cũ đóng (mạng chập chờn: máy nối lại trước khi phòng biết kết nối cũ đã chết).
 */
interface Gap {
  at: number[];
  credit: number;
}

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
    if (att?.role !== 'student') return;
    // Kết nối đã `welcome` mà đóng là một lần mất kết nối. Máy tự báo (`net.disconnect` gửi khi nối
    // lại) thì khớp và bỏ; không báo thì phòng ghi thay: lúc máy vào lại (sau hàng đợi), ngay bây giờ
    // nếu em đã vào lại trên kết nối khác, hoặc lúc kết thúc buổi.
    if (att.welcomed && !this.meta('ended')) {
      const g = this.gap(att.actor);
      if (g.credit > 0) g.credit -= 1;
      else g.at.push(Date.now());
      this.setGap(att.actor, g);
      const back = this.ctx.getWebSockets('student').some((w) => {
        const a = w.deserializeAttachment() as Att;
        return w !== ws && a.actor === att.actor && a.welcomed;
      });
      if (back) await this.flushGap(att.actor);
    }
    await this.pushRoster(ws);
  }

  private gap(actor: string): Gap {
    const v = this.meta(`gap:${actor}`);
    return v ? (JSON.parse(v) as Gap) : { at: [], credit: 0 };
  }
  private setGap(actor: string, g: Gap) {
    if (!g.at.length && !g.credit) this.sql.exec('DELETE FROM meta WHERE k = ?', `gap:${actor}`);
    else this.setMeta(`gap:${actor}`, JSON.stringify(g));
  }

  /** Vào hoặc nối lại: báo giờ phòng và `seq` lớn nhất phòng đã giữ của người này. */
  private async hello(ws: WebSocket, att: Att) {
    // Máy gửi lại hàng đợi trước `hello`: lần mất kết nối trước mà tới giờ máy vẫn chưa báo
    // (tải lại trang, máy chết rồi vào lại) thì phòng ghi thay.
    ws.serializeAttachment({ ...att, welcomed: true } satisfies Att);
    if (att.role === 'student') await this.flushGap(att.actor);
    const last = this.sql
      .exec<{ m: number | null }>(
        'SELECT MAX(seq) AS m FROM events WHERE actor = ? AND seq < ?',
        att.actor,
        ROOM_SEQ,
      )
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
    if (fresh && e.verb === 'net.disconnect' && att.role === 'student') {
      // Máy tự báo một lần mất kết nối: khớp với lần đóng cũ nhất phòng đã thấy.
      const g = this.gap(e.actor);
      if (g.at.length) g.at.shift();
      else g.credit += 1;
      this.setGap(e.actor, g);
    }
    ws.send(JSON.stringify({ type: 'ack', seq: e.seq }));
    if (!fresh) return; // trùng: đã ghi, chỉ trả ack
    if (ANSWER_VERBS.has(e.verb)) {
      const msg = JSON.stringify({ type: 'answer', ...answerOf(stored) });
      for (const t of this.ctx.getWebSockets('teacher')) t.send(msg);
    }
    await this.mirror(stored);
  }

  /** Bản thử ghi từng sự kiện vào D1 để kiểm; D1 lỗi thì sự kiện vẫn còn trong phòng. */
  private async mirror(e: LearnEvent) {
    await this.env.DB.prepare(
      `INSERT OR IGNORE INTO events (session_id, actor, seq, verb, t, tc, obj, q, data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        e.session,
        e.actor,
        e.seq,
        e.verb,
        e.t,
        e.tc,
        e.obj ?? null,
        e.q ?? null,
        JSON.stringify(e),
      )
      .run()
      .catch(() => undefined);
  }

  /** Các lần mất kết nối máy chưa báo của một em: phòng ghi thay `net.disconnect` cho từng lần. */
  private async flushGap(actor: string) {
    const g = this.gap(actor);
    if (!g.at.length) return;
    const times = g.at;
    this.setGap(actor, { at: [], credit: g.credit });
    for (const at of times) await this.writeDisconnect(actor, at);
  }

  private async writeDisconnect(actor: string, at: number) {
    // Ngữ cảnh lấy từ sự kiện gần nhất của em (cùng trường, lớp, bài); chưa có thì lấy của phòng.
    const lastRow = this.sql
      .exec<{ json: string }>(
        'SELECT json FROM events WHERE actor = ? AND seq < ? ORDER BY seq DESC LIMIT 1',
        actor,
        ROOM_SEQ,
      )
      .toArray()[0];
    const prev = lastRow ? (JSON.parse(lastRow.json) as LearnEvent) : null;
    const seq =
      this.sql
        .exec<{ m: number | null }>('SELECT MAX(seq) AS m FROM events WHERE seq >= ?', ROOM_SEQ)
        .one().m ?? ROOM_SEQ;
    const e: LearnEvent = {
      v: 1,
      id: `ev_room_${seq + 1}`,
      seq: seq + 1,
      // Phòng là nơi phát: `tc` và `t` đều là giờ phòng thấy kết nối đóng.
      tc: at,
      t: at,
      actor,
      role: 'student',
      school: prev?.school ?? THU_SCHOOL,
      class: prev?.class ?? this.meta('class'),
      session: this.meta('session') ?? '',
      course: prev?.course ?? THU_COURSE.id,
      rev: prev?.rev ?? THU_COURSE.rev,
      slide: null,
      layer: null,
      obj: null,
      q: null,
      verb: 'net.disconnect',
      result: null,
      attempt: null,
      ms: null,
      x: { by: 'server' },
    };
    this.sql.exec(
      'INSERT OR IGNORE INTO events (actor, seq, t, verb, obj, q, json) VALUES (?, ?, ?, ?, ?, ?, ?)',
      actor,
      e.seq,
      at,
      e.verb,
      null,
      null,
      JSON.stringify(e),
    );
    await this.mirror(e);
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
    let raw = 0;
    let gz = 0;
    if (!this.meta('ended')) {
      // Em mất kết nối mà tới cuối buổi chưa quay lại: phòng ghi thay `net.disconnect`.
      const gaps = this.sql
        .exec<{ k: string }>("SELECT k FROM meta WHERE k LIKE 'gap:%'")
        .toArray()
        .map((r) => r.k.slice(4));
      for (const actor of gaps) await this.flushGap(actor);
      const rows = this.sql
        .exec<{ json: string }>('SELECT json FROM events ORDER BY t, rowid')
        .toArray();
      const text = rows.map((r) => r.json).join('\n') + (rows.length ? '\n' : '');
      const body = new TextEncoder().encode(text);
      const packed = await new Response(
        new Blob([body]).stream().pipeThrough(new CompressionStream('gzip')),
      ).arrayBuffer();
      raw = body.byteLength;
      gz = packed.byteLength;
      this.setMeta('bytes', `${raw},${gz}`);
      await this.env.R2.put(key, packed, {
        httpMetadata: { contentType: 'application/x-ndjson', contentEncoding: 'gzip' },
      });
      this.setMeta('ended', String(Date.now()));
      await this.ctx.storage.setAlarm(Date.now() + KEEP_AFTER_END_MS);
      for (const w of this.ctx.getWebSockets()) {
        w.send(JSON.stringify({ type: 'ended' }));
        w.close(1000, 'Buổi đã kết thúc.');
      }
    }
    if (!raw) [raw, gz] = (this.meta('bytes') ?? '0,0').split(',').map(Number);
    const count = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM events').one().n;
    // Cỡ nhật ký thô trước / sau nén (byte): dùng để tính dung lượng R2 (KIEN-TRUC mục 10).
    return { r2Key: key, count, raw, gz };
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
