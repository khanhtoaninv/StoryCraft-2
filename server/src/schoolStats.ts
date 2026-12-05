// Sổ số đếm từng trường ở `sys` (bảng `school_stats`): danh sách trường và Thùng rác của Admin đọc số ở đây, không
// hỏi từng kho trường (mỗi trường là một Durable Object; hỏi 166 kho nguội mất cả chục giây). Cùng khuôn với
// `schoolRefs.ts`: đây là bộ đệm, nguồn thật là kho trường; ghi vào các bảng dưới thì bỏ dòng của trường
// (`schoolDb` làm); lần hỏi sau đọc lại trường đó.
import type { SchoolStore } from './schoolDb';

/** Câu ghi đụng bảng mà số đếm dựa vào. */
const STAT_WRITE =
  /\b(?:INTO|UPDATE(?:\s+OR\s+\w+)?|DELETE\s+FROM)\s+"?(?:classes|students|sessions|trash)\b/i;
export const writesStats = (sql: string) => STAT_WRITE.test(sql);

/** Dòng quá chừng này thì đọc lại (phòng khi dữ liệu trường đổi ngoài `schoolDb`, ví dụ chạy lùi bản cũ). */
const MAX_AGE = 24 * 3600_000;

export interface SchoolStats {
  classes: number;
  students: number;
  week: number;
  trash: number;
}

/** Bỏ số đã nhớ của một trường; `gen` tăng để lượt đọc đang dở không ghi đè bằng số cũ. */
export async function dropStats(sys: D1Database, school: string): Promise<void> {
  await sys
    .prepare(
      `INSERT INTO school_stats (school_id, gen, at) VALUES (?, 1, 0)
       ON CONFLICT(school_id) DO UPDATE SET gen = gen + 1, at = 0`,
    )
    .bind(school)
    .run();
}

const STATS_SQL = `SELECT
  (SELECT count(*) FROM classes WHERE status = 'open') AS classes,
  (SELECT count(*) FROM students WHERE status = 'active') AS students,
  (SELECT count(*) FROM sessions WHERE status != 'cancelled' AND scheduled_at >= ? AND scheduled_at < ?) AS week,
  (SELECT count(*) FROM trash) AS trash`;

/**
 * Số đếm của các trường. Trường chưa có số (hoặc đã bị bỏ, hoặc sang tuần khác) thì hỏi kho trường, một lượt gọi mỗi
 * trường, theo lô 8, rồi nhớ lại. `week` tính trong khoảng [weekFrom, weekTo).
 */
export async function schoolStats(
  sys: D1Database,
  store: (school: string) => SchoolStore,
  schools: { id: string }[],
  weekFrom: number,
  weekTo: number,
): Promise<Map<string, SchoolStats>> {
  const rows = (
    await sys
      .prepare(
        'SELECT school_id, gen, classes, students, week, week_at, trash, at FROM school_stats',
      )
      .all<{
        school_id: string;
        gen: number;
        classes: number | null;
        students: number | null;
        week: number | null;
        week_at: number | null;
        trash: number | null;
        at: number;
      }>()
  ).results;
  const known = new Map(rows.map((r) => [r.school_id, r]));
  const out = new Map<string, SchoolStats>();
  const now = Date.now();
  const stale: { id: string }[] = [];
  for (const s of schools) {
    const r = known.get(s.id);
    if (r && r.at > 0 && now - r.at < MAX_AGE && r.week_at === weekFrom && r.classes !== null)
      out.set(s.id, {
        classes: r.classes ?? 0,
        students: r.students ?? 0,
        week: r.week ?? 0,
        trash: r.trash ?? 0,
      });
    else stale.push(s);
  }
  const fresh: D1PreparedStatement[] = [];
  for (let i = 0; i < stale.length; i += 8)
    await Promise.all(
      stale.slice(i, i + 8).map(async (s) => {
        const v =
          (await store(s.id).first<SchoolStats>(STATS_SQL, [weekFrom, weekTo])) ??
          ({ classes: 0, students: 0, week: 0, trash: 0 } as SchoolStats);
        out.set(s.id, v);
        fresh.push(
          sys
            .prepare(
              `INSERT INTO school_stats (school_id, gen, classes, students, week, week_at, trash, at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(school_id) DO UPDATE SET classes = excluded.classes, students = excluded.students,
                 week = excluded.week, week_at = excluded.week_at, trash = excluded.trash, at = excluded.at
               WHERE school_stats.gen = excluded.gen`,
            )
            .bind(s.id, known.get(s.id)?.gen ?? 0, v.classes, v.students, v.week, weekFrom, v.trash, now),
        );
      }),
    );
  if (fresh.length) await sys.batch(fresh);
  return out;
}
