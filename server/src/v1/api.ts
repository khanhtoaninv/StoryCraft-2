// API v1 (mốc 11 đợt 1–4, mốc 12): tài khoản người lớn, trường / khối / lớp / học sinh, học sinh vào buổi.
// Mọi yêu cầu đi qua `handleV1`: tìm đường trong ROUTES → xác thực theo `scope` → kiểm quyền bằng
// `can()` (KIEN-TRUC 12.4) → gọi hàm xử lý. Dữ liệu trường chỉ đọc qua `schoolDb()` (K1′).
import {
  checkStaffRows,
  checkStudentNames,
  checkStudentRows,
  cleanName,
  isEmail,
  normBirth,
  studentKey,
  type StaffRow,
  type StudentRow as StudentFileRow,
} from '../../../src/core/rosterRules';
import { can, type Principal, type SchoolRole } from '../can';
import type { CourseLock } from '../courseLock';
import { migrateD1, SYS_MIGRATIONS } from '../migrate';
import { schoolDb, type SchoolDb, type SchoolStore, type Stmt } from '../schoolDb';
import { hashSecret, randomHex, sha256, verifySecret } from '../secret';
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
import { AI_H } from './aiService';
import { AUDIO_H } from './audio';
import { LIB_DRAFT_H } from './libDraft';
import { SETTINGS_H } from './settings';
import { LIB_ITEM_H } from './libItems';
import { READING_H } from './reading';
import { CRITERIA_H } from './readingSettings';
import { LIB_REVIEW_H } from './libReview';
import { LIB_FOLDER_H } from './libFolders';
import { LIB_SHARE_H } from './libShare';
import { OPS_H } from './ops';
import { CONVERT_H } from './convert';
import { CONVERT32_H } from './convert32';
import { RECORD_H } from './records';
import { JOURNEY_H } from './journey';
import { OPS2_H } from './dieuhanh';
import { TEACHER_H } from './teachers';
import { classSnap, studentSnap, TRASH_H, trashPut } from './trash';
import { PROGRESS_H } from './progressApi';
import { changeMany, dayOf, ENROLL_H, moveAt } from './enroll';
import { activeSql } from '../../../src/core/rosterAt';
import { PROFILE_H } from './profile';
import { SYS2_H, sysLog } from './sysAdmin';
import { okUrl } from '../../../src/core/workMatch';
import {
  classPlan,
  closeLive,
  endSession,
  liveExpired,
  liveEnd,
  settleLive,
  mySub,
  SESSION_H,
  startSession,
  wholeClass,
  type SessionRow,
} from './sessions';
import { atLocal, localDate } from '../../../src/core/schedule';
import { demoInfo, demoRun } from './demo';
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
  /**
   * Bí mật dùng để mã hóa khóa dịch vụ Admin nhập (SPEC §12.4): `wrangler secret put`, trên máy ở
   * `server/.dev.vars`. Địa chỉ gốc dịch vụ và tên mô hình đổi được (kiểm trỏ sang dịch vụ giả).
   */
  SETTINGS_KEY?: string;
  OPENAI_BASE_URL?: string;
  OPENAI_QUIZ_MODEL?: string;
  OPENAI_IMAGE_MODEL?: string;
  /** Chỉ dùng khi kiểm: địa chỉ phân giải tên miền khác, và "host:cổng" được tải dù là nội bộ (`webFetch.ts`). */
  DNS_URL?: string;
  FETCH_ALLOW?: string;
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
  display_name?: string | null;
  avatar?: string | null;
  must_change_password?: number;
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
  homeroom_id: string | null;
  status: string;
}
interface StudentRow {
  id: string;
  display_name: string;
  pin_hash: string;
  pin_fail: number;
  pin_locked_until: number;
  status: string;
  parent_contact: string;
  profile: string;
}
/**
 * Học sinh đang học lớp `cid` lúc này (bản 3.2 D4: cùng điều kiện với `rosterAt`; bảo lưu, ngừng học, chuyển đi
 * theo ngày hiệu lực thì không còn).
 */
const IN_CLASS = () =>
  `SELECT s.* FROM students s JOIN student_classes k ON k.student_id = s.id WHERE k.class_id = ? AND ${activeSql('k')}`;
interface LiveRow {
  id: string;
  class_id: string;
  teacher_id: string;
  started_at: number;
  ended_at: number | null;
  status: string;
  substitute_id: string | null;
  scheduled_at: number | null;
  minutes: number;
  join_code: string | null;
  mode: string;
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
  code: 'Mã buổi không đúng, hoặc buổi đã kết thúc. Kiểm tra lại 6 số trên màn hình giáo viên.',
  idle: 'Buổi chưa bắt đầu. Chờ giáo viên bắt đầu buổi.',
  student: 'Không thấy tên này trong buổi.',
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
    "SELECT role FROM memberships WHERE user_id = ? AND school_id = ? AND status = 'active' ORDER BY role",
  )
    .bind(userId, schoolId)
    .all<{ role: SchoolRole }>();
  return rows.results.map((r) => r.role);
}

