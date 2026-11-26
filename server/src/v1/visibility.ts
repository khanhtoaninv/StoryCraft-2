// Chế độ hiển thị của mục thư viện (mốc 12 bản 3.2 đợt 2; KIEN-TRUC 12.8 D1; SPEC §11.3 bản 3.2).
// - `private`: chỉ chủ bài (Học vụ / Admin thấy khi chủ bài đã trình duyệt công khai hoặc đã đưa vào lesson).
// - `curriculum`: người dạy lớp được gán một giáo trình chứa mục (giáo viên: lớp chủ nhiệm, lớp có buổi dạy
//   thay còn hạn; Vận hành: mọi lớp đang mở của trường mình), cộng Học vụ / Admin.
// - `public`: mọi người lớn đã đăng nhập.
// Chỉ bản đã duyệt (`status = approved`) mới hiện cho người khác chủ bài.
import { allLessons, normalizeData } from '../../../src/core/curriculumData';
import { schoolDb } from '../schoolDb';
import type { Ctx } from './api';

export type Visibility = 'private' | 'curriculum' | 'public';
export const VISIBILITIES: Visibility[] = ['private', 'curriculum', 'public'];

/** Số lesson trỏ tới mỗi dòng bài (`origin_id`) trong dữ liệu một giáo trình (đọc được cả dạng cũ). */
export function refCounts(data: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const k of allLessons(normalizeData(data)))
    for (const r of k.items) out.set(r, (out.get(r) ?? 0) + 1);
  return out;
}

/** Mọi mã dòng bài mà dữ liệu giáo trình trỏ tới. */
export const refsOfCurriculum = (data: string): string[] => [...refCounts(data).keys()];

const memo = new WeakMap<Ctx, Promise<Set<string>>>();

/** Cách một mục đến được buổi: giáo viên tự thêm, hay qua lesson của giáo trình. */
export type Via = 'own' | 'lesson';
const taught = new WeakMap<Ctx, Promise<Map<string, Via>>>();

/**
 * Mục đã gắn vào buổi mà người gọi dạy (lớp chủ nhiệm, buổi dạy thay còn hạn): vẫn đọc được dù chủ mục đã
 * khóa lại (kế hoạch Thư viện, mục 3).
 */
export function taughtRefs(c: Ctx): Promise<Map<string, Via>> {
  let p = taught.get(c);
  if (!p) {
    p = loadTaught(c);
    taught.set(c, p);
  }
  return p;
}

async function loadTaught(c: Ctx): Promise<Map<string, Via>> {
  const uid = c.user!.id;
  const schools = (
    await c.env.SYS.prepare(
      `SELECT m.school_id FROM memberships m JOIN schools s ON s.id = m.school_id
       WHERE m.user_id = ? AND m.role = 'teacher' AND m.status = 'active' AND s.status != 'deleted'`,
    )
      .bind(uid)
      .all<{ school_id: string }>()
  ).results;
  const out = new Map<string, Via>();
  for (const { school_id } of schools) {
    const rows = await schoolDb(c.env.SCHOOL_DB, school_id).all<{ ref: string; grp: string }>(
      `SELECT DISTINCT i.ref, i.grp FROM session_items i JOIN sessions s ON s.id = i.session_id
       JOIN classes k ON k.id = s.class_id WHERE i.kind IN ('lesson', 'item') AND (k.homeroom_id = ?
       OR (s.substitute_id = ? AND s.status != 'cancelled' AND s.edit_until > ?))`,
      [uid, uid, Date.now()],
    );
    for (const r of rows)
      if (out.get(r.ref) !== 'lesson') out.set(r.ref, r.grp === 'curriculum' ? 'lesson' : 'own');
    // Tài nguyên đến từ lesson của buổi (tính lúc đọc).
    const links = await schoolDb(c.env.SCHOOL_DB, school_id).all<{
      curriculum_id: string;
      lesson_id: string;
    }>(
      `SELECT DISTINCT l.curriculum_id, l.lesson_id FROM session_lesson_links l
       JOIN sessions s ON s.id = l.session_id JOIN classes k ON k.id = s.class_id
       WHERE l.gone = 0 AND (k.homeroom_id = ? OR (s.substitute_id = ? AND s.status != 'cancelled'
       AND s.edit_until > ?))`,
      [uid, uid, Date.now()],
    );
    for (const id of await lessonRows(c, links)) out.set(id, 'lesson');
  }
  return out;
}

