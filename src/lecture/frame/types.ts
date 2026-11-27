// Khung tương tác của tài nguyên (SPEC §11.7): mỗi loại tệp khai báo qua sổ đăng ký (thành phần, bố cục, lệnh
// menu). Trình dạy chỉ biết giao diện này; thêm loại mới không sửa trình dạy.
import type { Course, Layer } from '../../core/types';

/** Một lệnh ở menu khung (góc phải trên), dựng như Menu Task. */
export interface FrameCommand {
  id: string;
  label: string;
  /** Các lệnh cùng nhóm đứng liền nhau. */
  group: string;
  title?: string;
  /** Lệnh dạng bật / tắt: đang bật không. */
  active?: boolean;
  /** Chưa dùng được (chưa có nội dung): mờ. */
  disabled?: boolean;
}

export interface FrameKind<S> {
  /** Trạng thái mặc định; mở lại khung thì về đây (không lưu). */
  initial: S;
  /** Layer nền để vẽ: vị trí, ẩn / hiện theo trạng thái. */
  layer: (course: Course, layer: Layer, s: S, narrow: boolean) => Layer;
  pages: (layer: Layer, s: S, narrow: boolean) => { page: number; count: number };
  goPage: (s: S, page: number) => S;
  commands: (layer: Layer, s: S, narrow: boolean) => FrameCommand[];
  run: (layer: Layer, s: S, id: string, narrow: boolean) => { state: S; resetQuiz?: string };
  /** Cỡ chữ của khối script, quiz (1 = 100 %). */
  zoom: (s: S) => number;
  /** Quiz đang phải hiện đáp án. */
  reveal: (s: S) => string[];
}
