// Hành trình lớp, mục của buổi, ghi chú chuẩn bị, sản phẩm học sinh (sửa UX bốn vai phiên 47, đợt S1a, S1c,
// S3; SPEC bản 3.1 §11, §16.0). Bài theo lộ trình vẫn tính từ giáo trình (`classPlan`); bảng `session_items`
// chỉ giữ phần giáo viên thêm (bài thư viện, tài nguyên, tệp của lớp, link). Quyền: đọc theo `class.log`
// (chủ nhiệm, Vận hành; người dạy thay chỉ buổi được phân); ghi theo `session.teach` qua `sessionIn`.
import { activeSql } from '../../../src/core/rosterAt';
import {
  cleanHtml,
  isEmptyRich,
  plainText,
  RICH_MAX,
  textToHtml,
} from '../../../src/core/richText';
import { okUrl } from '../../../src/core/workMatch';
import { randomHex } from '../secret';
import type { SchoolStore } from '../schoolDb';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { disabledOf, flagOf, flags } from './libFlags';
import { lessonItems, lessonMap, linksOf, parseLessonItemId, removedOf } from './lessonLinks';
import { isManager, mayRead, namesOf, notFresh, type ItemRow as LibRow } from './library';
import { loadLinks, seen } from './libShare';
import {
  assertOpen,
  branchesOfClass,
  classPlan,
  mySub,
  sessionIn,
  wholeClass,
  type SessionRow,
} from './sessions';

const now = () => Date.now();
const ITEM_KINDS = ['lesson', 'item', 'file', 'link'] as const;
const MAX_ITEMS = 60;
type ItemKind = (typeof ITEM_KINDS)[number];
const inList = (n: number) => Array.from({ length: n }, () => '?').join(',');

export interface ItemRow {
  id: string;
  session_id: string;
  kind: ItemKind;
  ref: string;
  title: string;
  pos: number;
  by: string;
  at: number;
  /** Bản 3.2 D7: nhóm (`curriculum`, `library`, `student`); lesson chứa mục của set. */
  grp?: string;
  lesson_ref?: string | null;
}
interface WorkRow {
  id: string;
  session_id: string;
  student_id: string;
  url: string;
  note: string | null;
  by: string;
  at: number;
}

export const itemOut = (r: ItemRow) => ({
  id: r.id,
  kind: r.kind,
  ref: r.ref,
  title: r.title,
  pos: r.pos,
  group: r.grp ?? 'library',
  lessonRef: r.lesson_ref ?? null,
});

/** Mục thêm của các buổi (theo thứ tự). */
export async function itemsOf(store: SchoolStore, ids: string[]) {
  if (!ids.length) return new Map<string, ItemRow[]>();
  const rows = await store.all<ItemRow>(
    `SELECT * FROM session_items WHERE session_id IN (${inList(ids.length)}) ORDER BY pos, at`,
    ids,
  );
  const m = new Map<string, ItemRow[]>();
  for (const r of rows) m.set(r.session_id, [...(m.get(r.session_id) ?? []), r]);
  return m;
}

async function rosterSize(store: SchoolStore, classId: string) {
  return (
    (
      await store.first<{ n: number }>(
        `SELECT count(*) AS n FROM student_classes k JOIN students s ON s.id = k.student_id
         WHERE k.class_id = ? AND ${activeSql('k')} AND s.status = 'active'`,
        [classId],
      )
    )?.n ?? 0
  );
}