/** Mã mục (bản đã duyệt mới nhất) của các lesson `links`. */
async function lessonRows(c: Ctx, links: { curriculum_id: string; lesson_id: string }[]) {
  const ids = [...new Set(links.map((l) => l.curriculum_id))];
  if (!ids.length) return [];
  const rows = (
    await c.env.SYS.prepare(
      `SELECT id, data FROM curricula WHERE id IN (${ids.map(() => '?').join(',')})`,
    )
      .bind(...ids)
      .all<{ id: string; data: string }>()
  ).results;
  const want = new Set(links.map((l) => `${l.curriculum_id}~${l.lesson_id}`));
  const origins = rows.flatMap((r) =>
    allLessons(normalizeData(r.data))
      .filter((k) => want.has(`${r.id}~${k.id}`))
      .flatMap((k) => k.items),
  );
  const out: string[] = [];
  const list = [...new Set(origins)];
  for (let i = 0; i < list.length; i += 90) {
    const part = list.slice(i, i + 90);
    const found = await c.env.SYS.prepare(
      `SELECT id FROM library_items WHERE status = 'approved' AND deleted_at IS NULL
       AND origin_id IN (${part.map(() => '?').join(',')})`,
    )
      .bind(...part)
      .all<{ id: string }>();
    out.push(...found.results.map((x) => x.id));
  }
  return out;
}

/** Các dòng bài người gọi thấy qua giáo trình của lớp mình (tính một lần mỗi yêu cầu). */
export function reachOrigins(c: Ctx): Promise<Set<string>> {
  let p = memo.get(c);
  if (!p) {
    p = load(c);
    memo.set(c, p);
  }
  return p;
}

async function load(c: Ctx): Promise<Set<string>> {
  const uid = c.user!.id;
  const ms = (
    await c.env.SYS.prepare(
      `SELECT m.school_id, m.role FROM memberships m JOIN schools s ON s.id = m.school_id
       WHERE m.user_id = ? AND m.status = 'active' AND s.status != 'deleted'`,
    )
      .bind(uid)
      .all<{ school_id: string; role: string }>()
  ).results;
  const cur = new Set<string>();
  const bySchool = new Map<string, Set<string>>();
  for (const m of ms)
    bySchool.set(m.school_id, (bySchool.get(m.school_id) ?? new Set()).add(m.role));
  for (const [sid, roles] of bySchool) {
    const store = schoolDb(c.env.SCHOOL_DB, sid);
    const rows = roles.has('ops')
      ? await store.all<{ curriculum_id: string }>(
          `SELECT DISTINCT x.curriculum_id FROM class_curricula x JOIN classes k ON k.id = x.class_id
           WHERE k.status = 'open'`,
        )
      : await store.all<{ curriculum_id: string }>(
          `SELECT DISTINCT x.curriculum_id FROM class_curricula x JOIN classes k ON k.id = x.class_id
           WHERE k.status = 'open' AND (k.homeroom_id = ? OR k.id IN (SELECT class_id FROM sessions
             WHERE substitute_id = ? AND status != 'cancelled' AND (edit_until IS NULL OR edit_until > ?)))`,
          [uid, uid, Date.now()],
        );
    for (const r of rows) cur.add(r.curriculum_id);
  }
  const out = new Set<string>();
  if (!cur.size) return out;
  const ids = [...cur];
  const rows = (
    await c.env.SYS.prepare(
      `SELECT data FROM curricula WHERE id IN (${ids.map(() => '?').join(',')})`,
    )
      .bind(...ids)
      .all<{ data: string }>()
  ).results;
  for (const r of rows) for (const ref of refsOfCurriculum(r.data)) out.add(ref);
  return out;
}
