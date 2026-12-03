// Kho giáo trình (kế hoạch Giáo trình và Kiểm duyệt, mục 3, 4.2): Giáo trình › Unit › Lesson
// (`src/core/curriculumData.ts`). Tài nguyên của lesson là **con trỏ** tới dòng bài của thư viện (`origin_id`),
// không chép; lớp dùng bản đã duyệt mới nhất. Học vụ chỉ thêm mục ở Hệ thống hoặc mục Công khai đã được chấp
// nhận; mục của người khác thêm vào lesson thì tự thành tài nguyên Hệ thống (GT-6, GT-23, GT-24). Giáo viên chỉ
// nhận giáo trình của lớp mình dạy (GT-9, GT-10).
import {
  allEntries,
  allLessons,
  allRefs,
  duplicateCode,
  isLegacy,
  MAX_ITEMS_PER_LESSON,
  normalizeData,
  splitLegacy,
  type CData,
} from '../../../src/core/curriculumData';
import { d1Store } from '../sysStore';
import { schoolDb } from '../schoolDb';
import { randomHex } from '../secret';
import type { V1Env } from './api';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { linkCounts, releaseLessons } from './lessonLinks';
import { flags, markOf, setFlag } from './libFlags';
import { isManager, moveStatus, sys, userNames, type ItemRow } from './library';
import { loadLinks, rowsOf } from './libShare';
import { managersOf } from './libReview';

const now = () => Date.now();
const MAX_UNITS = 200;
const MAX_LESSONS = 200;
const ID = /^[\w-]{1,64}$/;

export interface CurriculumRow {
  id: string;
  name: string;
  data: string;
  updated_at: number;
}

const parse = (r: CurriculumRow): CData => normalizeData(r.data, r.name);

/** Bản đã duyệt mới nhất của từng dòng bài `refs` (thiếu thì không có trong bảng trả về). */
export async function approvedByOrigin(c: Ctx, refs: string[]) {
  const out = new Map<string, ItemRow>();
  const list = [...new Set(refs)];
  for (let i = 0; i < list.length; i += 90) {
    const part = list.slice(i, i + 90);
    const rows = await sys(c).all<ItemRow>(
      `SELECT * FROM library_items WHERE status = 'approved' AND deleted_at IS NULL
       AND origin_id IN (${part.map(() => '?').join(',')}) ORDER BY rev`,
      part,
    );
    for (const r of rows) out.set(r.origin_id, r);
  }
  return out;
}

/**
 * Ghi lại giáo trình còn ở dạng cũ (chạy lại cho cùng kết quả): mỗi Level thành một giáo trình, lesson lấy tên
 * bài chính, mục riêng của giáo trình thành tài nguyên Hệ thống. Lớp đang gán giáo trình bị tách giữ phần chứa
 * lesson kế tiếp chưa dạy xong.
 */
export async function upgradeCurricula(env: V1Env) {
  const store = d1Store(env.SYS);
  const rows = (await store.all<CurriculumRow>('SELECT * FROM curricula ORDER BY id')).filter((r) =>
    isLegacy(r.data),
  );
  for (const r of rows) {
    const own = new Set<string>();
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (o.kind === 'own' && typeof o.ref === 'string') own.add(o.ref);
        Object.values(o).forEach(walk);
      }
    };
    try {
      walk(JSON.parse(r.data));
    } catch {
      /* dữ liệu hỏng: bỏ qua */
    }
    const parts = splitLegacy(r.data, r.name).map((p, i) => ({
      ...p,
      id: i ? `${r.id}_${i + 1}` : r.id,
    }));
    // Tên lesson = tên bài chính (mục đầu).
    for (const p of parts)
      for (const u of p.data.units)
        for (const k of u.lessons)
          if (!k.name) {
            const it = k.items[0]
              ? await store.first<{ title: string }>(
                  'SELECT title FROM library_items WHERE origin_id = ? ORDER BY rev DESC LIMIT 1',
                  [k.items[0]],
                )
              : null;
            k.name = (it?.title ?? k.code).slice(0, 200);
          }
    if (parts.length > 1) await moveClasses(env, r.id, parts);
    for (const p of parts)
      await store.run(
        `INSERT INTO curricula (id, name, data, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name, data = excluded.data`,
        [p.id, p.name, JSON.stringify(p.data), r.updated_at],
      );
    for (const origin of own)
      await store.run(
        `INSERT INTO library_flags (origin_id, system) VALUES (?, 1)
         ON CONFLICT(origin_id) DO UPDATE SET system = 1`,
        [origin],
      );
  }
}

