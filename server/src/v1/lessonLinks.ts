// Buổi đi theo lesson của giáo trình (kế hoạch GT-11…15, mục 4.3). Bảng `session_lesson_links` chỉ ghi buổi đã
// thêm lesson nào và đã bỏ mục nào; tài nguyên **tính lúc đọc** từ lesson (bản duyệt mới nhất) nên Học vụ sửa là
// mọi buổi đổi theo, kể cả buổi đã dạy.
import { allLessons, normalizeData, type CLesson } from '../../../src/core/curriculumData';
import { schoolDb, type SchoolStore } from '../schoolDb';
import type { Ctx } from './api';
import { approvedByOrigin, readCurricula } from './curricula';
import { disabledOf, flags } from './libFlags';
import { isManager, namesOf, sys } from './library';

const inList = (n: number) => Array.from({ length: n }, () => '?').join(',');

export interface LinkRow {
  session_id: string;
  curriculum_id: string;
  lesson_id: string;
  pos: number;
  removed: string;
  gone: number;
  code: string;
  name: string;
}

export const removedOf = (r: Pick<LinkRow, 'removed'>): string[] => {
  try {
    const v = JSON.parse(r.removed) as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

/** Mã mục "ảo" của một tài nguyên đến từ lesson (nút "Bỏ" gửi lại mã này). */
export const lessonItemId = (curriculumId: string, lessonId: string, origin: string) =>
  `vl~${curriculumId}~${lessonId}~${origin}`;
export function parseLessonItemId(id: string) {
  const m = /^vl~([\w-]+)~([\w-]+)~([\w-]+)$/.exec(id);
  return m ? { curriculumId: m[1], lessonId: m[2], origin: m[3] } : null;
}

export async function linksOf(store: SchoolStore, sessionIds: string[]) {
  const out: LinkRow[] = [];
  for (let i = 0; i < sessionIds.length; i += 90) {
    const part = sessionIds.slice(i, i + 90);
    out.push(
      ...(await store.all<LinkRow>(
        `SELECT * FROM session_lesson_links WHERE session_id IN (${inList(part.length)}) ORDER BY pos`,
        part,
      )),
    );
  }
  return out;
}

/** Lesson theo cặp (giáo trình, mã nội bộ) của các giáo trình `ids`. */
export async function lessonMap(c: Ctx, ids: string[]) {
  const out = new Map<string, CLesson & { unitName: string; curriculum: string }>();
  for (const r of await readCurricula(c, [...new Set(ids)]))
    for (const k of allLessons(normalizeData(r.data, r.name)))
      out.set(`${r.id}~${k.id}`, { ...k, curriculum: r.name });
  return out;
}

/** Tài nguyên đến từ lesson của từng buổi, và danh sách lesson của buổi. */
export async function lessonItems(c: Ctx, store: SchoolStore, sessionIds: string[]) {
  const links = await linksOf(store, sessionIds);
  const lessons = await lessonMap(
    c,
    links.map((l) => l.curriculum_id),
  );
  const have = await approvedByOrigin(
    c,
    links.flatMap((l) => lessons.get(`${l.curriculum_id}~${l.lesson_id}`)?.items ?? []),
  );
  const all = isManager(c) ? null : await flags(c);
  const names = await namesOf(
    c,
    [...have.values()].map((x) => x.owner_id),
  );
  const items = new Map<string, LessonSessionItem[]>();
  const heads = new Map<string, LessonHead[]>();
  for (const l of links) {
    const k = l.gone ? undefined : lessons.get(`${l.curriculum_id}~${l.lesson_id}`);
    const removed = removedOf(l);
    heads.set(l.session_id, [
      ...(heads.get(l.session_id) ?? []),
      {
        curriculumId: l.curriculum_id,
        lessonId: l.lesson_id,
        code: k?.code ?? l.code,
        name: k?.name ?? l.name,
        unitName: k?.unitName ?? '',
        curriculum: k?.curriculum ?? '',
        gone: !k,
        removed: removed.length,
      },
    ]);
    if (!k) continue;
    k.items.forEach((origin, i) => {
      const it = have.get(origin);
      if (!it || removed.includes(origin)) return;
      items.set(l.session_id, [
        ...(items.get(l.session_id) ?? []),
        {
          id: lessonItemId(l.curriculum_id, l.lesson_id, origin),
          kind: it.kind === 'course' ? 'lesson' : 'item',
          ref: it.id,
          title: it.title,
          // Đứng trước các mục cố định của buổi, theo thứ tự lesson rồi thứ tự trong lesson.
          pos: (l.pos + 1) * 100 + i - 1_000_000,
          group: 'curriculum',
          lessonRef: l.lesson_id,
          curriculumId: l.curriculum_id,
          itemKind: it.kind,
          by: names.get(it.owner_id) ?? null,
          disabled: disabledOf(all?.get(origin), true),
          sub: i > 0,
        },
      ]);
    });
  }
  return { items, heads };
}

export interface LessonSessionItem {
  id: string;
  kind: 'lesson' | 'item';
  ref: string;
  title: string;
  pos: number;
  group: 'curriculum';
  lessonRef: string;
  curriculumId: string;
  itemKind: string;
  /** Tác giả của tài nguyên. */
  by: string | null;
  disabled: string | null;
  /** Không phải tài nguyên trên cùng của lesson (hiện thụt một cấp). */
  sub: boolean;
}
export interface LessonHead {
  curriculumId: string;
  lessonId: string;
  code: string;
  name: string;
  unitName: string;
  curriculum: string;
  /** Lesson đã bị xóa khỏi giáo trình. */
  gone: boolean;
  /** Số mục giáo viên đã bỏ riêng ở buổi này. */
  removed: number;
}

async function schoolsOf(c: Ctx) {
  return sys(c).all<{ id: string }>("SELECT id FROM schools WHERE status != 'deleted'");
}

/**
 * Trước khi xóa lesson: chép tài nguyên đang hiện của lesson thành mục cố định của từng buổi đã thêm, rồi đánh
 * dấu "Lesson không còn". Chạy lại không nhân đôi (mã mục theo buổi và dòng bài).
 */
export async function releaseLessons(c: Ctx, curriculumId: string, lessons: CLesson[]) {
  if (!lessons.length) return;
  const have = await approvedByOrigin(
    c,
    lessons.flatMap((k) => k.items),
  );
  const byId = new Map(lessons.map((k) => [k.id, k]));
  for (const sc of await schoolsOf(c)) {
    const db = schoolDb(c.env.SCHOOL_DB, sc.id);
    const links = (
      await db.all<LinkRow>(
        'SELECT * FROM session_lesson_links WHERE curriculum_id = ? AND gone = 0',
        [curriculumId],
      )
    ).filter((l) => byId.has(l.lesson_id));
    const stmts = [];
    for (const l of links) {
      const k = byId.get(l.lesson_id)!;
      const removed = removedOf(l);
      for (const [i, origin] of k.items.entries()) {
        const it = have.get(origin);
        if (!it || removed.includes(origin)) continue;
        stmts.push({
          sql: `INSERT OR IGNORE INTO session_items (id, session_id, kind, ref, title, pos, by, at, grp, lesson_ref)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'curriculum', ?)`,
          params: [
            `si_${l.session_id}_${origin}`,
            l.session_id,
            it.kind === 'course' ? 'lesson' : 'item',
            it.id,
            it.title,
            (l.pos + 1) * 100 + i - 1_000_000,
            c.user!.id,
            Date.now(),
            l.lesson_id,
          ],
        });
      }
      stmts.push({
        sql: `UPDATE session_lesson_links SET gone = 1, code = ?, name = ?
              WHERE session_id = ? AND curriculum_id = ? AND lesson_id = ?`,
        params: [k.code, k.name, l.session_id, curriculumId, l.lesson_id],
      });
    }
    if (stmts.length) await db.batch(stmts);
  }
}

/** Số buổi đã thêm từng lesson của giáo trình, trên mọi trường. */
export async function linkCounts(c: Ctx, curriculumId: string) {
  const out: Record<string, number> = {};
  for (const sc of await schoolsOf(c))
    for (const r of await schoolDb(c.env.SCHOOL_DB, sc.id).all<{ lesson_id: string; n: number }>(
      `SELECT lesson_id, count(*) AS n FROM session_lesson_links
       WHERE curriculum_id = ? AND gone = 0 GROUP BY lesson_id`,
      [curriculumId],
    ))
      out[r.lesson_id] = (out[r.lesson_id] ?? 0) + r.n;
  return out;
}
