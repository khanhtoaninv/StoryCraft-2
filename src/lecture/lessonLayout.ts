// Bố cục menu của Layer Bài học (SPEC §6.11; số đo đợt D–L 2): hai cột menu neo vào mép slide; menu
// Task và mép trên nút ✕ neo theo khung nội dung. Số đo là đơn vị logic trên khung tham chiếu 1920 × 1080, nhân theo tỉ lệ khung.
import type { Box, Course } from '../core/types';
import { unit } from './theme';

/** Lề ngoài cùng, và khoảng hở giữa cột menu với khung nội dung (khung tham chiếu 1080). */
export const LESSON_EDGE = 30;
/** Cỡ nút tròn của menu và đệm của cột chứa nút: cột rộng `LESSON_BTN + 2 × LESSON_PAD`. */
export const LESSON_BTN = 68;
export const LESSON_PAD = 6;
export const LESSON_COL = LESSON_BTN + LESSON_PAD * 2;
/** Menu Task nằm trong khung nội dung, cách mép phải và mép trên của khung chừng này. */
export const LESSON_MENU_INSET = 20;
/**
 * Lề dành cho menu (trên khung tham chiếu 1080): khung nội dung chỉ đặt được bên trong. Ngang: lề 30,
 * cột menu 80, hở 30 (mỗi bên 140); dọc: 30 trên, 30 dưới.
 */
export const LESSON_MARGIN = {
  left: LESSON_EDGE * 2 + LESSON_COL,
  right: LESSON_EDGE * 2 + LESSON_COL,
  top: LESSON_EDGE,
  bottom: LESSON_EDGE,
};
/** Cỡ nhỏ nhất của khung nội dung (đơn vị logic đã nhân). */
const MIN_BOX = 50;

export interface LessonLayout {
  /** Vùng an toàn của khung nội dung (cũng là khung mặc định của bài học mới). */
  safe: Box;
  /** Tâm ngang của cột trái (Lesson plan, Take note) và cột phải (✕, nút số Task). */
  leftX: number;
  rightX: number;
  /** Mép trên chung của hai cột: cột trái nằm giữa chiều cao slide, cột phải thẳng mép trên với nó. */
  colTop: number;
  /** Mép dưới thấp nhất của cột (cột phải cuộn khi nhiều Task). */
  colBottom: number;
  /** Cỡ nút tròn của menu, khoảng cách giữa các nút của menu Task, đệm của cột. */
  btn: number;
  gap: number;
  pad: number;
  /** Khoảng cách từ mép trên / mép phải khung nội dung tới menu Task (và mép trên nút ✕). */
  menuInset: number;
}

export function lessonLayout(frame: Course['frame']): LessonLayout {
  const u = unit(frame);
  const m = LESSON_MARGIN;
  const btn = LESSON_BTN * u;
  const pad = LESSON_PAD * u;
  const colX = (LESSON_EDGE + LESSON_COL / 2) * u;
  // Cột trái có hai nút (Lesson plan, Take note): cao 2 nút + 3 đệm, nằm giữa chiều cao slide.
  const leftH = btn * 2 + pad * 3;
  return {
    safe: {
      x: m.left * u,
      y: m.top * u,
      w: Math.max(MIN_BOX, frame.w - (m.left + m.right) * u),
      h: Math.max(MIN_BOX, frame.h - (m.top + m.bottom) * u),
    },
    leftX: colX,
    rightX: frame.w - colX,
    colTop: (frame.h - leftH) / 2,
    colBottom: frame.h - LESSON_EDGE * u,
    btn,
    gap: 12 * u,
    pad,
    menuInset: LESSON_MENU_INSET * u,
  };
}

/** Đưa khung nội dung vào vùng an toàn: co cỡ nếu lớn hơn vùng, rồi dời vào trong. */
export function clampLessonBox(box: Box, frame: Course['frame']): Box {
  const { safe } = lessonLayout(frame);
  const w = Math.round(Math.min(Math.max(box.w, MIN_BOX), safe.w));
  const h = Math.round(Math.min(Math.max(box.h, MIN_BOX), safe.h));
  const x = Math.round(Math.min(Math.max(box.x, safe.x), safe.x + safe.w - w));
  const y = Math.round(Math.min(Math.max(box.y, safe.y), safe.y + safe.h - h));
  return { x, y, w, h };
}

/** Khung có nằm trọn trong vùng an toàn không (sai số 1 đơn vị do làm tròn). */
export function inLessonSafe(box: Box, frame: Course['frame']): boolean {
  const { safe } = lessonLayout(frame);
  return (
    box.x >= safe.x - 1 &&
    box.y >= safe.y - 1 &&
    box.x + box.w <= safe.x + safe.w + 1 &&
    box.y + box.h <= safe.y + safe.h + 1
  );
}