async function meOf(env: V1Env, u: UserRow) {
  const rows = await env.SYS.prepare(
    `SELECT s.id, s.name, s.status, group_concat(m.role) AS roles FROM memberships m
     JOIN schools s ON s.id = m.school_id WHERE m.user_id = ? AND s.status != 'deleted'
       AND m.status = 'active' GROUP BY s.id ORDER BY s.name`,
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
      displayName: u.display_name ?? null,
      avatar: u.avatar ?? null,
      mustChangePassword: u.must_change_password === 1,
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

export const checkNewPassword = (p: string) => {
  if (p.length < PASS_MIN) throw fail(400, 'password', `Mật khẩu cần ít nhất ${PASS_MIN} ký tự.`);
};

// ---------- lời mời của Admin, lớp của giáo viên ----------

/** Phần thêm của lời mời Admin (đợt 1): bật Học vụ, Vận hành các trường. */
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
 * Lớp giáo viên chủ nhiệm (L, `classes.homeroom_id`) và lớp có buổi được phân dạy thay còn hạn (B; đợt 5).
 * Tính lại mỗi yêu cầu: đổi chủ nhiệm thì giáo viên cũ mất quyền ngay.
 */
export async function teacherClasses(
  store: SchoolStore,
  userId: string,
): Promise<{ homeroom: string[]; subs: string[] }> {
  const rows = await store.all<{ id: string }>('SELECT id FROM classes WHERE homeroom_id = ?', [
    userId,
  ]);
  const subs = await store.all<{ class_id: string }>(
    "SELECT DISTINCT class_id FROM sessions WHERE substitute_id = ? AND status != 'cancelled' AND edit_until > ? AND class_id IS NOT NULL",
    [userId, now()],
  );
  return { homeroom: rows.map((r) => r.id), subs: subs.map((r) => r.class_id) };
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
async function liveOf(c: Ctx, classId: string): Promise<LiveRow | null> {
  await settleLive(c, db(c), classId);
  return db(c).first<LiveRow>(
    "SELECT * FROM sessions WHERE class_id = ? AND status = 'live' ORDER BY started_at DESC LIMIT 1",
    [classId],
  );
}
const liveOut = (s: LiveRow | SessionRow | null) =>
  s ? { sessionId: s.id, startedAt: s.started_at, joinCode: s.join_code } : null;

/**
 * Bản 3.2 D11: học sinh không có PIN (không đăng nhập; vào buổi Live bằng mã buổi + chọn tên). Hồ sơ mới ghi
 * `pin_hash` rỗng (cột giữ tới khi dọn bảng); `pin` trả về rỗng.
 */
async function newPins(names: { id: string; name: string }[]) {
  return names.map((s) => ({ ...s, pin: '', hash: '' }));
}

export async function createInvites(c: Ctx, schoolId: string, rows: StaffRow[]) {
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

export async function createSchool(env: V1Env, name: string, id = `sch_${randomHex(6)}`) {
  await env.SYS.prepare(
    'INSERT INTO schools (id, name, db_name, created_at, status) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(id, name, `school:${id}`, now(), 'active')
    .run();
  // Gọi một lần để Durable Object của trường được tạo và chạy tệp di chuyển ngay.
  await schoolDb(env, id).migrations();
  return { id, name };
}

/** Thêm lớp. Lớp không có mã cố định (K13: học sinh vào bằng mã buổi; cột mã lớp bỏ ở đợt 8). */
async function createClass(
  store: SchoolStore,
  v: {
    name: string;
    gradeId: string | null;
    year: string;
    homeroom?: string | null;
  },
) {
  const id = `cls_${randomHex(6)}`;
  await store.run(
    "INSERT INTO classes (id, grade_id, name, school_year, homeroom_id, status) VALUES (?, ?, ?, ?, ?, 'open')",
    [id, v.gradeId, v.name, v.year, v.homeroom ?? null],
  );
  return {
    id,
    name: v.name,
    gradeId: v.gradeId,
    schoolYear: v.year,
    homeroomId: v.homeroom ?? null,
  };
}

/** Người này là giáo viên của trường (để giao chủ nhiệm). */
async function mustTeacher(c: Ctx, uid: string) {
  if (!(await memberRoles(c.env, uid, c.school!.id)).includes('teacher'))
    throw fail(400, 'teacher', 'Người này không phải giáo viên của trường.');
}

/** Ghi các nhánh giáo trình của lớp: `[{ curriculumId, isDefault }]` hoặc mã giáo trình; nhánh đầu là mặc định nếu không chọn. */
async function setBranches(c: Ctx, classId: string, list: unknown[]) {
  const items = list
    .map((x) =>
      typeof x === 'string'
        ? { curriculumId: str(x, 64), isDefault: false }
        : {
            curriculumId: str((x as Record<string, unknown>)?.curriculumId, 64),
            isDefault: (x as Record<string, unknown>)?.isDefault === true,
          },
    )
    .filter((x) => x.curriculumId);
  const ids = [...new Set(items.map((x) => x.curriculumId))];
  if (ids.length !== items.length) throw fail(400, 'curricula', 'Một giáo trình chỉ là một nhánh.');
  if (ids.length) {
    const have = await c.env.SYS.prepare(
      `SELECT id FROM curricula WHERE id IN (${ids.map(() => '?').join(',')})`,
    )
      .bind(...ids)
      .all<{ id: string }>();
    if (have.results.length !== ids.length)
      throw fail(400, 'curricula', 'Có giáo trình không tồn tại.');
  }
  const def = Math.max(
    0,
    items.findIndex((x) => x.isDefault),
  );
  // Mã nhánh giữ nguyên cho giáo trình đã có (lịch và buổi trỏ tới mã nhánh); giáo trình mới lấy mã chưa dùng.
  const old = await db(c).all<{ branch_id: string; curriculum_id: string }>(
    'SELECT branch_id, curriculum_id FROM class_curricula WHERE class_id = ?',
    [classId],
  );
  const taken = new Set(old.map((o) => o.branch_id));
  let n = 1;
  const branchOf = (cid: string) => {
    const had = old.find((o) => o.curriculum_id === cid);
    if (had) return had.branch_id;
    while (taken.has(`b${n}`)) n++;
    taken.add(`b${n}`);
    return `b${n}`;
  };
  await db(c).batch([
    { sql: 'DELETE FROM class_curricula WHERE class_id = ?', params: [classId] },
    ...items.map((x, i) => ({
      sql: 'INSERT INTO class_curricula (class_id, branch_id, curriculum_id, is_default) VALUES (?, ?, ?, ?)',
      params: [classId, branchOf(x.curriculumId), x.curriculumId, i === def ? 1 : 0],
    })),
  ]);
}

/** Cho các hồ sơ `ids` vào lớp (bỏ qua em đang học lớp đó). Trả số em mới vào. */
/** Xếp lớp có hiệu lực từ 0 giờ ngày hôm nay (cả buổi sáng nay đã có tên em trong danh sách của buổi). */
async function enroll(c: Ctx, classId: string, ids: string[], at = dayOf(undefined).at) {
  const want = [...new Set(ids.filter(Boolean))];
  if (!want.length) return 0;
  const have = await db(c).all<{ id: string }>(
    `SELECT id FROM students WHERE status = 'active' AND id IN (${want.map(() => '?').join(',')})`,
    want,
  );
  if (have.length !== want.length) throw fail(400, 'student', 'Có học sinh không thuộc trường.');
  // Bản 3.2 D3: dòng xếp lớp có trạng thái và ngày hiệu lực (`enroll.ts`).
  return changeMany(
    db(c),
    want.map((studentId) => ({ studentId, classId })),
    'active',
    at,
    null,
  );
}

/** JSON của một cột hồ sơ (hỏng thì rỗng). */
function jsonOf(raw: string | null | undefined): Record<string, string> {
  try {
    const v = JSON.parse(raw ?? '{}') as unknown;
    return v && typeof v === 'object' ? (v as Record<string, string>) : {};
  } catch {
    return {};
  }
}
function readProfile(v: unknown): Record<string, string> {
  if (!v || typeof v !== 'object') return {};
  const o = v as Record<string, unknown>;
  const out: Record<string, string> = {};
  if (o.birth !== undefined) {
    const b = normBirth(str(o.birth, 20));
    if (b === null) throw fail(400, 'birth', 'Ngày sinh không đúng (dd/mm/yyyy).');
    out.birth = b;
  }
  if (o.nickname !== undefined) out.nickname = cleanName(str(o.nickname, 80));
  return out;
}
function readContact(v: unknown): Record<string, string> {
  if (!v || typeof v !== 'object') return {};
  const o = v as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const k of ['name', 'phone', 'other'] as const)
    if (o[k] !== undefined) out[k] = str(o[k], 200).trim();
  return out;
}

// ---------- các hàm xử lý ----------

/** Học sinh đã vào buổi (mã ở tiêu đề `x-sc-student`): trường, kho, buổi đang dạy, học sinh. */
async function studentJoin(c: Ctx) {
  const token = c.req.headers.get('x-sc-student') ?? '';
  const schoolId = token.split('.')[0];
  const bad = fail(401, 'token', 'Chưa vào buổi.');
  const school = await c.env.SYS.prepare(
    "SELECT * FROM schools WHERE id = ? AND status != 'deleted'",
  )
    .bind(schoolId)
    .first<SchoolRow>();
  if (!school) throw bad;
  const store = schoolDb(c.env, school.id);
  const j = await store.first<{ session_id: string; student_id: string }>(
    'SELECT session_id, student_id FROM joins WHERE token_hash = ?',
    [await sha256(token)],
  );
  if (!j) throw bad;
  const s = await store.first<LiveRow>('SELECT * FROM sessions WHERE id = ?', [j.session_id]);
  if (!s || s.status !== 'live') throw fail(410, 'ended', MSG.ended);
  const st = await store.first<StudentRow>('SELECT * FROM students WHERE id = ?', [j.student_id]);
  if (!st) throw fail(410, 'ended', MSG.ended);
  return { school, store, s, st };
}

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
    // Ô nhập nhận email hoặc username (0.13.13); gửi bằng `email` như trước, hoặc `login`.
    const who = str(c.body.login ?? c.body.email, 320)
      .trim()
      .toLowerCase();
    const password = str(c.body.password, 500);
    const u = await c.env.SYS.prepare('SELECT * FROM users WHERE email = ? OR username = ?')
      .bind(who, who)
      .first<UserRow>();
    if (!u || u.status !== 'active') throw fail(401, 'login', MSG.login);
    await checkPassword(c.env, u, password);
    // S4: lần đăng nhập cuối (Admin tìm tài khoản).
    await c.env.SYS.prepare('UPDATE users SET last_login_at = ? WHERE id = ?')
      .bind(now(), u.id)
      .run();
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
    // Mật khẩu tạm (0.13.8): người vừa đăng nhập bằng mật khẩu tạm không phải nhập lại mật khẩu cũ, nhưng không được đặt lại đúng mật khẩu tạm.
    const pending = me(c).must_change_password === 1;
    if (!pending) await checkPassword(c.env, me(c), str(c.body.old, 500));
    const next = str(c.body.new, 500);
    checkNewPassword(next);
    if (pending && (await verifySecret(next, me(c).pass_hash)))
      throw fail(400, 'password', 'Hãy đặt mật khẩu khác mật khẩu tạm.');
    await c.env.SYS.batch([
      c.env.SYS.prepare(
        'UPDATE users SET pass_hash = ?, must_change_password = 0 WHERE id = ?',
      ).bind(await hashSecret(next), me(c).id),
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
    // Lời mời của Admin (đợt 1): một link gom vai Học vụ và Vận hành nhiều trường.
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

  // ----- Admin (đợt 1): Học vụ toàn hệ thống, Vận hành theo trường; không xem dữ liệu học sinh (K4) -----

  /** Người giữ vai quản (Học vụ, Vận hành) và lời mời quản chưa nhận. */
  sysPeople: async (c) => {
    const rows = await c.env.SYS.prepare(
      `SELECT u.id, u.email, u.name, u.status, u.is_academic, u.sys_admin, u.last_login_at,
              (SELECT group_concat(m.school_id) FROM memberships m
               WHERE m.user_id = u.id AND m.role = 'ops') AS ops,
              (SELECT group_concat(m.school_id) FROM memberships m
               WHERE m.user_id = u.id AND m.role = 'teacher' AND m.status = 'active') AS teach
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
      teach: string | null;
      last_login_at: number | null;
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
        // Bản 3.2 D10: "Cũng là giáo viên" (dạy ở các trường mình Vận hành).
        teacherSchools: u.teach ? u.teach.split(',').sort() : [],
        lastLoginAt: u.last_login_at,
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

  /** Đặt vai của một người: bật / tắt Học vụ; danh sách trường người này làm Vận hành. */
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
          throw fail(409, 'last-admin', 'Trường phải còn ít nhất một người Vận hành.');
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
    // Bản 3.2 D10: "Cũng là giáo viên": người quản có thêm vai giáo viên ở các trường mình Vận hành (Học vụ
    // không thuộc trường nào thì cần ít nhất một trường Vận hành). Tắt: bỏ vai giáo viên ở các trường đó.
    if (typeof c.body.teacher === 'boolean') {
      const ops = Array.isArray(c.body.opsSchools)
        ? [...new Set(c.body.opsSchools.map((x) => str(x, 64)))]
        : (
            await c.env.SYS.prepare(
              "SELECT school_id FROM memberships WHERE user_id = ? AND role = 'ops'",
            )
              .bind(uid)
              .all<{ school_id: string }>()
          ).results.map((r) => r.school_id);
      if (c.body.teacher && !ops.length)
        throw fail(
          400,
          'school',
          'Giao ít nhất một trường Vận hành trước khi bật "Cũng là giáo viên".',
        );
      for (const sid of ops)
        stmts.push(
          c.body.teacher
            ? c.env.SYS.prepare(
                "INSERT OR REPLACE INTO memberships (user_id, school_id, role, status) VALUES (?, ?, 'teacher', 'active')",
              ).bind(uid, sid)
            : c.env.SYS.prepare(
                "DELETE FROM memberships WHERE user_id = ? AND school_id = ? AND role = 'teacher'",
              ).bind(uid, sid),
        );
    }
    if (stmts.length) await c.env.SYS.batch(stmts);
    if (typeof c.body.teacher === 'boolean')
      await sysLog(c, c.body.teacher ? 'role.teacher.add' : 'role.teacher.remove', {
        kind: 'user',
        id: uid,
      });
    // S4: nhật ký hệ thống (cấp / gỡ vai).
    if (typeof c.body.academic === 'boolean')
      await sysLog(c, c.body.academic ? 'role.academic.add' : 'role.academic.remove', {
        kind: 'user',
        id: uid,
      });
    if (Array.isArray(c.body.opsSchools))
      await sysLog(c, 'role.ops.set', { kind: 'user', id: uid }, { schools: c.body.opsSchools });
    return { ok: true };
  },

  /**
   * Mời người quản (Học vụ và / hoặc Vận hành các trường). Email đã có tài khoản thì gán vai ngay, không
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
      throw fail(400, 'role', 'Chọn vai Học vụ hoặc ít nhất một trường làm Vận hành.');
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
    const made = await createSchool(c.env, name);
    await sysLog(c, 'school.create', { kind: 'school', id: made.id }, { name });
    return made;
  },

  school: async (c) => ({
    id: c.school!.id,
    name: c.school!.name,
    status: c.school!.status,
    // Admin không thuộc trường vẫn làm việc của Vận hành (bản 3.21): màn trường coi như có vai Vận hành.
    roles: c.principal!.admin && !c.principal!.roles.length ? ['ops'] : c.principal!.roles,
    homeroom: c.principal!.homeroom,
    subs: c.principal!.subs,
  }),

  inviteCreate: async (c) => {
    const list = Array.isArray(c.body.rows) ? (c.body.rows as Record<string, unknown>[]) : [c.body];
    const { rows, errors } = checkStaffRows(
      list.map((r) => ({ name: str(r.name), email: str(r.email), role: str(r.role) })),
    );
    if (errors.length) throw fail(400, 'rows', 'Danh sách có dòng lỗi.', { errors });
    // Admin không thuộc trường chỉ được mời Vận hành (bảng 12.4 hàng 1); Vận hành mời giáo viên và
    // Vận hành khác của trường mình.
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

  /**
   * Người trong trường (bản 3.2 D10): vai đang dùng, vai giáo viên đã ngừng (`stopped`), lớp chủ nhiệm, lớp
   * đang dạy thay, số buổi đã dạy (có buổi thì chỉ ngừng được, không xóa).
   */
  members: async (c) => {
    const rows = await c.env.SYS.prepare(
      `SELECT u.id, u.email, u.name, u.status, u.phone,
              group_concat(CASE WHEN m.status = 'active' THEN m.role END) AS roles,
              max(CASE WHEN m.role = 'teacher' AND m.status = 'stopped' THEN 1 ELSE 0 END) AS stopped
       FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.school_id = ? GROUP BY u.id ORDER BY u.name`,
    )
      .bind(c.school!.id)
      .all<{
        id: string;
        email: string;
        name: string;
        status: string;
        roles: string | null;
        stopped: number;
        phone: string | null;
      }>();
    const homeroom = await db(c).all<{ id: string; homeroom_id: string }>(
      "SELECT id, homeroom_id FROM classes WHERE homeroom_id IS NOT NULL AND status = 'open'",
    );
    const subs = await db(c).all<{ substitute_id: string; class_id: string }>(
      "SELECT DISTINCT substitute_id, class_id FROM sessions WHERE substitute_id IS NOT NULL AND status != 'cancelled' AND (edit_until IS NULL OR edit_until > ?)",
      [now()],
    );
    const taught = await db(c).all<{ uid: string; n: number }>(
      `SELECT uid, count(*) AS n FROM (
         SELECT teacher_id AS uid FROM sessions WHERE status IN ('live', 'done') AND teacher_id IS NOT NULL
         UNION ALL SELECT substitute_id FROM sessions WHERE status IN ('live', 'done') AND substitute_id IS NOT NULL
       ) GROUP BY uid`,
    );
    return rows.results.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      phone: u.phone ?? '',
      status: u.status,
      roles: (u.roles ?? '').split(',').filter(Boolean).sort(),
      stopped: u.stopped === 1,
      classes: homeroom.filter((t) => t.homeroom_id === u.id).map((t) => t.id),
      subClasses: [...new Set(subs.filter((t) => t.substitute_id === u.id).map((t) => t.class_id))],
      taught: taught.find((t) => t.uid === u.id)?.n ?? 0,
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
        throw fail(409, 'last-admin', 'Trường phải còn ít nhất một người Vận hành.');
    }
    await c.env.SYS.prepare('DELETE FROM memberships WHERE user_id = ? AND school_id = ?')
      .bind(uid, c.school!.id)
      .run();
    // Lớp người này chủ nhiệm thành "chưa có chủ nhiệm" (Vận hành giao người khác).
    await db(c).batch([
      { sql: 'UPDATE classes SET homeroom_id = NULL WHERE homeroom_id = ?', params: [uid] },
    ]);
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

  /** Mọi lớp của trường (Vận hành, bảng 12.4 "Xem mọi lớp"). */
  classes: async (c) => {
    const rows = await db(c).all<ClassRow & { students: number }>(
      `SELECT c.*, (SELECT count(*) FROM student_classes k WHERE k.class_id = c.id AND ${activeSql('k')})
       AS students FROM classes c ORDER BY c.status, c.name`,
    );
    const branches = await db(c).all<{
      class_id: string;
      branch_id: string;
      curriculum_id: string;
      is_default: number;
    }>('SELECT * FROM class_curricula ORDER BY class_id, branch_id');
    const live = await db(c).all<{ class_id: string }>(
      "SELECT class_id FROM sessions WHERE status = 'live'",
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      gradeId: r.grade_id,
      schoolYear: r.school_year,
      students: r.students,
      homeroomId: r.homeroom_id,
      status: r.status,
      // Giữ trường `teachers` (mốc 11) = [chủ nhiệm] cho màn cũ.
      teachers: r.homeroom_id ? [r.homeroom_id] : [],
      curricula: branches
        .filter((b) => b.class_id === r.id)
        .map((b) => ({
          branchId: b.branch_id,
          curriculumId: b.curriculum_id,
          isDefault: b.is_default === 1,
        })),
      live: live.some((l) => l.class_id === r.id),
    }));
  },

  /** Lập lớp: tên, khối, chủ nhiệm, các giáo trình (nhánh), học sinh có sẵn trong trường. */
  classCreate: async (c) => {
    const name = cleanName(str(c.body.name));
    if (!name) throw fail(400, 'name', 'Thiếu tên lớp.');
    const gradeId = str(c.body.gradeId) || null;
    if (gradeId && !(await db(c).first('SELECT id FROM grades WHERE id = ?', [gradeId])))
      throw fail(400, 'grade', 'Không có khối này.');
    const homeroom = str(c.body.homeroomId, 64) || null;
    if (homeroom) await mustTeacher(c, homeroom);
    const year = str(c.body.schoolYear, 20) || schoolYear();
    const made = await createClass(db(c), { name, gradeId, year, homeroom });
    if (Array.isArray(c.body.curricula)) await setBranches(c, made.id, c.body.curricula);
    if (Array.isArray(c.body.studentIds))
      await enroll(
        c,
        made.id,
        c.body.studentIds.map((v) => str(v, 64)),
      );
    return made;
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

  /** Xóa lớp (app hỏi xác nhận): hồ sơ học sinh giữ ở trường, chỉ bỏ quan hệ lớp. */
  classDelete: async (c) => {
    const cls = await classOf(c, c.params.cid);
    await endClassLive(c, cls.id, 'class-deleted');
    // 0.13.15: vào Thùng rác trước khi bỏ các dòng (khôi phục được trong 30 ngày).
    await trashPut(c, 'class', cls.id, cls.name, await classSnap(c, cls.id));
    await db(c).batch([
      { sql: 'DELETE FROM student_classes WHERE class_id = ?', params: [cls.id] },
      { sql: 'DELETE FROM class_curricula WHERE class_id = ?', params: [cls.id] },
      // Buổi chưa dạy và lịch của lớp bỏ theo lớp; buổi đã dạy giữ (dữ liệu buổi).
      {
        sql: `DELETE FROM session_lesson_links WHERE session_id IN (SELECT id FROM sessions
              WHERE class_id = ? AND status IN ('planned', 'cancelled'))`,
        params: [cls.id],
      },
      {
        sql: "DELETE FROM sessions WHERE class_id = ? AND status IN ('planned', 'cancelled')",
        params: [cls.id],
      },
      { sql: 'DELETE FROM class_schedules WHERE class_id = ?', params: [cls.id] },
      { sql: 'DELETE FROM classes WHERE id = ?', params: [cls.id] },
    ]);
    return { ok: true };
  },

  /** Đổi chủ nhiệm (đúng 1 người): giáo viên cũ mất quyền với lớp ngay (quyền tính lại mỗi yêu cầu). */
  classHomeroom: async (c) => {
    const cls = await classOf(c, c.params.cid);
    const uid = str(c.body.userId, 64) || null;
    if (uid) await mustTeacher(c, uid);
    await db(c).run('UPDATE classes SET homeroom_id = ? WHERE id = ?', [uid, cls.id]);
    return { ok: true, homeroomId: uid };
  },

  /** Giáo trình của lớp: mỗi giáo trình một nhánh lộ trình, một nhánh mặc định. */
  classCurricula: async (c) => {
    const cls = await classOf(c, c.params.cid);
    const list = Array.isArray(c.body.curricula) ? c.body.curricula : [];
    await setBranches(c, cls.id, list);
    return { ok: true };
  },

  /** Lưu trữ lớp (chỉ xem: mọi ghi vào lớp trả 409) hoặc mở lại. */
  classArchive: async (c) => {
    const cls = await classOf(c, c.params.cid);
    const archived = c.body.archived !== false;
    await db(c).run('UPDATE classes SET status = ? WHERE id = ?', [
      archived ? 'archived' : 'open',
      cls.id,
    ]);
    if (archived) await endClassLive(c, cls.id, 'class-archived');
    return { ok: true, status: archived ? 'archived' : 'open' };
  },

  students: async (c) => {
    const cls = await classOf(c, c.params.cid);
    const rows = await db(c).all<StudentRow>(`${IN_CLASS()} ORDER BY k.from_at, s.rowid`, [cls.id]);
    return {
      classId: cls.id,
      className: cls.name,
      status: cls.status,
      students: rows.map((s) => ({
        id: s.id,
        name: s.display_name,
        locked: s.pin_locked_until > now(),
        // Ngày sinh dd/mm/yyyy (hoặc trống): màn dạy nhắc sinh nhật trong tuần (mốc 13a).
        birth: jsonOf(s.profile).birth ?? '',
      })),
    };
  },

  /**
   * Thêm học sinh vào lớp: `names` (hồ sơ mới; trùng tên với hồ sơ của trường thì lỗi, dùng "Thêm từ hồ sơ
   * trường") hoặc `studentIds` (hồ sơ có sẵn; một học sinh học nhiều lớp dùng một PIN). Lỗi một dòng thì không
   * ghi dòng nào. PIN của hồ sơ mới chỉ trả một lần để in thẻ.
   */
  studentsAdd: async (c) => {
    const cls = await classOf(c, c.params.cid);
    const ids = Array.isArray(c.body.studentIds) ? c.body.studentIds.map((v) => str(v, 64)) : [];
    const names = Array.isArray(c.body.names) ? c.body.names.map((v) => str(v, 200)) : [];
    if (!names.length && !ids.length) throw fail(400, 'rows', 'Danh sách trống.');
    if (names.length > 200) throw fail(400, 'rows', 'Mỗi lần nhập tối đa 200 học sinh.');
    const old = await db(c).all<{ display_name: string }>(
      "SELECT display_name FROM students WHERE status = 'active'",
    );
    const errors = checkStudentNames(
      names,
      old.map((o) => o.display_name),
    ).map((e) =>
      /đã có trong lớp/.test(e.message)
        ? { ...e, message: e.message.replace('đã có trong lớp', 'đã có hồ sơ ở trường') }
        : e,
    );
    if (errors.length) throw fail(400, 'rows', 'Danh sách có dòng lỗi.', { errors });
    const made = await newPins(
      names.map((n) => ({ id: `st_${randomHex(6)}`, name: cleanName(n) })),
    );
    const at = now();
    await db(c).batch(
      made.flatMap((s) => [
        {
          sql: 'INSERT INTO students (id, display_name, pin_hash) VALUES (?, ?, ?)',
          params: [s.id, s.name, s.hash],
        },
        {
          sql: 'INSERT INTO student_classes (student_id, class_id, from_at) VALUES (?, ?, ?)',
          params: [s.id, cls.id, at],
        },
      ]),
    );
    const enrolled = ids.length ? await enroll(c, cls.id, ids) : 0;
    return {
      className: cls.name,
      enrolled,
      students: made.map(({ id, name, pin }) => ({ id, name, pin })),
    };
  },

  /** Hồ sơ học sinh của trường (Vận hành): mọi học sinh, kèm các lớp đang học. */
  schoolStudents: async (c) => {
    // Bản 3.2 D3: em ngừng học vẫn có hồ sơ (không xóa); lớp kèm trạng thái lúc này (đang học / bảo lưu).
    const rows = await db(c).all<StudentRow>('SELECT * FROM students ORDER BY display_name');
    const t = now();
    const links = await db(c).all<{ student_id: string; class_id: string; status: string }>(
      `SELECT student_id, class_id, status FROM student_classes k
       WHERE k.from_at <= ${t} AND (k.to_at IS NULL OR k.to_at > ${t}) AND k.status != 'stopped'`,
    );
    const pendingIn = await db(c).all<{
      student_id: string;
      to_class: string;
      effective_date: string;
    }>("SELECT student_id, to_class, effective_date FROM class_transfers WHERE status = 'pending'");
    // Số liệu nhanh cho bảng học sinh (phiên 47): chuyên cần, điểm TB (thang 10), số ghi chú.
    const att = await db(c).all<{ student_id: string; came: number; n: number }>(
      `SELECT student_id, SUM(CASE WHEN state IN ('present', 'late') THEN 1 ELSE 0 END) AS came,
       COUNT(*) AS n FROM attendance GROUP BY student_id`,
    );
    const sc = await db(c).all<{ student_id: string; avg: number | null }>(
      `SELECT student_id, AVG(score * 10.0 / max) AS avg FROM exam_scores
       WHERE score IS NOT NULL AND max > 0 GROUP BY student_id`,
    );
    const nt = await db(c).all<{ student_id: string; n: number }>(
      'SELECT student_id, COUNT(*) AS n FROM student_notes GROUP BY student_id',
    );
    return rows.map((s) => {
      const a = att.find((x) => x.student_id === s.id);
      const avg = sc.find((x) => x.student_id === s.id)?.avg;
      const pc = jsonOf(s.parent_contact);
      return {
        id: s.id,
        name: s.display_name,
        birth: jsonOf(s.profile).birth ?? '',
        classes: links.filter((l) => l.student_id === s.id).map((l) => l.class_id),
        classStatus: Object.fromEntries(
          links.filter((l) => l.student_id === s.id).map((l) => [l.class_id, l.status]),
        ),
        status: s.status,
        pending: pendingIn
          .filter((x) => x.student_id === s.id)
          .map((x) => ({ toClass: x.to_class, date: x.effective_date })),
        locked: s.pin_locked_until > now(),
        attRate: a?.n ? Math.round((a.came / a.n) * 100) : null,
        sessions: a?.n ?? 0,
        avg10: typeof avg === 'number' ? Math.round(avg * 10) / 10 : null,
        notes: nt.find((x) => x.student_id === s.id)?.n ?? 0,
        parent: pc.name ?? '',
        phone: pc.phone ?? '',
      };
    });
  },

  /** Một hồ sơ: cơ bản, liên hệ phụ huynh, các lớp (cả lớp đã học xong). */
  studentGet: async (c) => {
    const st = await studentOf(c);
    const links = await db(c).all<{ class_id: string; from_at: number; to_at: number | null }>(
      'SELECT class_id, from_at, to_at FROM student_classes WHERE student_id = ? ORDER BY from_at',
      [st.id],
    );
    const names = await db(c).all<{ id: string; name: string; status: string }>(
      'SELECT id, name, status FROM classes',
    );
    const ops = c.principal!.roles.includes('ops');
    return {
      id: st.id,
      name: st.display_name,
      profile: jsonOf(st.profile),
      // Liên hệ phụ huynh: Vận hành quản (bảng 12.4); giáo viên lớp xem để liên lạc.
      parentContact: jsonOf(st.parent_contact),
      locked: st.pin_locked_until > now(),
      classes: links
        // Giáo viên chỉ thấy các lớp mình được giao của em (không lộ lớp khác của trường).
        .filter(
          (l) =>
            ops ||
            c.principal!.homeroom.includes(l.class_id) ||
            c.principal!.subs.includes(l.class_id),
        )
        .map((l) => ({
          classId: l.class_id,
          className: names.find((n) => n.id === l.class_id)?.name ?? '',
          from: l.from_at,
          to: l.to_at,
        })),
    };
  },

  studentDelete: async (c) => {
    const st = await studentOf(c);
    await trashPut(c, 'student', st.id, st.display_name, await studentSnap(c, st.id));
    await db(c).batch([
      { sql: 'DELETE FROM student_classes WHERE student_id = ?', params: [st.id] },
      { sql: 'DELETE FROM students WHERE id = ?', params: [st.id] },
    ]);
    return { ok: true };
  },

  studentUpdate: async (c) => {
    const st = await studentOf(c);
    const name = c.body.name === undefined ? st.display_name : cleanName(str(c.body.name));
    const others = await db(c).all<{ display_name: string }>(
      "SELECT display_name FROM students WHERE id != ? AND status = 'active'",
      [st.id],
    );
    // Trùng tên kiểm theo trường; hai em trùng tên phân biệt bằng ngày sinh (nhập từ tệp).
    const profile = { ...jsonOf(st.profile), ...readProfile(c.body.profile) };
    if (name !== st.display_name) {
      const errors = checkStudentNames(
        [name],
        others.map((o) => o.display_name),
      );
      if (errors.length)
        throw fail(
          400,
          'name',
          errors[0].message.replace('đã có trong lớp', 'đã có hồ sơ ở trường'),
        );
    }
    const contact = { ...jsonOf(st.parent_contact), ...readContact(c.body.parentContact) };
    await db(c).run(
      'UPDATE students SET display_name = ?, profile = ?, parent_contact = ? WHERE id = ?',
      [name, JSON.stringify(profile), JSON.stringify(contact), st.id],
    );
    return { ok: true };
  },

  /**
   * Nhập học sinh của trường từ tệp (bỏ cột lớp bắt buộc): họ tên, ngày sinh, phụ huynh, điện thoại, lớp. Dòng
   * cùng họ tên + ngày sinh (trong tệp hoặc với hồ sơ có sẵn) gộp thành một hồ sơ nhiều lớp. Lỗi một dòng thì
   * không ghi dòng nào. PIN của hồ sơ mới trả một lần để in thẻ.
   */
  studentImport: async (c) => {
    const list = Array.isArray(c.body.rows) ? (c.body.rows as Record<string, unknown>[]) : [];
    if (!list.length) throw fail(400, 'rows', 'Danh sách trống.');
    if (list.length > 500) throw fail(400, 'rows', 'Mỗi lần nhập tối đa 500 dòng.');
    const rows: StudentFileRow[] = list.map((r) => ({
      name: str(r.name, 200),
      birth: str(r.birth, 20),
      parent: str(r.parent, 200),
      phone: str(r.phone, 40),
      className: str(r.className, 200),
    }));
    const lines = list.map((r, i) => Number(r.line) || i + 1);
    const open = await db(c).all<{ id: string; name: string }>(
      "SELECT id, name FROM classes WHERE status = 'open'",
    );
    const { errors } = checkStudentRows(
      rows,
      open.map((o) => o.name),
      lines,
    );
    if (errors.length) throw fail(400, 'rows', 'Danh sách có dòng lỗi.', { errors });
    const existing = await db(c).all<StudentRow>("SELECT * FROM students WHERE status = 'active'");
    const byKey = new Map(
      existing.map((s) => [studentKey(s.display_name, jsonOf(s.profile).birth ?? ''), s.id]),
    );
    const classByName = new Map(open.map((o) => [cleanName(o.name).toLocaleLowerCase('vi'), o.id]));
    const fresh = new Map<string, { id: string; name: string; row: StudentFileRow }>();
    const wants: { key: string; classId: string }[] = [];
    let reused = 0;
    for (const r of rows) {
      const k = studentKey(r.name, r.birth);
      if (!byKey.has(k) && !fresh.has(k))
        fresh.set(k, { id: `st_${randomHex(6)}`, name: cleanName(r.name), row: r });
      else if (byKey.has(k) && !wants.some((w) => w.key === k)) reused++;
      const cid = r.className
        ? classByName.get(cleanName(r.className).toLocaleLowerCase('vi'))
        : null;
      if (cid) wants.push({ key: k, classId: cid });
    }
    const made = await newPins([...fresh.values()].map((f) => ({ id: f.id, name: f.name })));
    const at = now();
    const stmts: Stmt[] = made.map((m) => {
      const f = [...fresh.values()].find((x) => x.id === m.id)!;
      return {
        sql: 'INSERT INTO students (id, display_name, pin_hash, profile, parent_contact) VALUES (?, ?, ?, ?, ?)',
        params: [
          m.id,
          m.name,
          m.hash,
          JSON.stringify({ birth: normBirth(f.row.birth) ?? '' }),
          JSON.stringify({ name: cleanName(f.row.parent), phone: f.row.phone.trim() }),
        ],
      };
    });
    const idOf = (k: string) => byKey.get(k) ?? fresh.get(k)!.id;
    const active = new Set(
      (
        await db(c).all<{ student_id: string; class_id: string }>(
          `SELECT student_id, class_id FROM student_classes k WHERE ${activeSql('k')}`,
        )
      ).map((l) => `${l.student_id}|${l.class_id}`),
    );
    let enrolled = 0;
    for (const w of wants) {
      const sid = idOf(w.key);
      if (active.has(`${sid}|${w.classId}`)) continue;
      active.add(`${sid}|${w.classId}`);
      enrolled++;
      stmts.push({
        sql: 'INSERT INTO student_classes (student_id, class_id, from_at) VALUES (?, ?, ?)',
        params: [sid, w.classId, at],
      });
    }
    await db(c).batch(stmts);
    return {
      created: made.map(({ id, name, pin }) => ({ id, name, pin })),
      reused,
      enrolled,
    };
  },

  /** Chuyển lớp: dòng lớp cũ có `to_at`, thêm dòng lớp mới. Hồ sơ, PIN, ghi chú đi theo; dữ liệu buổi giữ. */
  studentMove: async (c) => {
    const st = await studentOf(c);
    const from = await classOf(c, str(c.body.from, 64));
    const to = await classOf(c, str(c.body.to, 64));
    if (to.status !== 'open') throw fail(409, 'archived', 'Lớp đã lưu trữ: chỉ xem.');
    const inFrom = await db(c).first(
      'SELECT 1 FROM student_classes WHERE student_id = ? AND class_id = ? AND to_at IS NULL',
      [st.id, from.id],
    );
    if (!inFrom) throw fail(409, 'class', 'Học sinh không học lớp này.');
    await moveAt(db(c), st.id, from.id, to.id, now());
    return { ok: true };
  },

  /**
   * S2b: chuyển nhiều em sang lớp `to` một lần: em rời lớp `from` (giữ lịch sử, hồ sơ đi theo) rồi vào lớp
   * mới. Em không học lớp `from` thì bỏ qua.
   */
  studentsBulkMove: async (c) => {
    const ids = Array.isArray(c.body.ids) ? c.body.ids.map((x) => str(x, 64)).slice(0, 200) : [];
    if (!ids.length) throw fail(400, 'ids', 'Chưa chọn học sinh.');
    const from = await classOf(c, str(c.body.from, 64));
    const to = await classOf(c, str(c.body.to, 64));
    if (to.status !== 'open') throw fail(409, 'archived', 'Lớp đã lưu trữ: chỉ xem.');
    if (to.id === from.id) throw fail(400, 'class', 'Chọn lớp khác lớp hiện tại.');
    const at = now();
    const moved: string[] = [];
    for (const id of ids) {
      const inFrom = await db(c).first(
        'SELECT 1 FROM student_classes WHERE student_id = ? AND class_id = ? AND to_at IS NULL',
        [id, from.id],
      );
      if (!inFrom) continue;
      await moveAt(db(c), id, from.id, to.id, at);
      moved.push(id);
    }
    return { ok: true, moved: moved.length };
  },

  /** Thêm một hồ sơ vào lớp (học thêm lớp); `leave` cho em rời lớp (giữ lịch sử). */
  studentEnroll: async (c) => {
    const st = await studentOf(c);
    const cls = await classOf(c, str(c.body.classId, 64));
    if (cls.status !== 'open') throw fail(409, 'archived', 'Lớp đã lưu trữ: chỉ xem.');
    if (c.body.leave === true) {
      await changeMany(db(c), [{ studentId: st.id, classId: cls.id }], null, now(), null);
      return { ok: true };
    }
    await enroll(c, cls.id, [st.id]);
    return { ok: true };
  },

  myClasses: async (c) => {
    const rows = await db(c).all<ClassRow>(
      "SELECT * FROM classes WHERE homeroom_id = ? AND status = 'open' ORDER BY name",
      [me(c).id],
    );
    const out = [];
    const t = now();
    for (const r of rows) {
      // S0: thẻ lớp tóm tắt: buổi kế, tiến độ "buổi 8/20", buổi qua giờ chưa ghi sổ, số em cần chú ý.
      const plan = await classPlan(c, db(c), r.id);
      const counted = plan.filter((s) => s.status !== 'cancelled');
      const done = counted.filter((s) => s.status === 'done').length;
      const next = counted.find((s) => s.status === 'planned' && (s.scheduledAt ?? 0) >= t);
      const stale = counted.filter(
        (s) =>
          s.status === 'planned' &&
          (s.scheduledAt ?? Infinity) + s.minutes * 60_000 < t &&
          (s.scheduledAt ?? 0) > t - 14 * DAY,
      ).length;
      const recent = counted
        .filter((s) => s.status === 'done')
        .slice(-4)
        .map((s) => s.id);
      let attention = 0;
      if (recent.length) {
        const rowsA = await db(c).all<{ student_id: string; n: number }>(
          `SELECT student_id, count(*) AS n FROM attendance WHERE state = 'absent'
           AND session_id IN (${recent.map(() => '?').join(',')}) GROUP BY student_id`,
          recent,
        );
        attention = rowsA.filter((x) => x.n >= 2).length;
      }
      // Lịch học hằng tuần (còn hiệu lực): "Thứ x, giờ x", mỗi buổi trong tuần một mục.
      const sch = await db(c).all<{ weekday: number; start: string }>(
        'SELECT DISTINCT weekday, start FROM class_schedules WHERE class_id = ? AND to_date >= ? ORDER BY weekday, start',
        [r.id, localDate(t)],
      );
      out.push({
        id: r.id,
        name: r.name,
        teacher: { id: me(c).id, name: me(c).name },
        slots: sch.map((x) => ({ weekday: x.weekday, start: x.start })),
        live: liveOut(await liveOf(c, r.id)),
        done,
        total: counted.length,
        next: next
          ? { id: next.id, at: next.scheduledAt, title: next.lesson.items[0]?.title ?? null }
          : null,
        stale,
        attention,
      });
    }
    return out;
  },

  liveGet: async (c) => {
    const cls = await classOf(c, c.params.cid);
    return { live: liveOut(await liveOf(c, cls.id)) };
  },

  /**
   * Mở buổi một chạm (mốc 12 đợt 6): đang có buổi thì trả buổi đó; không thì bắt đầu buổi theo kế hoạch hôm
   * nay gần giờ nhất của lớp (người dạy thay: buổi mình được phân); lớp không có buổi hôm nay thì chủ nhiệm mở
   * buổi ngoài lịch. Trả mã vào buổi.
   */
  liveOpen: async (c) => {
    const cls = await classOf(c, c.params.cid);
    const old = await liveOf(c, cls.id);
    // Bản 3.2 D8: buổi trình chiếu đang dạy không có mã: vẫn là buổi đang dạy của lớp.
    if (old) return { live: liveOut(old), joinCode: old.join_code };
    const whole = wholeClass(c, cls.id);
    const day = localDate(now());
    const today = (
      await db(c).all<SessionRow>(
        "SELECT * FROM sessions WHERE class_id = ? AND status = 'planned' AND scheduled_at >= ? AND scheduled_at < ?",
        [cls.id, atLocal(day, '00:00'), atLocal(day, '00:00') + DAY],
      )
    )
      .filter((s) => whole || mySub(c, s))
      .sort((a, b) => Math.abs(a.scheduled_at! - now()) - Math.abs(b.scheduled_at! - now()));
    let s = today[0];
    if (!s) {
      if (!whole) throw fail(403, 'forbidden', MSG.forbidden);
      const id = `ses_${randomHex(8)}`;
      await db(c).run(
        "INSERT INTO sessions (id, class_id, kind, status, scheduled_at, minutes) VALUES (?, ?, 'class', 'planned', ?, 60)",
        [id, cls.id, now()],
      );
      s = (await db(c).first<SessionRow>('SELECT * FROM sessions WHERE id = ?', [id]))!;
    }
    // Bản 3.2 D8: chọn chế độ khi bắt đầu một chạm; Live Course / Live Quiz mới có mã vào buổi.
    const lm = str(c.body.liveMode, 20);
    if (['present', 'live_course', 'live_quiz'].includes(lm)) {
      await db(c).run('UPDATE sessions SET live_mode = ? WHERE id = ?', [lm, s.id]);
      s = { ...s, live_mode: lm } as SessionRow;
    }
    const live = await startSession(c, s);
    return { live: liveOut(live), joinCode: live.join_code };
  },

  liveEnd: async (c) => {
    const cls = await classOf(c, c.params.cid);
    for (const s of await db(c).all<SessionRow>(
      "SELECT * FROM sessions WHERE class_id = ? AND status = 'live'",
      [cls.id],
    ))
      if (wholeClass(c, cls.id) || mySub(c, s)) await endSession(c, s);
    return { ok: true };
  },

  // ----- học sinh (đợt 4, KIEN-TRUC 6.2) -----

  /** Mã buổi → danh sách tên của buổi (học sinh lớp, hoặc danh sách riêng của buổi), chỉ khi buổi `live`. */
  learnRoster: async (c) => {
    const { store, ses, cls, school } = await sessionByCode(c.env, c.params.code);
    const rows = await rosterOf(store, ses);
    // 0.12.47 (màn 16A): em đã vào buổi này (có lượt vào) thì làm mờ, ghi "đã vào". Vẫn bấm được (máy khác,
    // vào lại sau khi đóng thẻ).
    const joined = new Set(
      (
        await store.all<{ student_id: string }>(
          'SELECT DISTINCT student_id FROM joins WHERE session_id = ?',
          [ses.id],
        )
      ).map((r) => r.student_id),
    );
    return {
      className: cls?.name ?? '',
      schoolName: school.name,
      schoolId: school.id,
      students: rows.map((s) => ({ id: s.id, name: s.display_name, joined: joined.has(s.id) })),
    };
  },

  /**
   * Vào buổi Live (bản 3.2 D8, D11): mã buổi + chọn tên trong danh sách lớp của ngày buổi; không có PIN. Buổi
   * Live Course: vào được là điểm danh `present` (hình thức theo buổi; buổi kết hợp lấy theo máy: `mode` gửi
   * lên, mặc định tại lớp). Live Quiz (máy dùng chung) không tự tick.
   */
  learnJoin: async (c) => {
    const { store, ses, cls, school } = await sessionByCode(c.env, str(c.body.code, 20));
    const want = str(c.body.student);
    const st = (await rosterOf(store, ses)).find((s) => s.id === want);
    if (!st) throw fail(404, 'student', MSG.student);
    const at = now();
    const device = c.body.mode === 'remote' ? 'remote' : 'onsite';
    const mode = ses.mode === 'hybrid' ? device : ses.mode;
    const token = `${school.id}.${randomHex(16)}`;
    const autoTick = (ses as SessionRow & { live_mode?: string }).live_mode !== 'live_quiz';
    await store.batch([
      {
        sql: 'INSERT INTO joins (token_hash, session_id, student_id, at) VALUES (?, ?, ?, ?)',
        params: [await sha256(token), ses.id, st.id, at],
      },
      ...(autoTick
        ? [
            {
              sql: `INSERT INTO attendance (session_id, student_id, state, mode, by, at) VALUES (?, ?, 'present', ?, 'self', ?)
              ON CONFLICT (session_id, student_id) DO NOTHING`,
              params: [ses.id, st.id, mode, at],
            },
          ]
        : []),
    ]);
    return {
      token,
      sessionId: ses.id,
      actor: await studentActor(store, st.id),
      name: st.display_name,
      className: cls?.name ?? '',
      schoolName: school.name,
    };
  },

  learnSession: async (c) => {
    const { school, store, s, st } = await studentJoin(c);
    const cls = s.class_id
      ? await store.first<ClassRow>('SELECT * FROM classes WHERE id = ?', [s.class_id])
      : null;
    // S1c: màn chờ hiện tên bài đang học (mục giáo viên đang chiếu, không thì bài đầu của buổi).
    let lessonTitle = (s as LiveRow & { current_title?: string | null }).current_title ?? null;
    if (!lessonTitle && s.class_id) {
      const p = (await classPlan(c, store, s.class_id, (x) => x.id === s.id))[0];
      lessonTitle = p?.lesson.items.find((i) => i.title)?.title ?? null;
    }
    return {
      sessionId: s.id,
      startedAt: s.started_at,
      actor: await studentActor(store, st.id),
      name: st.display_name,
      className: cls?.name ?? '',
      schoolName: school.name,
      lessonTitle,
    };
  },

  /** S3: học sinh tự gửi link sản phẩm (sau khi vào buổi bằng mã + PIN): vào đúng buổi, đúng em. */
  learnWork: async (c) => {
    const { store, s, st } = await studentJoin(c);
    const url = str(c.body.url, 1000).trim();
    if (!okUrl(url)) throw fail(400, 'link', 'Link phải bắt đầu bằng http:// hoặc https://');
    const n = await store.first<{ n: number }>(
      'SELECT count(*) AS n FROM student_works WHERE session_id = ? AND student_id = ?',
      [s.id, st.id],
    );
    if ((n?.n ?? 0) >= 10) throw fail(400, 'works', 'Mỗi buổi gửi tối đa 10 link.');
    await store.run(
      "INSERT INTO student_works (id, session_id, student_id, url, note, by, at) VALUES (?, ?, ?, ?, ?, 'student', ?)",
      [`sw_${randomHex(6)}`, s.id, st.id, url, str(c.body.note, 300) || null, now()],
    );
    return { ok: true };
  },

  // ----- chỉ trên máy (DEV_TOOLS=1) -----

  devDemoInfo: async () => demoInfo(),
  devDemoRun: async (c) => demoRun(c.env, Number(c.body.step)),
  devSeed: async (c) => seed(c.env, (c.body as { second?: unknown } | null)?.second === true),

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
      school: sid ? await schoolDb(c.env, sid).migrations() : null,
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
      await schoolDb(c.env, sid).run(
        'UPDATE students SET pin_locked_until = 0, pin_fail = 0 WHERE id = ?',
        [stid],
      );
    return { ok: true };
  },

  /**
   * Admin: danh sách giáo viên / học sinh / lớp của mọi trường trong một lượt (0.13.18). Dùng lại đúng hàm xử lý
   * của từng trường, đọc song song theo lô 8 (mỗi trường là một Durable Object riêng). `?school=` chỉ đọc một trường.
   */
  sysAcross: async (c) => {
    const key = ACROSS[c.params.kind];
    if (!key) throw fail(404, 'path', 'Không có đường này.');
    const only = c.url.searchParams.get('school') ?? '';
    const schools = (
      await c.env.SYS.prepare(
        "SELECT id, name, status FROM schools WHERE status != 'deleted' ORDER BY name",
      ).all<SchoolRow>()
    ).results.filter((s) => !only || s.id === only);
    const principal = { ...userPrincipal(c.user!), roles: [] as SchoolRole[] };
    let failed = 0;
    const one = async (s: SchoolRow) => {
      try {
        const sub: Ctx = { ...c, params: { sid: s.id }, school: s, db: schoolDb(c.env, s.id), principal };
        const list = (await H[key](sub)) as Record<string, unknown>[];
        return list.map((x) => ({ ...x, sid: s.id, school: s.name }));
      } catch {
        failed++;
        return [];
      }
    };
    const rows: unknown[] = [];
    for (let i = 0; i < schools.length; i += 8)
      rows.push(...(await Promise.all(schools.slice(i, i + 8).map(one))).flat());
    return { rows, failed };
  },
};

/** Loại danh sách gộp của Admin → hàm xử lý của từng trường. */
const ACROSS: Record<string, string> = { members: 'members', students: 'schoolStudents', classes: 'classes' };

const H: Record<string, Handler> = {
  ...BASE_H,
  ...LIB_COURSE_H,
  ...LIB_FLOW_H,
  ...LIB_ITEM_H,
  ...AUDIO_H,
  ...LIB_DRAFT_H,
  ...READING_H,
  ...CRITERIA_H,
  ...AI_H,
  ...SETTINGS_H,
  ...LIB_SHARE_H,
  ...LIB_FOLDER_H,
  ...LIB_REVIEW_H,
  ...LIB_DEV_H,
  ...CURRICULUM_H,
  ...CONSENT_H,
  ...OPS_H,
  ...CONVERT_H,
  ...CONVERT32_H,
  ...SESSION_H,
  ...RECORD_H,
  ...JOURNEY_H,
  ...OPS2_H,
  ...TEACHER_H,
  ...TRASH_H,
  ...PROGRESS_H,
  ...ENROLL_H,
  ...SYS2_H,
  ...PROFILE_H,
};

export async function schoolIdsKnown(env: V1Env, ids: string[]): Promise<string[]> {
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

/** Mã vào buổi (K13) → trường, buổi đang dạy, lớp. Mã chỉ có khi buổi `live`; buổi kết thúc là mã hết. */
async function sessionByCode(env: V1Env, code: string) {
  if (!/^\d{6}$/.test(code)) throw fail(404, 'code', MSG.code);
  const jc = await env.SYS.prepare(
    `SELECT j.school_id, j.session_id, s.name, s.status FROM join_codes j
     JOIN schools s ON s.id = j.school_id WHERE j.code = ? AND j.session_id IS NOT NULL`,
  )
    .bind(code)
    .first<{ school_id: string; session_id: string; name: string; status: string }>();
  if (jc?.status === 'maintenance')
    throw fail(503, 'maintenance', 'Trường đang được khôi phục dữ liệu. Thử lại sau.');
  if (!jc || jc.status !== 'active') throw fail(404, 'code', MSG.code);
  const store = schoolDb(env, jc.school_id);
  const ses = await store.first<SessionRow>('SELECT * FROM sessions WHERE id = ?', [jc.session_id]);
  if (ses && liveExpired(ses)) await closeLive(env, store, ses, 'timeout', liveEnd(ses)!);
  if (!ses || liveExpired(ses) || ses.status === 'done' || ses.status === 'cancelled')
    throw fail(404, 'code', MSG.code);
  if (ses.status !== 'live') throw fail(409, 'idle', MSG.idle);
  const cls = ses.class_id
    ? await store.first<ClassRow>('SELECT * FROM classes WHERE id = ?', [ses.class_id])
    : null;
  if (cls && cls.status !== 'open') throw fail(404, 'code', MSG.code);
  return { store, ses, cls, school: { id: jc.school_id, name: jc.name } };
}

/** Danh sách tên của buổi: danh sách riêng (`session_students`, phiên phụ đạo) nếu có, không thì học sinh lớp. */
async function rosterOf(store: SchoolStore, ses: SessionRow): Promise<StudentRow[]> {
  const own = await store.all<StudentRow>(
    `SELECT s.* FROM students s JOIN session_students x ON x.student_id = s.id
     WHERE x.session_id = ? AND s.status = 'active' ORDER BY s.display_name`,
    [ses.id],
  );
  if (own.length || !ses.class_id) return own;
  // Bản 3.2 D4: danh sách lớp theo ngày của buổi (chuyển lớp, bảo lưu có ngày hiệu lực).
  const t = ses.scheduled_at ?? ses.started_at ?? now();
  return store.all<StudentRow>(
    `SELECT s.* FROM students s JOIN student_classes k ON k.student_id = s.id WHERE k.class_id = ?
     AND ${activeSql('k', t)} ORDER BY k.from_at, s.rowid`,
    [ses.class_id],
  );
}

/** Kết thúc buổi đang dạy của lớp (xóa, lưu trữ lớp). */
async function endClassLive(c: Ctx, classId: string, reason: string) {
  for (const s of await db(c).all<SessionRow>(
    "SELECT * FROM sessions WHERE class_id = ? AND status = 'live'",
    [classId],
  ))
    await endSession(c, s, reason);
}

// ---------- dữ liệu thử (npm run seed:server) ----------

export const SEED_PASSWORD = 'matkhau123';
export const SEED_ADMIN = 'admin@thu.local';
export const SEED_ACADEMIC = 'hocvu@thu.local';
const SEED_PINS = ['1234', '2345', '3456', '4567', '5678'];

export async function upsertUser(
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

/** Vai trò người lớn của mỗi trường thử: Vận hành, giáo viên chủ nhiệm 3A; giáo viên thứ hai chỉ có khi kiểm tự động xin (`second`). */
export type SeedRole = 'ops' | 'teacher' | 'teacher2';

/**
 * Hai trường thử (A, B), mỗi trường có Vận hành, một giáo viên (chủ nhiệm 3A), khối 3, lớp 3A có 5 học sinh
 * với PIN cố định; một Học vụ toàn hệ thống. Giáo viên thứ hai (`soan-*`) chỉ tạo khi `second` (dùng cho kiểm
 * tự động). Chạy lại không tạo trùng. Mật khẩu chung `matkhau123`.
 */
async function seed(env: V1Env, second = false) {
  await upsertUser(env, SEED_ADMIN, 'Admin hệ thống', { sys: true });
  await upsertUser(env, SEED_ACADEMIC, 'Học vụ', { academic: true });
  const schools = [];
  for (const [k, label] of [
    ['a', 'A'],
    ['b', 'B'],
  ] as const) {
    const id = `thu-${k}`;
    const store = schoolDb(env, id);
    const has = await env.SYS.prepare('SELECT id FROM schools WHERE id = ?').bind(id).first();
    if (!has) await createSchool(env, `Trường Thử ${label}`, id);
    const users: Partial<Record<SeedRole, string>> = {
      ops: `qt-${k}@thu.local`,
      teacher: `gv-${k}@thu.local`,
      ...(second ? { teacher2: `soan-${k}@thu.local` } : {}),
    };
    const ids: Record<string, string> = {};
    for (const [key, email] of Object.entries(users) as [SeedRole, string][]) {
      const names = { ops: 'Vận hành', teacher: 'Giáo viên', teacher2: 'Giáo viên hai' };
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
    let cls = await store.first<ClassRow>(
      "SELECT * FROM classes WHERE name = '3A' AND grade_id = ? ORDER BY rowid LIMIT 1",
      [grade.id],
    );
    if (!cls) {
      const made = await createClass(store, {
        name: '3A',
        gradeId: grade.id,
        year: schoolYear(),
        homeroom: ids.teacher,
      });
      cls = (await store.first<ClassRow>('SELECT * FROM classes WHERE id = ?', [made.id]))!;
      const stmts: Stmt[] = [];
      for (let i = 0; i < SEED_PINS.length; i++)
        stmts.push(
          {
            sql: 'INSERT INTO students (id, display_name, pin_hash) VALUES (?, ?, ?)',
            params: [
              `st_${k}${i + 1}`,
              `Học sinh ${label}${i + 1}`,
              // Bản 3.2 D11: không có PIN.
              '',
            ],
          },
          {
            sql: 'INSERT INTO student_classes (student_id, class_id, from_at) VALUES (?, ?, 0)',
            params: [`st_${k}${i + 1}`, cls.id],
          },
        );
      await store.batch(stmts);
    }
    schools.push({
      id,
      name: `Trường Thử ${label}`,
      users,
      userIds: ids,
      gradeId: grade.id,
      classId: cls.id,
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
  // Bản 3.21 (0.13.14): Admin vào mọi trường, làm mọi việc của Vận hành và giáo viên (quyền ở bảng PERMS); thao tác ghi
  // vào nhật ký hệ thống khi Admin không thuộc trường đó (`admin.act`).
  const adminIn = u.sys_admin === 1;
  if (!school || (!roles.length && !sysCall && !adminIn)) throw fail(404, 'school', MSG.noSchool);
  // S4: trường bị Admin khóa / lưu trữ: không ai trong trường vào được (Admin vẫn mời được Vận hành).
  if ((school.status === 'locked' || school.status === 'archived') && !sysCall && !adminIn)
    throw fail(423, 'school-locked', 'Trường đang bị khóa hoặc đã lưu trữ. Liên hệ Admin.');
  if (school.status === 'maintenance' && c.req.method !== 'GET')
    throw fail(503, 'maintenance', 'Trường đang được khôi phục dữ liệu. Thử lại sau.');
  const store = schoolDb(c.env, school.id);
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
  const write = c.req.method !== 'GET';
  if (c.params.cid) {
    const cls = await store.first<{ status: string }>('SELECT status FROM classes WHERE id = ?', [
      c.params.cid,
    ]);
    // Lớp lưu trữ chỉ xem (trừ đường mở lại / xóa lớp của Vận hành).
    if (cls?.status === 'archived' && write && !['classArchive', 'classDelete'].includes(route.key))
      if (can(c.principal, route.action!, { classId: c.params.cid }))
        throw fail(409, 'archived', 'Lớp đã lưu trữ: chỉ xem.');
  }
  if (c.params.stid) {
    // Học sinh học nhiều lớp: được nếu có quyền ở ít nhất một lớp em đang học (Vận hành: cả trường).
    const st = await store.first<{ id: string }>('SELECT id FROM students WHERE id = ?', [
      c.params.stid,
    ]);
    if (!st) throw fail(404, 'student', 'Không có học sinh này.');
    const classes = (
      await store.all<{ class_id: string }>(
        'SELECT class_id FROM student_classes WHERE student_id = ? AND to_at IS NULL',
        [st.id],
      )
    ).map((r) => r.class_id);
    const ok =
      can(c.principal, route.action!, { classId: '\u0000' }) ||
      classes.some((classId) => can(c.principal!, route.action!, { classId }));
    if (!ok) throw fail(403, 'forbidden', MSG.forbidden);
    return;
  }
  if (!can(c.principal, route.action!, { classId: c.params.cid }))
    throw fail(403, 'forbidden', MSG.forbidden);
}

/** Đường soạn bài app mà Học vụ / Admin dùng được cho mục Hệ thống. */
const SYSTEM_EDIT = [
  'libCoursePut',
  'libCourseDelete',
  'libTrashMove',
  'libRestore',
  'libPack',
  'libLock',
  'libUnlock',
  'libNewRev',
  'aiTranscribe',
  'aiSpeech',
];

/**
 * Đường ngoài trường (thư viện chung, "Của tôi"): vai toàn hệ thống của người gọi cộng mọi vai ở các trường
 * đang dùng (một tài khoản giáo viên dùng nhiều trường, K11).
 */
async function prepareLib(c: Ctx, route: RouteDef) {
  const u = me(c);
  const rows = await c.env.SYS.prepare(
    `SELECT DISTINCT m.role FROM memberships m JOIN schools s ON s.id = m.school_id
     WHERE m.user_id = ? AND s.status != 'deleted' AND m.status = 'active'`,
  )
    .bind(u.id)
    .all<{ role: SchoolRole }>();
  c.principal = { ...userPrincipal(u), roles: rows.results.map((r) => r.role) };
  // Vận hành, Học vụ / Admin cũng tạo được tệp, link (TV-6, C7). Học vụ / Admin sửa bài app Hệ thống (KD-9;
  // hàm xử lý kiểm mục).
  const upload = ['libItemCreate', 'libBlobCheck', 'libBlobPut'].includes(route.key);
  const manage = can(c.principal, 'library.manage');
  const ops = c.principal.roles.includes('ops');
  if (
    !can(c.principal, route.action!) &&
    !(upload && (manage || ops)) &&
    !(manage && SYSTEM_EDIT.includes(route.key))
  )
    throw fail(403, 'forbidden', MSG.forbidden);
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
      // Mật khẩu tạm: chỉ được xem /me, đổi mật khẩu, đăng xuất cho tới khi đặt mật khẩu mới.
      if (c.user.must_change_password === 1 && !['me', 'password'].includes(route.key))
        throw fail(403, 'must-change-password', 'Cần đặt mật khẩu mới trước khi dùng tiếp.');
      if (route.scope === 'sys' && c.user.sys_admin !== 1)
        throw fail(403, 'forbidden', MSG.forbidden);
      if (route.scope === 'lib') await prepareLib(c, route);
      if (route.scope === 'school') await prepareSchool(c, route);
    }
    const out = await H[route.key](c);
    if (
      route.scope === 'school' &&
      c.school &&
      c.user?.sys_admin === 1 &&
      !c.principal?.roles.length &&
      req.method !== 'GET' &&
      (!(out instanceof Response) || out.ok)
    )
      await c.env.SYS.prepare(
        'INSERT INTO sys_log (id, at, user_id, action, target_kind, target_id, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
        .bind(
          `sl_${randomHex(8)}`,
          now(),
          c.user.id,
          'admin.act',
          'school',
          c.school.id,
          JSON.stringify({ route: route.key }),
        )
        .run();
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
