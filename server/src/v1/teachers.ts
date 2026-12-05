// Vận hành quản tài khoản giáo viên của trường (mốc 12 bản 3.2 đợt 1; KIEN-TRUC 12.8 D10; SPEC §15).
// - Tạo: email đã có tài khoản thì thành giáo viên ngay; chưa có thì tạo lời mời ("Chờ nhận lời mời").
// - Sửa: họ tên, số điện thoại. Ngừng / mở lại: dòng thành viên `teacher` đổi `status` (vai khác của người đó giữ nguyên);
//   lớp người đó chủ nhiệm thành "chưa có chủ nhiệm", buổi chưa dạy được phân dạy thay bỏ phân công.
// - Xóa (0.13.15): chuyển vào Thùng rác của trường (khôi phục trong 30 ngày); lịch sử dạy giữ nguyên.
import { cleanName, isEmail } from '../../../src/core/rosterRules';
import { createInvites, type Ctx, type Handler } from './api';
import { fail, str } from './http';
import { sysLog } from './sysAdmin';
import { teacherSnap, trashPut } from './trash';

async function teacherRow(c: Ctx, uid: string) {
  const r = await c.env.SYS.prepare(
    `SELECT u.id, u.name, u.email, m.status FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.user_id = ? AND m.school_id = ? AND m.role = 'teacher'`,
  )
    .bind(uid, c.school!.id)
    .first<{ id: string; name: string; email: string; status: string }>();
  if (!r) throw fail(404, 'teacher', 'Người này không phải giáo viên của trường.');
  return r;
}

/** Số buổi đã dạy (đang dạy hoặc đã xong) của người này ở trường, kể cả dạy thay. */
async function taughtCount(c: Ctx, uid: string): Promise<number> {
  const r = await c.db!.first<{ n: number }>(
    `SELECT count(*) AS n FROM sessions WHERE status IN ('live', 'done')
       AND (teacher_id = ? OR substitute_id = ?)`,
    [uid, uid],
  );
  return r?.n ?? 0;
}

/** Bỏ phân công của người không còn dạy: chủ nhiệm, dạy thay ở buổi chưa dạy. */
async function releaseClasses(c: Ctx, uid: string) {
  await c.db!.batch([
    { sql: 'UPDATE classes SET homeroom_id = NULL WHERE homeroom_id = ?', params: [uid] },
    {
      sql: "UPDATE sessions SET substitute_id = NULL, edit_until = NULL WHERE substitute_id = ? AND status = 'planned'",
      params: [uid],
    },
  ]);
}

export const TEACHER_H: Record<string, Handler> = {
  teacherCreate: async (c) => {
    const email = str(c.body.email).trim().toLowerCase();
    const name = cleanName(str(c.body.name));
    if (!isEmail(email)) throw fail(400, 'email', 'Email không hợp lệ.');
    const old = await c.env.SYS.prepare('SELECT id, name FROM users WHERE email = ?')
      .bind(email)
      .first<{ id: string; name: string }>();
    if (old) {
      await c.env.SYS.batch([
        c.env.SYS.prepare(
          "INSERT OR IGNORE INTO memberships (user_id, school_id, role, status) VALUES (?, ?, 'teacher', 'active')",
        ).bind(old.id, c.school!.id),
        c.env.SYS.prepare(
          "UPDATE memberships SET status = 'active' WHERE user_id = ? AND school_id = ? AND role = 'teacher'",
        ).bind(old.id, c.school!.id),
      ]);
      return { existing: true, id: old.id, name: old.name, invites: [] };
    }
    if (!name) throw fail(400, 'name', 'Thiếu họ tên.');
    const invites = await createInvites(c, c.school!.id, [{ name, email, role: 'teacher' }]);
    return { existing: false, invites };
  },

  teacherUpdate: async (c) => {
    const t = await teacherRow(c, c.params.uid);
    const name = cleanName(str(c.body.name));
    if (!name) throw fail(400, 'name', 'Thiếu họ tên.');
    // Số điện thoại: không gửi thì giữ nguyên, gửi chữ trống thì bỏ.
    const phone = c.body.phone === undefined ? undefined : str(c.body.phone, 30).trim();
    if (phone && !/^[0-9+ ().-]{6,30}$/.test(phone))
      throw fail(400, 'phone', 'Số điện thoại chỉ gồm số, dấu cách và + ( ) . -');
    await c.env.SYS.prepare('UPDATE users SET name = ? WHERE id = ?').bind(name, t.id).run();
    if (phone !== undefined)
      await c.env.SYS.prepare('UPDATE users SET phone = ? WHERE id = ?')
        .bind(phone || null, t.id)
        .run();
    return { ok: true };
  },

  teacherStop: async (c) => {
    const t = await teacherRow(c, c.params.uid);
    const stop = c.body.stopped !== false;
    await c.env.SYS.prepare(
      "UPDATE memberships SET status = ? WHERE user_id = ? AND school_id = ? AND role = 'teacher'",
    )
      .bind(stop ? 'stopped' : 'active', t.id, c.school!.id)
      .run();
    if (stop) await releaseClasses(c, t.id);
    return { ok: true, stopped: stop };
  },

  teacherDelete: async (c) => {
    const t = await teacherRow(c, c.params.uid);
    // 0.13.15: xóa là vào Thùng rác (khôi phục được); lịch sử dạy vẫn giữ nên không còn chặn khi đã có buổi.
    const taught = await taughtCount(c, t.id);
    await trashPut(c, 'teacher', t.id, t.name, await teacherSnap(c, t.id));
    await c.env.SYS.prepare(
      "DELETE FROM memberships WHERE user_id = ? AND school_id = ? AND role = 'teacher'",
    )
      .bind(t.id, c.school!.id)
      .run();
    await releaseClasses(c, t.id);
    await sysLog(c, 'teacher.delete', { kind: 'user', id: t.id }, { school: c.school!.id });
    return { ok: true, taught };
  },
};