/** Lớp đang gán giáo trình bị tách: chuyển sang phần đầu tiên còn lesson chưa dạy xong (hết thì phần cuối). */
async function moveClasses(env: V1Env, old: string, parts: { id: string; data: CData }[]) {
  const schools = await d1Store(env.SYS).all<{ id: string }>(
    "SELECT id FROM schools WHERE status != 'deleted'",
  );
  for (const sc of schools) {
    const db = schoolDb(env, sc.id);
    const used = await db.all<{ class_id: string }>(
      'SELECT class_id FROM class_curricula WHERE curriculum_id = ?',
      [old],
    );
    for (const u of used) {
      const done = new Set(
        (
          await db.all<{ ref: string }>(
            `SELECT l.ref FROM session_lessons l JOIN sessions s ON s.id = l.session_id
             WHERE s.class_id = ? AND l.done = 1`,
            [u.class_id],
          )
        ).map((x) => x.ref),
      );
      const next =
        parts.find((p) => allLessons(p.data).some((k) => !done.has(k.id))) ??
        parts[parts.length - 1];
      if (next.id !== old)
        await db.run(
          'UPDATE class_curricula SET curriculum_id = ? WHERE class_id = ? AND curriculum_id = ?',
          [next.id, u.class_id, old],
        );
    }
  }
}

/** Mọi giáo trình (hoặc theo mã), đã ở dạng mới. */
export async function readCurricula(c: Ctx, ids?: string[]): Promise<CurriculumRow[]> {
  if (ids && !ids.length) return [];
  const read = () =>
    sys(c).all<CurriculumRow>(
      ids
        ? `SELECT * FROM curricula WHERE id IN (${ids.map(() => '?').join(',')}) ORDER BY name`
        : 'SELECT * FROM curricula ORDER BY name',
      ids ?? [],
    );
  const rows = await read();
  if (!rows.some((r) => isLegacy(r.data))) return rows;
  await upgradeCurricula(c.env);
  return read();
}

/** Giáo trình cho app; `items` cho biết bản đang dùng của mọi con trỏ (null = thiếu bài). */
async function out(c: Ctx, rows: CurriculumRow[], classes?: Map<string, string[]>) {
  const parsed = rows.map((r) => ({ r, d: parse(r) }));
  const have = await approvedByOrigin(
    c,
    parsed.flatMap(({ d }) => allRefs(d)),
  );
  const names = await userNames(
    c,
    [...have.values()].map((x) => x.owner_id),
  );
  return parsed.map(({ r, d }) => ({
    id: r.id,
    name: r.name,
    ...d,
    items: Object.fromEntries(
      allRefs(d).map((ref) => {
        const it = have.get(ref);
        return [
          ref,
          it
            ? {
                id: it.id,
                title: it.title,
                kind: it.kind,
                rev: it.rev,
                ratio: it.ratio,
                visibility: it.visibility,
                ownerName: names.get(it.owner_id) ?? '',
                ownerId: it.owner_id,
              }
            : null,
        ];
      }),
    ),
    ...(classes ? { classNames: classes.get(r.id) ?? [] } : {}),
    updatedAt: r.updated_at,
  }));
}

/**
 * Giáo trình của các lớp người gọi dạy (chủ nhiệm, hoặc có buổi dạy thay còn hạn), kèm tên lớp. `ops`: người
 * gọi vận hành ít nhất một trường (nhận mọi giáo trình để gán lớp).
 */
async function myReach(c: Ctx) {
  const uid = c.user!.id;
  const ms = (
    await c.env.SYS.prepare(
      `SELECT m.school_id, m.role FROM memberships m JOIN schools s ON s.id = m.school_id
       WHERE m.user_id = ? AND m.status = 'active' AND s.status != 'deleted'`,
    )
      .bind(uid)
      .all<{ school_id: string; role: string }>()
  ).results;
  const classes = new Map<string, string[]>();
  for (const sid of new Set(ms.filter((m) => m.role === 'teacher').map((m) => m.school_id))) {
    const rows = await schoolDb(c.env, sid).all<{
      curriculum_id: string;
      name: string;
    }>(
      `SELECT x.curriculum_id, k.name FROM class_curricula x JOIN classes k ON k.id = x.class_id
       WHERE k.status = 'open' AND (k.homeroom_id = ? OR k.id IN (SELECT class_id FROM sessions
         WHERE substitute_id = ? AND status != 'cancelled' AND (edit_until IS NULL OR edit_until > ?)))
       ORDER BY k.name`,
      [uid, uid, now()],
    );
    for (const r of rows)
      classes.set(r.curriculum_id, [...(classes.get(r.curriculum_id) ?? []), r.name]);
  }
  return { classes, ops: ms.some((m) => m.role === 'ops') };
}

function readName(v: unknown, what: string) {
  const name = str(v, 200).trim();
  if (!name) throw fail(400, 'name', `Thiếu tên ${what}.`);
  return name;
}

