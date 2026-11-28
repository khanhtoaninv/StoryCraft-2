// Kết quả chấm bài đọc (SPEC §11.7, bản 3.12): đọc, ghi ở cột `reading_grade`; trình duyệt không ghi được. `current`
// là kết quả của bản đã lưu; `pending` là kết quả của bản soạn, bản đang sửa chưa lưu (lưu đúng bản đó thì thành
// `current`).
import type { Criteria } from '../../../src/core/readingCompose';
import {
  criteriaMark,
  isOld,
  type Grade,
  type GradeSubject,
  type GradeView,
} from '../../../src/core/readingGrade';
import { readReading } from '../../../src/core/readingKit';
import type { Ctx } from './api';
import { sys, type ItemRow } from './library';

export interface Grades {
  current: Grade | null;
  pending: Grade[];
}
const PENDING_MAX = 4;

export function readGrades(raw: string | null | undefined): Grades {
  try {
    const v = raw ? (JSON.parse(raw) as Partial<Grades>) : null;
    return {
      current: v?.current ?? null,
      pending: Array.isArray(v?.pending) ? v.pending : [],
    };
  } catch {
    return { current: null, pending: [] };
  }
}

export const viewOf = (g: Grade, c: Criteria, data: GradeSubject): GradeView => ({
  ...g,
  oldText: isOld(g, data),
  oldCriteria: g.mark !== criteriaMark(c, g.level, g.genre),
});

const write = (c: Ctx, id: string, v: Grades) =>
  sys(c).run('UPDATE library_items SET reading_grade = ? WHERE id = ?', [JSON.stringify(v), id]);

/** Ghi kết quả vừa chấm: đúng bản đã lưu thì thành kết quả của mục, khác thì chờ tới khi lưu. */
export async function keepGrade(c: Ctx, id: string, g: Grade) {
  // Đọc lại: bài có thể vừa được lưu trong lúc chờ AI.
  const row = (await sys(c).first<ItemRow>('SELECT * FROM library_items WHERE id = ?', [id]))!;
  const all = readGrades(row.reading_grade);
  const saved = readReading(row.interactive);
  const rest = all.pending.filter((x) => x.text !== g.text || x.genre !== g.genre);
  await write(
    c,
    id,
    isOld(g, saved)
      ? { current: all.current, pending: [g, ...rest].slice(0, PENDING_MAX) }
      : { current: g, pending: rest },
  );
}

/** Sau khi lưu bài: kết quả đang chờ khớp bản vừa lưu thành kết quả của mục. */
export async function adoptGrade(c: Ctx, row: ItemRow, saved: GradeSubject) {
  const all = readGrades(row.reading_grade);
  const found = all.pending.find((g) => !isOld(g, saved));
  if (!found || (all.current && !isOld(all.current, saved) && all.current.at >= found.at)) return;
  await write(c, row.id, { current: found, pending: all.pending.filter((g) => g !== found) });
}
