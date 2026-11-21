// Header chung của khung bài học (kế hoạch KE-HOACH-HEADER-CO-CHU.md đợt 20): Task, Task chung, Lesson plan,
// Take note và khung phóng to Block dùng cùng một thanh cao `LESSON_HEADER`, gạch dưới 1 px màu `line`, ba vùng
// (trái nhận diện, giữa công cụ, phải menu). Chỉ course mới có header (`lesson.header`). Màu, bo, cỡ chỉ lấy từ
// token theme.
import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';
import { LESSON_HEADER } from '../core/courseOps';
import { roleSize, typeOf } from '../core/typeScale';
import type { Course, Layer } from '../core/types';
import { docSizes } from './FloatView';
import { LectureIcon } from './icons';
import { colorOf, fontFamily, unit } from './theme';

export { LESSON_HEADER };

/** Bài học có header (course mới). */
export const hasHeader = (lesson: Layer | null | undefined) => !!lesson?.lesson?.header;
/** Chiều cao header (đơn vị logic đã nhân). */
export const headerPx = (course: Course) => LESSON_HEADER * unit(course.frame);

interface Tk {
  menuBg?: string;
  menuText?: string;
  frameRadius?: number;
}
const tk = (course: Course) => (course.theme.tokens.lesson ?? {}) as Tk;

/** Cỡ chữ của hộp nhận diện (vai trò Nhãn) và của tên (vai trò Tiêu đề 3). */
export function headerFonts(course: Course): { tag: number; name: number } {
  const u = unit(course.frame);
  const type = typeOf(course.theme);
  if (type) return { tag: roleSize(type, 'label') * u, name: roleSize(type, 'h3') * u };
  const d = docSizes(course);
  return { tag: d.p * 0.85, name: d.h3 };
}

/** Kiểu của thanh header: cao cố định, gạch dưới, ba vùng xếp ngang. */
export function headerStyle(course: Course, gap: number): CSSProperties {
  const u = unit(course.frame);
  return {
    height: headerPx(course),
    gap,
    paddingLeft: 20 * u,
    paddingRight: 20 * u,
    borderBottom: `1px solid ${colorOf(course.theme, 'line')}`,
  };
}

/** Hộp nhận diện `[Task x]`, `[Lesson plan]`, `[Take note]`: chữ tự sinh hoặc icon, hộp chữ nhật bo tròn. */
export function HeaderTag({
  course,
  text,
  icon,
  testId = 'lesson-head-tag',
}: {
  course: Course;
  text: string;
  icon?: string;
  testId?: string;
}) {
  const theme = course.theme;
  const t = tk(course);
  const f = headerFonts(course);
  return (
    <span
      className="lt-head__tag"
      data-testid={testId}
      title={text}
      style={{
        background: colorOf(theme, t.menuBg, 'card'),
        color: colorOf(theme, t.menuText, 'ink'),
        boxShadow: `inset 0 0 0 1px ${colorOf(theme, 'line')}`,
        fontFamily: fontFamily(theme.tokens.font.body),
        fontWeight: theme.tokens.weight?.button ?? 700,
        fontSize: f.tag,
        borderRadius: f.tag * 0.5,
        padding: `${f.tag * 0.3}px ${f.tag * 0.7}px`,
        height: icon ? f.tag * 1.9 : undefined,
      }}
    >
      {icon ? <LectureIcon name={icon} /> : text}
      {icon && <span className="lt-sr">{text}</span>}
    </span>
  );
}

/** Tên của Task trên header (vai trò Tiêu đề 3, một dòng). */
export function HeaderName({ course, name }: { course: Course; name: string }) {
  const theme = course.theme;
  return (
    <span
      className="lt-head__name"
      data-testid="lesson-head-name"
      title={name}
      style={{
        fontFamily: fontFamily(theme.tokens.font.heading),
        fontWeight: theme.tokens.weight?.heading ?? 700,
        fontSize: headerFonts(course).name,
        color: colorOf(theme, 'ink'),
      }}
    >
      {name}
    </span>
  );
}

/** Tên hiện cạnh hộp: bỏ khi trùng chữ trong hộp (tên mặc định "Task 2"), tránh "Task 2  Task 2". */
export const headName = (tag: string, name: string) =>
  name.trim() && name.trim().toLowerCase() !== tag.trim().toLowerCase() ? name : '';

/**
 * Công cụ một hàng (đợt 20): con của `ref` vượt bề ngang được đánh dấu `data-spill` (ẩn); trả về true khi có
 * phần bị ẩn để nơi dùng hiện nút "…". `open` = đang mở "…" (thanh xuống dòng, hiện hết).
 */
export function useSpill(ref: RefObject<HTMLElement | null>, open: boolean): boolean {
  const [spill, setSpill] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const run = () => {
      const kids = [...el.children] as HTMLElement[];
      kids.forEach((k) => k.removeAttribute('data-spill'));
      if (open) return;
      const room = el.clientWidth;
      let any = false;
      for (const k of kids) {
        if (k.offsetLeft + k.offsetWidth > room + 1) {
          k.setAttribute('data-spill', '');
          any = true;
        }
      }
      setSpill((v) => (v === any ? v : any));
    };
    run();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(run);
    ro.observe(el);
    return () => ro.disconnect();
  });
  return spill || open;
}
