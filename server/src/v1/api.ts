// API v1 (mốc 11 đợt 1–4, mốc 12): tài khoản người lớn, trường / khối / lớp / học sinh, học sinh vào buổi.
// Mọi yêu cầu đi qua `handleV1`: tìm đường trong ROUTES → xác thực theo `scope` → kiểm quyền bằng
// `can()` (KIEN-TRUC 12.4) → gọi hàm xử lý. Dữ liệu trường chỉ đọc qua `schoolDb()` (K1′).
import {
  checkStaffRows,
  checkStudentNames,
  cleanName,
  isEmail,
  type StaffRow,
} from '../../../src/core/rosterRules';
import { can, type Principal, type SchoolRole } from '../can';
import type { CourseLock } from '../courseLock';
import { migrateD1, SYS_MIGRATIONS } from '../migrate';
import { schoolDb, type SchoolDb, type SchoolStore, type Stmt } from '../schoolDb';
import {
  hashSecret,
  PIN_ITER,
  randomHex,
  randomJoinCode,
  randomPin,
  sha256,
  verifySecret,
} from '../secret';
import {
  clearCookie,
  fail,
  HttpError,
  json,
  readBody,
  readCookie,
  sessionCookie,
  str,
  toResponse,
} from './http';
import { CONSENT_H, logAccess, studentActor } from './consent';
import { CURRICULUM_H } from './curricula';
import { LIB_COURSE_H, LIB_DEV_H, LIB_FLOW_H } from './library';
import { LIB_ITEM_H } from './libItems';
import { OPS_H } from './ops';
import { LOGGED, matchPath, ROUTES, type RouteDef } from './routeList';

export interface V1Env {
  SYS: D1Database;
  SCHOOL_DB: DurableObjectNamespace<SchoolDb>;
  /** Khóa sửa bài, mỗi bài một Durable Object (mốc 11 đợt 5). */
  COURSE_LOCK: DurableObjectNamespace<CourseLock>;
  /** Bản chụp bài giảng và tài nguyên (KIEN-TRUC 4.3). */
  R2: R2Bucket;
  /** Bucket dự phòng (đợt 9): sao lưu hằng tuần chép tệp R2 mới sang. Không có thì bỏ bước chép. */
  R2_BACKUP?: R2Bucket;
  /** "1": mở đường `/api/v1/dev/*` (dữ liệu thử, kiểm). Chỉ đặt khi chạy trên máy. */
  DEV_TOOLS?: string;
  /** Mã cho lệnh tạo quản trị hệ thống đầu tiên (`npm run tao-quan-tri`). Không đặt thì đường tắt. */
  BOOTSTRAP_TOKEN?: string;
}

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
export const SESSION_DAYS = 30;
export const SHARED_HOURS = 8;
export const INVITE_DAYS = 7;
export const MAX_FAIL = 5;
export const LOCK_MS = MIN;
const PASS_MIN = 8;

interface UserRow {
  id: string;
  email: string;
  name: string;
  pass_hash: string | null;
  status: string;
  sys_admin: number;
  is_academic: number;
  login_fail: number;
  login_locked_until: number;
}
interface SchoolRow {
  id: string;
  name: string;
  status: string;
}
interface ClassRow {
  id: string;
  grade_id: string | null;
  name: string;
  school_year: string;
  join_code: string;
}
interface StudentRow {
  id: string;
  class_id: string;
  display_name: string;
  pin_hash: string;
  pin_fail: number;
  pin_locked_until: number;
  status: string;
}
interface LiveRow {
  id: string;
  class_id: string;
  teacher_id: string;
  started_at: number;
  ended_at: number | null;
}

export interface Ctx {
  req: Request;
  env: V1Env;
  url: URL;
  params: Record<string, string>;
  body: Record<string, unknown>;
  user: UserRow | null;
  authId: string | null;
  shared: boolean;
  school: SchoolRow | null;
  db: SchoolStore | null;
  principal: Principal | null;
}
type Out = Response | Record<string, unknown> | unknown[];
export type Handler = (c: Ctx) => Promise<Out>;

const now = () => Date.now();
const MSG = {
  login: 'Email hoặc mật khẩu chưa đúng.',
  locked: 'Sai 5 lần. Thử lại sau 1 phút.',
  noSchool: 'Không có trường này, hoặc bạn không thuộc trường này.',
  forbidden: 'Bạn không có quyền làm việc này.',
  code: 'Mã lớp không đúng. Kiểm tra lại 6 số.',
  idle: 'Lớp chưa vào buổi. Chờ giáo viên mở buổi.',
  student: 'Không thấy tên này trong lớp.',
  pin: (left: number) => `PIN chưa đúng. Còn ${left} lần thử.`,
  ended: 'Buổi đã kết thúc.',
};

const need = <T>(v: T | null | undefined, status: number, code: string, msg: string): T => {
  if (v === null || v === undefined) throw fail(status, code, msg);
  return v;
};
const db = (c: Ctx) => c.db!;
const me = (c: Ctx) => c.user!;

