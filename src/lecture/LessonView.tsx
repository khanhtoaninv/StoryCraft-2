// Khung chung của Layer Bài học (SPEC §6.1, §6.11): nền khung nội dung, tên bài, menu trái (Task
// thông tin), menu phải (nút số Task), nút ✕. Màu, bo, đệm chỉ lấy từ token theme `lesson.*`.
// Khi soạn: vẽ tĩnh, bấm để chọn. Khi dạy (`play`): thêm Focus, thanh Task, Task thông tin và
// khung nổi tự dựng của Task (SPEC §6.10, §6.11).
import type { CSSProperties, ReactNode } from 'react';
import type { NoteBox } from '../core/storage';
import type { Box, Course, Layer } from '../core/types';
import { DocContent, docSizes } from './FloatView';
import { LectureIcon } from './icons';
import { CONTROL_PX, ControlButton } from './LayerMedia';
import { lessonLayout } from './lessonLayout';
import { TakeNotePane } from './TakeNote';
import { colorOf, fontFamily, MIN_CONTRAST, readableOn, unit } from './theme';

interface LessonTokens {
  menuBg?: string;
  menuText?: string;
  menuActiveBg?: string;
  menuActiveText?: string;
  frameBg?: string;
  frameRadius?: number;
  framePad?: number;
  /** Độ phủ của Focus khi bài học không chỉnh riêng (0,5–0,95). */
  focusDim?: number;
  /** Màu và độ đậm của họa tiết nền. */
  decor?: string;
  decorOpacity?: number;
}
const tokensOf = (course: Course) => (course.theme.tokens.lesson ?? {}) as LessonTokens;
const boxOfLesson = (course: Course, lesson: Layer): Box =>
  lesson.box ?? { x: 0, y: 0, w: course.frame.w, h: course.frame.h };

/**
 * Khung nội dung của bài học, bo góc và đệm của nó (đơn vị logic): giới hạn của Task và khung nổi.
 * `bg` = màu nền khung theo theme.
 */
export function lessonBounds(
  course: Course,
  lesson: Layer,
): { box: Box; radius: number; pad: number; bg: string } {
  const tk = tokensOf(course);
  const u = unit(course.frame);
  return {
    box: boxOfLesson(course, lesson),
    radius: (tk.frameRadius ?? 0) * u,
    pad: (tk.framePad ?? 0) * u,
    bg: colorOf(course.theme, tk.frameBg, 'card'),
  };
}

/**
 * Nền của khung nội dung: vẽ dưới Task đang hiện. `task` = Task đang hiện (nền / viền chỉnh riêng).
 * Kèm họa tiết nền của Khung chung (phủ cả layer bài học, dưới khung) và dòng báo màn rỗng.
 */
export function LessonFrame({
  course,
  lesson,
  task,
  empty,
}: {
  course: Course;
  lesson: Layer;
  task?: Layer | null;
  /** Khi dạy: bài học chưa có Task nào để hiện (SPEC §6.11). */
  empty?: boolean;
}) {
  const theme = course.theme;
  const tk = tokensOf(course);
  const u = unit(course.frame);
  const box = boxOfLesson(course, lesson);
  const look = task?.task?.look;
  // Viền và nền của khung bật / tắt ở Khung chung (SPEC §6.11 bản 1.9): nền mặc định bật, viền mặc
  // định theo Task (chỉ Task chỉnh riêng mới có viền).
  const fr = lesson.lesson?.shell?.frame;
  const bgOn = fr?.bg !== false;
  const border =
    fr?.border === false
      ? null
      : look?.border
        ? colorOf(theme, look.border, 'line')
        : fr?.border
          ? colorOf(theme, 'line')
          : null;
  const decor = lesson.lesson?.shell?.decor ?? 'none';
  const cell = (decor === 'dots' ? 48 : 160) * u;
  const size = decor === 'dots' ? `${cell}px ${cell}px` : `${cell}px ${cell * 0.3}px`;
  return (
    <>
      {decor !== 'none' && (
        <div
          className="lt-lesson__decor"
          data-testid="lesson-decor"
          data-decor={decor}
          style={{
            color: colorOf(theme, tk.decor, 'muted'),
            opacity: tk.decorOpacity ?? 0.25,
            backgroundSize: size,
            maskSize: size,
            WebkitMaskSize: size,
          }}
        />
      )}
      <div
        className="lt-lesson__frame"
        data-testid="lesson-frame"
        data-bg={bgOn ? '1' : '0'}
        data-border={border ? '1' : '0'}
        style={{
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
          borderRadius: (tk.frameRadius ?? 0) * u,
          background: bgOn ? colorOf(theme, look?.bg ?? tk.frameBg, 'card') : 'transparent',
          boxShadow: border
            ? `inset 0 0 0 ${(theme.tokens.border?.thick ?? 4) * u}px ${border}`
            : undefined,
        }}
      >
        {empty && (
          <p
            className="lt-lesson__empty"
            data-testid="lesson-empty"
            style={{
              color: colorOf(theme, 'muted'),
              fontFamily: fontFamily(theme.tokens.font.body),
              fontSize: docSizes(course).h1,
            }}
          >
            Bài học chưa có Task
          </p>
        )}
      </div>
    </>
  );
}

