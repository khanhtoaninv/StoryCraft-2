// Chữ dùng chung của trang Chi tiết và màn xem tài nguyên.
import type { Visibility } from '../core/serverLib';

export const day = (t: number) => new Date(t).toLocaleDateString('vi-VN');
export const size = (n: number) =>
  n >= 1_048_576 ? `${(n / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;

export const VISIBILITY_HINT: Record<Visibility, string> = {
  private: 'chỉ chủ bài, cho lớp mình dạy',
  curriculum: 'lớp được gán giáo trình chứa bài',
  public: 'mọi giáo viên',
};

/** Một lesson trỏ tới tài nguyên. */
export interface LessonPlace {
  key: string;
  text: string;
  href: string;
  /** Tài nguyên trên cùng của lesson hay mục sau. */
  top: boolean;
}
