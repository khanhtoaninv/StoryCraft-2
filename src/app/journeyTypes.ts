// Kiểu dữ liệu Hành trình lớp (S1a) dùng chung giữa Trang lớp, thẻ buổi và ngăn buổi.
import type { SessionView } from './ClassSchedule';

export interface SessionItem {
  id: string;
  kind: 'lesson' | 'item' | 'file' | 'link';
  ref: string;
  title: string;
  pos: number;
  /** Bản 3.2 D7: nhóm của mục; lesson chứa mục của set (nhóm Giáo trình). */
  group?: 'curriculum' | 'library' | 'student';
  lessonRef?: string | null;
  /** Loại tài nguyên (video, audio, pdf, link…) để vẽ biểu tượng. */
  itemKind?: string | null;
  /** Tác giả của tài nguyên thư viện. */
  by?: string | null;
  /** Giáo trình của mục đến từ lesson (mục cố định thì không có). */
  curriculumId?: string;
  /** Không phải tài nguyên trên cùng của lesson (hiện thụt một cấp). */
  sub?: boolean;
  /** Vô hiệu: `off` (đã vô hiệu hóa), `rejected` (bị từ chối). Không mở, không chiếu; còn nút "Bỏ". */
  disabled?: 'off' | 'rejected' | null;
}
/** Lesson đã thêm vào buổi (nhóm Giáo trình của tab Bài giảng). */
export interface LessonHead {
  curriculumId: string;
  lessonId: string;
  code: string;
  name: string;
  unitName: string;
  curriculum: string;
  /** Lesson đã bị xóa khỏi giáo trình; buổi giữ tài nguyên. */
  gone: boolean;
  /** Số mục đã bỏ riêng ở buổi này. */
  removed: number;
}
export interface SessionResult {
  came: number;
  marked: number;
  students: number;
  hwDone: number;
  hwTotal: number;
  avg10: number | null;
  works: number;
}
export interface JourneySession extends SessionView {
  items: SessionItem[];
  lessons?: LessonHead[];
  prep: string;
  result: SessionResult | null;
  joinCode?: string | null;
  teacherId?: string | null;
}
export interface Journey {
  now: number;
  students: number;
  sessions: JourneySession[];
}

export const DISABLED_NAME = { off: 'Đã vô hiệu hóa', rejected: 'Bị từ chối' } as const;

export const ITEM_KIND_NAME: Record<SessionItem['kind'], string> = {
  lesson: 'Bài',
  item: 'Tài nguyên',
  file: 'Tệp của lớp',
  link: 'Link',
};
