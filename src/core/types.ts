import type { TextRoleKey } from './typeScale';
// Kiểu dữ liệu course theo docs/schema/course.schema.json (formatVersion 14).
export type Ratio = '16:9' | '9:16' | '4:3' | '3:4';
export type ColorRef = string; // "#RRGGBB" hoặc "token:color.primary"

export interface ThemeTokens {
  color: Record<string, string>;
  font: Record<string, string>;
  weight?: Record<string, number>;
  text?: Record<string, { pct: number; line: number }>;
  space: Record<string, number>;
  radius: Record<string, number>;
  border?: { thin: number; thick: number; color: string };
  /** Phụ đề CC của Video (SPEC §7.2); vắng mặt thì trắng, viền đen, nền vàng. */
  caption?: { text?: string; edge?: string; mark?: string };
  /** Bài đọc Reading (SPEC §11.7); vắng mặt thì vàng, xanh lá, xanh biển. */
  reading?: { now?: string; evidence?: string; word?: string };
  shadow?: Record<string, string>;
  [group: string]: unknown;
}
export interface Theme {
  id: string;
  name: string;
  version: number;
  desc?: string;
  tokens: ThemeTokens;
}

/** Một dòng script của tệp âm (SPEC §12.4): thời gian tính bằng giây, `html` là chữ có định dạng như Text. */
export interface ScriptLine {
  t0: number;
  t1: number;
  html: string;
}
export interface ScriptWord {
  w: string;
  t0: number;
  t1: number;
}
export interface AudioScript {
  lines: ScriptLine[];
  words?: ScriptWord[];
}

/** Nội dung của Icon Note (`config.note`, SPEC §3): `body` là nội dung kiểu blog (src/lecture/doc.ts). */
export interface NoteData {
  title?: string;
  body?: string;
  /** Mở ở khung 3:4 (mặc định) hay toàn màn hình. */
  view?: 'popup' | 'full';
}

export interface Asset {
  name: string;
  type: 'image' | 'audio' | 'video';
  src: string;
  /** Script của tệp âm (chỉ với `type = "audio"`), SPEC §12.4. */
  script?: AudioScript;
  /** SHA-256 (hex) của nội dung (bản 10): trùng băm thì dùng chung một tài nguyên (SPEC §11.6, KIEN-TRUC 4.3). */
  hash?: string;
  /** 0.10.12: lúc tải lên (ms); tệp cũ không có thì xếp cuối khi sắp theo ngày. */
  added?: number;
  /** 0.10.12: lúc đưa vào thùng rác tài nguyên (ms); quá 30 ngày thì xóa hẳn. */
  trashed?: number;
}

export type ObjType =
  | 'block'
  | 'text'
  | 'image'
  | 'line'
  | 'backdrop'
  | 'audio'
  | 'video'
  | 'icon'
  | 'button'
  | 'hotspot'
  | 'contentCard'
  | 'quizCard'
  | 'pickOne'
  | 'pickMany'
  | 'dragDrop'
  | 'textEntry'
  | 'hotspotQuiz'
  /** FreeQuiz: gắn tương tác lên đối tượng thường của layer (`config`: src/lecture/card/freeQuizLogic.ts). */
  | 'freequiz'
  /** Bản 11 (SPEC §11.7): thanh phát của một tệp âm (`config.src`) kèm nút tốc độ. */
  | 'audioBar'
  | 'stageVideo'
  | 'imageStage'
  | 'mapTour'
  /** Bản 11: khối script đặt cố định trên slide, tô theo tệp âm `config.src`. */
  | 'script';

