// Khung chung của Layer Bài học (SPEC §6.1, §6.11): nền khung nội dung, tên bài, menu trái (Task
// thông tin), menu phải (nút số Task), nút ✕. Màu, bo, đệm chỉ lấy từ token theme `lesson.*`.
// Khi soạn: vẽ tĩnh, bấm để chọn. Khi dạy (`play`): thêm Focus, thanh Task, Task thông tin và
// khung nổi tự dựng của Task (SPEC §6.10, §6.11).
import { roleSize, typeOf } from '../core/typeScale';
import type { CSSProperties, ReactNode } from 'react';
import type { NoteBox } from '../core/storage';
import { TASK_MENU_RESERVE } from '../core/courseOps';
import { markText, taskMarks } from '../core/sharedTask';
import type { Box, Course, Layer, Obj, TaskData } from '../core/types';
import { ObjectView, type ViewCtx } from './ObjectView';
import { DocContent, docSizes } from './FloatView';
import { LectureIcon } from './icons';
import { CONTROL_PX, ControlButton } from './LayerMedia';
import {
  HeaderName,
  HeaderTag,
  hasHeader,
  headerPx,
  headerStyle,
  headName,
  SizeButton,
  type SizeCtl,
} from './LessonHeader';
import { lessonLayout } from './lessonLayout';
import { DocLinkHost } from './LinkView';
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
    /** Bản 10: đồng hồ của Task và lệnh sang Task kế (khi hết giờ với `onEnd = next`). */
    timer?: TaskData['timer'];
    onNext?: () => void;
  } | null;
  /** Đợt 20: header bị Task chung (Thay khung) chiếm chỗ: chỉ còn Focus ở mép phải. */
  headOff?: boolean;
  /** Đợt 22: nút cỡ chữ "Aa" của Task đang hiện (course có thang chữ); null = không có. */
  size?: SizeCtl | null;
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
 * Phần nổi của khung bài học (SPEC §6.11; bố cục đợt D–L 2): cột trái (Task thông tin) và cột phải
 * (✕, nút số Task) neo vào mép slide, thẳng mép trên với nhau; menu Task nằm trong khung nội dung, góc
 * phải trên. Không vẽ tên bài, nhãn bài, tên Task. Vẽ trên Task đang hiện; chỉ các nút nhận bấm.
 */