/** Năm học hiện tại: từ tháng 8 tính là năm học mới. */
export function schoolYear(at = new Date()): string {
  const y = at.getFullYear();
  return at.getMonth() >= 7 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

// ---------- phiên người lớn ----------

async function newSession(c: Ctx, userId: string, shared: boolean): Promise<string> {
  const token = randomHex(32);
  const life = shared ? SHARED_HOURS * 60 * MIN : SESSION_DAYS * DAY;
  await c.env.SYS.prepare(
    'INSERT INTO auth_sessions (id, user_id, created_at, expires_at, shared_device) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(await sha256(token), userId, now(), now() + life, shared ? 1 : 0)
    .run();
  return sessionCookie(c.req, token, shared ? null : Math.floor(life / 1000));
}

async function loadUser(c: Ctx) {
  const token = readCookie(c.req);
  if (!token) return;
  const row = await c.env.SYS.prepare(
    `SELECT s.id AS auth_id, s.expires_at, s.shared_device, u.* FROM auth_sessions s
     JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
  )
    .bind(await sha256(token))
    .first<UserRow & { auth_id: string; expires_at: number; shared_device: number }>();
  if (!row || row.expires_at < now() || row.status !== 'active') return;
  c.user = row;
  c.authId = row.auth_id;
  c.shared = row.shared_device === 1;
}

async function memberRoles(env: V1Env, userId: string, schoolId: string): Promise<SchoolRole[]> {
  const rows = await env.SYS.prepare(
    'SELECT role FROM memberships WHERE user_id = ? AND school_id = ? ORDER BY role',
  )
    .bind(userId, schoolId)
    .all<{ role: SchoolRole }>();
  return rows.results.map((r) => r.role);
}

async function meOf(env: V1Env, u: UserRow) {
  const rows = await env.SYS.prepare(
    `SELECT s.id, s.name, s.status, group_concat(m.role) AS roles FROM memberships m
     JOIN schools s ON s.id = m.school_id WHERE m.user_id = ? AND s.status != 'deleted'
     GROUP BY s.id ORDER BY s.name`,
  )
    .bind(u.id)
    .all<{ id: string; name: string; status: string; roles: string }>();
  return {
    user: {
      id: u.id,
      email: u.email,
      name: u.name,
      sysAdmin: u.sys_admin === 1,
      academic: u.is_academic === 1,
    },
    schools: rows.results.map((s) => ({ ...s, roles: s.roles.split(',').sort() })),
  };
}

/** Kiểm mật khẩu kèm khóa 1 phút sau 5 lần sai (như PIN, K3). */
async function checkPassword(env: V1Env, u: UserRow, password: string) {
  if (u.login_locked_until > now()) throw fail(423, 'locked', MSG.locked);
  if (await verifySecret(password, u.pass_hash)) {
    if (u.login_fail)
      await env.SYS.prepare('UPDATE users SET login_fail = 0 WHERE id = ?').bind(u.id).run();
    return;
  }
  const n = u.login_fail + 1;
  if (n >= MAX_FAIL) {
    await env.SYS.prepare('UPDATE users SET login_fail = 0, login_locked_until = ? WHERE id = ?')
      .bind(now() + LOCK_MS, u.id)
      .run();
    throw fail(423, 'locked', MSG.locked);
  }
  await env.SYS.prepare('UPDATE users SET login_fail = ? WHERE id = ?').bind(n, u.id).run();
  throw fail(401, 'login', MSG.login, { left: MAX_FAIL - n });
}

const checkNewPassword = (p: string) => {
  if (p.length < PASS_MIN) throw fail(400, 'password', `Mật khẩu cần ít nhất ${PASS_MIN} ký tự.`);
};

// ---------- lời mời của Admin, lớp của giáo viên ----------

/** Phần thêm của lời mời Admin (đợt 1): bật Học vụ, Điều hành các trường. */
function inviteExtra(raw: string | null): { academic: boolean; schools: string[] } {
  try {
    const v = JSON.parse(raw ?? '{}') as { academic?: unknown; schools?: unknown };
    return {
      academic: v.academic === true,
      schools: Array.isArray(v.schools) ? v.schools.map((x) => str(x, 64)).filter(Boolean) : [],
    };
  } catch {
    return { academic: false, schools: [] };
  }
}

async function schoolNames(env: V1Env, ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const rows = await env.SYS.prepare(
    `SELECT name FROM schools WHERE id IN (${ids.map(() => '?').join(',')}) ORDER BY name`,
  )
    .bind(...ids)
    .all<{ name: string }>();
  return rows.results.map((r) => r.name);
}

/**
 * Lớp giáo viên chủ nhiệm (L) và lớp có buổi được phân dạy thay còn hạn (B). Đợt 1–3: chủ nhiệm lấy từ
 * `class_teachers` của bản 2; đợt 4 đổi sang `classes.homeroom_id`, đợt 5 thêm dạy thay.
 */
export async function teacherClasses(
  store: SchoolStore,
  userId: string,
): Promise<{ homeroom: string[]; subs: string[] }> {
  const rows = await store.all<{ class_id: string }>(
    'SELECT class_id FROM class_teachers WHERE user_id = ?',
    [userId],
  );
  return { homeroom: rows.map((r) => r.class_id), subs: [] };
}

/** Quyền ngoài trường (đường `user`): vai toàn hệ thống của người gọi, không có vai theo trường. */
export const userPrincipal = (u: UserRow): Principal => ({
  userId: u.id,
  admin: u.sys_admin === 1,
  academic: u.is_academic === 1,
  roles: [],
  homeroom: [],
  subs: [],
});

// ---------- tiện ích trường ----------

async function classOf(c: Ctx, cid: string): Promise<ClassRow> {
  return need(
    await db(c).first<ClassRow>('SELECT * FROM classes WHERE id = ?', [cid]),
    404,
    'class',
    'Không có lớp này.',
  );
}
async function liveOf(store: SchoolStore, classId: string): Promise<LiveRow | null> {
  return store.first<LiveRow>(
    'SELECT * FROM sessions WHERE class_id = ? AND ended_at IS NULL ORDER BY started_at DESC LIMIT 1',
    [classId],
  );
}
const liveOut = (s: LiveRow | null) => (s ? { sessionId: s.id, startedAt: s.started_at } : null);

async function newPins(names: { id: string; name: string }[]) {
  return Promise.all(
    names.map(async (s) => {
      const pin = randomPin();
      return { ...s, pin, hash: await hashSecret(pin, PIN_ITER) };
    }),
  );
}

async function createInvites(c: Ctx, schoolId: string, rows: StaffRow[]) {
  const out = [];
  for (const r of rows) {
    const token = randomHex(24);
    const expiresAt = now() + INVITE_DAYS * DAY;
    await c.env.SYS.prepare(
      `INSERT INTO invites (token_hash, school_id, role, email, name, created_by, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(await sha256(token), schoolId, r.role, r.email, r.name, me(c).id, now(), expiresAt)
      .run();
    out.push({ ...r, token, expiresAt });
  }
  return out;
}

async function createSchool(env: V1Env, name: string, id = `sch_${randomHex(6)}`) {
  await env.SYS.prepare(
    'INSERT INTO schools (id, name, db_name, created_at, status) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(id, name, `school:${id}`, now(), 'active')
    .run();
  // Gọi một lần để Durable Object của trường được tạo và chạy tệp di chuyển ngay.
  await schoolDb(env.SCHOOL_DB, id).migrations();
  return { id, name };
}

/** Thêm lớp: giữ mã lớp 6 số duy nhất trên mọi trường (bảng `join_codes` của `sys`). */
async function createClass(
  env: V1Env,
  store: SchoolStore,
  schoolId: string,
  v: { name: string; gradeId: string | null; year: string; code?: string },
) {
  const id = `cls_${randomHex(6)}`;
  let code: string;
  for (let i = 0; ; i++) {
    code = i === 0 && v.code ? v.code : randomJoinCode();
    const r = await env.SYS.prepare(
      'INSERT OR IGNORE INTO join_codes (code, school_id, class_id) VALUES (?, ?, ?)',
    )
      .bind(code, schoolId, id)
      .run();
    if (r.meta.changes) break;
    if (i > 20) throw fail(500, 'code', 'Không tạo được mã lớp. Thử lại.');
  }
  await store.run(
    'INSERT INTO classes (id, grade_id, name, school_year, join_code) VALUES (?, ?, ?, ?, ?)',
    [id, v.gradeId, v.name, v.year, code],
  );
  return { id, name: v.name, gradeId: v.gradeId, schoolYear: v.year, joinCode: code };
}

// ---------- các hàm xử lý ----------

const BASE_H: Record<string, Handler> = {
  ping: async () => ({ ok: true, serverTime: now() }),

  // Tạo quản trị hệ thống đầu tiên (Q3, KIEN-TRUC 6.3): chỉ khi Worker có BOOTSTRAP_TOKEN và mã khớp.
  bootstrap: async (c) => {
    if (!c.env.BOOTSTRAP_TOKEN) throw fail(404, 'path', 'Không có đường này.');
    if (str(c.body.token) !== c.env.BOOTSTRAP_TOKEN) throw fail(403, 'token', 'Mã không đúng.');
    const email = str(c.body.email).trim().toLowerCase();
    const name = cleanName(str(c.body.name)) || 'Quản trị hệ thống';
    const password = str(c.body.password, 500);
    if (!isEmail(email)) throw fail(400, 'email', 'Email không hợp lệ.');
    checkNewPassword(password);
    const hash = await hashSecret(password);
    const old = await c.env.SYS.prepare('SELECT id FROM users WHERE email = ?')
      .bind(email)
      .first<{ id: string }>();
    if (old) {
      await c.env.SYS.prepare(
        'UPDATE users SET sys_admin = 1, pass_hash = ?, status = ?, name = ? WHERE id = ?',
      )
        .bind(hash, 'active', name, old.id)
        .run();
      await c.env.SYS.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(old.id).run();
      return { ok: true, id: old.id, created: false };
    }
    const id = `usr_${randomHex(8)}`;
    await c.env.SYS.prepare(
      'INSERT INTO users (id, email, name, pass_hash, created_at, sys_admin) VALUES (?, ?, ?, ?, ?, 1)',
    )
      .bind(id, email, name, hash, now())
      .run();
    return { ok: true, id, created: true };
  },

  login: async (c) => {
    const email = str(c.body.email).trim().toLowerCase();
    const password = str(c.body.password, 500);
    const u = await c.env.SYS.prepare('SELECT * FROM users WHERE email = ?')
      .bind(email)
      .first<UserRow>();
    if (!u || u.status !== 'active') throw fail(401, 'login', MSG.login);
    await checkPassword(c.env, u, password);
    const cookie = await newSession(c, u.id, c.body.shared === true);
    return json(await meOf(c.env, u), 200, { 'set-cookie': cookie });
  },

  logout: async (c) => {
    const token = readCookie(c.req);
    if (token)
      await c.env.SYS.prepare('DELETE FROM auth_sessions WHERE id = ?')
        .bind(await sha256(token))
        .run();
    return json({ ok: true }, 200, { 'set-cookie': clearCookie(c.req) });
  },

  me: async (c) => meOf(c.env, me(c)),

  // Đổi mật khẩu hủy mọi phiên (KIEN-TRUC 6.1); máy đang dùng nhận phiên mới để không phải đăng nhập lại.
  password: async (c) => {
    await checkPassword(c.env, me(c), str(c.body.old, 500));
    const next = str(c.body.new, 500);
    checkNewPassword(next);
    await c.env.SYS.batch([
      c.env.SYS.prepare('UPDATE users SET pass_hash = ? WHERE id = ?').bind(
        await hashSecret(next),
        me(c).id,
      ),
      c.env.SYS.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(me(c).id),
    ]);
    const cookie = await newSession(c, me(c).id, c.shared);
    return json({ ok: true }, 200, { 'set-cookie': cookie });
  },

  inviteInfo: async (c) => {
    const inv = await c.env.SYS.prepare(
      `SELECT i.*, coalesce(s.name, '') AS school_name FROM invites i
       LEFT JOIN schools s ON s.id = i.school_id WHERE i.token_hash = ?`,
    )
      .bind(await sha256(c.params.token))
      .first<{
        role: string;
        email: string;
        name: string;
        school_name: string;
        expires_at: number;
        used_at: number | null;
        extra: string | null;
      }>();
    if (!inv) throw fail(404, 'invite', 'Link mời không đúng.');
    const ex = inviteExtra(inv.extra);
    const user = await c.env.SYS.prepare('SELECT id FROM users WHERE email = ?')
      .bind(inv.email)
      .first();
    return {
      schoolName: inv.school_name,
      role: inv.role,
      academic: ex.academic,
      schoolNames: await schoolNames(c.env, ex.schools),
      email: inv.email,
      name: inv.name,
      expired: inv.expires_at < now(),
      used: inv.used_at !== null,
      userExists: !!user,
    };
  },

  inviteAccept: async (c) => {
    const hash = await sha256(c.params.token);
    const inv = await c.env.SYS.prepare('SELECT * FROM invites WHERE token_hash = ?')
      .bind(hash)
      .first<{
        school_id: string;
        role: string;
        email: string;
        name: string;
        expires_at: number;
        used_at: number | null;
        extra: string | null;
      }>();
    if (!inv) throw fail(404, 'invite', 'Link mời không đúng.');
    if (inv.used_at !== null) throw fail(410, 'used', 'Link mời đã được dùng.');
    if (inv.expires_at < now()) throw fail(410, 'expired', 'Link mời đã hết hạn. Xin link mới.');
    const password = str(c.body.password, 500);
    let u = await c.env.SYS.prepare('SELECT * FROM users WHERE email = ?')
      .bind(inv.email)
      .first<UserRow>();
    if (u) {
      await checkPassword(c.env, u, password);
    } else {
      checkNewPassword(password);
      const name = cleanName(str(c.body.name)) || inv.name;
      if (!name) throw fail(400, 'name', 'Thiếu họ tên.');
      const id = `usr_${randomHex(8)}`;
      await c.env.SYS.prepare(
        'INSERT INTO users (id, email, name, pass_hash, created_at) VALUES (?, ?, ?, ?, ?)',
      )
        .bind(id, inv.email, name, await hashSecret(password), now())
        .run();
      u = (await c.env.SYS.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<UserRow>())!;
    }
    // Lời mời của Admin (đợt 1): một link gom vai Học vụ và Điều hành nhiều trường.
    const uid = u.id;
    const ex = inviteExtra(inv.extra);
    const grants = [
      ...(inv.school_id ? [{ school: inv.school_id, role: inv.role }] : []),
      ...ex.schools.map((school) => ({ school, role: 'ops' })),
    ];
    await c.env.SYS.batch([
      ...grants.map((g) =>
        c.env.SYS.prepare(
          'INSERT OR IGNORE INTO memberships (user_id, school_id, role) VALUES (?, ?, ?)',
        ).bind(uid, g.school, g.role),
      ),
      ...(ex.academic
        ? [c.env.SYS.prepare('UPDATE users SET is_academic = 1 WHERE id = ?').bind(uid)]
        : []),
      c.env.SYS.prepare('UPDATE invites SET used_at = ? WHERE token_hash = ?').bind(now(), hash),
    ]);
    u = (await c.env.SYS.prepare('SELECT * FROM users WHERE id = ?').bind(uid).first<UserRow>())!;
    const cookie = await newSession(c, u.id, c.body.shared === true);
    return json(await meOf(c.env, u), 200, { 'set-cookie': cookie });
  },

  schools: async (c) => {
    if (me(c).sys_admin) {
      const rows = await c.env.SYS.prepare(
        "SELECT id, name, status, created_at AS createdAt FROM schools WHERE status != 'deleted' ORDER BY name",
      ).all();
      return rows.results;
    }
    return (await meOf(c.env, me(c))).schools;
  },

  // ----- Admin (đợt 1): Học vụ toàn hệ thống, Điều hành theo trường; không xem dữ liệu học sinh (K4) -----

  /** Người giữ vai quản (Học vụ, Điều hành) và lời mời quản chưa nhận. */
  sysPeople: async (c) => {
    const rows = await c.env.SYS.prepare(
      `SELECT u.id, u.email, u.name, u.status, u.is_academic, u.sys_admin,
              (SELECT group_concat(m.school_id) FROM memberships m
               WHERE m.user_id = u.id AND m.role = 'ops') AS ops
       FROM users u
       WHERE u.is_academic = 1 OR u.sys_admin = 1
          OR EXISTS (SELECT 1 FROM memberships m WHERE m.user_id = u.id AND m.role = 'ops')
       ORDER BY u.name`,
    ).all<{
      id: string;
      email: string;
      name: string;
      status: string;
      is_academic: number;
      sys_admin: number;
      ops: string | null;
    }>();
    const pending = await c.env.SYS.prepare(
      `SELECT email, name, role, school_id, extra, expires_at FROM invites
       WHERE used_at IS NULL AND expires_at > ? AND (role = 'ops' OR extra IS NOT NULL)
       ORDER BY created_at DESC`,
    )
      .bind(now())
      .all<{
        email: string;
        name: string;
        role: string;
        school_id: string;
        extra: string | null;
        expires_at: number;
      }>();
    return {
      people: rows.results.map((u) => ({
        id: u.id,
        email: u.email,
        name: u.name,
        status: u.status,
        admin: u.sys_admin === 1,
        academic: u.is_academic === 1,
        opsSchools: u.ops ? u.ops.split(',').sort() : [],
      })),
      invites: pending.results.map((i) => {
        const ex = inviteExtra(i.extra);
        return {
          email: i.email,
          name: i.name,
          academic: ex.academic,
          opsSchools: [
            ...new Set([...(i.role === 'ops' && i.school_id ? [i.school_id] : []), ...ex.schools]),
          ],
          expiresAt: i.expires_at,
        };
      }),
    };
  },

  /** Đặt vai của một người: bật / tắt Học vụ; danh sách trường người này làm Điều hành. */
  sysUserSet: async (c) => {
    const uid = c.params.uid;
    const u = await c.env.SYS.prepare('SELECT id FROM users WHERE id = ?').bind(uid).first();
    if (!u) throw fail(404, 'user', 'Không có người dùng này.');
    const stmts: D1PreparedStatement[] = [];
    if (typeof c.body.academic === 'boolean')
      stmts.push(
        c.env.SYS.prepare('UPDATE users SET is_academic = ? WHERE id = ?').bind(
          c.body.academic ? 1 : 0,
          uid,
        ),
      );
    if (Array.isArray(c.body.opsSchools)) {
      const want = [...new Set(c.body.opsSchools.map((x) => str(x, 64)))];
      const known = await schoolIdsKnown(c.env, want);
      if (known.length !== want.length) throw fail(400, 'school', 'Có trường không tồn tại.');
      const had = (
        await c.env.SYS.prepare(
          "SELECT school_id FROM memberships WHERE user_id = ? AND role = 'ops'",
        )
          .bind(uid)
          .all<{ school_id: string }>()
      ).results.map((r) => r.school_id);
      for (const sid of had.filter((x) => !want.includes(x))) {
        const n = await c.env.SYS.prepare(
          "SELECT count(*) AS n FROM memberships WHERE school_id = ? AND role = 'ops'",
        )
          .bind(sid)
          .first<{ n: number }>();
        if ((n?.n ?? 0) <= 1)
          throw fail(409, 'last-admin', 'Trường phải còn ít nhất một người Điều hành.');
        stmts.push(
          c.env.SYS.prepare(
            "DELETE FROM memberships WHERE user_id = ? AND school_id = ? AND role = 'ops'",
          ).bind(uid, sid),
        );
      }
      for (const sid of want.filter((x) => !had.includes(x)))
        stmts.push(
          c.env.SYS.prepare(
            "INSERT OR IGNORE INTO memberships (user_id, school_id, role) VALUES (?, ?, 'ops')",
          ).bind(uid, sid),
        );
    }
    if (stmts.length) await c.env.SYS.batch(stmts);
    return { ok: true };
  },

  /**
   * Mời người quản (Học vụ và / hoặc Điều hành các trường). Email đã có tài khoản thì gán vai ngay, không
   * cần link. Một link cho mọi vai của lời mời.
   */
  sysInvite: async (c) => {
    const email = str(c.body.email).trim().toLowerCase();
    const name = cleanName(str(c.body.name));
    const academic = c.body.academic === true;
    const schools = Array.isArray(c.body.opsSchools)
      ? [...new Set(c.body.opsSchools.map((x) => str(x, 64)).filter(Boolean))]
      : [];
    if (!isEmail(email)) throw fail(400, 'email', 'Email không hợp lệ.');
    if (!academic && !schools.length)
      throw fail(400, 'role', 'Chọn vai Học vụ hoặc ít nhất một trường làm Điều hành.');
    if ((await schoolIdsKnown(c.env, schools)).length !== schools.length)
      throw fail(400, 'school', 'Có trường không tồn tại.');
    const old = await c.env.SYS.prepare('SELECT id FROM users WHERE email = ?')
      .bind(email)
      .first<{ id: string }>();
    if (old) {
      await c.env.SYS.batch([
        ...schools.map((sid) =>
          c.env.SYS.prepare(
            "INSERT OR IGNORE INTO memberships (user_id, school_id, role) VALUES (?, ?, 'ops')",
          ).bind(old.id, sid),
        ),
        ...(academic
          ? [c.env.SYS.prepare('UPDATE users SET is_academic = 1 WHERE id = ?').bind(old.id)]
          : []),
      ]);
      return { ok: true, existing: true, invites: [] };
    }
    if (!name) throw fail(400, 'name', 'Thiếu họ tên.');
    const token = randomHex(24);
    const expiresAt = now() + INVITE_DAYS * DAY;
    await c.env.SYS.prepare(
      `INSERT INTO invites (token_hash, school_id, role, email, name, created_by, created_at, expires_at, extra)
       VALUES (?, '', ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        await sha256(token),
        academic ? 'academic' : 'ops',
        email,
        name,
        me(c).id,
        now(),
        expiresAt,
        JSON.stringify({ academic, schools }),
      )
      .run();
    return { ok: true, existing: false, invites: [{ name, email, token, expiresAt }] };
  },

  schoolCreate: async (c) => {
    const name = cleanName(str(c.body.name));
    if (!name) throw fail(400, 'name', 'Thiếu tên trường.');
    return createSchool(c.env, name);
  },

  school: async (c) => ({
    id: c.school!.id,
    name: c.school!.name,
    status: c.school!.status,
    roles: c.principal!.roles,
    homeroom: c.principal!.homeroom,
    subs: c.principal!.subs,
  }),

  inviteCreate: async (c) => {
    const list = Array.isArray(c.body.rows) ? (c.body.rows as Record<string, unknown>[]) : [c.body];
    const { rows, errors } = checkStaffRows(
      list.map((r) => ({ name: str(r.name), email: str(r.email), role: str(r.role) })),
    );
    if (errors.length) throw fail(400, 'rows', 'Danh sách có dòng lỗi.', { errors });
    // Admin không thuộc trường chỉ được mời Điều hành (bảng 12.4 hàng 1); Điều hành mời giáo viên và
    // Điều hành khác của trường mình.
    if (!c.principal!.roles.includes('ops') && rows.some((r) => r.role !== 'ops'))
      throw fail(403, 'forbidden', MSG.forbidden);
    return { invites: await createInvites(c, c.school!.id, rows) };
  },

  invites: async (c) => {
    const rows = await c.env.SYS.prepare(
      `SELECT email, name, role, created_at AS createdAt, expires_at AS expiresAt FROM invites
       WHERE school_id = ? AND used_at IS NULL AND expires_at > ? ORDER BY created_at DESC`,
    )
      .bind(c.school!.id, now())
      .all();
    return rows.results;
  },

  members: async (c) => {
    const rows = await c.env.SYS.prepare(
      `SELECT u.id, u.email, u.name, u.status, group_concat(m.role) AS roles FROM memberships m
       JOIN users u ON u.id = m.user_id WHERE m.school_id = ? GROUP BY u.id ORDER BY u.name`,
    )
      .bind(c.school!.id)
      .all<{ id: string; email: string; name: string; status: string; roles: string }>();
    const taught = await db(c).all<{ class_id: string; user_id: string }>(
      'SELECT class_id, user_id FROM class_teachers',
    );
    return rows.results.map((u) => ({
      ...u,
      roles: u.roles.split(',').sort(),
      classes: taught.filter((t) => t.user_id === u.id).map((t) => t.class_id),
    }));
  },

  memberRemove: async (c) => {
    const uid = c.params.uid;
    const roles = await memberRoles(c.env, uid, c.school!.id);
    if (!roles.length) throw fail(404, 'member', 'Người này không thuộc trường.');
    if (roles.includes('ops')) {
      const n = await c.env.SYS.prepare(
        "SELECT count(*) AS n FROM memberships WHERE school_id = ? AND role = 'ops'",
      )
        .bind(c.school!.id)
        .first<{ n: number }>();
      if ((n?.n ?? 0) <= 1)
        throw fail(409, 'last-admin', 'Trường phải còn ít nhất một người Điều hành.');
    }
    await c.env.SYS.prepare('DELETE FROM memberships WHERE user_id = ? AND school_id = ?')
      .bind(uid, c.school!.id)
      .run();
    await db(c).run('DELETE FROM class_teachers WHERE user_id = ?', [uid]);
    return { ok: true };
  },

  grades: async (c) => db(c).all('SELECT id, name, sort FROM grades ORDER BY sort, name'),

  gradeCreate: async (c) => {
    const name = cleanName(str(c.body.name));
    if (!name) throw fail(400, 'name', 'Thiếu tên khối.');
    const id = `grd_${randomHex(6)}`;
    const n = await db(c).first<{ n: number }>('SELECT count(*) AS n FROM grades');
    await db(c).run('INSERT INTO grades (id, name, sort) VALUES (?, ?, ?)', [id, name, n?.n ?? 0]);
    return { id, name };
  },

  gradeUpdate: async (c) => {
    const name = cleanName(str(c.body.name));
    if (!name) throw fail(400, 'name', 'Thiếu tên khối.');
    const n = await db(c).run('UPDATE grades SET name = ? WHERE id = ?', [name, c.params.gid]);
    if (!n) throw fail(404, 'grade', 'Không có khối này.');
    return { ok: true };
  },

  gradeDelete: async (c) => {
    const n = await db(c).batch([
      { sql: 'UPDATE classes SET grade_id = NULL WHERE grade_id = ?', params: [c.params.gid] },
      { sql: 'DELETE FROM grades WHERE id = ?', params: [c.params.gid] },
    ]);
    if (!n) throw fail(404, 'grade', 'Không có khối này.');
    return { ok: true };
  },

  classes: async (c) => {
    const rows = await db(c).all<ClassRow & { students: number }>(
      `SELECT c.*, (SELECT count(*) FROM students s WHERE s.class_id = c.id) AS students
       FROM classes c ORDER BY c.name`,
    );
    const teachers = await db(c).all<{ class_id: string; user_id: string }>(
      'SELECT class_id, user_id FROM class_teachers',
    );
    const live = await db(c).all<{ class_id: string }>(
      'SELECT class_id FROM sessions WHERE ended_at IS NULL',
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      gradeId: r.grade_id,
      schoolYear: r.school_year,
      joinCode: r.join_code,
      students: r.students,
      teachers: teachers.filter((t) => t.class_id === r.id).map((t) => t.user_id),
      live: live.some((l) => l.class_id === r.id),
    }));
  },

  classCreate: async (c) => {
    const name = cleanName(str(c.body.name));
    if (!name) throw fail(400, 'name', 'Thiếu tên lớp.');
    const gradeId = str(c.body.gradeId) || null;
    if (gradeId && !(await db(c).first('SELECT id FROM grades WHERE id = ?', [gradeId])))
      throw fail(400, 'grade', 'Không có khối này.');
    const year = str(c.body.schoolYear, 20) || schoolYear();
    return createClass(c.env, db(c), c.school!.id, { name, gradeId, year });
  },

  classUpdate: async (c) => {
    const cls = await classOf(c, c.params.cid);
    const name = c.body.name === undefined ? cls.name : cleanName(str(c.body.name));
    if (!name) throw fail(400, 'name', 'Thiếu tên lớp.');
    const gradeId = c.body.gradeId === undefined ? cls.grade_id : str(c.body.gradeId) || null;
    await db(c).run('UPDATE classes SET name = ?, grade_id = ? WHERE id = ?', [
      name,
      gradeId,
      cls.id,
    ]);
    return { ok: true };
  },

  classDelete: async (c) => {
    const cls = await classOf(c, c.params.cid);
    await db(c).batch([
      { sql: 'DELETE FROM students WHERE class_id = ?', params: [cls.id] },
      { sql: 'DELETE FROM class_teachers WHERE class_id = ?', params: [cls.id] },
      {
        sql: "UPDATE sessions SET ended_at = ?, end_reason = 'class-deleted' WHERE class_id = ? AND ended_at IS NULL",
        params: [now(), cls.id],
      },
      { sql: 'DELETE FROM classes WHERE id = ?', params: [cls.id] },
    ]);
    await c.env.SYS.prepare('DELETE FROM join_codes WHERE code = ?').bind(cls.join_code).run();
    return { ok: true };
  },

  classTeachers: async (c) => {
    const cls = await classOf(c, c.params.cid);
    const ids = Array.isArray(c.body.userIds) ? c.body.userIds.map((v) => str(v)) : [];
    for (const id of ids)
      if (!(await memberRoles(c.env, id, c.school!.id)).includes('teacher'))
        throw fail(400, 'teacher', 'Có người không phải giáo viên của trường.');
    await db(c).batch([
      { sql: 'DELETE FROM class_teachers WHERE class_id = ?', params: [cls.id] },
      ...ids.map((id) => ({
        sql: 'INSERT OR IGNORE INTO class_teachers (class_id, user_id) VALUES (?, ?)',
        params: [cls.id, id],
      })),
    ]);
    return { ok: true };
  },

  students: async (c) => {
    const cls = await classOf(c, c.params.cid);
    const rows = await db(c).all<StudentRow>(
      'SELECT * FROM students WHERE class_id = ? ORDER BY rowid',
      [cls.id],
    );
    return {
      classId: cls.id,
      className: cls.name,
      joinCode: cls.join_code,
      students: rows.map((s) => ({
        id: s.id,
        name: s.display_name,
        locked: s.pin_locked_until > now(),
      })),
    };
  },

  // Nhập danh sách học sinh (đợt 3): lỗi một dòng thì không ghi dòng nào. PIN chỉ trả một lần để in thẻ.
  studentsAdd: async (c) => {
    const cls = await classOf(c, c.params.cid);
    const names = Array.isArray(c.body.names) ? c.body.names.map((v) => str(v, 200)) : [];
    if (!names.length) throw fail(400, 'rows', 'Danh sách trống.');
    if (names.length > 200) throw fail(400, 'rows', 'Mỗi lần nhập tối đa 200 học sinh.');
    const old = await db(c).all<{ display_name: string }>(
      'SELECT display_name FROM students WHERE class_id = ?',
      [cls.id],
    );
    const errors = checkStudentNames(
      names,
      old.map((o) => o.display_name),
    );
    if (errors.length) throw fail(400, 'rows', 'Danh sách có dòng lỗi.', { errors });
    const made = await newPins(
      names.map((n) => ({ id: `st_${randomHex(6)}`, name: cleanName(n) })),
    );
    await db(c).batch(
      made.map((s) => ({
        sql: 'INSERT INTO students (id, class_id, display_name, pin_hash) VALUES (?, ?, ?, ?)',
        params: [s.id, cls.id, s.name, s.hash],
      })),
    );
    return {
      className: cls.name,
      joinCode: cls.join_code,
      students: made.map(({ id, name, pin }) => ({ id, name, pin })),
    };
  },

  // In lại thẻ: PIN chỉ lưu dạng băm, nên in lại là đặt PIN mới cho các học sinh được chọn.
  classPins: async (c) => {
    const cls = await classOf(c, c.params.cid);
    const want = Array.isArray(c.body.studentIds) ? c.body.studentIds.map((v) => str(v)) : null;
    const rows = await db(c).all<StudentRow>(
      'SELECT * FROM students WHERE class_id = ? ORDER BY rowid',
      [cls.id],
    );
    const pick = want ? rows.filter((r) => want.includes(r.id)) : rows;
    const made = await newPins(pick.map((s) => ({ id: s.id, name: s.display_name })));
    await db(c).batch(
      made.map((s) => ({
        sql: 'UPDATE students SET pin_hash = ?, pin_fail = 0, pin_locked_until = 0 WHERE id = ?',
        params: [s.hash, s.id],
      })),
    );
    return {
      className: cls.name,
      joinCode: cls.join_code,
      students: made.map(({ id, name, pin }) => ({ id, name, pin })),
    };
  },

  studentUpdate: async (c) => {
    const st = await studentOf(c);
    const name = cleanName(str(c.body.name));
    const others = await db(c).all<{ display_name: string }>(
      'SELECT display_name FROM students WHERE class_id = ? AND id != ?',
      [st.class_id, st.id],
    );
    const errors = checkStudentNames(
      [name],
      others.map((o) => o.display_name),
    );
    if (errors.length) throw fail(400, 'name', errors[0].message);
    await db(c).run('UPDATE students SET display_name = ? WHERE id = ?', [name, st.id]);
    return { ok: true };
  },

  studentDelete: async (c) => {
    const st = await studentOf(c);
    await db(c).run('DELETE FROM students WHERE id = ?', [st.id]);
    return { ok: true };
  },

  // Đặt lại PIN (K3): giáo viên của lớp hoặc quản trị trường; mở khóa luôn nếu đang bị khóa.
  studentPin: async (c) => {
    const st = await studentOf(c);
    const [made] = await newPins([{ id: st.id, name: st.display_name }]);
    await db(c).run(
      'UPDATE students SET pin_hash = ?, pin_fail = 0, pin_locked_until = 0 WHERE id = ?',
      [made.hash, st.id],
    );
    return { id: st.id, name: st.display_name, pin: made.pin };
  },

  myClasses: async (c) => {
    const rows = await db(c).all<ClassRow>(
      `SELECT c.* FROM classes c JOIN class_teachers t ON t.class_id = c.id
       WHERE t.user_id = ? ORDER BY c.name`,
      [me(c).id],
    );
    const out = [];
    for (const r of rows)
      out.push({
        id: r.id,
        name: r.name,
        joinCode: r.join_code,
        live: liveOut(await liveOf(db(c), r.id)),
      });
    return out;
  },

  liveGet: async (c) => {
    const cls = await classOf(c, c.params.cid);
    return { live: liveOut(await liveOf(db(c), cls.id)) };
  },

  // Buổi tối giản (mốc 11, T2): một chạm mở; bấm lại khi đang có buổi thì trả buổi đang mở.
  liveOpen: async (c) => {
    const cls = await classOf(c, c.params.cid);
    const old = await liveOf(db(c), cls.id);
    if (old) return { live: liveOut(old), joinCode: cls.join_code };
    const id = `ses_${randomHex(8)}`;
    const at = now();
    await db(c).run(
      'INSERT INTO sessions (id, class_id, teacher_id, started_at) VALUES (?, ?, ?, ?)',
      [id, cls.id, me(c).id, at],
    );
    return { live: { sessionId: id, startedAt: at }, joinCode: cls.join_code };
  },

  liveEnd: async (c) => {
    const cls = await classOf(c, c.params.cid);
    await db(c).run(
      "UPDATE sessions SET ended_at = ?, end_reason = 'teacher' WHERE class_id = ? AND ended_at IS NULL",
      [now(), cls.id],
    );
    return { ok: true };
  },

  // ----- học sinh (đợt 4, KIEN-TRUC 6.2) -----

  learnClass: async (c) => {
    const { store, cls, school } = await classByCode(c.env, c.params.code);
    if (!(await liveOf(store, cls.id))) throw fail(409, 'idle', MSG.idle);
    const rows = await store.all<StudentRow>(
      "SELECT id, display_name FROM students WHERE class_id = ? AND status = 'active' ORDER BY rowid",
      [cls.id],
    );
    return {
      className: cls.name,
      schoolName: school.name,
      students: rows.map((s) => ({ id: s.id, name: s.display_name })),
    };
  },

  learnJoin: async (c) => {
    const { store, cls, school } = await classByCode(c.env, str(c.body.code, 20));
    const live = await liveOf(store, cls.id);
    if (!live) throw fail(409, 'idle', MSG.idle);
    const st = await store.first<StudentRow>(
      "SELECT * FROM students WHERE id = ? AND class_id = ? AND status = 'active'",
      [str(c.body.student), cls.id],
    );
    if (!st) throw fail(404, 'student', MSG.student);
    const at = now();
    if (st.pin_locked_until > at)
      throw fail(423, 'locked', MSG.locked, { until: st.pin_locked_until });
    const pin = str(c.body.pin, 10);
    const good = /^\d{4}$/.test(pin) && (await verifySecret(pin, st.pin_hash));
    if (!good) {
      const n = st.pin_fail + 1;
      if (n >= MAX_FAIL) {
        const until = at + LOCK_MS;
        await store.run('UPDATE students SET pin_fail = 0, pin_locked_until = ? WHERE id = ?', [
          until,
          st.id,
        ]);
        throw fail(423, 'locked', MSG.locked, { until });
      }
      await store.run('UPDATE students SET pin_fail = ? WHERE id = ?', [n, st.id]);
      throw fail(401, 'pin', MSG.pin(MAX_FAIL - n), { left: MAX_FAIL - n });
    }
    const token = `${school.id}.${randomHex(16)}`;
    await store.batch([
      {
        sql: 'UPDATE students SET pin_fail = 0, pin_locked_until = 0 WHERE id = ?',
        params: [st.id],
      },
      {
        sql: 'INSERT INTO joins (token_hash, session_id, student_id, at) VALUES (?, ?, ?, ?)',
        params: [await sha256(token), live.id, st.id, at],
      },
    ]);
    return {
      token,
      sessionId: live.id,
      actor: await studentActor(store, st.id),
      name: st.display_name,
      className: cls.name,
      schoolName: school.name,
    };
  },

  learnSession: async (c) => {
    const token = c.req.headers.get('x-sc-student') ?? '';
    const schoolId = token.split('.')[0];
    const bad = fail(401, 'token', 'Chưa vào buổi.');
    const school = await c.env.SYS.prepare(
      "SELECT * FROM schools WHERE id = ? AND status != 'deleted'",
    )
      .bind(schoolId)
      .first<SchoolRow>();
    if (!school) throw bad;
    const store = schoolDb(c.env.SCHOOL_DB, school.id);
    const j = await store.first<{ session_id: string; student_id: string }>(
      'SELECT session_id, student_id FROM joins WHERE token_hash = ?',
      [await sha256(token)],
    );
    if (!j) throw bad;
    const s = await store.first<LiveRow>('SELECT * FROM sessions WHERE id = ?', [j.session_id]);
    if (!s || s.ended_at !== null) throw fail(410, 'ended', MSG.ended);
    const st = await store.first<StudentRow>('SELECT * FROM students WHERE id = ?', [j.student_id]);
    const cls = await store.first<ClassRow>('SELECT * FROM classes WHERE id = ?', [s.class_id]);
    if (!st || !cls) throw fail(410, 'ended', MSG.ended);
    return {
      sessionId: s.id,
      startedAt: s.started_at,
      actor: await studentActor(store, st.id),
      name: st.display_name,
      className: cls.name,
      schoolName: school.name,
    };
  },

  // ----- chỉ trên máy (DEV_TOOLS=1) -----

  devSeed: async (c) => seed(c.env),

  devUser: async (c) => {
    const u = await c.env.SYS.prepare(
      'SELECT id, email, name, pass_hash, login_fail, login_locked_until, sys_admin FROM users WHERE email = ?',
    )
      .bind((c.url.searchParams.get('email') ?? '').toLowerCase())
      .first();
    return need(u, 404, 'user', 'Không có người dùng này.');
  },

  devMigrations: async (c) => {
    const sys = await c.env.SYS.prepare('SELECT id FROM _migrations ORDER BY id').all<{
      id: string;
    }>();
    const sid = c.url.searchParams.get('school');
    return {
      sys: sys.results.map((r) => r.id),
      school: sid ? await schoolDb(c.env.SCHOOL_DB, sid).migrations() : null,
    };
  },

  devUnlock: async (c) => {
    const email = str(c.body.email).toLowerCase();
    if (email)
      await c.env.SYS.prepare(
        'UPDATE users SET login_locked_until = 0, login_fail = 0 WHERE email = ?',
      )
        .bind(email)
        .run();
    const sid = str(c.body.school);
    const stid = str(c.body.student);
    if (sid && stid)
      await schoolDb(c.env.SCHOOL_DB, sid).run(
        'UPDATE students SET pin_locked_until = 0, pin_fail = 0 WHERE id = ?',
        [stid],
      );
    return { ok: true };
  },
};

const H: Record<string, Handler> = {
  ...BASE_H,
  ...LIB_COURSE_H,
  ...LIB_FLOW_H,
  ...LIB_ITEM_H,
  ...LIB_DEV_H,
  ...CURRICULUM_H,
  ...CONSENT_H,
  ...OPS_H,
};

async function schoolIdsKnown(env: V1Env, ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const rows = await env.SYS.prepare(
    `SELECT id FROM schools WHERE status != 'deleted' AND id IN (${ids.map(() => '?').join(',')})`,
  )
    .bind(...ids)
    .all<{ id: string }>();
  return rows.results.map((r) => r.id);
}

async function studentOf(c: Ctx): Promise<StudentRow> {
  return need(
    await db(c).first<StudentRow>('SELECT * FROM students WHERE id = ?', [c.params.stid]),
    404,
    'student',
    'Không có học sinh này.',
  );
}

async function classByCode(env: V1Env, code: string) {
  if (!/^\d{6}$/.test(code)) throw fail(404, 'code', MSG.code);
  const jc = await env.SYS.prepare(
    `SELECT j.school_id, j.class_id, s.name, s.status FROM join_codes j
     JOIN schools s ON s.id = j.school_id WHERE j.code = ?`,
  )
    .bind(code)
    .first<{ school_id: string; class_id: string; name: string; status: string }>();
  if (jc?.status === 'maintenance')
    throw fail(503, 'maintenance', 'Trường đang được khôi phục dữ liệu. Thử lại sau.');
  if (!jc || jc.status !== 'active') throw fail(404, 'code', MSG.code);
  const store = schoolDb(env.SCHOOL_DB, jc.school_id);
  const cls = await store.first<ClassRow>('SELECT * FROM classes WHERE id = ?', [jc.class_id]);
  if (!cls) throw fail(404, 'code', MSG.code);
  return { store, cls, school: { id: jc.school_id, name: jc.name } };
}

// ---------- dữ liệu thử (npm run seed:server) ----------

export const SEED_PASSWORD = 'matkhau123';
export const SEED_ADMIN = 'admin@thu.local';
export const SEED_ACADEMIC = 'hocvu@thu.local';
const SEED_PINS = ['1234', '2345', '3456', '4567', '5678'];

async function upsertUser(
  env: V1Env,
  email: string,
  name: string,
  flags: { sys?: boolean; academic?: boolean } = {},
) {
  const old = await env.SYS.prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first<{ id: string }>();
  if (old) return old.id;
  const id = `usr_${randomHex(8)}`;
  await env.SYS.prepare(
    `INSERT INTO users (id, email, name, pass_hash, created_at, sys_admin, is_academic)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      email,
      name,
      await hashSecret(SEED_PASSWORD),
      now(),
      flags.sys ? 1 : 0,
      flags.academic ? 1 : 0,
    )
    .run();
  return id;
}

/** Vai trò người lớn của mỗi trường thử (bản 3.0): Điều hành, giáo viên chủ nhiệm 3A, giáo viên thứ hai. */
export type SeedRole = 'ops' | 'teacher' | 'teacher2';

/**
 * Hai trường thử (A, B), mỗi trường có Điều hành, hai giáo viên (giáo viên thứ nhất chủ nhiệm 3A), khối 3,
 * lớp 3A có 5 học sinh với PIN cố định; một Học vụ toàn hệ thống. Chạy lại không tạo trùng. Mật khẩu chung
 * `matkhau123`.
 */
async function seed(env: V1Env) {
  await upsertUser(env, SEED_ADMIN, 'Admin hệ thống', { sys: true });
  await upsertUser(env, SEED_ACADEMIC, 'Học vụ', { academic: true });
  const schools = [];
  for (const [k, label, code] of [
    ['a', 'A', '311111'],
    ['b', 'B', '322222'],
  ] as const) {
    const id = `thu-${k}`;
    const store = schoolDb(env.SCHOOL_DB, id);
    const has = await env.SYS.prepare('SELECT id FROM schools WHERE id = ?').bind(id).first();
    if (!has) await createSchool(env, `Trường Thử ${label}`, id);
    const users: Record<SeedRole, string> = {
      ops: `qt-${k}@thu.local`,
      teacher: `gv-${k}@thu.local`,
      teacher2: `soan-${k}@thu.local`,
    };
    const ids: Record<string, string> = {};
    for (const [key, email] of Object.entries(users) as [SeedRole, string][]) {
      const names = { ops: 'Điều hành', teacher: 'Giáo viên', teacher2: 'Giáo viên hai' };
      const role: SchoolRole = key === 'ops' ? 'ops' : 'teacher';
      ids[key] = await upsertUser(env, email, `${names[key]} ${label}`);
      await env.SYS.prepare(
        'INSERT OR IGNORE INTO memberships (user_id, school_id, role) VALUES (?, ?, ?)',
      )
        .bind(ids[key], id, role)
        .run();
    }
    let grade = await store.first<{ id: string }>("SELECT id FROM grades WHERE name = 'Khối 3'");
    if (!grade) {
      grade = { id: `grd_${k}3` };
      await store.run('INSERT INTO grades (id, name, sort) VALUES (?, ?, 0)', [grade.id, 'Khối 3']);
    }
    let cls = await store.first<ClassRow>('SELECT * FROM classes WHERE join_code = ?', [code]);
    if (!cls) {
      const made = await createClass(env, store, id, {
        name: '3A',
        gradeId: grade.id,
        year: schoolYear(),
        code,
      });
      cls = (await store.first<ClassRow>('SELECT * FROM classes WHERE id = ?', [made.id]))!;
      const stmts: Stmt[] = [
        {
          sql: 'INSERT OR IGNORE INTO class_teachers (class_id, user_id) VALUES (?, ?)',
          params: [cls.id, ids.teacher],
        },
      ];
      for (let i = 0; i < SEED_PINS.length; i++)
        stmts.push({
          sql: 'INSERT INTO students (id, class_id, display_name, pin_hash) VALUES (?, ?, ?, ?)',
          params: [
            `st_${k}${i + 1}`,
            cls.id,
            `Học sinh ${label}${i + 1}`,
            await hashSecret(SEED_PINS[i], PIN_ITER),
          ],
        });
      await store.batch(stmts);
    }
    schools.push({
      id,
      name: `Trường Thử ${label}`,
      users,
      userIds: ids,
      gradeId: grade.id,
      classId: cls.id,
      joinCode: cls.join_code,
      students: SEED_PINS.map((pin, i) => ({
        id: `st_${k}${i + 1}`,
        name: `Học sinh ${label}${i + 1}`,
        pin,
      })),
    });
  }
  return { password: SEED_PASSWORD, sysAdmin: SEED_ADMIN, academic: SEED_ACADEMIC, schools };
}

// ---------- định tuyến ----------

let sysReady: Promise<unknown> | null = null;
const ensureSys = (env: V1Env) =>
  (sysReady ??= migrateD1(env.SYS, SYS_MIGRATIONS).catch((e) => {
    sysReady = null;
    throw e;
  }));

async function prepareSchool(c: Ctx, route: RouteDef) {
  const u = me(c);
  const school = await c.env.SYS.prepare(
    "SELECT id, name, status FROM schools WHERE id = ? AND status != 'deleted'",
  )
    .bind(c.params.sid)
    .first<SchoolRow>();
  const roles = school ? await memberRoles(c.env, u.id, school.id) : [];
  const sysCall = route.sysToo === true && u.sys_admin === 1;
  if (!school || (!roles.length && !sysCall)) throw fail(404, 'school', MSG.noSchool);
  if (school.status === 'maintenance' && c.req.method !== 'GET')
    throw fail(503, 'maintenance', 'Trường đang được khôi phục dữ liệu. Thử lại sau.');
  const store = schoolDb(c.env.SCHOOL_DB, school.id);
  const { homeroom, subs } = roles.includes('teacher')
    ? await teacherClasses(store, u.id)
    : { homeroom: [], subs: [] };
  c.school = school;
  c.db = store;
  c.principal = {
    userId: u.id,
    admin: u.sys_admin === 1,
    academic: u.is_academic === 1,
    roles,
    homeroom,
    subs,
  };
  if (sysCall) return;
  let classId = c.params.cid;
  if (c.params.stid) {
    const st = await store.first<{ class_id: string }>(
      'SELECT class_id FROM students WHERE id = ?',
      [c.params.stid],
    );
    if (!st) throw fail(404, 'student', 'Không có học sinh này.');
    classId = st.class_id;
  }
  if (!can(c.principal, route.action!, { classId })) throw fail(403, 'forbidden', MSG.forbidden);
}

/**
 * Đường ngoài trường (thư viện chung, "Của tôi"): vai toàn hệ thống của người gọi cộng mọi vai ở các trường
 * đang dùng (một tài khoản giáo viên dùng nhiều trường, K11).
 */
async function prepareLib(c: Ctx, route: RouteDef) {
  const u = me(c);
  const rows = await c.env.SYS.prepare(
    `SELECT DISTINCT m.role FROM memberships m JOIN schools s ON s.id = m.school_id
     WHERE m.user_id = ? AND s.status != 'deleted'`,
  )
    .bind(u.id)
    .all<{ role: SchoolRole }>();
  c.principal = { ...userPrincipal(u), roles: rows.results.map((r) => r.role) };
  if (!can(c.principal, route.action!)) throw fail(403, 'forbidden', MSG.forbidden);
}

/** Xử lý `/api/v1/*`. Trả `null` nếu không phải đường của v1. */
export async function handleV1(req: Request, env: V1Env): Promise<Response | null> {
  const url = new URL(req.url);
  if (!url.pathname.startsWith('/api/v1/')) return null;
  const path = url.pathname.slice('/api/v1'.length).replace(/\/+$/, '') || '/';
  try {
    let route: RouteDef | null = null;
    let params: Record<string, string> = {};
    let pathHit = false;
    for (const r of ROUTES) {
      const p = matchPath(r.path, path);
      if (!p) continue;
      pathHit = true;
      if (r.method === req.method) {
        route = r;
        params = p;
        break;
      }
    }
    if (!route) throw fail(pathHit ? 405 : 404, 'path', 'Không có đường này.');
    if (route.scope === 'dev' && env.DEV_TOOLS !== '1')
      throw fail(404, 'path', 'Không có đường này.');
    await ensureSys(env);
    const c: Ctx = {
      req,
      env,
      url,
      params,
      body: route.raw ? {} : await readBody(req),
      user: null,
      authId: null,
      shared: false,
      school: null,
      db: null,
      principal: null,
    };
    if (['user', 'sys', 'lib', 'school'].includes(route.scope)) {
      await loadUser(c);
      if (!c.user) throw fail(401, 'auth', 'Chưa đăng nhập, hoặc phiên đã hết.');
      if (route.scope === 'sys' && c.user.sys_admin !== 1)
        throw fail(403, 'forbidden', MSG.forbidden);
      if (route.scope === 'lib') await prepareLib(c, route);
      if (route.scope === 'school') await prepareSchool(c, route);
    }
    const out = await H[route.key](c);
    const log = LOGGED[route.key];
    if (log && c.db && (!(out instanceof Response) || out.ok))
      await logAccess(c.db, c.user!.id, route.key, { kind: log.kind, id: c.params[log.param] });
    return out instanceof Response ? out : json(out);
  } catch (e) {
    if (e instanceof HttpError) return toResponse(e);
    console.error(e);
    return json({ error: 'server', message: 'Máy chủ gặp lỗi. Thử lại sau.' }, 500);
  }
}
