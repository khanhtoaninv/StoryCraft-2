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
  /** Tên hình trong bộ icon của bài giảng; nút cỡ chữ chỉ có chữ. */
  icon?: string;
}

/** Ảnh đang thấy trong khung, bấm để phóng to; vị trí theo đơn vị logic của khung. */
export interface FramePicture {
  id: string;
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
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
  /** Thân khung không có gì để hiện: vẽ biểu tượng của loại. */
  empty: (layer: Layer, s: S, narrow: boolean) => boolean;
  /** Chữ che của script: đang mở tất cả, các ô đã mở. */
  mask: (s: S) => { all: boolean; opened: readonly string[] };
  openMask: (s: S, key: string) => S;
  /** Cỡ chữ của khối script, quiz (1 = 100 %). */
  zoom: (s: S) => number;
  /** Ảnh bấm được trong layer đang vẽ (`layer` trả về); không có thì null. */
  picture: (layer: Layer) => FramePicture | null;
  /** Quiz đang phải hiện đáp án. */
  reveal: (s: S) => string[];
}
