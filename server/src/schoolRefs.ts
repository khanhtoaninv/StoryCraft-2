// Sổ "trường nào trỏ tới gì" ở `sys` (bảng `school_refs`): để "Đang dùng ở" chỉ hỏi trường có dùng mục, không
// đánh thức mọi kho trường. Đây là bộ đệm, nguồn thật vẫn là kho trường: ghi vào ba bảng dưới thì bỏ dòng của
// trường (`schoolDb` làm); lần hỏi sau đọc lại trường đó. Chỉ chứa mã mục và mã giáo trình.
import type { SchoolStore } from './schoolDb';

/** Câu ghi đụng bảng giữ con trỏ tới mục / giáo trình. */
const REF_WRITE =
  /\b(?:INTO|UPDATE(?:\s+OR\s+\w+)?|DELETE\s+FROM)\s+"?(?:session_items|session_lesson_links|class_curricula)\b/i;
export const writesRefs = (sql: string) => REF_WRITE.test(sql);

/** Dòng quá chừng này thì đọc lại (phòng khi dữ liệu trường đổi ngoài `schoolDb`, ví dụ chạy lùi bản cũ). */
const MAX_AGE = 24 * 3600_000;

const REFS_SQL = `SELECT ref FROM session_items UNION SELECT curriculum_id FROM class_curricula
  UNION SELECT curriculum_id FROM session_lesson_links`;

/** Bỏ điều đã ghi nhớ của một trường; `gen` tăng để lượt đọc đang dở không ghi đè bằng dữ liệu cũ. */
export async function dropRefs(sys: D1Database, school: string): Promise<void> {
  await sys
    .prepare(
      `INSERT INTO school_refs (school_id, gen, refs, at) VALUES (?, 1, NULL, 0)
       ON CONFLICT(school_id) DO UPDATE SET gen = gen + 1, refs = NULL`,
    )
    .bind(school)
    .run();
}

/** Trong `schools`, các trường có trỏ tới ít nhất một mã trong `wanted`. */
export async function schoolsUsing<T extends { id: string }>(
  sys: D1Database,
  store: (school: string) => SchoolStore,
  schools: T[],
  wanted: string[],
): Promise<T[]> {
  const rows = (
    await sys
      .prepare('SELECT school_id, gen, refs, at FROM school_refs')
      .all<{ school_id: string; gen: number; refs: string | null; at: number }>()
  ).results;
  const known = new Map(rows.map((r) => [r.school_id, r]));
  const want = new Set(wanted);
  const now = Date.now();
  const fresh: D1PreparedStatement[] = [];
  const hit = await Promise.all(
    schools.map(async (s) => {
      const row = known.get(s.id);
      let refs: string[];
      if (row?.refs && now - row.at < MAX_AGE) refs = JSON.parse(row.refs) as string[];
      else {
        refs = (await store(s.id).all<{ ref: string }>(REFS_SQL)).map((r) => r.ref);
        fresh.push(
          sys
            .prepare(
              `INSERT INTO school_refs (school_id, gen, refs, at) VALUES (?, ?, ?, ?)
               ON CONFLICT(school_id) DO UPDATE SET refs = excluded.refs, at = excluded.at
               WHERE school_refs.gen = excluded.gen`,
            )
            .bind(s.id, row?.gen ?? 0, JSON.stringify(refs), now),
        );
      }
      return refs.some((r) => want.has(r));
    }),
  );
  if (fresh.length) await sys.batch(fresh);
  return schools.filter((_, i) => hit[i]);
}