/** Đọc mục cần thêm và kiểm nguồn: bài / tài nguyên thư viện đọc được, tệp của lớp, link http(s). */
async function readItem(
  c: Ctx,
  classId: string,
): Promise<{ kind: ItemKind; ref: string; title: string }> {
  const kind = str(c.body.kind, 10) as ItemKind;
  if (!ITEM_KINDS.includes(kind)) throw fail(400, 'kind', 'Loại mục không đúng.');
  const ref = str(c.body.ref, 1000).trim();
  let title = str(c.body.title, 200).trim();
  if (kind === 'link') {
    if (!okUrl(ref)) throw fail(400, 'link', 'Link phải bắt đầu bằng http:// hoặc https://');
    return { kind, ref, title: title || ref };
  }
  if (kind === 'file') {
    const f = await c.db!.first<{ title: string }>(
      'SELECT title FROM class_files WHERE id = ? AND class_id = ?',
      [ref, classId],
    );
    if (!f) throw fail(404, 'file', 'Không có tệp này trong lớp.');
    return { kind, ref, title: title || f.title };
  }
  // Bản 3.2 D1: chỉ mục mình được thấy theo chế độ hiển thị (Riêng tư của mình, Theo giáo trình của lớp,
  // Công khai).
  const it = await c.env.SYS.prepare(
    'SELECT * FROM library_items WHERE id = ? AND deleted_at IS NULL',
  )
    .bind(ref)
    .first<LibRow>();
  if (!it || !(await mayRead(c, it, { sessions: false })))
    throw fail(404, 'item', 'Không có mục này trong thư viện hoặc Của tôi.');
  notFresh(it);
  const off = disabledOf(await flagOf(c, it.origin_id), false);
  if (off && !isManager(c))
    throw fail(
      409,
      'disabled',
      off === 'rejected' ? 'Mục bị từ chối nên chưa dùng được.' : 'Mục đã bị vô hiệu hóa.',
    );
  title = title || it.title;
  return { kind: it.kind === 'course' ? 'lesson' : 'item', ref: it.id, title };
}

/**
 * "Dùng cho buổi" ở mục cha: thêm cả set (các mục con người gọi thấy, chưa có trong buổi), sau mục cha. Trả số
 * mục đã thêm.
 */