export type SizeMode = 'fixed' | 'fill' | 'hug';
export interface Sizing {
  w?: SizeMode;
  h?: SizeMode;
  /** Rộng nhỏ / lớn nhất. */
  min?: number | null;
  max?: number | null;
  /** Cao nhỏ / lớn nhất. */
  minH?: number | null;
  maxH?: number | null;
  /** Cỡ cố định theo % của Block cha (thay cho w / h). */
  wPct?: number | null;
  hPct?: number | null;
  /** Trọng số khi lấp đầy (mặc định 1). */
  grow?: number | null;
}
export interface BlockLayout {
  mode: 'flex' | 'grid';
  dir?: 'row' | 'column';
  wrap?: boolean;
  cols?: number;
  rows?: number | null;
  /** Trọng số các cột / hàng của lưới (0.10.1, tay nắm chia vùng); vắng mặt = chia đều. */
  colW?: number[];
  rowH?: number[];
  gap?: string | number;
  padding?: string | number | number[];
  justify?: 'start' | 'center' | 'end' | 'between' | 'around';
  align?: 'start' | 'center' | 'end' | 'stretch';
}

/** Phần chỉnh riêng của đối tượng; khóa vắng mặt = theo theme (SPEC §7.3). */
export interface ObjStyle {
  fill?: ColorRef | 'none';
  color?: ColorRef;
  size?: 'S' | 'M' | 'L' | 'XL' | number;
  /** Vai trò chữ theo thang mới (SPEC §7.5, bản 2.6): `lg | h1 | h2 | h3 | em | body | cmd | label | aux | free`. */
  role?: TextRoleKey;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  valign?: 'top' | 'middle' | 'bottom';
  fit?: 'fixed' | 'height' | 'width';
  borderW?: number;
  borderColor?: ColorRef;
  radius?: number;
  shadow?: string;
  /** Màu bóng (đợt dùng thử 0-05); vắng mặt = màu bóng của theme. */
  shadowColor?: ColorRef;
  /** Ảnh nền của Block (đợt dùng thử B1-05): "asset:<id>". */
  fillImage?: string;
  opacity?: number;
  strokeW?: number;
  cap?: 'round' | 'butt';
  alignSelf?: 'start' | 'center' | 'end' | 'stretch';
  /** Viền chữ (px) và màu viền chữ. */
  textStroke?: number;
  textStrokeColor?: ColorRef;
  /** Bóng chữ: tên bóng trong theme hoặc 'none'. */
  textShadow?: string;
  [k: string]: unknown;
}

/**
 * Một hình của đối tượng Hình (bản 7): có ảnh thì ảnh phủ khối, không có thì khối tô màu nền
 * (màu nền, viền, bo, bóng của khối n ở `Obj.looks[n]`, đè lên `Obj.style`).
 */
export interface ImageItem {
  src?: string;
  /** Vùng cắt ảnh: x, y = điểm neo (0–100 %), zoom = 1–2,5 (SPEC §2.1, §3). */
  crop?: { x: number; y: number; zoom: number };
  /** Chữ trên hình. */
  text?: string;
  [k: string]: unknown;
}
export const MAX_ITEMS = 12;
/** Một âm: tệp trong thư viện ("asset:<id>" hoặc link), giọng máy đọc, hoặc ô trống. */
export type AudioSrc = string | { tts: string } | null;
export type ImageRatio = 'free' | '1:1' | '4:3' | '3:4' | '16:9';

/** Ô thay của mẫu (bản 10): chỗ người dùng điền nội dung khi chèn mẫu. */
export interface TemplateSlot {
  id: string;
  label: string;
  kind: 'text' | 'image' | 'audio' | 'answers';
  /** Trường của một đối tượng trong mẫu, hoặc vai trò của Task chung. */
  target: { obj: string; field: string } | { role: string };
  hint?: string;
}
/** Thẻ chia nhóm của mẫu (bản 10). */
export interface TemplateTag {
  group: 'skill' | 'form' | 'level' | 'stage' | 'free';
  value: string;
}

/**
 * Mẫu người dùng lưu lại ("Mẫu của tôi", SPEC §11.4). Bản 10 thêm `kind` `object` / `slide` / `lesson` và các
 * khóa tùy chọn của thư viện mẫu (`docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 9.1).
 */