export type LessonInfo = 'plan' | 'note';
const INFO: { id: LessonInfo; label: string; icon: string }[] = [
  { id: 'plan', label: 'Lesson plan', icon: 'book' },
  { id: 'note', label: 'Take note', icon: 'note' },
];

/** Phần chỉ có khi dạy của khung bài học: Focus, Task thông tin đang hiện, thanh Task. */
export interface LessonPlay {
  focus: boolean;
  onFocus: (on: boolean) => void;
  /** Task thông tin đang hiện trong khung (nút của nó được tô, nút số Task không tô). */
  info: LessonInfo | null;
  /** Task thông tin chưa dùng được: nút hiện nhưng khóa, kèm lý do. */
  infoOff?: Partial<Record<LessonInfo, string>>;
  /** Tên và lệnh của Task đang hiện ở menu Task (SPEC §6.10); không có Task thì null. */
  bar: {
    name: string;
    commands: { id: string; label: string; icon?: string; active?: boolean }[];
    onCommand: (id: string) => void;
  } | null;
}

/** Đường cắt phủ cả khung slide, chừa một lỗ bo góc ở khung nội dung (cho lớp phủ của Focus). */
function holePath(w: number, h: number, b: Box, radius: number): string {
  const r = Math.max(0, Math.min(radius, b.w / 2, b.h / 2));
  const x2 = b.x + b.w;
  const y2 = b.y + b.h;
  const arc = (x: number, y: number) => `A${r} ${r} 0 0 1 ${x} ${y}`;
  return (
    `M0 0H${w}V${h}H0Z` +
    `M${b.x + r} ${b.y}H${x2 - r}${arc(x2, b.y + r)}V${y2 - r}${arc(x2 - r, y2)}` +
    `H${b.x + r}${arc(b.x, y2 - r)}V${b.y + r}${arc(b.x + r, b.y)}Z`
  );
}