/** Kiểm thân yêu cầu: Unit, lesson phải có mã và tên; mã không trùng. */
function checkUnits(body: Record<string, unknown>, name: string, before: CData): CData {
  if (!Array.isArray(body.units) || body.units.length > MAX_UNITS)
    throw fail(400, 'units', 'Danh sách Unit không hợp lệ.');
  for (const u of body.units as Record<string, unknown>[]) {
    if (!ID.test(str(u?.id, 64))) throw fail(400, 'units', 'Unit thiếu mã nội bộ.');
    if (!Array.isArray(u?.lessons) || u.lessons.length > MAX_LESSONS)
      throw fail(400, 'units', `Unit "${str(u?.name)}" có danh sách lesson không hợp lệ.`);
    if (!str(u.name, 200).trim() || !str(u.code, 40).trim())
      throw fail(400, 'name', 'Unit cần có mã và tên.');
    if (u.items !== undefined && (!Array.isArray(u.items) || u.items.length > MAX_ITEMS_PER_LESSON))
      throw fail(400, 'items', `Mỗi Unit tối đa ${MAX_ITEMS_PER_LESSON} tài nguyên riêng.`);
    for (const l of u.lessons as Record<string, unknown>[]) {
      if (!ID.test(str(l?.id, 64)) || !Array.isArray(l?.items))
        throw fail(400, 'units', 'Lesson không hợp lệ.');
      if (!str(l.name, 200).trim() || !str(l.code, 40).trim())
        throw fail(400, 'name', 'Lesson cần có mã và tên.');
      if (l.items.length > MAX_ITEMS_PER_LESSON)
        throw fail(400, 'items', `Mỗi lesson tối đa ${MAX_ITEMS_PER_LESSON} tài nguyên.`);
    }
  }
  const data = normalizeData(
    // Không gửi `milestones` thì giữ mốc đang có (gửi mảng rỗng mới là bỏ mốc).
    { code: body.code, units: body.units, milestones: body.milestones ?? before.milestones },
    name,
  );
  const ids = data.units.flatMap((u) => u.lessons.map((k) => k.id));
  const sent = (body.units as { lessons: { id: string }[] }[]).flatMap((u) =>
    u.lessons.map((l) => l.id),
  );
  if (sent.some((id, i) => ids[i] !== id)) throw fail(400, 'units', 'Mã nội bộ lesson bị trùng.');
  const dup = duplicateCode(data);
  if (dup) throw fail(400, 'code', `Mã "${dup}" bị trùng trong giáo trình.`);
  return data;
}

/**
 * Mục mới thêm vào lesson: phải ở Hệ thống, hoặc đang Công khai và đã được chấp nhận. Sau đó cả set thành Hệ
 * thống (đang công khai thì vẫn công khai), bản mới nhất chưa duyệt thì khóa thành "Theo giáo trình".
 */
async function takeIntoLessons(c: Ctx, origins: string[]) {
  if (!origins.length) return;
  const rows = await rowsOf(c, origins);
  const all = await flags(c);
  const managers = await managersOf(
    c,
    [...rows.values()].map((v) => v[0].owner_id),
  );
  const miss = origins.filter((o) => {
    const latest = rows.get(o)?.[0];
    // Bài mới chưa áp dụng chưa vào được lesson.
    if (!latest || latest.fresh) return true;
    const f = all.get(o);
    if (f?.reject_at || f?.submit_state === 'wait') return true;
    if (f?.system) return false;
    const open = rows.get(o)!.some((r) => r.status === 'approved' && r.visibility === 'public');
    return !(open && (managers.has(latest.owner_id) || f?.seen_mark === markOf(latest)));
  });
  if (miss.length)
    throw fail(422, 'lesson', 'Chỉ thêm được mục ở Hệ thống, hoặc mục ở Chung đã được chấp nhận.', {
      miss,
    });
  const L = await loadLinks(c);
  const set = new Set<string>();
  for (const o of origins) {
    const parent = L.parent.get(o) ?? o;
    for (const x of [o, parent, ...(L.children.get(parent) ?? [])]) set.add(x);
  }
  await setFlag(c, [...set], { system: 1, released: 0 });
  for (const o of origins) {
    const list = (await rowsOf(c, [o])).get(o)!;
    if (!list.some((r) => r.status === 'approved'))
      await moveStatus(c, list[0], 'approved', {
        note: list[0].review_note,
        visibility: 'curriculum',
      });
    else
      await sys(c).run(
        `UPDATE library_items SET visibility = 'curriculum'
         WHERE origin_id = ? AND status = 'approved' AND visibility = 'private' AND deleted_at IS NULL`,
        [o],
      );
  }
}

