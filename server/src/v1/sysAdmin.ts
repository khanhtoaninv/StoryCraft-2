// Admin chi tiết (sửa UX bốn vai phiên 47, đợt S4; đoạn SPEC §15 "Admin chi tiết" đang chờ duyệt, xem
// docs/nhat-ky/LICH-SU.md "Đề nghị sửa đặc tả"). Admin quản trường (số đếm, đổi tên, khóa, lưu trữ, tạo trường
// kèm mời Vận hành), tìm tài khoản bất kỳ (trường, vai, lần đăng nhập cuối), đặt lại mật khẩu bằng liên kết,
// khóa / mở khóa tài khoản; nhật ký hệ thống. Chỉ số đếm, không mở dữ liệu học sinh (K4).
import { atLocal, localDate, mondayOf } from '../../../src/core/schedule';
import { schoolDb } from '../schoolDb';
import { hashSecret, randomHex, sha256 } from '../secret';
import { checkNewPassword, createSchool, schoolIdsKnown, type Ctx, type Handler } from './api';
import { cleanName, isEmail } from '../../../src/core/rosterRules';
import { fail, str } from './http';

const now = () => Date.now();

/** Bảng ký tự dễ đọc cho mật khẩu tạm (bỏ 0 O 1 l I). */
const TEMP_CHARS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Mật khẩu tạm 12 ký tự chia ba nhóm (ví dụ Tx7k-9QaE-2mRw). */
export function tempPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const s = [...bytes].map((b) => TEMP_CHARS[b % TEMP_CHARS.length]).join('');
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}

/**
 * Tạo tài khoản kèm mật khẩu tạm (cờ phải đổi ở lần đăng nhập đầu), giao vai Học vụ và / hoặc Vận hành các trường.
 * Email đã có tài khoản thì 409 kèm mã người đó.
 */
async function makeTempUser(
  c: Ctx,
  who: {
    name: string;
    email: string;
    academic: boolean;
    schools: string[];
    teacherSchools?: string[];
    username?: string;
    password?: string;
    displayName?: string;
    phone?: string;
    timezone?: string;
    bio?: string;
  },
): Promise<{ id: string; password: string }> {
  const old = await c.env.SYS.prepare('SELECT id, name FROM users WHERE email = ?')
    .bind(who.email)
    .first<{ id: string; name: string }>();
  if (old)
    throw fail(409, 'email-taken', `Email này đã có tài khoản (${old.name}).`, { userId: old.id });
  if (who.username) {
    const taken = await c.env.SYS.prepare('SELECT id FROM users WHERE username = ?')
      .bind(who.username)
      .first();
    if (taken) throw fail(409, 'username-taken', 'Username này đã có người dùng.');
  }
  const id = `usr_${randomHex(8)}`;
  const password = who.password ?? tempPassword();
  await c.env.SYS.batch([
    c.env.SYS.prepare(
      'INSERT INTO users (id, email, name, pass_hash, created_at, is_academic, must_change_password, username, display_name, phone, timezone, bio) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)',
    ).bind(
      id,
      who.email,
      who.name,
      await hashSecret(password),
      Date.now(),
      who.academic ? 1 : 0,
      who.username ?? null,
      who.displayName || null,
      who.phone || null,
      who.timezone || null,
      who.bio || null,
    ),
    ...who.schools.map((sid) =>
      c.env.SYS.prepare(
        "INSERT OR IGNORE INTO memberships (user_id, school_id, role) VALUES (?, ?, 'ops')",
      ).bind(id, sid),
    ),
    ...(who.teacherSchools ?? []).map((sid) =>
      c.env.SYS.prepare(
        "INSERT OR IGNORE INTO memberships (user_id, school_id, role, status) VALUES (?, ?, 'teacher', 'active')",
      ).bind(id, sid),
    ),
  ]);
  await sysLog(
    c,
    'user.create',
    { kind: 'user', id },
    { academic: who.academic, schools: who.schools },
  );
  return { id, password };
}
/** Chữ thường, bỏ dấu tiếng Việt (đ → d) để tìm không phân biệt dấu. */
const foldVi = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
const DAY = 86_400_000;
/** Username: chữ thường, số, dấu chấm, gạch dưới; 4–30 ký tự, bắt đầu bằng chữ (không có @ để không lẫn email). */
export const USERNAME_RE = /^[a-z][a-z0-9._]{3,29}$/;
const RESET_DAYS = 3;
export const SCHOOL_STATES = ['active', 'locked', 'archived'] as const;

