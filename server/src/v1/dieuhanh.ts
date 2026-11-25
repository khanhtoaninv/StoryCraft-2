// Vận hành theo người và theo ngày; giáo trình có số buổi (sửa UX bốn vai phiên 47, đợt S2a, S2b; SPEC 3.1).
// - Hôm nay của trường: đang dạy, sắp tới, quá giờ chưa bắt đầu, dạy thay hôm nay.
// - Nhắc nhở giữa các vai (`notices`): Vận hành nhắc giáo viên chốt buổi; báo Học vụ lớp sắp hết bài.
// - Trang một giáo viên: lịch tuần, số buổi, lớp chủ nhiệm, buổi dạy thay, buổi chưa chốt.
// - Dạy thay theo khoảng ngày: liệt kê buổi bị ảnh hưởng, gợi ý người không trùng giờ, lưu một lần.
// - Đổi các buổi hết bài sang Ôn tập; Học vụ: giáo trình đang chạy (số lớp dùng, lớp gần hết bài, lời báo).
import { atLocal, editUntil, localDate, mondayOf } from '../../../src/core/schedule';
import { schoolDb, type SchoolStore } from '../schoolDb';
import { randomHex } from '../secret';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { classPlan, type SessionRow } from './sessions';

const now = () => Date.now();
const DAY = 86_400_000;
const inList = (n: number) => Array.from({ length: n }, () => '?').join(',');

interface NoticeRow {
  id: string;
  kind: string;
  to_user: string | null;
  class_id: string | null;
  session_id: string | null;
  text: string;
  by: string;
  at: number;
  done_at: number | null;
}

async function teachersOf(c: Ctx) {
  return (
    await c.env.SYS.prepare(
      `SELECT u.id, u.name, u.email FROM memberships m JOIN users u ON u.id = m.user_id
       WHERE m.school_id = ? AND m.role = 'teacher' AND m.status = 'active' ORDER BY u.name`,
    )
      .bind(c.school!.id)
      .all<{ id: string; name: string; email: string }>()
  ).results;
}

/** Người dạy của buổi: người dạy thay (nếu có), không thì chủ nhiệm lớp. */
const teacherOfSession = (s: { substitute_id: string | null }, homeroom: string | null) =>
  s.substitute_id ?? homeroom;

/** Buổi chưa nghỉ của mọi lớp đang mở trong [lo, hi), kèm lớp, chủ nhiệm. */
async function sessionsBetween(store: SchoolStore, lo: number, hi: number) {
  return store.all<SessionRow & { class_name: string; homeroom_id: string | null }>(
    `SELECT s.*, k.name AS class_name, k.homeroom_id FROM sessions s JOIN classes k ON k.id = s.class_id
     WHERE k.status = 'open' AND s.status != 'cancelled' AND s.scheduled_at >= ? AND s.scheduled_at < ?
     ORDER BY s.scheduled_at`,
    [lo, hi],
  );
}

const clash = (a: { at: number; minutes: number }, b: { at: number; minutes: number }) =>
  a.at < b.at + b.minutes * 60_000 && b.at < a.at + a.minutes * 60_000;