async function addSet(c: Ctx, parent: ItemRow, count: number): Promise<number> {
  const L = await loadLinks(c);
  const row = await c.env.SYS.prepare('SELECT origin_id FROM library_items WHERE id = ?')
    .bind(parent.ref)
    .first<{ origin_id: string }>();
  const kids = row ? (L.children.get(row.origin_id) ?? []) : [];
  if (!kids.length) return 0;
  const have = new Set(
    (
      await c.db!.all<{ ref: string }>('SELECT ref FROM session_items WHERE session_id = ?', [
        parent.session_id,
      ])
    ).map((r) => r.ref),
  );
  const stmts = [];
  for (const origin of kids) {
    if (count + stmts.length >= MAX_ITEMS) break;
    const k = await seen(c, L, origin);
    if (!k || have.has(k.id)) continue;
    stmts.push({
      sql: `INSERT INTO session_items (id, session_id, kind, ref, title, pos, by, at, grp, lesson_ref)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [
        `si_${randomHex(6)}`,
        parent.session_id,
        k.kind === 'course' ? 'lesson' : 'item',
        k.id,
        k.title,
        parent.pos + stmts.length + 1,
        parent.by,
        parent.at,
        parent.grp!,
        parent.lesson_ref ?? null,
      ],
    });
  }
  if (stmts.length) await c.db!.batch(stmts);
  return stmts.length;
}

/**
 * Của từng mục: loại tài nguyên (biểu tượng ở tab Bài giảng; theo thư viện hoặc tệp của lớp) và trạng thái Vô
 * hiệu (Học vụ / Admin vẫn mở được nên không đánh dấu).
 */
export async function itemInfo(c: Ctx, rows: ItemRow[]) {
  const out = new Map<string, { itemKind: string; disabled: string | null; by: string | null }>();
  const all = isManager(c) ? null : await flags(c);
  type Found = { id: string; kind: string; origin_id?: string; owner_id?: string };
  const look = async (list: ItemRow[], query: (ids: string[]) => Promise<Found[]>) => {
    const ids = [...new Set(list.map((r) => r.ref))];
    const found = new Map<string, Found>();
    for (let i = 0; i < ids.length; i += 90)
      for (const x of await query(ids.slice(i, i + 90))) found.set(x.id, x);
    const names = await namesOf(
      c,
      [...found.values()].map((x) => x.owner_id),
    );
    for (const r of list) {
      const x = found.get(r.ref);
      if (x)
        out.set(r.id, {
          by: names.get(x.owner_id ?? '') ?? null,
          itemKind: x.kind,
          disabled: x.origin_id ? disabledOf(all?.get(x.origin_id), r.grp === 'curriculum') : null,
        });
    }
  };
  await look(
    rows.filter((r) => r.kind === 'item' || r.kind === 'lesson'),
    async (ids) =>
      (
        await c.env.SYS.prepare(
          `SELECT id, kind, origin_id, owner_id FROM library_items WHERE id IN (${inList(ids.length)})`,
        )
          .bind(...ids)
          .all<Found>()
      ).results,
  );
  await look(
    rows.filter((r) => r.kind === 'file'),
    (ids) =>
      c.db!.all<Found>(`SELECT id, kind FROM class_files WHERE id IN (${inList(ids.length)})`, ids),
  );
  return out;
}

const infoRefs = (s: SessionRow): { curriculumId: string; lessonId: string }[] => {
  try {
    const v = JSON.parse((s as SessionRow & { info_refs?: string }).info_refs ?? '[]') as unknown;
    return Array.isArray(v) ? (v as { curriculumId: string; lessonId: string }[]) : [];
  } catch {
    return [];
  }
};

/**
 * Bài của buổi đi theo lesson đã thêm ở Bài giảng (GT-18); gỡ hết thì về lesson theo kế hoạch. Buổi Ôn tập,
 * Kiểm tra, Tự do giữ nguyên thể loại; buổi đã dạy không bị xóa bài đã ghi.
 */
async function followLessons(c: Ctx, s: SessionRow) {
  const kind = s.lesson_ref ? (JSON.parse(s.lesson_ref) as { kind: string }).kind : 'auto';
  if (kind !== 'auto' && kind !== 'lesson') return;
  const branches = await branchesOfClass(c, c.db!, s.class_id!);
  const items = (await linksOf(c.db!, [s.id])).flatMap((l) => {
    const b = branches.find((x) => x.curriculumId === l.curriculum_id);
    return b ? [{ branch: b.id, ref: l.lesson_id }] : [];
  });
  if (!items.length && s.status === 'done') return;
  await c.db!.run('UPDATE sessions SET lesson_ref = ? WHERE id = ?', [
    items.length ? JSON.stringify({ kind: 'lesson', items }) : null,
    s.id,
  ]);
}

/** Bỏ một tài nguyên của lesson khỏi riêng buổi này; bỏ hết thì gỡ lesson khỏi buổi. */
async function dropLessonItem(
  c: Ctx,
  s: SessionRow,
  v: { curriculumId: string; lessonId: string; origin: string },
) {
  const link = (await linksOf(c.db!, [s.id])).find(
    (l) => l.curriculum_id === v.curriculumId && l.lesson_id === v.lessonId,
  );
  if (!link) throw fail(404, 'item', 'Không có mục này.');
  const removed = [...new Set([...removedOf(link), v.origin])];
  const lesson = (await lessonMap(c, [v.curriculumId])).get(`${v.curriculumId}~${v.lessonId}`);
  const left = (lesson?.items ?? []).filter((o) => !removed.includes(o));
  const key = [s.id, v.curriculumId, v.lessonId];
  const where = 'session_id = ? AND curriculum_id = ? AND lesson_id = ?';
  if (!left.length) {
    await c.db!.run(`DELETE FROM session_lesson_links WHERE ${where}`, key);
    await followLessons(c, s);
  } else
    await c.db!.run(`UPDATE session_lesson_links SET removed = ? WHERE ${where}`, [
      JSON.stringify(removed),
      ...key,
    ]);
}

export const JOURNEY_H: Record<string, Handler> = {
  /**
   * Hành trình lớp (S1a): mọi buổi của lớp theo thời gian kèm lesson theo lộ trình, mục thêm, ghi chú chuẩn bị,
   * kết quả (có mặt x/y, bài về nhà x/y, điểm TB buổi kiểm tra, số sản phẩm). Người dạy thay: buổi được phân.
   */
  classJourney: async (c) => {
    const store = c.db!;
    const cid = c.params.cid;
    const whole = wholeClass(c, cid);
    const plan = await classPlan(c, store, cid, (s) => whole || mySub(c, s));
    const ids = plan.map((s) => s.id);
    const items = await itemsOf(store, ids);
    const q = inList(ids.length || 1);
    const p = ids.length ? ids : [''];
    const prep = await store.all<{ id: string; lesson_plan: string }>(
      `SELECT id, lesson_plan FROM sessions WHERE id IN (${q}) AND lesson_plan IS NOT NULL`,
      p,
    );
    const info = await itemInfo(c, [...items.values()].flat());
    const fromLessons = await lessonItems(c, store, ids);
    const att = await store.all<{ session_id: string; came: number; n: number }>(
      `SELECT session_id, sum(state IN ('present', 'late')) AS came, count(*) AS n FROM attendance
       WHERE session_id IN (${q}) GROUP BY session_id`,
      p,
    );
    const hw = await store.all<{ session_id: string; done: number; n: number }>(
      `SELECT session_id, sum(state = 'done') AS done, count(*) AS n FROM homework_results
       WHERE session_id IN (${q}) GROUP BY session_id`,
      p,
    );
    const sc = await store.all<{ session_id: string; avg: number | null }>(
      `SELECT session_id, avg(score * 10.0 / max) AS avg FROM exam_scores
       WHERE session_id IN (${q}) AND score IS NOT NULL AND max > 0 GROUP BY session_id`,
      p,
    );
    const works = await store.all<{ session_id: string; n: number }>(
      `SELECT session_id, count(*) AS n FROM student_works WHERE session_id IN (${q}) GROUP BY session_id`,
      p,
    );
    const size = await rosterSize(store, cid);
    return {
      now: now(),
      students: size,
      sessions: plan.map((s) => {
        const a = att.find((x) => x.session_id === s.id);
        const h = hw.find((x) => x.session_id === s.id);
        const e = sc.find((x) => x.session_id === s.id);
        return {
          ...s,
          // Tài nguyên theo lesson đứng trước, rồi mục cố định của buổi.
          items: [
            ...(fromLessons.items.get(s.id) ?? []),
            ...(items.get(s.id) ?? []).map((r) => ({
              ...itemOut(r),
              itemKind: info.get(r.id)?.itemKind ?? null,
              by: info.get(r.id)?.by ?? null,
              disabled: info.get(r.id)?.disabled ?? null,
            })),
          ],
          lessons: fromLessons.heads.get(s.id) ?? [],
          prep: plainText(prep.find((x) => x.id === s.id)?.lesson_plan ?? ''),
          result:
            s.status === 'done' || s.status === 'live'
              ? {
                  came: a?.came ?? 0,
                  marked: a?.n ?? 0,
                  students: size,
                  hwDone: h?.done ?? 0,
                  hwTotal: h?.n ?? 0,
                  avg10: e?.avg != null ? Math.round(e.avg * 10) / 10 : null,
                  works: works.find((x) => x.session_id === s.id)?.n ?? 0,
                }
              : null,
        };
      }),
    };
  },

  /**
   * Thêm lesson vào buổi (GT-11, GT-12): chỉ lesson của giáo trình gán cho lớp. Thêm là lấy toàn bộ tài nguyên;
   * thêm lại lesson thì lấy lại mục đã bỏ.
   */
  sessionLessonAdd: async (c) => {
    const s = await sessionIn(c);
    assertOpen(s);
    if (s.status === 'cancelled') throw fail(409, 'cancelled', 'Buổi đã nghỉ.');
    const cur = str(c.body.curriculumId, 64);
    const id = str(c.body.lessonId, 64);
    const branch = (await branchesOfClass(c, c.db!, s.class_id!)).find(
      (b) => b.curriculumId === cur,
    );
    const lesson = branch?.byId.get(id);
    if (!lesson) throw fail(404, 'lesson', 'Lesson không thuộc giáo trình của lớp.');
    const last = await c.db!.first<{ m: number | null }>(
      'SELECT max(pos) AS m FROM session_lesson_links WHERE session_id = ?',
      [s.id],
    );
    await c.db!.run(
      `INSERT INTO session_lesson_links (session_id, curriculum_id, lesson_id, pos, code, name)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(session_id, curriculum_id, lesson_id) DO UPDATE SET removed = '[]', gone = 0`,
      [s.id, cur, id, (last?.m ?? -1) + 1, lesson.code, lesson.name],
    );
    await followLessons(c, s);
    return { ok: true };
  },

  /** Gỡ cả một lesson khỏi buổi (giao diện hỏi xác nhận). */
  sessionLessonRemove: async (c) => {
    const s = await sessionIn(c);
    assertOpen(s);
    const n = await c.db!.run(
      'DELETE FROM session_lesson_links WHERE session_id = ? AND curriculum_id = ? AND lesson_id = ?',
      [s.id, c.params.cuid, c.params.lid],
    );
    if (!n) throw fail(404, 'lesson', 'Buổi không có lesson này.');
    await followLessons(c, s);
    return { ok: true };
  },

  /** Lesson lấy bằng "@" ở tab Thông tin: chỉ lấy Thông tin, luôn là bản mới nhất, không đổi bài của buổi. */
  sessionInfoRefs: async (c) => {
    const s = await sessionIn(c);
    const refs = infoRefs(s);
    const lessons = await lessonMap(
      c,
      refs.map((r) => r.curriculumId),
    );
    return refs.map((r) => {
      const k = lessons.get(`${r.curriculumId}~${r.lessonId}`);
      return {
        ...r,
        code: k?.code ?? '',
        name: k?.name ?? 'Lesson không còn',
        curriculum: k?.curriculum ?? '',
        info: k?.body ?? null,
        plan: k?.plan ?? null,
        gone: !k,
      };
    });
  },

  sessionInfoRefsPut: async (c) => {
    const s = await sessionIn(c);
    assertOpen(s);
    if (!Array.isArray(c.body.refs) || c.body.refs.length > 20)
      throw fail(400, 'refs', 'Danh sách lesson không hợp lệ.');
    const mine = await branchesOfClass(c, c.db!, s.class_id!);
    const had = new Set(infoRefs(s).map((r) => `${r.curriculumId}~${r.lessonId}`));
    const refs = (c.body.refs as unknown[]).map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      const r = { curriculumId: str(o.curriculumId, 64), lessonId: str(o.lessonId, 64) };
      const ok = mine.some((b) => b.curriculumId === r.curriculumId && b.byId.has(r.lessonId));
      if (!ok && !had.has(`${r.curriculumId}~${r.lessonId}`))
        throw fail(404, 'lesson', 'Lesson không thuộc giáo trình của lớp.');
      return r;
    });
    await c.db!.run('UPDATE sessions SET info_refs = ? WHERE id = ?', [
      refs.length ? JSON.stringify(refs) : null,
      s.id,
    ]);
    return { ok: true };
  },

  /** Thêm một mục vào buổi (bài thư viện, tài nguyên, tệp của lớp, link). */
  sessionItemAdd: async (c) => {
    const s = await sessionIn(c);
    assertOpen(s);
    if (s.status === 'cancelled') throw fail(409, 'cancelled', 'Buổi đã nghỉ.');
    const it = await readItem(c, s.class_id!);
    const n = await c.db!.first<{ n: number; m: number | null }>(
      'SELECT count(*) AS n, max(pos) AS m FROM session_items WHERE session_id = ?',
      [s.id],
    );
    if ((n?.n ?? 0) >= MAX_ITEMS) throw fail(400, 'items', `Mỗi buổi tối đa ${MAX_ITEMS} mục.`);
    // Nhóm Giáo trình đi theo lesson (`sessionLessonAdd`), không thêm lẻ.
    const grp = str(c.body.group, 20) === 'student' ? 'student' : 'library';
    const row: ItemRow = {
      id: `si_${randomHex(6)}`,
      session_id: s.id,
      ...it,
      pos: (n?.m ?? -1) + 1,
      by: c.user!.id,
      at: now(),
      grp,
      lesson_ref: null,
    };
    await c.db!.run(
      `INSERT INTO session_items (id, session_id, kind, ref, title, pos, by, at, grp, lesson_ref)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        row.id,
        row.session_id,
        row.kind,
        row.ref,
        row.title,
        row.pos,
        row.by,
        row.at,
        row.grp!,
        row.lesson_ref ?? null,
      ],
    );
    // `only`: hộp chọn gửi đúng các mục đã tick, không kéo theo set.
    const added =
      c.body.only !== true && (row.kind === 'lesson' || row.kind === 'item')
        ? await addSet(c, row, (n?.n ?? 0) + 1)
        : 0;
    return { ...itemOut(row), added };
  },

  /** Sắp lại thứ tự mục của buổi: `order` = mã mục theo thứ tự mới. */
  sessionItemsOrder: async (c) => {
    const s = await sessionIn(c);
    assertOpen(s);
    const order = Array.isArray(c.body.order) ? c.body.order.map((x) => str(x, 64)) : [];
    await c.db!.batch(
      order.map((id, i) => ({
        sql: 'UPDATE session_items SET pos = ? WHERE id = ? AND session_id = ?',
        params: [i, id, s.id],
      })),
    );
    return { ok: true };
  },

  /** Bỏ một mục khỏi buổi (giao diện hỏi xác nhận trước). */
  sessionItemDelete: async (c) => {
    const s = await sessionIn(c);
    assertOpen(s);
    const virtual = parseLessonItemId(c.params.itid);
    if (virtual) {
      await dropLessonItem(c, s, virtual);
      return { ok: true };
    }
    const n = await c.db!.run('DELETE FROM session_items WHERE id = ? AND session_id = ?', [
      c.params.itid,
      s.id,
    ]);
    if (!n) throw fail(404, 'item', 'Không có mục này.');
    return { ok: true };
  },

  /** Lesson Plan và phần viết thêm của ô Nội dung. */
  sessionPrepGet: async (c) => {
    const s = await sessionIn(c);
    // Nội dung buổi học là HTML; bản cũ lưu chữ thường thì đổi sang HTML khi đọc.
    const note = s.content_note ?? '';
    return {
      html: s.lesson_plan ?? '',
      content: note && !/<[a-z][\s\S]*>/i.test(note) ? textToHtml(note) : note,
      title: s.title ?? '',
    };
  },

  /**
   * Ghi Lesson Plan (`html`, lọc theo danh sách thẻ cho phép; `text`: chữ thường) và phần viết thêm của ô Nội
   * dung (`content`). Chỉ trường được gửi mới ghi; trống = xóa.
   */
  sessionPrepPut: async (c) => {
    const s = await sessionIn(c);
    assertOpen(s);
    const sets: string[] = [];
    const params: (string | null)[] = [];
    if (c.body.html !== undefined || c.body.text !== undefined) {
      const raw =
        c.body.html !== undefined ? String(c.body.html) : textToHtml(str(c.body.text, 4000));
      if (raw.length > RICH_MAX) throw fail(400, 'plan', 'Lesson Plan quá dài.');
      const html = cleanHtml(raw);
      sets.push('lesson_plan = ?');
      params.push(isEmptyRich(html) ? null : html);
    }
    if (c.body.content !== undefined) {
      sets.push('content_note = ?');
      const raw = String(c.body.content);
      if (raw.length > RICH_MAX) throw fail(400, 'content', 'Nội dung buổi học quá dài.');
      const html = cleanHtml(raw);
      params.push(isEmptyRich(html) ? null : html);
    }
    if (c.body.title !== undefined) {
      sets.push('title = ?');
      params.push(str(c.body.title, 200).trim() || null);
    }
    if (sets.length)
      await c.db!.run(`UPDATE sessions SET ${sets.join(', ')} WHERE id = ?`, [...params, s.id]);
    return { ok: true };
  },

  /** Mục đang chiếu (S1c, thanh buổi): màn chờ học sinh hiện tên. */
  sessionCurrent: async (c) => {
    const s = await sessionIn(c);
    if (s.status !== 'live') throw fail(409, 'status', 'Buổi không đang dạy.');
    await c.db!.run('UPDATE sessions SET current_title = ? WHERE id = ?', [
      str(c.body.title, 200) || null,
      s.id,
    ]);
    return { ok: true };
  },

  /** Số học sinh đã vào buổi (S1c, thanh buổi). */
  sessionJoined: async (c) => {
    const s = await sessionIn(c);
    const r = await c.db!.first<{ n: number }>(
      "SELECT count(*) AS n FROM attendance WHERE session_id = ? AND by = 'self'",
      [s.id],
    );
    return { joined: r?.n ?? 0, status: s.status };
  },

  /** Sản phẩm học sinh của buổi (S3): danh sách kèm tên em. */
  sessionWorks: async (c) => {
    const s = await sessionIn(c);
    const rows = await c.db!.all<WorkRow & { name: string }>(
      `SELECT w.*, s.display_name AS name FROM student_works w JOIN students s ON s.id = w.student_id
       WHERE w.session_id = ? ORDER BY s.display_name, w.at`,
      [s.id],
    );
    return rows.map((r) => ({
      id: r.id,
      studentId: r.student_id,
      name: r.name,
      url: r.url,
      note: r.note,
      self: r.by === 'student',
      at: r.at,
      title: (r as WorkRow & { title?: string | null }).title ?? null,
      kind: (r as WorkRow & { kind?: string }).kind ?? 'link',
    }));
  },

  /** Thêm sản phẩm (giáo viên dán, đã khớp tên): `rows: [{ studentId, url, note? }]`. Buổi đang / đã dạy. */
  sessionWorksAdd: async (c) => {
    const s = await sessionIn(c);
    assertOpen(s);
    // Bản 3.2 D7: chuẩn bị buổi (trước buổi) cũng thêm được sản phẩm để chiếu, chữa.
    if (s.status === 'cancelled') throw fail(409, 'cancelled', 'Buổi đã nghỉ.');
    const list = Array.isArray(c.body.rows) ? c.body.rows.slice(0, 200) : [];
    if (!list.length) throw fail(400, 'rows', 'Chưa có dòng nào.');
    const roster = new Set(
      (
        await c.db!.all<{ student_id: string }>(
          'SELECT student_id FROM student_classes WHERE class_id = ?',
          [s.class_id!],
        )
      ).map((r) => r.student_id),
    );
    const at = now();
    const stmts = list.map((v) => {
      const o = (v ?? {}) as Record<string, unknown>;
      const sid = str(o.studentId, 64);
      const url = str(o.url, 1000).trim();
      if (!roster.has(sid)) throw fail(400, 'student', 'Có dòng chưa chọn học sinh của lớp.');
      if (!okUrl(url)) throw fail(400, 'link', 'Link phải bắt đầu bằng http:// hoặc https://');
      return {
        sql: 'INSERT INTO student_works (id, session_id, student_id, url, note, by, at, title) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        params: [
          `sw_${randomHex(6)}`,
          s.id,
          sid,
          url,
          str(o.note, 300) || null,
          c.user!.id,
          at,
          str(o.title, 200).trim() || null,
        ],
      };
    });
    await c.db!.batch(stmts);
    return { ok: true, added: stmts.length };
  },

  /** Bỏ một sản phẩm (giao diện hỏi xác nhận). */
  sessionWorkDelete: async (c) => {
    const s = await sessionIn(c);
    assertOpen(s);
    const n = await c.db!.run('DELETE FROM student_works WHERE id = ? AND session_id = ?', [
      c.params.wid,
      s.id,
    ]);
    if (!n) throw fail(404, 'work', 'Không có sản phẩm này.');
    return { ok: true };
  },
};
