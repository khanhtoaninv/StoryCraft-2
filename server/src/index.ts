// Worker của StoryCraft (docs/KIEN-TRUC.md mục 2). Hai nhóm đường dẫn:
// - `/api/v1/*` (mốc 11): máy chủ thật: tài khoản, trường, lớp, học sinh (`v1/api.ts`).
// - `/api/thu/*` (mốc 8 đợt 4): bản chạy thử phòng buổi dạy, giữ tới mốc 12.
// Chạy trên máy bằng `npm run dev:server` (Miniflare), không cần tài khoản Cloudflare.
import { ensureDb, hashPin, randomHex } from './db';
import { CourseLock } from './courseLock';
import { LiveRoom } from './liveRoom';
import { SchoolDb } from './schoolDb';
import { handleV1, type V1Env } from './v1/api';
import { runBackup } from './v1/ops';
import {
  PIN_LOCK_MS,
  PIN_MAX_FAIL,
  THU_CLASS,
  THU_COURSE,
  THU_SCHOOL,
  THU_TEACHER,
} from './roster';

export { CourseLock, LiveRoom, SchoolDb };

export interface Env extends V1Env {
  DB: D1Database;
  R2: R2Bucket;
  LIVE_ROOM: DurableObjectNamespace<LiveRoom>;
  /** "1": mở các đường kiểm (`/api/thu/kiem/*`) cho kiểm máy chủ. Màn thử không bật. */
  THU_KIEM?: string;
}