export interface Template {
  id: string;
  name: string;
  kind: 'block' | 'contentCard' | 'quizCard' | 'object' | 'task' | 'slide' | 'lesson';
  objects?: Obj[];
  slide?: { layers: Layer[]; triggers: Trigger[]; vars?: Slide['vars'] };
  /** Bản 10, mốc 10 đợt 11: trigger của các Task đi theo mẫu bài học. */
  lesson?: { layers: Layer[]; triggers?: Trigger[] };
  slots?: TemplateSlot[];
  tags?: TemplateTag[];
  /** Id dạng Task phổ thông. */
  preset?: string;
  /** Dấu vân tay để gợi ý mẫu từ nội dung. */
  signature?: Record<string, unknown>;
  /** Phiên bản của mẫu có sẵn. */
  version?: number;
  /** Tài nguyên mẫu trỏ tới, chỉ khi mẫu nằm ngoài course (Mẫu của tôi trên máy). */
  assets?: Record<string, Asset>;
  [k: string]: unknown;
}

export interface Obj {
  id: string;
  type: ObjType;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rot?: number;
  hidden?: boolean;
  locked?: boolean;
  group?: string | null;
  /** Tên nhóm, lưu ở mọi thành viên. */
  groupName?: string;
  style?: ObjStyle;
  states?: Record<string, unknown>;
  fx?: Record<string, unknown>;
  /**
   * Âm của đối tượng (SPEC §3, §10.2). Âm n đi với hình / nội dung n (bản 5: không còn
   * "âm 1 dùng chung"; ô trống hoặc thiếu thì hình / nội dung đó không có âm).
   * Đối tượng không có nhiều nội dung (Icon, Hotspot, card…) chỉ dùng âm 1.
   */
  audios?: AudioSrc[];
  parent?: string | null;
  order?: number;
  free?: boolean;
  sizing?: Sizing;
  layout?: BlockLayout;
  clip?: boolean;
  text?: string | string[];
  img?: {
    items?: ImageItem[];
    ratio?: string;
    /** Dạng chung của mọi hình (bản 7); vắng mặt = chữ nhật. */
    shape?: 'rect' | 'circle';
    [k: string]: unknown;
  };
  /**
   * Kiểu riêng của từng khối (bản 7): khối n của Hình / Text = `style` đè bởi `looks[n]`. Ô trống hoặc
   * thiếu = theo kiểu chung (Khối 1).
   */
  looks?: (ObjStyle | null)[];
  card?: Record<string, unknown>;
  quiz?: Record<string, unknown>;
  config?: Record<string, unknown>;
  /**
   * Ô thay của mẫu đã chèn (bản 10, mốc 10 đợt 2): chỉ ở đối tượng gốc của bản chèn, trỏ tới đối tượng của
   * bản chèn. Panel hiện mục "Nội dung mẫu" để sửa lại.
   */
  slots?: TemplateSlot[];
}

