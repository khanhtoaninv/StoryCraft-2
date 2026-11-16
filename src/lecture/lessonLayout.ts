// Bố cục menu của Layer Bài học (SPEC §6.11, bản 1.9): mọi menu neo vào mép slide, không neo theo
// khung nội dung. Số đo là đơn vị logic trên khung tham chiếu 1920 × 1080, nhân theo tỉ lệ khung.
import type { Box, Course } from '../core/types';
import { unit } from './theme';

/** Lề dành cho menu (trên khung tham chiếu 1080): khung nội dung chỉ đặt được bên trong. */
export const LESSON_MARGIN = { left: 115, right: 130, top: 125, bottom: 0 };
/** Cỡ nhỏ nhất của khung nội dung (đơn vị logic đã nhân). */
const MIN_BOX = 50;

export interface LessonLayout {
  /** Vùng an toàn của khung nội dung. */
  safe: Box;
  /** Tâm ngang của cột trái (Lesson plan, Take note) và cột phải (✕, nút số Task). */
  leftX: number;
  rightX: number;
  /** Tâm dọc của hàng trên (tên bài, menu Task, ✕). */
  topY: number;
  /** Cỡ nút tròn của menu và khoảng cách giữa các nút. */
  btn: number;
  gap: number;
  /** Mép phải của menu Task (bên trái nút ✕). */
  taskMenuRight: number;
  /** Mép trên của cột nút số (dưới nút ✕). */
  numsTop: number;
}

export function lessonLayout(frame: Course['frame']): LessonLayout {
  const u = unit(frame);
  const m = LESSON_MARGIN;
  const btn = 68 * u;
  const gap = 12 * u;
  const rightX = frame.w - (m.right / 2 + 7) * u;
  const topY = 87 * u;
  return {
    safe: {
      x: m.left * u,
      y: m.top * u,
      w: Math.max(MIN_BOX, frame.w - (m.left + m.right) * u),
      h: Math.max(MIN_BOX, frame.h - (m.top + m.bottom) * u),
    },
    leftX: (m.left / 2 + 5) * u,
    rightX,
    topY,
    btn,
    gap,
    taskMenuRight: rightX - btn / 2 - gap * 2,
    numsTop: topY + btn / 2 + gap * 2,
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