export const OPS2_H: Record<string, Handler> = {
  /** Hôm nay của trường (S2a): mọi buổi hôm nay, buổi quá giờ chưa bắt đầu (14 ngày), dạy thay hôm nay. */
  schoolToday: async (c) => {
    const store = c.db!;
    const t = now();
    const lo = atLocal(localDate(t), '00:00');
    const names = new Map((await teachersOf(c)).map((x) => [x.id, x.name]));
    const today = await sessionsBetween(store, lo, lo + DAY);
    const old = await sessionsBetween(store, t - 14 * DAY, t);
    const out = (s: (typeof today)[number]) => {
      const who = teacherOfSession(s, s.homeroom_id);
      return {
        id: s.id,
        classId: s.class_id,
        className: s.class_name,
        scheduledAt: s.scheduled_at,
        minutes: s.minutes,
        status: s.status,
        teacherId: who,
        teacherName: who ? (names.get(who) ?? '') : '',
        substitute: !!s.substitute_id,
      };
    };
    const overdue = old.filter(
      (s) => s.status === 'planned' && (s.scheduled_at ?? 0) + s.minutes * 60_000 < t - 15 * 60_000,
    );
    return {
      now: t,
      live: today.filter((s) => s.status === 'live').map(out),
      upcoming: today
        .filter((s) => s.status === 'planned' && (s.scheduled_at ?? 0) + s.minutes * 60_000 >= t)
        .map(out),
      overdue: overdue.map(out),
      subs: today.filter((s) => s.substitute_id).map(out),
      done: today.filter((s) => s.status === 'done').length,
    };
  },

  /**
   * Gửi nhắc nhở (Vận hành): `kind = 'close'` nhắc người dạy chốt buổi `sessionId` (hiện ở Hôm nay của giáo
   * viên); `kind = 'academic'` báo Học vụ về lớp `classId` (hiện ở trang đầu Học vụ).
   */
  noticeCreate: async (c) => {
    const kind = str(c.body.kind, 20);
    const store = c.db!;
    let to: string | null = null;
    let classId = str(c.body.classId, 64) || null;
    const sessionId = str(c.body.sessionId, 64) || null;
    let text = str(c.body.text, 500).trim();
    if (kind === 'close') {
      const s = await store.first<SessionRow & { homeroom_id: string | null; class_name: string }>(
        `SELECT s.*, k.homeroom_id, k.name AS class_name FROM sessions s JOIN classes k ON k.id = s.class_id
         WHERE s.id = ?`,
        [sessionId],
      );
      if (!s) throw fail(404, 'session', 'Không có buổi này.');
      to = teacherOfSession(s, s.homeroom_id);
      if (!to) throw fail(400, 'teacher', 'Buổi chưa có người dạy.');
      classId = s.class_id;
      text ||= `Vận hành nhắc: buổi lớp ${s.class_name} lúc ${new Date(s.scheduled_at ?? 0).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} chưa ghi sổ.`;
    } else if (kind === 'academic') {
      const k = await store.first<{ name: string }>('SELECT name FROM classes WHERE id = ?', [
        classId,
      ]);
      if (!k) throw fail(404, 'class', 'Không có lớp này.');
      text ||= `Lớp ${k.name} sắp hết bài trong giáo trình.`;
    } else throw fail(400, 'kind', 'Loại nhắc nhở không đúng.');
    const id = `nc_${randomHex(6)}`;
    await store.run(
      'INSERT INTO notices (id, kind, to_user, class_id, session_id, text, by, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, kind, to, classId, sessionId, text, c.user!.id, now()],
    );
    return { ok: true, id };
  },

  /** Người nhận đánh dấu đã xử lý một nhắc nhở (giáo viên: nhắc gửi tới mình). */
  noticeDone: async (c) => {
    const n = await c.db!.run(
      'UPDATE notices SET done_at = ? WHERE id = ? AND to_user = ? AND done_at IS NULL',
      [now(), c.params.nid, c.user!.id],
    );
    if (!n) throw fail(404, 'notice', 'Không có nhắc nhở này.');
    return { ok: true };
  },

  /** Trang một giáo viên (S2a): lịch tuần, số buổi tuần / tháng, lớp chủ nhiệm, dạy thay, buổi chưa chốt. */
  teacherPage: async (c) => {
    const uid = c.params.uid;
    const store = c.db!;
    const t = (await teachersOf(c)).find((x) => x.id === uid);
    if (!t) throw fail(404, 'teacher', 'Người này không phải giáo viên của trường.');
    const home = await store.all<{ id: string; name: string }>(
      "SELECT id, name FROM classes WHERE homeroom_id = ? AND status = 'open' ORDER BY name",
      [uid],
    );
    const at = now();
    const fromQ = str(c.url.searchParams.get('from'), 10);
    const monday = /^\d{4}-\d{2}-\d{2}$/.test(fromQ) ? fromQ : mondayOf(localDate(at));
    const wLo = atLocal(monday, '00:00');
    const mLo = at - 30 * DAY;
    const rows = await sessionsBetween(
      store,
      Math.min(wLo, mLo),
      Math.max(wLo + 7 * DAY, at + 60 * DAY),
    );
    const mine = rows.filter((s) => teacherOfSession(s, s.homeroom_id) === uid);
    const out = (s: (typeof rows)[number]) => ({
      id: s.id,
      classId: s.class_id,
      className: s.class_name,
      scheduledAt: s.scheduled_at,
      minutes: s.minutes,
      status: s.status,
      substitute: s.substitute_id === uid,
      substituted: s.substitute_id !== null && s.substitute_id !== uid,
    });
    return {
      id: t.id,
      name: t.name,
      email: t.email,
      homeroom: home,
      week: mine.filter((s) => s.scheduled_at! >= wLo && s.scheduled_at! < wLo + 7 * DAY).map(out),
      // Buổi lớp chủ nhiệm đang có người khác dạy thay (để thấy ai đang thay mình).
      coveredBy: rows
        .filter((s) => s.homeroom_id === uid && s.substitute_id && s.scheduled_at! >= at)
        .map((s) => ({ ...out(s), substituteId: s.substitute_id })),
      subbing: mine.filter((s) => s.substitute_id === uid && s.scheduled_at! >= at - DAY).map(out),
      stale: mine
        .filter(
          (s) => s.status === 'planned' && s.scheduled_at! + s.minutes * 60_000 < at - 15 * 60_000,
        )
        .map(out),
      counts: {
        week: mine.filter((s) => s.scheduled_at! >= wLo && s.scheduled_at! < wLo + 7 * DAY).length,
        month: mine.filter((s) => s.status === 'done' && s.scheduled_at! >= mLo).length,
      },
      monday,
    };
  },

  /**
   * Dạy thay theo khoảng ngày (S2a): buổi chưa dạy của giáo viên `teacherId` từ `from` tới `to` (gồm cả lớp chủ
   * nhiệm và buổi đang dạy thay). Không có `assign`: chỉ liệt kê kèm gợi ý người rảnh (không trùng giờ). Có
   * `assign: [{ sessionId, userId }]`: lưu phân công (quyền mở ngay, đóng 3 ngày sau buổi).
   */
  subRange: async (c) => {
    const store = c.db!;
    const tid = str(c.body.teacherId, 64);
    const from = str(c.body.from, 10);
    const to = str(c.body.to, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || to < from)
      throw fail(400, 'range', 'Chọn từ ngày, tới ngày.');
    const lo = atLocal(from, '00:00');
    const hi = atLocal(to, '00:00') + DAY;
    if (hi - lo > 62 * DAY) throw fail(400, 'range', 'Tối đa 2 tháng một lần.');
    const teachers = await teachersOf(c);
    if (!teachers.some((x) => x.id === tid))
      throw fail(400, 'teacher', 'Người này không phải giáo viên của trường.');
    const all = await sessionsBetween(store, lo - DAY, hi + DAY);
    const hit = all.filter(
      (s) =>
        s.status === 'planned' &&
        s.scheduled_at! >= lo &&
        s.scheduled_at! < hi &&
        teacherOfSession(s, s.homeroom_id) === tid,
    );
    const assign = Array.isArray(c.body.assign) ? c.body.assign : null;
    if (assign) {
      const ok = new Set(teachers.map((x) => x.id));
      const stmts = assign.map((v) => {
        const o = (v ?? {}) as Record<string, unknown>;
        const s = hit.find((x) => x.id === str(o.sessionId, 64));
        const u = str(o.userId, 64) || null;
        if (!s) throw fail(400, 'session', 'Có buổi không thuộc khoảng ngày đã chọn.');
        if (u && (!ok.has(u) || u === tid))
          throw fail(400, 'teacher', 'Người dạy thay không hợp lệ.');
        return {
          sql: 'UPDATE sessions SET substitute_id = ?, edit_until = ? WHERE id = ?',
          params: [u, u ? editUntil({ at: s.scheduled_at, minutes: s.minutes }) : null, s.id],
        };
      });
      if (stmts.length) await store.batch(stmts);
      return { ok: true, saved: stmts.length };
    }
    const busyOf = (uid: string, s: (typeof all)[number]) =>
      all.some(
        (x) =>
          x.id !== s.id &&
          teacherOfSession(x, x.homeroom_id) === uid &&
          clash(
            { at: x.scheduled_at!, minutes: x.minutes },
            { at: s.scheduled_at!, minutes: s.minutes },
          ),
      );
    return {
      sessions: hit.map((s) => ({
        id: s.id,
        classId: s.class_id,
        className: s.class_name,
        scheduledAt: s.scheduled_at,
        minutes: s.minutes,
        substituteId: s.substitute_id,
        free: teachers.filter((x) => x.id !== tid && !busyOf(x.id, s)).map((x) => x.id),
      })),
      teachers: teachers.filter((x) => x.id !== tid).map((x) => ({ id: x.id, name: x.name })),
    };
  },

  /** Các buổi sắp tới đã hết bài của lớp → Ôn tập (S2a, nút xử lý ở cảnh báo). */
  classReviewFill: async (c) => {
    const store = c.db!;
    const plan = await classPlan(c, store, c.params.cid);
    const t = now();
    const empty = plan.filter(
      (s) =>
        s.status === 'planned' &&
        (s.scheduledAt ?? 0) >= t &&
        s.lesson.kind === 'auto' &&
        s.lesson.items.some((i) => !i.ref),
    );
    const n = Math.min(empty.length, Math.max(1, Number(c.body.count) || 4));
    await store.batch(
      empty.slice(0, n).map((s) => ({
        sql: 'UPDATE sessions SET lesson_ref = ? WHERE id = ?',
        params: [JSON.stringify({ kind: 'review' }), s.id],
      })),
    );
    return { ok: true, changed: n };
  },

  /**
   * Giáo trình đang chạy (S2b, trang đầu Học vụ): mỗi giáo trình bao nhiêu lớp dùng, lớp còn ít bài (≤ 2 bài
   * chưa dạy hoặc đã có buổi hết bài trong 4 buổi tới), và lời báo từ Vận hành. Chỉ tên lớp, số đếm (K4).
   */
  libRunning: async (c) => {
    const cur = (
      await c.env.SYS.prepare('SELECT id, name FROM curricula ORDER BY name').all<{
        id: string;
        name: string;
      }>()
    ).results;
    const schools = (
      await c.env.SYS.prepare(
        "SELECT id, name FROM schools WHERE status = 'active' ORDER BY name",
      ).all<{
        id: string;
        name: string;
      }>()
    ).results;
    const use = new Map<
      string,
      { school: string; className: string; left: number; empty: number }[]
    >();
    const notices: {
      id: string;
      schoolId: string;
      school: string;
      text: string;
      at: number;
      className: string;
    }[] = [];
    const t = now();
    // Mỗi trường là một Durable Object riêng: đọc song song theo lô để không nối đuôi chờ nhau.
    const one = async (sc: { id: string; name: string }) => {
      const store = schoolDb(c.env.SCHOOL_DB, sc.id);
      const rows = await store.all<{ class_id: string; curriculum_id: string; name: string }>(
        `SELECT x.class_id, x.curriculum_id, k.name FROM class_curricula x JOIN classes k ON k.id = x.class_id
         WHERE k.status = 'open'`,
      );
      const uses: {
        cur: string;
        u: { school: string; className: string; left: number; empty: number };
      }[] = [];
      for (const r of rows) {
        const plan = await classPlan(c, store, r.class_id);
        const planned = plan.filter((s) => s.status === 'planned' && (s.scheduledAt ?? 0) >= t);
        let left = 0;
        let empty = 0;
        for (const s of planned.slice(0, 4))
          for (const i of s.lesson.items) if (s.lesson.kind === 'auto' && !i.ref) empty++;
        for (const s of planned) for (const i of s.lesson.items) if (i.ref) left++;
        uses.push({ cur: r.curriculum_id, u: { school: sc.name, className: r.name, left, empty } });
      }
      const ns = (
        await store.all<NoticeRow & { class_name: string | null }>(
          `SELECT n.*, k.name AS class_name FROM notices n LEFT JOIN classes k ON k.id = n.class_id
           WHERE n.kind = 'academic' AND n.done_at IS NULL ORDER BY n.at DESC`,
        )
      ).map((n) => ({
        id: n.id,
        schoolId: sc.id,
        school: sc.name,
        text: n.text,
        at: n.at,
        className: n.class_name ?? '',
      }));
      return { uses, ns };
    };
    for (let i = 0; i < schools.length; i += 8) {
      for (const r of await Promise.all(schools.slice(i, i + 8).map(one))) {
        for (const x of r.uses) {
          const list = use.get(x.cur) ?? [];
          list.push(x.u);
          use.set(x.cur, list);
        }
        notices.push(...r.ns);
      }
    }
    return {
      curricula: cur.map((x) => ({
        id: x.id,
        name: x.name,
        classes: use.get(x.id)?.length ?? 0,
        low: (use.get(x.id) ?? []).filter((u) => u.left <= 2 || u.empty > 0),
      })),
      notices,
    };
  },

  /** Học vụ đánh dấu đã xử lý lời báo của Vận hành. */
  libNoticeDone: async (c) => {
    const sc = await c.env.SYS.prepare(
      "SELECT id FROM schools WHERE id = ? AND status != 'deleted'",
    )
      .bind(c.params.sid)
      .first<{ id: string }>();
    if (!sc) throw fail(404, 'school', 'Không có trường này.');
    const n = await schoolDb(c.env.SCHOOL_DB, sc.id).run(
      "UPDATE notices SET done_at = ? WHERE id = ? AND kind = 'academic' AND done_at IS NULL",
      [now(), c.params.nid],
    );
    if (!n) throw fail(404, 'notice', 'Không có lời báo này.');
    return { ok: true };
  },
};

/** Nhắc nhở còn mở gửi tới người dùng ở một trường (Hôm nay của giáo viên). */
export async function myNotices(store: SchoolStore, uid: string) {
  return store.all<NoticeRow>(
    'SELECT * FROM notices WHERE to_user = ? AND done_at IS NULL ORDER BY at DESC LIMIT 20',
    [uid],
  );
}
export { inList };