export type LayerKind = 'normal' | 'audio' | 'video' | 'gallery' | 'link' | 'lesson' | 'task';
export type LayerProp = 'hideOthers' | 'blockBelow' | 'closeButton' | 'pauseBase';
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Khung chung của Layer Bài học (SPEC §6.3); trường vắng mặt = theo theme (token `lesson.*`). */
export interface LessonShell {
  /** Màu menu, nút ✕, lệnh Task; null = theo theme. */
  menuColor?: ColorRef | null;
  /** Nút số Task. */
  numbers?: 'round' | 'square';
  /** Họa tiết nền. */
  decor?: 'none' | 'dots' | 'waves';
  /** Focus: bật sẵn khi mở; độ phủ 0,5–0,95. */
  focus?: { default?: boolean; dim?: number };
  /** Nền và viền của khung nội dung: nền mặc định bật; viền mặc định chỉ có khi Task chỉnh riêng. */
  frame?: { bg?: boolean; border?: boolean };
  /** Lề trong khung bài học, 4 cạnh (bản 7, đồng bộ 10); vắng mặt = 20. */
  pad?: number;
  /** Khoảng hở giữa các khối trong Block gốc của Task (bản 7); vắng mặt = 20. */
  gap?: number;
}
/** Dữ liệu riêng của Layer Bài học (`kind = "lesson"`, SPEC §6.3). */
export interface LessonData {
  /** Tên bài, hiện ở đầu khung. */
  title: string;
  /** Nhãn bài. */
  label?: string;
  /** Lesson plan: nội dung có định dạng như Note (src/lecture/doc.ts). */
  plan?: string;
  shell?: LessonShell;
  /** Đợt 20: bài học có header chung (course mới, ghi khi tạo bài học trong course có thang chữ). */
  header?: boolean;
}
/** Dữ liệu riêng của layer Task (`kind = "task"`, SPEC §6.3). */
export interface TaskData {
  /** Bật nút Hiện đáp án ở menu Task. */
  showAnswer?: boolean;
  /** Chỉnh riêng nền / viền khung khi Task này hiện; null = theo theme. */
  look?: { bg?: ColorRef | null; border?: ColorRef | null };
  /** Ẩn khỏi menu khi dạy. */
  hidden?: boolean;
  /** Bản 10 (mốc 10, dùng ở các đợt sau): Task chung, nổi / ghim cạnh / thay chỗ; `role` để Task khác trỏ tới. */
  shared?: { mode: 'float' | 'pin' | 'replace'; role?: string };
  /** Ký hiệu ở menu Task: số hoặc icon. */
  mark?: { kind: 'num'; n?: number } | { kind: 'icon'; icon: string };
  /** Đồng hồ của Task. */
  timer?: { sec: number; auto?: boolean; onEnd?: 'stop' | 'next' | 'none' };
  /** Khối có id cố định của Task dạng phổ thông. */
  blocks?: { id: string; role: string; obj: string }[];
  /** Bố cục đang dùng và giá trị đã đặt của từng bố cục (khôi phục khi quay lại). */
  layout?: { active: string; byLayout: Record<string, Record<string, unknown>> };
  /** Bằng chứng / gợi ý của câu hỏi `q` trỏ vào Task chung. */
  links?: { q: string; target: string[] }[];
  /** Chừa chỗ Task Card (chưa có engine). */
  card?: { kind: string; data: unknown };
  /** Mốc 10 đợt 13 (SPEC §12.3): CSS riêng của Task, chỉ tác dụng trong khung Task khi Task hiện. */
  css?: string;
}

export interface Layer {
  id: string;
  name: string;
  base: boolean;
  kind: LayerKind;
  owner?: string | null;
  /** Chỉ layer Task: id Layer Bài học cha (SPEC §6.3). */
  parent?: string | null;
  props?: Partial<Record<LayerProp, boolean>>;
  bg?: { color?: ColorRef; opacity?: number; image?: string | null };
  box?: Box | null;
  media?: Record<string, unknown> | null;
  objects: Obj[];
  /** Chỉ khi `kind = "lesson"`. */
  lesson?: LessonData;
  /** Chỉ khi `kind = "task"`. */
  task?: TaskData;
  /** Mật độ chữ chọn tay (SPEC §7.5, mốc 10 đợt 17); không có = tự động (suy ra lúc vẽ, không lưu). */
  density?: 'airy' | 'normal' | 'compact' | 'tight';
  /** Đợt 25: khi dạy, Block gốc cuộn dọc thay vì cắt phần tràn (mặc định tắt; người soạn bật). */
  scroll?: boolean;
}

export interface Trigger {
  id: string;
  event: string;
  source?: string | null;
  action: string;
  target?: string | null;
  value?: unknown;
  conds?: { var: string; op: string; value: unknown }[];
}

export interface Slide {
  id: string;
  name: string;
  settings?: {
    onRevisit?: 'reset' | 'keep';
    transition?: 'none' | 'fade' | 'slide' | 'up' | 'zoom';
    tools?: Record<string, boolean>;
  };
  vars?: { name: string; type: 'number' | 'text' | 'bool'; value: number | string | boolean }[];
  layers: Layer[];
  triggers: Trigger[];
  trash?: Obj[];
}

export interface Scene {
  id: string;
  name: string;
  slides: Slide[];
}

export interface Course {
  formatVersion: 14;
  id: string;
  title: string;
  frame: { ratio: Ratio; w: number; h: number };
  theme: Theme;
  library: Record<string, Asset>;
  scenes: Scene[];
  templates?: Template[];
  status?: 'draft' | 'done';
  rev?: number;
  doneAt?: number | null;
  from?: string | null;
}

export const FORMAT_VERSION = 14;
