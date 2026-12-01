// Khung tương tác của tài nguyên (SPEC §11.7): mỗi loại tệp khai báo qua sổ đăng ký (thành phần, bố cục, lệnh
// menu). Trình dạy chỉ biết giao diện này; thêm loại mới không sửa trình dạy.
import type { SetKind } from '../../core/imageSet';
import type { Course, Layer, Obj } from '../../core/types';
import type { QuizRun } from '../card/quiz';
import type { PinContent } from './imageFrame';

/** Trạng thái làm bài của các quiz trên slide (id đối tượng → lượt làm). */
export type QuizRuns = Record<string, QuizRun>;

/** Việc khung nhờ trình dạy làm với video sau một lệnh. */
export interface FrameMedia {
  seek?: number;
  play?: boolean;
}

/** Đồng hồ của video lúc đang xem (trình dạy đọc theo từng khung hình). */
export interface FrameClock {
  /** Vị trí ở lần đọc trước và hiện tại (giây). */
  prev: number;
  t: number;
  playing: boolean;
  seeking: boolean;
  ended: boolean;
}

/** Khung nổi của khung tương tác: nền tối phủ cả khung, một Quiz Card ở giữa. */
export interface FramePopup {
  /** Đổi khi mở câu khác. */
  key: string;
  title: string;
  card: Obj;
  /** Câu mở trước. */
  at: number;
  /** Đầu khung nằm trong khung, khung cao theo câu hỏi (khung Ảnh); `title` rỗng thì chỉ có ✕. */
  titled?: boolean;
  /** Tên đọc của khung khi không có tiêu đề. */
  label?: string;
}

/** Khung nổi theo dữ liệu của một icon trên ảnh (khung Ảnh). */
export interface FramePinPopup {
  id: string;
  kind: SetKind;
  name: string;
  content: PinContent;
  mapUrl: string | null;
  mediaFull: boolean;
  mapFull: boolean;
}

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
  /** Nút có hình kèm chữ (Map tour: "Tự tham quan"). */
  text?: boolean;
  /** Chữ đếm đứng giữa các nút, không bấm được (Map tour: "2 / 5"). */
  counter?: boolean;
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

/** Một vùng theo đơn vị logic của khung. */
export interface FrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FrameKind<S> {
  /** Trạng thái mặc định; mở lại khung thì về đây (không lưu). */
  initial: S;
  /** Layer nền để vẽ: vị trí, ẩn / hiện theo trạng thái. */
  layer: (course: Course, layer: Layer, s: S, narrow: boolean, runs?: QuizRuns) => Layer;
  pages: (layer: Layer, s: S, narrow: boolean) => { page: number; count: number };
  goPage: (s: S, page: number) => S;
  commands: (layer: Layer, s: S, narrow: boolean) => FrameCommand[];
  run: (
    layer: Layer,
    s: S,
    id: string,
    narrow: boolean,
    runs?: QuizRuns,
  ) => { state: S; resetQuiz?: string | string[]; media?: FrameMedia };
  /** Thân khung không có gì để hiện: vẽ biểu tượng của loại. */
  empty: (layer: Layer, s: S, narrow: boolean) => boolean;
  /** Chữ che của script: đang mở tất cả, các ô đã mở. */
  mask: (s: S) => { all: boolean; opened: readonly string[] };
  openMask: (s: S, key: string) => S;
  /** Cỡ chữ của khối script, quiz (1 = 100 %). */
  zoom: (s: S) => number;
  /** Ảnh bấm được trong layer đang vẽ (`layer` trả về); không có thì null. */
  picture: (layer: Layer) => FramePicture | null;
  /** Khung nền chứa nội dung (cùng kiểu khung quiz), vẽ dưới các đối tượng của layer nền. */
  panels?: (layer: Layer, s: S, narrow: boolean) => FrameRect[];
  /** Quiz đang phải hiện đáp án. */
  reveal: (s: S, layer?: Layer) => string[];

  // ----- Phần chỉ khung có video dùng (SPEC §11.7) -----
  /** Tham chiếu tệp video của khung: trình dạy theo dõi đồng hồ của video này. */
  media?: string;
  /** Đồng hồ video đổi: trả trạng thái mới; `stopAt` thì dừng video ở giây đó. Không đổi gì thì trả null. */
  tick?: (
    layer: Layer,
    s: S,
    clock: FrameClock,
    runs: QuizRuns,
  ) => { state: S; stopAt?: number } | null;
  /** Ở trạng thái này video phải tạm dừng (đang ở trang khác). */
  mustPause?: (layer: Layer, s: S, narrow: boolean) => boolean;
  popup?: (layer: Layer, s: S) => FramePopup | null;
  pinPopup?: (layer: Layer, s: S) => FramePinPopup | null;
  /** Phím Esc: trạng thái sau khi lùi một tầng; null = khung không dùng phím này. */
  escape?: (s: S) => S | null;
  /** Đang phóng to: ẩn header và cụm chuyển trang. */
  bare?: (s: S) => boolean;
  /** Dòng phụ dưới tên bài ở header. */
  subtitle?: (layer: Layer, s: S, runs: QuizRuns) => string;
  /** Không vẽ cụm chuyển trang ở hàng chân (khung chuyển trang bằng lệnh ở header). */
  noPager?: boolean;
}