interface SessionRow {
  id: string;
  class_id: string;
  teacher_token: string;
  course_id: string;
  rev: number;
  ended_at: number | null;
}
interface StudentRow {
  id: string;
  class_id: string;
  pin_salt: string;
  pin_hash: string;
  pin_fail: number;
  pin_locked_until: number;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
const fail = (status: number, error: string, message: string, extra: object = {}) =>
  json({ error, message, ...extra }, status);

const MSG = {
  code: 'Mã lớp không đúng. Kiểm tra lại 6 số.',
  idle: 'Lớp chưa vào buổi. Chờ giáo viên mở buổi.',
  student: 'Không thấy tên này trong lớp.',
  locked: 'Sai PIN 5 lần. Thử lại sau 1 phút.',
  pin: (left: number) => `PIN chưa đúng. Còn ${left} lần thử.`,
};

const activeSession = (db: D1Database, classId: string) =>
  db
    .prepare(
      'SELECT * FROM sessions WHERE class_id = ? AND ended_at IS NULL ORDER BY started_at DESC LIMIT 1',
    )
    .bind(classId)
    .first<SessionRow>();

const classByCode = (db: D1Database, code: string) =>
  db
    .prepare('SELECT id, name FROM classes WHERE join_code = ?')
    .bind(code)
    .first<{ id: string; name: string }>();

const room = (env: Env, sessionId: string) =>
  env.LIVE_ROOM.get(env.LIVE_ROOM.idFromName(sessionId));

async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/** Kết thúc một buổi: phòng chép nhật ký sang R2, D1 ghi giờ kết thúc. */
async function endSession(env: Env, s: SessionRow) {
  const r = await room(env, s.id).fetch('https://room/end', {
    method: 'POST',
    headers: { 'x-sc-session': s.id, 'x-sc-class': s.class_id },
  });
  const out = (await r.json()) as { r2Key: string; count: number; raw: number; gz: number };
  await env.DB.prepare('UPDATE sessions SET ended_at = ?, r2_events = ? WHERE id = ?')
    .bind(Date.now(), out.r2Key, s.id)
    .run();
  return out;
}

async function route(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');
  const db = env.DB;
  if (path === '/api/thu/ping') return json({ ok: true, serverTime: Date.now() });
  await ensureDb(db);

  // Giáo viên mở buổi cho lớp thử (một chạm). Buổi cũ còn mở của lớp thì kết thúc trước.
  if (path === '/api/thu/buoi' && req.method === 'POST') {
    const old = await activeSession(db, THU_CLASS.id);
    if (old) await endSession(env, old);
    const id = `ses_${randomHex(8)}`;
    const token = randomHex();
    await db
      .prepare(
        `INSERT INTO sessions (id, class_id, teacher_id, teacher_token, course_id, rev, started_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(id, THU_CLASS.id, THU_TEACHER, token, THU_COURSE.id, THU_COURSE.rev, Date.now())
      .run();
    return json({
      sessionId: id,
      token,
      actor: THU_TEACHER,
      school: THU_SCHOOL,
      classId: THU_CLASS.id,
      classCode: THU_CLASS.code,
      className: THU_CLASS.name,
      course: THU_COURSE.id,
      rev: THU_COURSE.rev,
    });
  }

  const end = /^\/api\/thu\/buoi\/([\w-]+)\/ket-thuc$/.exec(path);
  if (end && req.method === 'POST') {
    const { token } = await body(req);
    const s = await db
      .prepare('SELECT * FROM sessions WHERE id = ?')
      .bind(end[1])
      .first<SessionRow>();
    if (!s || s.teacher_token !== token) return fail(401, 'token', 'Không có quyền.');
    if (s.ended_at) return json({ ok: true });
    return json({ ok: true, ...(await endSession(env, s)) });
  }

  // Học sinh: nhập mã lớp → danh sách tên (chỉ khi lớp đang có buổi, KIEN-TRUC mục 6.2).
  const lop = /^\/api\/thu\/lop\/([^/]+)$/.exec(path);
  if (lop && req.method === 'GET') {
    const cls = await classByCode(db, decodeURIComponent(lop[1]));
    if (!cls) return fail(404, 'code', MSG.code);
    if (!(await activeSession(db, cls.id))) return fail(409, 'idle', MSG.idle);
    const rows = await db
      .prepare('SELECT id, display_name AS name FROM students WHERE class_id = ? ORDER BY id')
      .bind(cls.id)
      .all<{ id: string; name: string }>();
    return json({ className: cls.name, students: rows.results });
  }

  // Học sinh: chọn tên + PIN → mã vào phòng. Sai 5 lần thì khóa 1 phút.
  if (path === '/api/thu/vao' && req.method === 'POST') {
    const b = await body(req);
    const cls = await classByCode(db, String(b.code ?? ''));
    if (!cls) return fail(404, 'code', MSG.code);
    const s = await activeSession(db, cls.id);
    if (!s) return fail(409, 'idle', MSG.idle);
    const st = await db
      .prepare('SELECT * FROM students WHERE id = ? AND class_id = ?')
      .bind(String(b.student ?? ''), cls.id)
      .first<StudentRow>();
    if (!st) return fail(404, 'student', MSG.student);
    const now = Date.now();
    if (st.pin_locked_until > now)
      return fail(423, 'locked', MSG.locked, { until: st.pin_locked_until });
    const pin = String(b.pin ?? '');
    const good = /^\d{4}$/.test(pin) && (await hashPin(st.pin_salt, pin)) === st.pin_hash;
    if (!good) {
      const n = st.pin_fail + 1;
      if (n >= PIN_MAX_FAIL) {
        const until = now + PIN_LOCK_MS;
        await db
          .prepare('UPDATE students SET pin_fail = 0, pin_locked_until = ? WHERE id = ?')
          .bind(until, st.id)
          .run();
        return fail(423, 'locked', MSG.locked, { until });
      }
      await db.prepare('UPDATE students SET pin_fail = ? WHERE id = ?').bind(n, st.id).run();
      return fail(401, 'pin', MSG.pin(PIN_MAX_FAIL - n), { left: PIN_MAX_FAIL - n });
    }
    const token = randomHex();
    await db.batch([
      db.prepare('UPDATE students SET pin_fail = 0, pin_locked_until = 0 WHERE id = ?').bind(st.id),
      db
        .prepare('INSERT INTO joins (token, session_id, student_id, at) VALUES (?, ?, ?, ?)')
        .bind(token, s.id, st.id, now),
    ]);
    return json({
      token,
      sessionId: s.id,
      actor: st.id,
      school: THU_SCHOOL,
      classId: cls.id,
      course: s.course_id,
      rev: s.rev,
    });
  }

  // Vào phòng (WebSocket): kiểm mã vào phòng rồi chuyển cho LiveRoom của buổi.
  const phong = /^\/api\/thu\/phong\/([\w-]+)$/.exec(path);
  if (phong) {
    if (req.headers.get('Upgrade') !== 'websocket') return fail(426, 'ws', 'Cần WebSocket.');
    const token = url.searchParams.get('token') ?? '';
    const s = await db
      .prepare('SELECT * FROM sessions WHERE id = ?')
      .bind(phong[1])
      .first<SessionRow>();
    if (!s) return fail(404, 'session', 'Không có buổi này.');
    if (s.ended_at) return fail(410, 'ended', 'Buổi đã kết thúc.');
    let role: 'teacher' | 'student';
    let actor: string;
    if (token && token === s.teacher_token) {
      role = 'teacher';
      actor = THU_TEACHER;
    } else {
      const j = await db
        .prepare('SELECT student_id FROM joins WHERE token = ? AND session_id = ?')
        .bind(token, s.id)
        .first<{ student_id: string }>();
      if (!j) return fail(401, 'token', 'Không có quyền vào phòng.');
      role = 'student';
      actor = j.student_id;
    }
    const headers = new Headers(req.headers);
    headers.set('x-sc-role', role);
    headers.set('x-sc-actor', actor);
    headers.set('x-sc-session', s.id);
    headers.set('x-sc-class', s.class_id);
    return room(env, s.id).fetch(new Request('https://room/ws', { headers }));
  }

  // Đường kiểm (chỉ khi chạy với THU_KIEM=1): đọc bảng sự kiện D1; giả "đã qua 1 phút" cho khóa PIN.
  if (env.THU_KIEM === '1') {
    if (path === '/api/thu/kiem/su-kien') {
      const rows = await db
        .prepare('SELECT * FROM events WHERE session_id = ? ORDER BY actor, seq')
        .bind(url.searchParams.get('session') ?? '')
        .all();
      return json(rows.results);
    }
    if (path === '/api/thu/kiem/het-khoa' && req.method === 'POST') {
      const { student } = await body(req);
      await db
        .prepare('UPDATE students SET pin_locked_until = ? WHERE id = ?')
        .bind(Date.now() - 1, String(student ?? ''))
        .run();
      return json({ ok: true });
    }
  }
  return fail(404, 'path', 'Không có đường này.');
}

export default {
  fetch: async (req: Request, env: Env) => (await handleV1(req, env)) ?? route(req, env),
  // Sao lưu hằng tuần (đợt 9, KIEN-TRUC 9.2): lịch ở `[env.*.triggers]` của wrangler.toml.
  scheduled: async (_e: ScheduledController, env: Env, ctx: ExecutionContext) => {
    ctx.waitUntil(
      runBackup(env).then(
        (r) =>
          console.log(`Sao lưu ${r.stamp}: ${r.files.length} tệp, chép ${r.copied} tệp dự phòng.`),
        (e) => console.error('Sao lưu lỗi', e),
      ),
    );
  },
} satisfies ExportedHandler<Env>;