/** Ghi một dòng nhật ký hệ thống (chỉ thêm). */
export async function sysLog(
  c: Ctx,
  action: string,
  target: { kind: string; id: string },
  note?: Record<string, unknown>,
) {
  await c.env.SYS.prepare(
    'INSERT INTO sys_log (id, at, user_id, action, target_kind, target_id, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(
      `sl_${randomHex(8)}`,
      now(),
      c.user?.id ?? '',
      action,
      target.kind,
      target.id,
      note ? JSON.stringify(note) : null,
    )
    .run();
}

/** Mã trường trong `extra` của lời mời. */
function inviteSchools(raw: string | null): string[] {
  try {
    const v = JSON.parse(raw ?? '{}') as { schools?: unknown };
    return Array.isArray(v.schools) ? v.schools.map((x) => str(x, 64)).filter(Boolean) : [];
  } catch {
    return [];
  }
}

/** Trường chưa xóa, hoặc 404. */
async function schoolOf(c: Ctx, sid: string) {
  const r = await c.env.SYS.prepare("SELECT id FROM schools WHERE id = ? AND status != 'deleted'")
    .bind(sid)
    .first<{ id: string }>();
  if (!r) throw fail(404, 'school', 'Không có trường này.');
  return r;
}

export const SYS2_H: Record<string, Handler> = {
  /** Trường kèm số đếm: lớp đang mở, giáo viên, học sinh, buổi tuần này, người Vận hành. */
  sysSchools: async (c) => {
    const rows = (
      await c.env.SYS.prepare(
        "SELECT id, name, status, created_at FROM schools WHERE status != 'deleted' ORDER BY name",
      ).all<{ id: string; name: string; status: string; created_at: number }>()
    ).results;
    // Bản nhẹ cho hộp chọn trường: không hỏi kho từng trường (0.13.18).
    if (c.url.searchParams.get('lite') === '1')
      return rows.map((r) => ({ id: r.id, name: r.name, status: r.status }));
    const lo = atLocal(mondayOf(localDate(now())), '00:00');
    // Mỗi trường là một Durable Object riêng: đọc song song theo lô 8 để danh sách không chậm dần khi có nhiều trường.
    const one = async (r: (typeof rows)[number]) => {
      const m = (
        await c.env.SYS.prepare(
          `SELECT m.role, u.name FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.school_id = ?`,
        )
          .bind(r.id)
          .all<{ role: string; name: string }>()
      ).results;
      const store = schoolDb(c.env, r.id);
      const n = async (sql: string, p: (string | number)[] = []) =>
        (await store.first<{ n: number }>(sql, p))?.n ?? 0;
      return {
        id: r.id,
        name: r.name,
        status: r.status,
        createdAt: r.created_at,
        classes: await n("SELECT count(*) AS n FROM classes WHERE status = 'open'"),
        students: await n("SELECT count(*) AS n FROM students WHERE status = 'active'"),
        week: await n(
          "SELECT count(*) AS n FROM sessions WHERE status != 'cancelled' AND scheduled_at >= ? AND scheduled_at < ?",
          [lo, lo + 7 * DAY],
        ),
        teachers: m.filter((x) => x.role === 'teacher').length,
        ops: m.filter((x) => x.role === 'ops').map((x) => x.name),
        invites:
          (
            await c.env.SYS.prepare(
              `SELECT count(*) AS n FROM invites
               WHERE (school_id = ? OR extra LIKE ?) AND used_at IS NULL AND expires_at > ?`,
            )
              .bind(r.id, `%"${r.id}"%`, now())
              .first<{ n: number }>()
          )?.n ?? 0,
      };
    };
    const out = [];
    for (let i = 0; i < rows.length; i += 8)
      out.push(...(await Promise.all(rows.slice(i, i + 8).map(one))));
    return out;
  },

  /** Tạo trường kèm mời Vận hành trong một bước (`opsName`, `opsEmail` tùy chọn). */
  sysSchoolNew: async (c) => {
    const name = str(c.body.name).trim();
    if (!name) throw fail(400, 'name', 'Thiếu tên trường.');
    // Tạo tài khoản mới làm Vận hành (mật khẩu tạm): kiểm email trước khi tạo trường để không để lại trường dở dang.
    const opsNew = c.body.opsNew as { email?: unknown; name?: unknown } | undefined;
    const newEmail = opsNew ? str(opsNew.email).trim().toLowerCase() : '';
    const newName = opsNew ? cleanName(str(opsNew.name)) : '';
    if (opsNew) {
      if (!isEmail(newEmail)) throw fail(400, 'email', 'Email không hợp lệ.');
      if (!newName) throw fail(400, 'name', 'Thiếu họ tên.');
      const taken = await c.env.SYS.prepare('SELECT id FROM users WHERE email = ?')
        .bind(newEmail)
        .first();
      if (taken) throw fail(409, 'email-taken', 'Email này đã có tài khoản.');
    }
    const school = await createSchool(c.env, name);
    await sysLog(c, 'school.create', { kind: 'school', id: school.id }, { name });
    if (opsNew) {
      const made = await makeTempUser(c, {
        name: newName,
        email: newEmail,
        academic: false,
        schools: [school.id],
      });
      return {
        school,
        invite: {
          created: true,
          userId: made.id,
          email: newEmail,
          name: newName,
          password: made.password,
        },
      };
    }
    // Giao Vận hành cho tài khoản có sẵn (chọn từ danh sách) thay vì mời qua email.
    const opsUserId = str(c.body.opsUserId, 64);
    if (opsUserId) {
      const u = await c.env.SYS.prepare('SELECT id FROM users WHERE id = ?')
        .bind(opsUserId)
        .first<{ id: string }>();
      if (!u) throw fail(404, 'user', 'Không có người dùng này.');
      await c.env.SYS.prepare(
        "INSERT OR IGNORE INTO memberships (user_id, school_id, role) VALUES (?, ?, 'ops')",
      )
        .bind(u.id, school.id)
        .run();
      await sysLog(c, 'role.ops.add', { kind: 'user', id: u.id }, { school: school.id });
      return { school, invite: { existing: true } };
    }
    const email = str(c.body.opsEmail).trim().toLowerCase();
    if (!email) return { school, invite: null };
    // Mời Vận hành qua đường mời người quản có sẵn (cùng luật: email đã có tài khoản thì gán ngay).
    const r = await c.env.SYS.prepare('SELECT id FROM users WHERE email = ?')
      .bind(email)
      .first<{ id: string }>();
    if (r) {
      await c.env.SYS.prepare(
        "INSERT OR IGNORE INTO memberships (user_id, school_id, role) VALUES (?, ?, 'ops')",
      )
        .bind(r.id, school.id)
        .run();
      await sysLog(c, 'role.ops.add', { kind: 'user', id: r.id }, { school: school.id });
      return { school, invite: { existing: true } };
    }
    const opsName = str(c.body.opsName).trim();
    if (!opsName) throw fail(400, 'name', 'Thiếu họ tên người Vận hành.');
    const token = randomHex(24);
    const expiresAt = now() + 7 * DAY;
    await c.env.SYS.prepare(
      `INSERT INTO invites (token_hash, school_id, role, email, name, created_by, created_at, expires_at, extra)
       VALUES (?, '', 'ops', ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        await sha256(token),
        email,
        opsName,
        c.user!.id,
        now(),
        expiresAt,
        JSON.stringify({ academic: false, schools: [school.id] }),
      )
      .run();
    await sysLog(c, 'invite.ops', { kind: 'school', id: school.id }, { email });
    return { school, invite: { existing: false, name: opsName, email, token, expiresAt } };
  },

  /** Đổi tên, khóa (không ai vào được), lưu trữ (ẩn, chỉ Admin thấy), mở lại. */
  sysSchoolPatch: async (c) => {
    const sid = c.params.sid;
    const sc = await c.env.SYS.prepare(
      "SELECT id, name, status FROM schools WHERE id = ? AND status != 'deleted'",
    )
      .bind(sid)
      .first<{ id: string; name: string; status: string }>();
    if (!sc) throw fail(404, 'school', 'Không có trường này.');
    if (c.body.name !== undefined) {
      const name = str(c.body.name).trim();
      if (!name) throw fail(400, 'name', 'Thiếu tên trường.');
      await c.env.SYS.prepare('UPDATE schools SET name = ? WHERE id = ?').bind(name, sid).run();
      await sysLog(c, 'school.rename', { kind: 'school', id: sid }, { from: sc.name, to: name });
    }
    if (c.body.status !== undefined) {
      const st = str(c.body.status, 20);
      if (!(SCHOOL_STATES as readonly string[]).includes(st))
        throw fail(400, 'status', 'Trạng thái không đúng.');
      if (sc.status === 'maintenance')
        throw fail(409, 'maintenance', 'Trường đang khôi phục dữ liệu.');
      await c.env.SYS.prepare('UPDATE schools SET status = ? WHERE id = ?').bind(st, sid).run();
      await sysLog(c, `school.${st}`, { kind: 'school', id: sid }, { name: sc.name });
    }
    return { ok: true };
  },

  /** Người Vận hành của một trường (kèm loại tài khoản) và lời mời Vận hành còn chờ cho trường này. */
  sysSchoolOps: async (c) => {
    const sid = c.params.sid;
    await schoolOf(c, sid);
    const people = (
      await c.env.SYS.prepare(
        `SELECT u.id, u.name, u.email, u.status, u.auth_kind FROM memberships m JOIN users u ON u.id = m.user_id
         WHERE m.school_id = ? AND m.role = 'ops' ORDER BY u.name`,
      )
        .bind(sid)
        .all<{ id: string; name: string; email: string; status: string; auth_kind: string }>()
    ).results.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      status: u.status,
      authKind: u.auth_kind,
    }));
    const invites = (
      await c.env.SYS.prepare(
        `SELECT token_hash, email, name, school_id, extra, expires_at FROM invites
         WHERE used_at IS NULL AND expires_at > ? AND (school_id = ? OR extra LIKE ?) ORDER BY created_at DESC`,
      )
        .bind(now(), sid, `%"${sid}"%`)
        .all<{
          token_hash: string;
          email: string;
          name: string;
          school_id: string;
          extra: string | null;
          expires_at: number;
        }>()
    ).results
      .filter((i) => i.school_id === sid || inviteSchools(i.extra).includes(sid))
      .map((i) => ({ id: i.token_hash, email: i.email, name: i.name, expiresAt: i.expires_at }));
    return { people, invites };
  },

  /** Giao vai Vận hành của trường cho một tài khoản có sẵn. */
  sysSchoolOpsAdd: async (c) => {
    const sid = c.params.sid;
    await schoolOf(c, sid);
    const uid = str(c.body.userId, 64);
    const u = await c.env.SYS.prepare('SELECT id FROM users WHERE id = ?')
      .bind(uid)
      .first<{ id: string }>();
    if (!u) throw fail(404, 'user', 'Không có người dùng này.');
    await c.env.SYS.prepare(
      "INSERT OR IGNORE INTO memberships (user_id, school_id, role) VALUES (?, ?, 'ops')",
    )
      .bind(uid, sid)
      .run();
    await sysLog(c, 'role.ops.add', { kind: 'user', id: uid }, { school: sid });
    return { ok: true };
  },

  /** Gỡ vai Vận hành của trường (không xóa tài khoản). Trường phải còn ít nhất một người Vận hành. */
  sysSchoolOpsRemove: async (c) => {
    const sid = c.params.sid;
    await schoolOf(c, sid);
    const uid = c.params.uid;
    const has = await c.env.SYS.prepare(
      "SELECT 1 AS x FROM memberships WHERE user_id = ? AND school_id = ? AND role = 'ops'",
    )
      .bind(uid, sid)
      .first();
    if (!has) throw fail(404, 'user', 'Người này không phải Vận hành của trường.');
    const n = await c.env.SYS.prepare(
      "SELECT count(*) AS n FROM memberships WHERE school_id = ? AND role = 'ops'",
    )
      .bind(sid)
      .first<{ n: number }>();
    if ((n?.n ?? 0) <= 1)
      throw fail(409, 'last-admin', 'Trường phải còn ít nhất một người Vận hành.');
    await c.env.SYS.prepare(
      "DELETE FROM memberships WHERE user_id = ? AND school_id = ? AND role = 'ops'",
    )
      .bind(uid, sid)
      .run();
    await sysLog(c, 'role.ops.remove', { kind: 'user', id: uid }, { school: sid });
    return { ok: true };
  },

  /** Hủy lời mời Vận hành còn chờ của trường. Lời mời mời cả trường khác thì chỉ bỏ trường này khỏi lời mời. */
  sysSchoolInviteCancel: async (c) => {
    const sid = c.params.sid;
    const row = await c.env.SYS.prepare(
      'SELECT token_hash, school_id, role, extra FROM invites WHERE token_hash = ? AND used_at IS NULL',
    )
      .bind(c.params.iid)
      .first<{ token_hash: string; school_id: string; role: string; extra: string | null }>();
    const schools = row ? inviteSchools(row.extra) : [];
    if (!row || !(row.school_id === sid || schools.includes(sid)))
      throw fail(404, 'invite', 'Không có lời mời này.');
    const rest = schools.filter((x) => x !== sid);
    if (rest.length || (row.school_id && row.school_id !== sid)) {
      const ex = JSON.parse(row.extra ?? '{}') as Record<string, unknown>;
      await c.env.SYS.prepare('UPDATE invites SET extra = ? WHERE token_hash = ?')
        .bind(JSON.stringify({ ...ex, schools: rest }), row.token_hash)
        .run();
    } else {
      await c.env.SYS.prepare('DELETE FROM invites WHERE token_hash = ?')
        .bind(row.token_hash)
        .run();
    }
    await sysLog(c, 'invite.ops.cancel', { kind: 'school', id: sid });
    return { ok: true };
  },

  /** Tìm tài khoản theo email hoặc tên (cả giáo viên): trường, vai, lần đăng nhập cuối. */
  sysUsers: async (c) => {
    const q = (c.url.searchParams.get('q') ?? '').trim().toLowerCase();
    // 0.12.171: có `page` thì trả {rows, total} theo trang (ô tìm trống = cả danh sách); không có thì như cũ (mảng, tìm ≥ 2 ký tự).
    const paged = c.url.searchParams.has('page');
    if (!paged && q.length < 2) return [];
    const size = Math.min(100, Math.max(1, Number(c.url.searchParams.get('size')) || 25));
    const page = Math.max(0, Number(c.url.searchParams.get('page')) || 0);
    // 0.12.172: tìm không phân biệt hoa thường và dấu ("Lê thi hoa" thấy "Lê Thị Hoa"): SQLite không bỏ dấu được nên lọc bằng JS rồi mới chia trang.
    const needle = foldVi(q);
    const p = c.url.searchParams;
    const fStatus = p.get('status');
    const fRole = p.get('role');
    const fKind = p.get('kind');
    const fNever = p.get('never') === '1';
    const fSort = p.get('sort') ?? 'name';
    const all = (
      await c.env.SYS.prepare(
        `SELECT id, email, username, name, status, auth_kind, sys_admin, is_academic, last_login_at, created_at, avatar IS NOT NULL AS has_avatar, must_change_password FROM users ORDER BY name`,
      ).all<{
        id: string;
        email: string;
        username: string | null;
        name: string;
        status: string;
        auth_kind: string;
        sys_admin: number;
        is_academic: number;
        last_login_at: number | null;
        created_at: number;
        has_avatar: number;
        must_change_password: number;
      }>()
    ).results;
    // 0.13.7: một lượt lấy mọi vai trường (không hỏi từng người), kèm số người Vận hành mỗi trường để biết ai là Vận hành duy nhất.
    const mem = (
      await c.env.SYS.prepare(
        `SELECT m.user_id, m.role, s.id, s.name FROM memberships m JOIN schools s ON s.id = m.school_id
         WHERE s.status != 'deleted' ORDER BY s.name`,
      ).all<{ user_id: string; role: string; id: string; name: string }>()
    ).results;
    const byUser = new Map<string, typeof mem>();
    const opsN = new Map<string, number>();
    for (const m of mem) {
      byUser.set(m.user_id, [...(byUser.get(m.user_id) ?? []), m]);
      if (m.role === 'ops') opsN.set(m.id, (opsN.get(m.id) ?? 0) + 1);
    }
    const hasRole = (u: (typeof all)[number], r: string) =>
      r === 'admin'
        ? u.sys_admin === 1
        : r === 'academic'
          ? u.is_academic === 1
          : (byUser.get(u.id) ?? []).some((m) => m.role === r);
    const every = all.filter(
      (u) =>
        (!needle ||
          foldVi(u.email).includes(needle) ||
          foldVi(u.name).includes(needle) ||
          foldVi(u.username ?? '').includes(needle)) &&
        (!fStatus || u.status === fStatus) &&
        (!fRole || hasRole(u, fRole)) &&
        (!fKind || u.auth_kind === fKind) &&
        (!fNever || u.last_login_at === null),
    );
    if (fSort === 'new') every.sort((x, y) => y.created_at - x.created_at);
    else if (fSort === 'login')
      every.sort((x, y) => (y.last_login_at ?? -1) - (x.last_login_at ?? -1));
    const total = every.length;
    const rows = every.slice(paged ? page * size : 0, paged ? (page + 1) * size : 50);
    const out = rows.map((u) => ({
      id: u.id,
      email: u.email,
      username: u.username ?? '',
      name: u.name,
      status: u.status,
      authKind: u.auth_kind,
      admin: u.sys_admin === 1,
      academic: u.is_academic === 1,
      lastLoginAt: u.last_login_at,
      createdAt: u.created_at,
      hasAvatar: u.has_avatar === 1,
      mustChange: u.must_change_password === 1,
      schools: (byUser.get(u.id) ?? []).map((x) => ({
        id: x.id,
        name: x.name,
        role: x.role,
        onlyOps: x.role === 'ops' && opsN.get(x.id) === 1,
      })),
    }));
    // Số đếm cho dòng tóm tắt và chip lọc (trên toàn bộ tài khoản, không theo bộ lọc).
    const counts = {
      all: all.length,
      active: all.filter((u) => u.status === 'active').length,
      locked: all.filter((u) => u.status === 'locked').length,
      admin: all.filter((u) => u.sys_admin === 1).length,
      never: all.filter((u) => u.last_login_at === null).length,
      google: all.filter((u) => u.auth_kind === 'google').length,
    };
    return paged ? { rows: out, total, page, size, counts } : out;
  },

  /** Tạo tài khoản kèm mật khẩu tạm (hiện một lần). Cần ít nhất một vai: Học vụ hoặc Vận hành một trường. */
  sysUserCreate: async (c) => {
    const email = str(c.body.email).trim().toLowerCase();
    const name = cleanName(str(c.body.name));
    const academic = c.body.academic === true;
    const schools = Array.isArray(c.body.opsSchools)
      ? [...new Set(c.body.opsSchools.map((x) => str(x, 64)).filter(Boolean))]
      : [];
    if (!isEmail(email)) throw fail(400, 'email', 'Email không hợp lệ.');
    if (!name) throw fail(400, 'name', 'Thiếu họ tên.');
    const teacherSchools = Array.isArray(c.body.teacherSchools)
      ? [...new Set(c.body.teacherSchools.map((x) => str(x, 64)).filter(Boolean))]
      : [];
    if (!academic && !schools.length && !teacherSchools.length)
      throw fail(
        400,
        'role',
        'Chọn vai Học vụ, hoặc ít nhất một trường làm Vận hành hay giáo viên.',
      );
    const known = (await schoolIdsKnown(c.env, [...schools, ...teacherSchools])).length;
    if (known !== new Set([...schools, ...teacherSchools]).size)
      throw fail(400, 'school', 'Có trường không tồn tại.');
    const username = str(c.body.username, 60).trim().toLowerCase();
    if (username && !USERNAME_RE.test(username))
      throw fail(
        400,
        'username',
        'Username gồm chữ thường, số, dấu chấm, gạch dưới; 4–30 ký tự, bắt đầu bằng chữ.',
      );
    const given = str(c.body.password, 500);
    if (given) checkNewPassword(given);
    const phone = str(c.body.phone, 30).trim();
    if (phone && !/^[0-9+ ().-]{6,30}$/.test(phone))
      throw fail(400, 'phone', 'Số điện thoại chỉ gồm số, dấu cách và + ( ) . -');
    const timezone = str(c.body.timezone, 50).trim();
    if (timezone && !/^[A-Za-z][A-Za-z_]*(\/[A-Za-z0-9_+-]+){0,2}$/.test(timezone))
      throw fail(400, 'timezone', 'Múi giờ không đúng (ví dụ Asia/Ho_Chi_Minh).');
    const made = await makeTempUser(c, {
      name,
      email,
      academic,
      schools,
      teacherSchools,
      username: username || undefined,
      password: given || undefined,
      displayName: str(c.body.displayName, 40).trim(),
      phone,
      timezone,
      bio: str(c.body.bio, 300).trim(),
    });
    return { ok: true, id: made.id, name, email, username, password: made.password };
  },

  /** Cấp lại mật khẩu tạm cho tài khoản còn chờ đổi mật khẩu: mật khẩu mới, hủy mọi phiên. */
  sysUserTemp: async (c) => {
    const uid = c.params.uid;
    const u = await c.env.SYS.prepare(
      'SELECT id, name, email, must_change_password FROM users WHERE id = ?',
    )
      .bind(uid)
      .first<{ id: string; name: string; email: string; must_change_password: number }>();
    if (!u) throw fail(404, 'user', 'Không có người dùng này.');
    if (u.must_change_password !== 1)
      throw fail(409, 'not-pending', 'Tài khoản này đã tự đặt mật khẩu; dùng liên kết đặt lại.');
    const password = tempPassword();
    await c.env.SYS.batch([
      c.env.SYS.prepare(
        'UPDATE users SET pass_hash = ?, login_fail = 0, login_locked_until = 0 WHERE id = ?',
      ).bind(await hashSecret(password), uid),
      c.env.SYS.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(uid),
    ]);
    await sysLog(c, 'user.temp', { kind: 'user', id: uid });
    return { ok: true, name: u.name, email: u.email, password };
  },

  /** Khóa / mở khóa tài khoản. Khóa: hủy mọi phiên đăng nhập ngay. Không tự khóa mình. */
  sysUserLock: async (c) => {
    const uid = c.params.uid;
    if (uid === c.user!.id) throw fail(400, 'self', 'Không tự khóa tài khoản của mình.');
    const u = await c.env.SYS.prepare('SELECT id, status FROM users WHERE id = ?')
      .bind(uid)
      .first<{ id: string; status: string }>();
    if (!u) throw fail(404, 'user', 'Không có người dùng này.');
    const lock = c.body.locked !== false;
    await c.env.SYS.batch([
      c.env.SYS.prepare('UPDATE users SET status = ? WHERE id = ?').bind(
        lock ? 'locked' : 'active',
        uid,
      ),
      ...(lock ? [c.env.SYS.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(uid)] : []),
    ]);
    await sysLog(c, lock ? 'user.lock' : 'user.unlock', { kind: 'user', id: uid });
    return { ok: true, status: lock ? 'locked' : 'active' };
  },

  /** Tạo liên kết đặt lại mật khẩu (dùng một lần, hết hạn sau 3 ngày). Chưa gửi email (K9): Admin gửi tay. */
  sysUserReset: async (c) => {
    const uid = c.params.uid;
    const u = await c.env.SYS.prepare('SELECT id, name, email FROM users WHERE id = ?')
      .bind(uid)
      .first<{ id: string; name: string; email: string }>();
    if (!u) throw fail(404, 'user', 'Không có người dùng này.');
    const token = randomHex(24);
    const expiresAt = now() + RESET_DAYS * DAY;
    await c.env.SYS.prepare(
      'INSERT INTO password_resets (token_hash, user_id, created_by, created_at, expires_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(await sha256(token), uid, c.user!.id, now(), expiresAt)
      .run();
    await sysLog(c, 'user.reset', { kind: 'user', id: uid });
    return { token, expiresAt, name: u.name, email: u.email };
  },

  /** Nhật ký hệ thống, mới nhất trước, kèm tên người làm và tên đối tượng. */
  sysLogList: async (c) => {
    const rows = (
      await c.env.SYS.prepare('SELECT * FROM sys_log ORDER BY at DESC LIMIT 500').all<{
        id: string;
        at: number;
        user_id: string;
        action: string;
        target_kind: string;
        target_id: string;
        note: string | null;
      }>()
    ).results;
    const ids = [
      ...new Set(
        rows
          .flatMap((r) => [r.user_id, r.target_kind === 'user' ? r.target_id : ''])
          .filter(Boolean),
      ),
    ];
    const names = new Map<string, string>();
    if (ids.length)
      for (const u of (
        await c.env.SYS.prepare(
          `SELECT id, name FROM users WHERE id IN (${ids.map(() => '?').join(',')})`,
        )
          .bind(...ids)
          .all<{ id: string; name: string }>()
      ).results)
        names.set(u.id, u.name);
    const schools = new Map(
      (
        await c.env.SYS.prepare('SELECT id, name FROM schools').all<{ id: string; name: string }>()
      ).results.map((s) => [s.id, s.name]),
    );
    return rows.map((r) => ({
      id: r.id,
      at: r.at,
      userName: names.get(r.user_id) ?? '',
      action: r.action,
      target: { kind: r.target_kind, id: r.target_id },
      targetName:
        r.target_kind === 'user'
          ? (names.get(r.target_id) ?? null)
          : r.target_kind === 'school'
            ? (schools.get(r.target_id) ?? null)
            : null,
      note: r.note ? (JSON.parse(r.note) as unknown) : null,
    }));
  },

  /** Liên kết đặt lại mật khẩu: còn dùng được không, của ai. */
  resetInfo: async (c) => {
    const r = await c.env.SYS.prepare(
      `SELECT p.expires_at, p.used_at, u.name, u.email FROM password_resets p JOIN users u ON u.id = p.user_id
       WHERE p.token_hash = ?`,
    )
      .bind(await sha256(c.params.token))
      .first<{ expires_at: number; used_at: number | null; name: string; email: string }>();
    if (!r || r.used_at || r.expires_at < now())
      throw fail(410, 'reset', 'Liên kết đã dùng hoặc hết hạn. Nhờ Admin tạo liên kết mới.');
    return { name: r.name, email: r.email };
  },

  /** Đặt mật khẩu mới bằng liên kết: hủy mọi phiên cũ; tài khoản bị khóa vẫn khóa. */
  resetDo: async (c) => {
    const hash = await sha256(c.params.token);
    const r = await c.env.SYS.prepare(
      'SELECT user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?',
    )
      .bind(hash)
      .first<{ user_id: string; expires_at: number; used_at: number | null }>();
    if (!r || r.used_at || r.expires_at < now())
      throw fail(410, 'reset', 'Liên kết đã dùng hoặc hết hạn. Nhờ Admin tạo liên kết mới.');
    const next = str(c.body.password, 500);
    checkNewPassword(next);
    await c.env.SYS.batch([
      c.env.SYS.prepare(
        'UPDATE users SET pass_hash = ?, login_fail = 0, login_locked_until = 0, must_change_password = 0 WHERE id = ?',
      ).bind(await hashSecret(next), r.user_id),
      c.env.SYS.prepare('UPDATE password_resets SET used_at = ? WHERE token_hash = ?').bind(
        now(),
        hash,
      ),
      c.env.SYS.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(r.user_id),
    ]);
    return { ok: true };
  },
};