export function LessonShell({
  course,
  lesson,
  tasks,
  current,
  onTask,
  onInfo,
  onClose,
  play,
  editing,
  sharedOn,
}: {
  course: Course;
  lesson: Layer;
  /** Mốc 10 đợt 9: Task chung đang mở khi dạy (nút của nó được tô). */
  sharedOn?: string | null;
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
  onClose?: () => void;
}) {
  const theme = course.theme;
  const tk = tokensOf(course);
  const u = unit(course.frame);
  const box = boxOfLesson(course, lesson);
  const shell = lesson.lesson?.shell;
  const L = lessonLayout(course.frame);
  const { btn: size, gap, pad } = L;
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
  const numType = typeOf(theme);
  const round = (shell?.numbers ?? 'round') === 'round';
  const radius = (tk.frameRadius ?? 0) * u;
  const dim = Math.min(0.95, Math.max(0.5, shell?.focus?.dim ?? tk.focusDim ?? 0.8));
  const circle = (on?: boolean): CSSProperties => ({
    width: size,
    height: size,
    padding: size * 0.24,
    borderRadius: '50%',
    background: on ? activeBg : menuBg,
    color: on ? activeText : menuText,
  });
  // Đợt 20: course mới có header chung; menu Task (Focus ở mép phải) nằm trong header, nút ✕ thẳng giữa header.
  const head = hasHeader(lesson);
  const headH = headerPx(course);
  // Nút ✕ và menu Task cùng mép trên: cách mép trên khung nội dung một khoảng (menu Task nằm trong khung).
  const closeTop = head ? box.y + (headH - size) / 2 : box.y + L.menuInset;
  // Cột phải thẳng mép trên với cột trái; nút cùng cỡ để từng hàng nút thẳng nhau. Khung đặt thấp làm
  // nút ✕ chạm cột thì cột lùi xuống dưới nút ✕.
  const num = size;
  const colRadius = round ? (size + pad * 2) / 2 : radius * 0.5;
  const numsTop = closeTop + size + gap > L.colTop ? closeTop + size + gap : L.colTop;
  const numsH = Math.max(size + pad * 2, L.colBottom - numsTop);
  const infoOn = (id: LessonInfo) => (play ? play.info === id : editing === id);
  // Mốc 10 đợt 9: số chỉ đếm Task loại số; Task icon và Task chung mang icon (kế hoạch mục 4.2).
  const marks = taskMarks(tasks);
  // Nhận diện trên header: Lesson plan / Task hiện hành (Take note tự vẽ hộp trong thanh soạn của nó).
  const curAt = tasks.findIndex((t) => t.id === current);
  const curMark = curAt >= 0 ? marks[curAt] : null;
  const tag: { text: string; icon?: string; name: string } | null = !play
    ? null
    : play.info === 'plan'
      ? { text: 'Lesson plan', name: '' }
      : play.info === 'note'
        ? null
        : curMark && curAt >= 0
          ? curMark.kind === 'num'
            ? { text: `Task ${curMark.n}`, name: headName(`Task ${curMark.n}`, tasks[curAt].name) }
            : { text: curMark.label, icon: curMark.icon, name: tasks[curAt].name }
          : null;
  const menuItems = play && (
    <>
      {/* Đồng hồ Task đã bỏ khỏi menu Task (0.10.12); sau này thuộc công cụ Trình chiếu. */}
      {play.bar && !play.headOff && (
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
      {play.size && !play.headOff && !play.info && (
        <SizeButton
          course={course}
          ctl={play.size}
          style={circle}
          on={{ bg: menuBg, text: menuText, activeBg, activeText }}
        />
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
    </>
  );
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
        className="lt-lesson__side lt-lesson__col"
        role="group"
        aria-label="Task thông tin"
        style={{
          left: L.leftX - size / 2 - pad,
          top: L.colTop,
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
      {/* Khi soạn (đồng bộ 10, D2.2): menu Task nổi đè góc phải trên khung nên tô mờ vùng đó để người soạn
          tránh đặt nội dung ở đây. */}
      {!play && head && (
        <div
          className="lt-lesson__menuzone"
          data-testid="task-menu-zone"
          data-head="1"
          aria-hidden="true"
          style={{
            left: box.x,
            top: box.y,
            width: box.w,
            height: headH,
            borderRadius: `${radius}px ${radius}px 0 0`,
            background: colorOf(course.theme, 'overlay'),
          }}
        />
      )}
      {!play && !head && (
        <div
          className="lt-lesson__menuzone"
          data-testid="task-menu-zone"
          aria-hidden="true"
          style={{
            right: course.frame.w - (box.x + box.w) + L.menuInset,
            top: closeTop,
            width: size * 3 + gap * 2,
            height: size,
            borderRadius: size / 2,
            background: colorOf(course.theme, 'overlay'),
          }}
        />
      )}
      {play && head && (
        <div
          className="lt-lesson__header"
          data-testid="lesson-header"
          data-info={play.info ?? undefined}
          style={{ left: box.x, top: box.y, width: box.w, ...headerStyle(course, gap) }}
        >
          {tag && !play.headOff && <HeaderTag course={course} text={tag.text} icon={tag.icon} />}
          {tag?.name && !play.headOff && <HeaderName course={course} name={tag.name} />}
          <div
            className="lt-lesson__taskmenu lt-lesson__taskmenu--head"
            role="toolbar"
            aria-label="Menu Task"
            data-testid="task-menu"
            style={{ height: size, gap }}
          >
            {menuItems}
          </div>
        </div>
      )}
      {play && !head && (
        <div
          className="lt-lesson__taskmenu"
          role="toolbar"
          aria-label="Menu Task"
          data-testid="task-menu"
          style={{
            right: course.frame.w - (box.x + box.w) + L.menuInset,
            top: closeTop,
            height: size,
            gap,
          }}
        >
          {menuItems}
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
        style={{ ...circle(), left: L.rightX - size / 2, top: closeTop }}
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
          top: numsTop,
          maxHeight: numsH,
          padding: pad,
          gap: pad,
          borderRadius: colRadius,
          background: tasks.length ? menuBg : 'transparent',
        }}
      >
        {tasks.map((t, i) => {
          const shared = !!t.task?.shared;
          const on = shared
            ? play
              ? sharedOn === t.id
              : t.id === current && !editing
            : t.id === current && !play?.info && !editing;
          const mark = marks[i];
          return (
            <button
              key={t.id}
              type="button"
              className="lt-lesson__num"
              data-chrome
              data-testid="lesson-num"
              data-task={t.id}
              data-hidden-task={t.task?.hidden ? '1' : undefined}
              data-shared={shared ? '1' : undefined}
              data-mark={mark.kind === 'num' ? String(mark.n) : mark.icon}
              aria-label={
                mark.kind === 'num' ? `Task ${mark.n}: ${t.name}` : `${mark.label}: ${t.name}`
              }
              aria-current={on}
              aria-pressed={shared && play ? on : undefined}
              title={mark.kind === 'num' ? t.name : `${markText(mark)} · ${t.name}`}
              onClick={() => onTask?.(t.id)}
              style={{
                fontFamily: font,
                fontWeight: theme.tokens.weight?.button ?? 700,
                width: num,
                height: num,
                // Thang mới (mốc 10 đợt 18): số Task là vai trò Nhãn, không quá nửa ô số.
                fontSize: numType
                  ? Math.min(roleSize(numType, 'label') * u, num * 0.5)
                  : textPx(theme.tokens.text?.M?.pct ?? 50),
                borderRadius: round ? '50%' : radius * 0.4,
                background: on ? activeBg : 'transparent',
                color: on ? activeText : menuText,
                padding: mark.kind === 'icon' ? size * 0.24 : undefined,
              }}
            >
              {mark.kind === 'num' ? mark.n : <LectureIcon name={mark.icon} />}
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
  // Đợt 20: course mới có header; Lesson plan bắt đầu dưới header, Take note dùng header làm thanh soạn.
  const head = hasHeader(lesson);
  const pad = (tk.framePad ?? 0) * u;
  return (
    <div
      className="lt-lesson__panel"
      role="region"
      aria-label={label}
      data-testid="lesson-info"
      data-info={which}
      data-doc-link-area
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
        // Đồng bộ 10, D4.3c: liên kết trong Take note cũng mở được (Ctrl + bấm khi đang gõ).
        <DocLinkHost theme={theme}>
          <TakeNotePane course={course} lesson={lesson} notes={notes} pad={pad} head={head} />
        </DocLinkHost>
      ) : (
        <div
          className="lt-doc"
          style={{
            padding: pad,
            paddingTop: head ? headerPx(course) + Math.max(pad, 20 * u) : pad,
          }}
        >
          {body.trim() ? (
            <DocLinkHost theme={theme}>
              <DocContent course={course} body={body} />
            </DocLinkHost>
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
  const reserve = hasHeader(lesson) ? headerPx(course) : TASK_MENU_RESERVE * u;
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
      <div
        className="lt-close"
        style={{ left: box.x + box.w - size - pad, top: box.y + reserve + pad }}
      >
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

/**
 * Khung phóng to Block khi dạy (đợt 23): khung nổi cỡ khung bài học, trên cùng là header của Task (hộp
 * `[Task x]` + tên, không có nút menu Task; ‹ › đi qua các Block có nút của cùng Task), dưới là Block phóng đều,
 * căn giữa. Block vẽ lại từ cùng dữ liệu và cùng trạng thái lúc dạy (bản trên trang ẩn đi). Đóng bằng ✕ của menu
 * phải, bấm vùng tối hoặc Esc.
 */
export function BlockZoom({
  course,
  lesson,
  tag,
  name,
  block,
  size,
  ctx,
  onClose,
  onPrev,
  onNext,
}: {
  course: Course;
  lesson: Layer;
  /** Hộp nhận diện của Task (chữ hoặc icon). */
  tag: { text: string; icon?: string };
  name: string;
  block: Obj;
  /** Cỡ Block đo được trên trang (đơn vị logic). */
  size: { w: number; h: number };
  /** Ngữ cảnh vẽ của Task (cùng trạng thái, cùng bậc cỡ chữ và mật độ). */
  ctx: ViewCtx;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const theme = course.theme;
  const tk = tokensOf(course);
  const u = unit(course.frame);
  const { w, h } = course.frame;
  const { box, radius, bg } = lessonBounds(course, lesson);
  const L = lessonLayout(course.frame);
  const headH = headerPx(course);
  const pad = Math.max((tk.framePad ?? 0) * u, 20 * u);
  const area = {
    x: box.x + pad,
    y: box.y + headH + pad,
    w: Math.max(1, box.w - pad * 2),
    h: Math.max(1, box.h - headH - pad * 2),
  };
  const bw = Math.max(1, size.w);
  const bh = Math.max(1, size.h);
  const k = Math.min(area.w / bw, area.h / bh, 4);
  const round = radius ? ` round ${radius}px` : '';
  const menuText = colorOf(theme, tk.menuText, 'ink');
  const btn = L.btn * 0.8;
  const nav = (dir: 'left' | 'right', fn: (() => void) | undefined, label: string) => (
    <button
      type="button"
      className="lt-btn"
      data-testid={dir === 'left' ? 'bzoom-prev' : 'bzoom-next'}
      aria-label={label}
      title={label}
      disabled={!fn}
      onClick={fn}
      style={{
        width: btn,
        height: btn,
        padding: btn * 0.24,
        borderRadius: '50%',
        background: 'transparent',
        color: menuText,
      }}
    >
      <LectureIcon name={dir} />
    </button>
  );
  return (
    <div
      className="lt-lesson__float"
      role="dialog"
      aria-label={`Phóng to: ${block.name}`}
      data-testid="block-zoom-frame"
      data-block={block.id}
      style={{
        clipPath: `inset(${box.y}px ${w - box.x - box.w}px ${h - box.y - box.h}px ${box.x}px${round})`,
      }}
    >
      <div
        className="lt-lesson__floatdim"
        data-testid="bzoom-dim"
        onClick={onClose}
        style={{ background: colorOf(theme, 'overlay'), opacity: 0.8 }}
      />
      <div
        className="lt-lesson__panel"
        style={{
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
          borderRadius: radius,
          background: bg,
        }}
      />
      <div
        className="lt-bzoom__head"
        data-testid="bzoom-head"
        style={{ left: box.x, top: box.y, width: box.w, ...headerStyle(course, L.gap) }}
      >
        <HeaderTag course={course} text={tag.text} icon={tag.icon} />
        {headName(tag.text, name) && <HeaderName course={course} name={name} />}
        {(onPrev || onNext) && (
          <span className="lt-bzoom__nav" style={{ gap: L.gap }}>
            {nav('left', onPrev, 'Block trước')}
            {nav('right', onNext, 'Block sau')}
          </span>
        )}
      </div>
      <div
        className="lt-bzoom__body"
        data-testid="bzoom-body"
        style={{
          left: area.x + (area.w - bw * k) / 2,
          top: area.y + (area.h - bh * k) / 2,
          width: bw,
          height: bh,
          transform: `scale(${k})`,
        }}
      >
        <ObjectView
          obj={{ ...block, x: 0, y: 0, w: bw, h: bh, free: true, rot: 0 }}
          parent={null}
          ctx={{ ...ctx, zoomable: undefined, zoomHidden: null }}
        />
      </div>
    </div>
  );
}
