// Admin chi tiết (sửa UX bốn vai phiên 47, đợt S4; đoạn SPEC §15 "Admin chi tiết" đang chờ duyệt, xem
// docs/nhat-ky/LICH-SU.md "Đề nghị sửa đặc tả"). Admin quản trường (số đếm, đổi tên, khóa, lưu trữ, tạo trường
// kèm mời Vận hành), tìm tài khoản bất kỳ (trường, vai, lần đăng nhập cuối), đặt lại mật khẩu bằng liên kết,
// khóa / mở khóa tài khoản; nhật ký hệ thống. Chỉ số đếm, không mở dữ liệu học sinh (K4).
import { atLocal, localDate, mondayOf } from '../../../src/core/schedule';
import { schoolDb } from '../schoolDb';
import { hashSecret, randomHex, sha256 } from '../secret';
import { checkNewPassword, createSchool, type Ctx, type Handler } from './api';
import { fail, str } from './http';

const now = () => Date.now();
/** Chữ thường, bỏ dấu tiếng Việt (đ → d) để tìm không phân biệt dấu. */
const foldVi = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
const DAY = 86_400_000;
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

export const SYS2_H: Record<string, Handler> = {
  /** Trường kèm số đếm: lớp đang mở, giáo viên, học sinh, buổi tuần này, người Vận hành. */
  sysSchools: async (c) => {
    const rows = (
      await c.env.SYS.prepare(
        "SELECT id, name, status, created_at FROM schools WHERE status != 'deleted' ORDER BY name",
      ).all<{ id: string; name: string; status: string; created_at: number }>()
    ).results;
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
    const school = await createSchool(c.env, name);
    await sysLog(c, 'school.create', { kind: 'school', id: school.id }, { name });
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
    const every = (
      await c.env.SYS.prepare(
        `SELECT id, email, name, status, sys_admin, is_academic, last_login_at, created_at, avatar IS NOT NULL AS has_avatar FROM users ORDER BY name`,
      ).all<{
        id: string;
        email: string;
        name: string;
        status: string;
        sys_admin: number;
        is_academic: number;
        last_login_at: number | null;
        created_at: number;
        has_avatar: number;
      }>()
    ).results.filter(
      (u) => !needle || foldVi(u.email).includes(needle) || foldVi(u.name).includes(needle),
    );
    const total = every.length;
    const rows = every.slice(paged ? page * size : 0, paged ? (page + 1) * size : 50);
    const out = [];
    for (const u of rows) {
      const m = (
        await c.env.SYS.prepare(
          `SELECT m.role, s.id, s.name FROM memberships m JOIN schools s ON s.id = m.school_id
           WHERE m.user_id = ? AND s.status != 'deleted' ORDER BY s.name`,
        )
          .bind(u.id)
          .all<{ role: string; id: string; name: string }>()
      ).results;
      out.push({
        id: u.id,
        email: u.email,
        name: u.name,
        status: u.status,
        admin: u.sys_admin === 1,
        academic: u.is_academic === 1,
        lastLoginAt: u.last_login_at,
        createdAt: u.created_at,
        hasAvatar: u.has_avatar === 1,
        schools: m.map((x) => ({ id: x.id, name: x.name, role: x.role })),
      });
    }
    return paged ? { rows: out, total, page, size } : out;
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
        'UPDATE users SET pass_hash = ?, login_fail = 0, login_locked_until = 0 WHERE id = ?',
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