async function rowOf(c: Ctx): Promise<CurriculumRow> {
  const row = (await readCurricula(c, [c.params.cuid]))[0];
  if (!row) throw fail(404, 'curriculum', 'Không có giáo trình này.');
  return row;
}

/** Mọi mục có nội dung (lesson và nội dung riêng của Unit) của giáo trình. */
const entriesIn = (d: CData) => allEntries(d);

export const CURRICULUM_H: Record<string, Handler> = {
  /** Học vụ, Admin, Vận hành: mọi giáo trình. Giáo viên: chỉ giáo trình của lớp mình, kèm tên lớp. */
  async curricula(c) {
    const rows = await readCurricula(c);
    if (isManager(c)) return out(c, rows);
    const { classes, ops } = await myReach(c);
    return out(c, ops ? rows : rows.filter((r) => classes.has(r.id)), classes);
  },
  async curriculumCreate(c) {
    const name = readName(c.body.name, 'giáo trình');
    const row: CurriculumRow = {
      id: `cu_${randomHex(6)}`,
      name,
      data: JSON.stringify(normalizeData({ code: str(c.body.code, 40), units: [] }, name)),
      updated_at: now(),
    };
    await sys(c).run('INSERT INTO curricula (id, name, data, updated_at) VALUES (?, ?, ?, ?)', [
      row.id,
      row.name,
      row.data,
      row.updated_at,
    ]);
    return (await out(c, [row]))[0];
  },
  async curriculumPut(c) {
    const old = await rowOf(c);
    const name = readName(c.body.name, 'giáo trình');
    const before = parse(old);
    const data = checkUnits(c.body, name, before);
    const had = new Set(allRefs(before));
    await takeIntoLessons(
      c,
      allRefs(data).filter((r) => !had.has(r)),
    );
    const unitIds = new Set(data.units.map((u) => u.id));
    const milestones: CData['milestones'] = [];
    for (const m of data.milestones) {
      // Unit đã bị xóa thì bỏ mốc theo.
      if (!unitIds.has(m.after)) continue;
      if (milestones.some((x) => x.kind === m.kind))
        throw fail(400, 'milestones', 'Mỗi giáo trình một mốc giữa kỳ, một mốc cuối kỳ.');
      milestones.push(m);
    }
    // Lesson bị xóa: buổi đã thêm giữ tài nguyên (chép thành mục cố định) trước khi xóa (GT-15).
    const keep = new Set(entriesIn(data).map((k) => k.id));
    await releaseLessons(
      c,
      old.id,
      entriesIn(before).filter((k) => !keep.has(k.id)),
    );
    const row = {
      ...old,
      name,
      data: JSON.stringify({ ...data, milestones }),
      updated_at: now(),
    };
    await sys(c).run('UPDATE curricula SET name = ?, data = ?, updated_at = ? WHERE id = ?', [
      row.name,
      row.data,
      row.updated_at,
      row.id,
    ]);
    return (await out(c, [row]))[0];
  },
  /** Xóa giáo trình (app hỏi xác nhận kèm số buổi). Mục trong thư viện không bị đụng; buổi giữ tài nguyên. */
  async curriculumDelete(c) {
    const row = await rowOf(c);
    await releaseLessons(c, row.id, entriesIn(parse(row)));
    await sys(c).run('DELETE FROM curricula WHERE id = ?', [row.id]);
    return { ok: true };
  },
  /** Số buổi đã thêm từng lesson (hỏi trước khi xóa). */
  async curriculumUse(c) {
    const row = await rowOf(c);
    return linkCounts(c, row.id);
  },
  /**
   * Lớp đang dùng giáo trình: mọi trường, lớp đang mở có nhánh trỏ tới giáo trình, kèm số buổi đã dạy của lớp.
   * Chỉ tên lớp và số đếm (K4: không dữ liệu học sinh).
   */
  async curriculumClasses(c) {
    const row = await rowOf(c);
    const schools = await sys(c).all<{ id: string; name: string }>(
      "SELECT id, name FROM schools WHERE status != 'deleted' ORDER BY name",
    );
    const list: { school: string; classId: string; name: string; done: number }[] = [];
    for (const sc of schools) {
      const rows = await schoolDb(c.env, sc.id).all<{
        id: string;
        name: string;
        done: number;
      }>(
        `SELECT k.id, k.name, (SELECT count(*) FROM sessions s WHERE s.class_id = k.id AND s.status = 'done')
         AS done FROM class_curricula x JOIN classes k ON k.id = x.class_id
         WHERE x.curriculum_id = ? AND k.status = 'open' ORDER BY k.name`,
        [row.id],
      );
      for (const r of rows)
        list.push({ school: sc.name, classId: r.id, name: r.name, done: r.done });
    }
    return list;
  },
};
