// Khung chung của Layer Bài học (SPEC §6.1, §6.11): nền khung nội dung, tên bài, menu trái (Task
// thông tin), menu phải (nút số Task), nút ✕. Màu, bo, đệm chỉ lấy từ token theme `lesson.*`.
// Đợt 7.3 dùng khi soạn (vẽ tĩnh, bấm để chọn); Focus, thanh Task và họa tiết nền thêm ở đợt 7.4.
import type { CSSProperties } from 'react';
import type { Box, Course, Layer } from '../core/types';
import { LectureIcon } from './icons';
import { CONTROL_PX } from './LayerMedia';
import { colorOf, fontFamily, MIN_CONTRAST, readableOn, unit } from './theme';

interface LessonTokens {
  menuBg?: string;
  menuText?: string;
  menuActiveBg?: string;
  menuActiveText?: string;
  frameBg?: string;
  frameRadius?: number;
  framePad?: number;
}
const tokensOf = (course: Course) => (course.theme.tokens.lesson ?? {}) as LessonTokens;
const boxOfLesson = (course: Course, lesson: Layer): Box =>
  lesson.box ?? { x: 0, y: 0, w: course.frame.w, h: course.frame.h };

/** Nền của khung nội dung: vẽ dưới Task đang hiện. `task` = Task đang hiện (nền / viền chỉnh riêng). */
export function LessonFrame({
  course,
  lesson,
  task,
}: {
  course: Course;
  lesson: Layer;
  task?: Layer | null;
}) {
  const theme = course.theme;
  const tk = tokensOf(course);
  const u = unit(course.frame);
  const box = boxOfLesson(course, lesson);
  const look = task?.task?.look;
  const border = look?.border ? colorOf(theme, look.border, 'line') : null;
  return (
    <div
      className="lt-lesson__frame"
      data-testid="lesson-frame"
      style={{
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        borderRadius: (tk.frameRadius ?? 0) * u,
        background: colorOf(theme, look?.bg ?? tk.frameBg, 'card'),
        boxShadow: border
          ? `inset 0 0 0 ${(theme.tokens.border?.thick ?? 4) * u}px ${border}`
          : undefined,
      }}
    />
  );
}

export type LessonInfo = 'plan' | 'note';
const INFO: { id: LessonInfo; label: string }[] = [
  { id: 'plan', label: 'Lesson plan' },
  { id: 'note', label: 'Take note' },
];

/**
 * Phần nổi của khung bài học: tên bài, hai menu, nút ✕. Vẽ trên Task đang hiện; chỉ các nút nhận bấm
 * (phần còn lại để bấm xuyên xuống nội dung Task).
 */
