// Hồ sơ tài khoản (0.12.171): mọi vai (Admin, Học vụ, Vận hành / Quản lý, Giáo viên) có một trang hồ sơ.
// Sửa được: họ tên, tên hiển thị, số điện thoại, múi giờ, giới thiệu ngắn, ảnh đại diện. Chỉ đọc: email, vai, ngày tạo,
// đăng nhập gần nhất. Quyền: người dùng xem / sửa hồ sơ của chính mình; Admin xem / sửa mọi người (kiểm ở máy chủ).
import type { Handler } from './api';
import { fail, str } from './http';
import { sysLog, USERNAME_RE } from './sysAdmin';

/** Ảnh đại diện: ảnh nhỏ dạng data URL (app thu về cỡ vuông trước khi gửi), tối đa ~120 KB. */
const AVATAR_MAX = 120_000;
const AVATAR_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const TZ_RE = /^[A-Za-z][A-Za-z_]*(\/[A-Za-z0-9_+-]+){0,2}$/;

interface Row {
  id: string;
  email: string;
  name: string;
  status: string;
  sys_admin: number;
  is_academic: number;
  created_at: number;
  last_login_at: number | null;
  phone: string | null;
  display_name: string | null;
  username?: string | null;
  timezone: string | null;
  bio: string | null;
  avatar: string | null;
  auth_kind: string;
  must_change_password: number;
}

async function target(c: Parameters<Handler>[0]): Promise<Row> {
  const uid = c.params.uid === 'me' ? c.user!.id : c.params.uid;
  if (uid !== c.user!.id && c.user!.sys_admin !== 1)
    throw fail(403, 'profile', 'Chỉ xem được hồ sơ của chính bạn.');
  const u = await c.env.SYS.prepare(
    `SELECT id, email, name, status, sys_admin, is_academic, created_at, last_login_at, phone,
            display_name, timezone, bio, avatar, auth_kind, must_change_password, username FROM users WHERE id = ?`,
  )
    .bind(uid)
    .first<Row>();
  if (!u) throw fail(404, 'user', 'Không có người dùng này.');
  return u;
}

async function view(c: Parameters<Handler>[0], u: Row) {
  const schools = (
    await c.env.SYS.prepare(
      `SELECT s.id, s.name, group_concat(m.role) AS roles FROM memberships m
       JOIN schools s ON s.id = m.school_id WHERE m.user_id = ? AND s.status != 'deleted'
         AND m.status = 'active' GROUP BY s.id ORDER BY s.name`,
    )
      .bind(u.id)
      .all<{ id: string; name: string; roles: string }>()
  ).results;
  const mine =
    (
      await c.env.SYS.prepare(
        'SELECT COUNT(DISTINCT origin_id) AS n FROM library_items WHERE owner_id = ? AND deleted_at IS NULL',
      )
        .bind(u.id)
        .first<{ n: number }>()
        .catch(() => null)
    )?.n ?? 0;
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    username: u.username ?? '',
    displayName: u.display_name ?? '',
    phone: u.phone ?? '',
    timezone: u.timezone ?? '',
    bio: u.bio ?? '',
    avatar: u.avatar,
    status: u.status,
    authKind: u.auth_kind,
    mustChange: u.must_change_password === 1,
    admin: u.sys_admin === 1,
    academic: u.is_academic === 1,
    createdAt: u.created_at,
    lastLoginAt: u.last_login_at,
    schools: schools.map((s) => ({ id: s.id, name: s.name, roles: s.roles.split(',').sort() })),
    stats: { resources: mine },
    self: u.id === c.user!.id,
  };
}

export const PROFILE_H: Record<string, Handler> = {
  /** Ảnh đại diện của nhiều người (0.12.172): `?ids=a,b,c`, tối đa 60 mã; chỉ trả người có ảnh. Mọi tài khoản đăng nhập đều xem được (ảnh hiện cùng tên người tạo). */
  avatarsGet: async (c) => {
    const ids = [
      ...new Set(
        (c.url.searchParams.get('ids') ?? '')
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean),
      ),
    ].slice(0, 60);
    const out: Record<string, string> = {};
    if (!ids.length) return out;
    const rows = (
      await c.env.SYS.prepare(
        `SELECT id, avatar FROM users WHERE avatar IS NOT NULL AND id IN (${ids.map(() => '?').join(',')})`,
      )
        .bind(...ids)
        .all<{ id: string; avatar: string }>()
    ).results;
    for (const r of rows) out[r.id] = r.avatar;
    return out;
  },

  profileGet: async (c) => view(c, await target(c)),

  profileSet: async (c) => {
    const u = await target(c);
    const b = c.body;
    const set: string[] = [];
    const val: (string | null)[] = [];
    const put = (col: string, v: string | null) => {
      set.push(`${col} = ?`);
      val.push(v);
    };
    if (b.name !== undefined) {
      const name = str(b.name, 80).trim().replace(/\s+/g, ' ');
      if (!name) throw fail(400, 'name', 'Thiếu họ tên.');
      put('name', name);
    }
    if (b.username !== undefined) {
      if (c.user!.sys_admin !== 1) throw fail(403, 'username', 'Chỉ Admin đổi được username.');
      const un = str(b.username, 60).trim().toLowerCase();
      if (un && !USERNAME_RE.test(un))
        throw fail(
          400,
          'username',
          'Username gồm chữ thường, số, dấu chấm, gạch dưới; 4–30 ký tự, bắt đầu bằng chữ.',
        );
      if (un) {
        const dup = await c.env.SYS.prepare('SELECT id FROM users WHERE username = ? AND id != ?')
          .bind(un, u.id)
          .first();
        if (dup) throw fail(409, 'username-taken', 'Username này đã có người dùng.');
      }
      put('username', un || null);
    }
    if (b.displayName !== undefined) put('display_name', str(b.displayName, 40).trim() || null);
    if (b.phone !== undefined) {
      const phone = str(b.phone, 30).trim();
      if (phone && !/^[0-9+ ().-]{6,30}$/.test(phone))
        throw fail(400, 'phone', 'Số điện thoại chỉ gồm số, dấu cách và + ( ) . -');
      put('phone', phone || null);
    }
    if (b.timezone !== undefined) {
      const tz = str(b.timezone, 50).trim();
      if (tz && !TZ_RE.test(tz))
        throw fail(400, 'timezone', 'Múi giờ không đúng (ví dụ Asia/Ho_Chi_Minh).');
      put('timezone', tz || null);
    }
    if (b.bio !== undefined) put('bio', str(b.bio, 300).trim() || null);
    if (b.avatar !== undefined) {
      if (b.avatar === null || b.avatar === '') put('avatar', null);
      else {
        const a = typeof b.avatar === 'string' ? b.avatar : '';
        if (a.length > AVATAR_MAX || !AVATAR_RE.test(a))
          throw fail(400, 'avatar', 'Ảnh đại diện phải là ảnh PNG, JPEG hoặc WebP nhỏ hơn 120 KB.');
        put('avatar', a);
      }
    }
    if (set.length)
      await c.env.SYS.prepare(`UPDATE users SET ${set.join(', ')} WHERE id = ?`)
        .bind(...val, u.id)
        .run();
    if (u.id !== c.user!.id) await sysLog(c, 'user.profile', { kind: 'user', id: u.id });
    return view(c, await target(c));
  },
};