/**
 * Phần nổi của khung bài học (SPEC §6.11, bản 1.9): tên bài và menu Task ở hàng trên, cột trái (Task
 * thông tin), cột phải (✕ và nút số Task). Mọi thứ neo vào mép slide (src/lecture/lessonLayout.ts),
 * không neo theo khung nội dung. Vẽ trên Task đang hiện; chỉ các nút nhận bấm.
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
  play,
  editing,
}: {
  course: Course;
  lesson: Layer;
  /** Chỉ khi dạy: Focus, Task thông tin, menu Task. */
  play?: LessonPlay;
  /** Khi soạn: Task thông tin đang soạn tại chỗ trên màn thao tác (nút của nó được tô). */
  editing?: LessonInfo | null;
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
  const L = lessonLayout(course.frame);
  const { btn: size, gap } = L;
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
  // Khi dạy tên bài chỉ để đọc (không phải nút); khi soạn bấm để chọn layer bài học.
  const Title = play ? 'div' : 'button';
  const radius = (tk.frameRadius ?? 0) * u;
  const dim = Math.min(0.95, Math.max(0.5, shell?.focus?.dim ?? tk.focusDim ?? 0.8));
  const pad = gap * 0.5;
  const circle = (on?: boolean): CSSProperties => ({
    width: size,
    height: size,
    padding: size * 0.24,
    borderRadius: '50%',
    background: on ? activeBg : menuBg,
    color: on ? activeText : menuText,
  });
  // Số nút của menu Task (Focus và các lệnh): tên bài không lấn sang chỗ đó.
  const cmdCount = play ? 1 + (play.bar?.commands.length ?? 0) : 0;
  const menuW = cmdCount ? cmdCount * size + (cmdCount - 1) * gap : 0;
  const headW = Math.max(0, L.taskMenuRight - menuW - gap * 2 - L.safe.x);
  const num = size * 0.9;
  const colRadius = round ? (size + pad * 2) / 2 : radius * 0.5;
  const numsH = course.frame.h - L.numsTop - gap;
  const infoOn = (id: LessonInfo) => (play ? play.info === id : editing === id);
  return (
    <div
      className="lt-lesson"
      data-testid="lesson-shell"
      data-lesson={lesson.id}
      data-numbers={round ? 'round' : 'square'}
      data-play={play ? '1' : undefined}
      data-focus={play?.focus ? '1' : undefined}
    >
      <div
        className="lt-lesson__head"
        style={{
          left: L.safe.x,
          top: L.topY - size / 2,
          height: size,
          width: headW,
          gap,
          fontSize: textPx(theme.tokens.text?.M?.pct ?? 50),
        }}
      >
        <Title
          type={play ? undefined : 'button'}
          className="lt-lesson__title"
          data-chrome
          data-testid="lesson-title"
          onClick={play ? undefined : onTitle}
          style={{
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
        </Title>
        {play?.bar && (
          <span
            className="lt-lesson__barname"
            data-testid="task-name"
            style={{
              ...pill,
              padding: `${gap * 0.3}px ${gap * 0.8}px`,
              borderRadius: theme.tokens.radius.pill,
            }}
          >
            {play.bar.name}
          </span>
        )}
      </div>
      <div
        className="lt-lesson__side lt-lesson__col"
        role="group"
        aria-label="Task thông tin"
        style={{
          left: L.leftX - size / 2 - pad,
          top: course.frame.h / 2,
          transform: 'translateY(-50%)',
          padding: pad,
          gap: pad,
          borderRadius: colRadius,
          background: menuBg,
        }}
      >
        {INFO.map((it) => {
          const on = infoOn(it.id);
          const off = play?.infoOff?.[it.id];
          return (
            <button
              key={it.id}
              type="button"
              className="lt-lesson__info lt-btn"
              data-chrome
              data-testid={`lesson-${it.id}`}
              aria-label={it.label}
              aria-pressed={on}
              disabled={!!off}
              title={off ?? it.label}
              onClick={() => onInfo?.(it.id)}
              style={{
                ...circle(on),
                background: on ? activeBg : 'transparent',
                borderRadius: round ? '50%' : radius * 0.4,
              }}
            >
              <LectureIcon name={it.icon} />
              <span className="lt-sr">{it.label}</span>
            </button>
          );
        })}
      </div>
      {play && (
        <div
          className="lt-lesson__taskmenu"
          role="toolbar"
          aria-label="Menu Task"
          data-testid="task-menu"
          style={{
            right: course.frame.w - L.taskMenuRight,
            top: L.topY - size / 2,
            height: size,
            gap,
          }}
        >
          {play.bar && (
            <div className="lt-lesson__bar" data-testid="task-bar" style={{ gap }}>
              {play.bar.commands.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="lt-lesson__cmd lt-btn"
                  data-testid="task-cmd"
                  data-cmd={c.id}
                  aria-label={c.label}
                  aria-pressed={c.active === undefined ? undefined : c.active}
                  title={c.label}
                  onClick={() => play.bar?.onCommand(c.id)}
                  style={circle(c.active)}
                >
                  <LectureIcon name={c.icon ?? 'star'} />
                  <span className="lt-sr">{c.label}</span>
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="lt-lesson__cmd lt-btn"
            data-testid="lesson-focus"
            aria-label="Focus"
            aria-pressed={play.focus}
            title="Focus: làm tối mọi thứ quanh nội dung"
            onClick={() => play.onFocus(!play.focus)}
            style={circle(play.focus)}
          >
            <LectureIcon name="focus" />
          </button>
        </div>
      )}
      <button
        type="button"
        className="lt-lesson__close lt-btn"
        data-chrome
        data-testid="lesson-close"
        aria-label="Đóng bài học"
        title="Đóng bài học"
        onClick={onClose}
        style={{ ...circle(), left: L.rightX - size / 2, top: L.topY - size / 2 }}
      >
        <LectureIcon name="close" />
      </button>
      {/* Focus: phủ tối mọi thứ trừ khung nội dung (lỗ của đường cắt) và nút số Task (vẽ sau lớp
          phủ). Bấm vùng phủ thì tắt (SPEC §6.11). */}
      {play?.focus && (
        <div
          className="lt-lesson__dim"
          data-testid="lesson-dim"
          onClick={() => play.onFocus(false)}
          style={{
            background: colorOf(theme, 'overlay'),
            opacity: dim,
            clipPath: `path(evenodd, "${holePath(course.frame.w, course.frame.h, box, radius)}")`,
          }}
        />
      )}
      <div
        className="lt-lesson__side lt-lesson__col lt-lesson__nums"
        role="group"
        aria-label="Task"
        style={{
          left: L.rightX - num / 2 - pad,
          top: L.numsTop + numsH / 2,
          transform: 'translateY(-50%)',
          maxHeight: numsH,
          padding: pad,
          gap: pad,
          borderRadius: colRadius,
          background: tasks.length ? menuBg : 'transparent',
        }}
      >
        {tasks.map((t, i) => {
          const on = t.id === current && !play?.info && !editing;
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
                fontFamily: font,
                fontWeight: theme.tokens.weight?.button ?? 700,
                width: num,
                height: num,
                fontSize: textPx(theme.tokens.text?.M?.pct ?? 50),
                borderRadius: round ? '50%' : radius * 0.4,
                background: on ? activeBg : 'transparent',
                color: on ? activeText : menuText,
              }}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Task thông tin hiện trong khung nội dung khi dạy (SPEC §6.11, §6.12): Lesson plan chỉ đọc, Take
 * note soạn được ngay trong khung. Phủ kín khung nên chặn bấm xuống Task bên dưới.
 */
export function LessonInfoPanel({
  course,
  lesson,
  which,
  notes,
}: {
  course: Course;
  lesson: Layer;
  which: LessonInfo;
  /** Kho Take note và tài khoản hiện hành. */
  notes: NoteBox;
}) {
  const theme = course.theme;
  const tk = tokensOf(course);
  const u = unit(course.frame);
  const { box, radius } = lessonBounds(course, lesson);
  const body = which === 'plan' ? (lesson.lesson?.plan ?? '') : '';
  const label = INFO.find((it) => it.id === which)!.label;
  return (
    <div
      className="lt-lesson__panel"
      role="region"
      aria-label={label}
      data-testid="lesson-info"
      data-info={which}
      style={{
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        borderRadius: radius,
        background: colorOf(theme, tk.frameBg, 'card'),
        color: colorOf(theme, 'ink'),
        fontFamily: fontFamily(theme.tokens.font.body),
      }}
    >
      {which === 'note' ? (
        <TakeNotePane course={course} lesson={lesson} notes={notes} pad={(tk.framePad ?? 0) * u} />
      ) : (
        <div className="lt-doc" style={{ padding: (tk.framePad ?? 0) * u }}>
          {body.trim() ? (
            <DocContent course={course} body={body} />
          ) : (
            <p
              data-testid="lesson-info-empty"
              style={{ margin: 0, fontSize: docSizes(course).p, color: colorOf(theme, 'muted') }}
            >
              {`Chưa có ${label}.`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Khung nổi tự dựng của Task khi dạy (layer phụ do đối tượng trong Task sở hữu, SPEC §6.11): nền tối
 * và nội dung chỉ nằm trong khung bài học, luôn có nút ✕; bấm nền tối thì đóng. Menu hai bên của bài
 * học nằm ngoài khung nên vẫn sáng và bấm được.
 */
export function LessonFloat({
  course,
  lesson,
  layer,
  onClose,
  children,
}: {
  course: Course;
  lesson: Layer;
  /** Layer phụ đang hiện làm khung nổi. */
  layer: Layer;
  onClose: () => void;
  /** Nội dung của layer phụ (vẽ ở tọa độ slide, bị cắt theo khung bài học). */
  children: ReactNode;
}) {
  const theme = course.theme;
  const u = unit(course.frame);
  const { w, h } = course.frame;
  const { box, radius } = lessonBounds(course, lesson);
  const size = CONTROL_PX * u;
  const pad = theme.tokens.space.sm * u;
  const round = radius ? ` round ${radius}px` : '';
  return (
    <div
      className="lt-lesson__float"
      role="dialog"
      aria-label={layer.name}
      data-testid="task-float"
      data-float={layer.id}
      style={{
        clipPath: `inset(${box.y}px ${w - box.x - box.w}px ${h - box.y - box.h}px ${box.x}px${round})`,
      }}
    >
      <div
        className="lt-lesson__floatdim"
        data-testid="task-float-dim"
        onClick={onClose}
        style={{ background: colorOf(theme, 'overlay'), opacity: 0.8 }}
      />
      {children}
      <div className="lt-close" style={{ left: box.x + box.w - size - pad, top: box.y + pad }}>
        <ControlButton
          theme={theme}
          u={u}
          icon="close"
          label="Đóng"
          plain
          onClick={onClose}
          testId="layer-close"
        />
      </div>
    </div>
  );
}