export function LessonShell({
  course,
  lesson,
  tasks,
  current,
  onTask,
  onInfo,
  onTitle,
  onClose,
}: {
  course: Course;
  lesson: Layer;
  /** Các Task hiện trên menu phải, theo thứ tự (khi dạy: bỏ Task ẩn). */
  tasks: Layer[];
  /** id Task đang hiện. */
  current: string | null;
  onTask?: (id: string) => void;
  onInfo?: (which: LessonInfo) => void;
  onTitle?: () => void;
  onClose?: () => void;
}) {
  const theme = course.theme;
  const tk = tokensOf(course);
  const u = unit(course.frame);
  const box = boxOfLesson(course, lesson);
  const shell = lesson.lesson?.shell;
  const gap = theme.tokens.space.md * u;
  const size = CONTROL_PX * u;
  const menuBg = colorOf(theme, shell?.menuColor ?? tk.menuBg, 'card');
  // Màu menu chỉnh riêng: chữ tự chọn màu của theme đủ tương phản với nền mới.
  const c = theme.tokens.color;
  const menuText = shell?.menuColor
    ? readableOn(
        colorOf(theme, tk.menuText, 'ink'),
        menuBg,
        [c.ink, c.card, c.onPrimary],
        MIN_CONTRAST,
      )
    : colorOf(theme, tk.menuText, 'ink');
  const activeBg = colorOf(theme, tk.menuActiveBg, 'primary');
  const activeText = colorOf(theme, tk.menuActiveText, 'onPrimary');
  const font = fontFamily(theme.tokens.font.body);
  const textPx = (pct: number) => (pct / 100) * 48 * u;
  const pill: CSSProperties = {
    background: menuBg,
    color: menuText,
    fontFamily: font,
    fontWeight: theme.tokens.weight?.button ?? 700,
  };
  const round = (shell?.numbers ?? 'round') === 'round';
  const leftW = Math.max(0, box.x - gap * 2);
  return (
    <div
      className="lt-lesson"
      data-testid="lesson-shell"
      data-lesson={lesson.id}
      data-numbers={round ? 'round' : 'square'}
    >
      <button
        type="button"
        className="lt-lesson__title"
        data-chrome
        data-testid="lesson-title"
        onClick={onTitle}
        style={{
          left: box.x,
          bottom: course.frame.h - box.y + gap * 0.6,
          maxWidth: box.w - size - gap,
          color: colorOf(theme, 'card'),
          fontFamily: fontFamily(theme.tokens.font.heading),
          fontWeight: theme.tokens.weight?.heading ?? 800,
          gap: gap * 0.6,
        }}
      >
        {lesson.lesson?.label && (
          <span
            className="lt-lesson__label"
            style={{
              ...pill,
              fontSize: textPx(theme.tokens.text?.M?.pct ?? 50),
              padding: `${gap * 0.2}px ${gap * 0.6}px`,
              borderRadius: theme.tokens.radius.pill,
            }}
          >
            {lesson.lesson.label}
          </span>
        )}
        <span style={{ fontSize: textPx(theme.tokens.text?.L?.pct ?? 87) }}>
          {lesson.lesson?.title ?? lesson.name}
        </span>
      </button>
      <div
        className="lt-lesson__side"
        role="group"
        aria-label="Task thông tin"
        style={{ left: gap, top: box.y, width: leftW, gap: gap * 0.6 }}
      >
        {INFO.map((it) => (
          <button
            key={it.id}
            type="button"
            className="lt-lesson__info"
            data-chrome
            data-testid={`lesson-${it.id}`}
            onClick={() => onInfo?.(it.id)}
            style={{
              ...pill,
              fontSize: textPx(theme.tokens.text?.M?.pct ?? 50),
              padding: `${gap * 0.6}px ${gap * 0.5}px`,
              borderRadius: (tk.frameRadius ?? 0) * u * 0.6,
            }}
          >
            {it.label}
          </button>
        ))}
      </div>
      <div
        className="lt-lesson__side"
        role="group"
        aria-label="Task"
        style={{ left: box.x + box.w + gap, top: box.y, gap: gap * 0.6 }}
      >
        {tasks.map((t, i) => {
          const on = t.id === current;
          return (
            <button
              key={t.id}
              type="button"
              className="lt-lesson__num"
              data-chrome
              data-testid="lesson-num"
              data-task={t.id}
              data-hidden-task={t.task?.hidden ? '1' : undefined}
              aria-label={`Task ${i + 1}: ${t.name}`}
              aria-current={on}
              title={t.name}
              onClick={() => onTask?.(t.id)}
              style={{
                ...pill,
                width: size * 1.2,
                height: size * 1.2,
                fontSize: textPx(theme.tokens.text?.M?.pct ?? 50),
                borderRadius: round ? '50%' : (tk.frameRadius ?? 0) * u * 0.5,
                background: on ? activeBg : menuBg,
                color: on ? activeText : menuText,
              }}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="lt-lesson__close lt-btn"
        data-chrome
        data-testid="lesson-close"
        aria-label="Đóng bài học"
        title="Đóng bài học"
        onClick={onClose}
        style={{
          left: box.x + box.w - size,
          bottom: course.frame.h - box.y + gap * 0.6,
          width: size,
          height: size,
          padding: size * 0.24,
          borderRadius: '50%',
          background: menuBg,
          color: menuText,
        }}
      >
        <LectureIcon name="close" />
      </button>
    </div>
  );
}
