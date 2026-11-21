// Header chung của khung bài học (kế hoạch KE-HOACH-HEADER-CO-CHU.md đợt 20): Task, Task chung, Lesson plan,
// Take note và khung phóng to Block dùng cùng một thanh cao `LESSON_HEADER`, gạch dưới 1 px màu `line`, ba vùng
// (trái nhận diện, giữa công cụ, phải menu). Chỉ course mới có header (`lesson.header`). Màu, bo, cỡ chỉ lấy từ
// token theme.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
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

// ---------- Nút cỡ chữ "Aa" khi dạy (đợt 22) ----------

/** Bốn bậc A1–A4: cỡ gốc trong công thức thang chữ. */
export const SIZE_LEVELS = [1, 2, 3, 4] as const;
export type SizeLevel = (typeof SIZE_LEVELS)[number];

const sizedMemo = new WeakMap<Course, Map<number, Course>>();
/** Course với cỡ gốc của thang chữ đổi thành `base` (không đổi dữ liệu; cùng tham chiếu cho cùng bậc). */
export function courseAtBase(course: Course, base: number | null): Course {
  const type = course.theme.tokens.type as { base?: number } | undefined;
  if (!base || !type || type.base === base) return course;
  let m = sizedMemo.get(course);
  if (!m) sizedMemo.set(course, (m = new Map()));
  let c = m.get(base);
  if (!c) {
    c = {
      ...course,
      theme: { ...course.theme, tokens: { ...course.theme.tokens, type: { ...type, base } } },
    };
    m.set(base, c);
  }
  return c;
}

export interface SizeCtl {
  /** Bậc đang dùng (null = mặc định của theme). */
  level: SizeLevel | null;
  /** Bậc ứng với cỡ gốc của theme (null = cỡ gốc không thuộc A1–A4). */
  def: SizeLevel | null;
  /** Bậc tràn ở mật độ hiện tại (mờ, không bấm được). */
  over: Partial<Record<SizeLevel, boolean>>;
  onLevel: (l: SizeLevel) => void;
  /** Viên thuốc mở / đóng: nơi dùng bắt đầu đo các bậc khi mở. */
  onOpen?: (open: boolean) => void;
}

/**
 * Nút "Aa" và viên thuốc A1–A4 (đợt 22): rê chuột hoặc bấm đều mở; rê ra ngoài / bấm ra ngoài thì đóng; trên
 * màn chạm chỉ có bấm. Bậc đang dùng được tô; bậc tràn mờ.
 */
export function SizeButton({
  course,
  ctl,
  style,
  on,
}: {
  course: Course;
  ctl: SizeCtl;
  /** Kiểu nút tròn của menu chứa nút. */
  style: (on?: boolean) => CSSProperties;
  /** Màu nền / chữ của viên thuốc và của bậc đang chọn. */
  on: { bg: string; text: string; activeBg: string; activeText: string };
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const shut = useRef<ReturnType<typeof setTimeout> | null>(null);
  const set = (v: boolean) => {
    if (shut.current) clearTimeout(shut.current);
    shut.current = null;
    setOpen(v);
    ctl.onOpen?.(v);
  };
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && set(false);
    window.addEventListener('pointerdown', away);
    return () => window.removeEventListener('pointerdown', away);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => () => void (shut.current && clearTimeout(shut.current)), []);
  const cur = ctl.level ?? ctl.def;
  const btn = style(open || (ctl.level !== null && ctl.level !== ctl.def));
  const f = headerFonts(course);
  const step = (btn.width as number) * 0.8;
  return (
    <span
      className="lt-size"
      ref={ref}
      data-testid="size-ctl"
      onPointerEnter={(e) => e.pointerType === 'mouse' && set(true)}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse' || !open) return;
        shut.current = setTimeout(() => set(false), 250);
      }}
    >
      <button
        type="button"
        className="lt-lesson__cmd lt-btn"
        data-testid="size-btn"
        data-level={cur ?? undefined}
        aria-label="Cỡ chữ"
        aria-expanded={open}
        title="Cỡ chữ khi dạy: A1–A4 (đổi Task thì về mặc định)"
        onClick={() => set(!open)}
        style={{
          ...btn,
          fontFamily: fontFamily(course.theme.tokens.font.body),
          fontWeight: course.theme.tokens.weight?.button ?? 700,
          fontSize: f.tag,
        }}
      >
        Aa
      </button>
      {open && (
        <span
          className="lt-size__pill"
          role="group"
          aria-label="Bậc cỡ chữ"
          data-testid="size-pill"
          style={{
            gap: step * 0.15,
            padding: step * 0.12,
            borderRadius: step,
            background: on.bg,
            boxShadow: `0 0 0 1px ${colorOf(course.theme, 'line')}`,
          }}
        >
          {SIZE_LEVELS.map((l) => {
            const active = cur === l;
            return (
              <button
                key={l}
                type="button"
                className="lt-size__step"
                data-testid="size-step"
                data-level={l}
                aria-pressed={active}
                disabled={!!ctl.over[l] && !active}
                title={`A${l}${l === ctl.def ? ' (mặc định)' : ''}${ctl.over[l] && !active ? ': tràn khung' : ''}`}
                onClick={() => ctl.onLevel(l)}
                style={{
                  width: step,
                  height: step,
                  borderRadius: '50%',
                  background: active ? on.activeBg : 'transparent',
                  color: active ? on.activeText : on.text,
                  fontFamily: fontFamily(course.theme.tokens.font.body),
                  fontWeight: course.theme.tokens.weight?.button ?? 700,
                  fontSize: f.tag * 0.85,
                }}
              >
                A{l}
              </button>
            );
          })}
        </span>
      )}
    </span>
  );
}
