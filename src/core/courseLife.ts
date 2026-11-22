// Vòng đời bài trong Kho bài (SPEC §11.3; mốc 11 đợt 7): Nháp → "Hoàn thành" (khóa, không sửa) → "Mở khóa"
// về nháp, hoặc "Bản mới" (course mới `rev + 1`, `from` = id bản trước). Hàm thuần, dùng chung cho app (bài
// trên máy) và Worker (bài trên máy chủ). Không import app.
import type { Course } from './types';

export const DONE_MSG =
  'Bài đã Hoàn thành nên bị khóa. Bấm "Mở khóa" hoặc "Bản mới" ở danh sách bài để sửa.';

export const isDone = (c: Pick<Course, 'status'>) => c.status === 'done';

export function markDone(course: Course, at = Date.now()): Course {
  return { ...course, status: 'done', doneAt: at };
}

export function unlockDone(course: Course): Course {
  return { ...course, status: 'draft', doneAt: null };
}

/** Bản mới của một bài: id mới, `rev + 1`, `from` = id bản trước, về nháp. */
export function nextRev(course: Course, id: string): Course {
  return {
    ...structuredClone(course),
    id,
    rev: (course.rev ?? 1) + 1,
    from: course.id,
    status: 'draft',
    doneAt: null,
  };
}
