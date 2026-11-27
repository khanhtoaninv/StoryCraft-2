// Phần khung quanh nội dung của tài nguyên tương tác (SPEC §11.7), theo theme bài giảng: header (tên và menu,
// đường kẻ ngang), biểu tượng khi thân trống, cụm chuyển trang ở hàng chân.
import type { Course } from '../../core/types';
import { docSizes } from '../FloatView';
import { LectureIcon } from '../icons';
import { colorOf, fontFamily, unit } from '../theme';
import { BAR_H, BAR_Y, HEAD_LINE, PAGER_W } from './audioFrame';
import type { FrameCommand } from './types';

export function FrameMenu({
  course,
  commands,
  onRun,
  empty,
  pages,
  onStep,
}: {
  course: Course;
  commands: FrameCommand[];
  onRun: (id: string) => void;
  /** Thân không hiện gì: vẽ biểu tượng âm thanh. */
  empty: boolean;
  pages: { at: number; count: number };
  onStep: (dir: 'prev' | 'next') => void;
}) {
  const theme = course.theme;
  const u = unit(course.frame);
  const line = colorOf(theme, 'line');
  const pill = {
    borderRadius: 999,
    background: colorOf(theme, 'card'),
    boxShadow: `0 0 0 ${2 * u}px ${line}`,
  };
  const groups = [...new Set(commands.map((c) => c.group))];
  const arrow = (dir: 'prev' | 'next', disabled: boolean) => (
    <button
      type="button"
      className="lt-btn"
      aria-label={dir === 'prev' ? 'Trang trước' : 'Trang sau'}
      title={dir === 'prev' ? 'Trang trước' : 'Trang sau'}
      disabled={disabled}
      data-testid={`frame-page-${dir}`}
      onClick={() => onStep(dir)}
      style={{ ...pill, width: 56 * u, height: 56 * u, padding: 14 * u, color: 'inherit' }}
    >
      <LectureIcon name={dir === 'prev' ? 'left' : 'right'} />
    </button>
  );
  return (
    <>
      <div
        className="lt-framehead"
        data-testid="frame-head"
        style={{
          top: 0,
          left: 40 * u,
          right: 40 * u,
          height: HEAD_LINE * u,
          gap: 24 * u,
          color: colorOf(theme, 'ink'),
          fontFamily: fontFamily(theme.tokens.font.body),
        }}
      >
        <h1
          className="lt-framehead__title"
          data-testid="frame-title"
          title={course.title}
          style={{ fontSize: Math.min(docSizes(course).p * 1.25, 52 * u), fontWeight: 700 }}
        >
          {course.title}
        </h1>
        <div
          className="lt-framemenu"
          role="toolbar"
          aria-label="Menu khung"
          data-testid="frame-menu"
          style={{ gap: 10 * u }}
        >
          {groups.map((g) => (
            <div key={g} className="lt-framemenu__group" style={pill}>
              {commands
                .filter((c) => c.group === g)
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="lt-btn lt-framemenu__btn"
                    data-testid={`frame-${c.id}`}
                    aria-pressed={c.active === undefined ? undefined : c.active}
                    title={c.title ?? c.label}
                    aria-label={c.title ?? c.label}
                    disabled={c.disabled}
                    onClick={() => onRun(c.id)}
                    style={{
                      height: 56 * u,
                      minWidth: 56 * u,
                      gap: 8 * u,
                      padding: `0 ${13 * u}px`,
                      borderColor: line,
                      fontSize: 20 * u,
                      fontWeight: 600,
                      background: c.active ? colorOf(theme, 'primary') : 'transparent',
                      color: colorOf(theme, c.active ? 'onPrimary' : 'ink'),
                    }}
                  >
                    {c.icon && (
                      <span
                        className="lt-framemenu__icon"
                        style={{ width: 22 * u, height: 22 * u }}
                      >
                        <LectureIcon name={c.icon} />
                      </span>
                    )}
                    {c.label}
                  </button>
                ))}
            </div>
          ))}
        </div>
      </div>
      <div
        className="lt-frameline"
        aria-hidden="true"
        data-testid="frame-line"
        style={{
          top: HEAD_LINE * u,
          left: 40 * u,
          right: 40 * u,
          height: 2 * u,
          background: line,
        }}
      />
      {empty && (
        <div className="lt-frameempty" data-testid="frame-empty">
          <span style={{ width: 240 * u, height: 240 * u, color: colorOf(theme, 'ink') }}>
            <LectureIcon name="volume" />
          </span>
        </div>
      )}
      {pages.count > 1 && (
        <div
          className="lt-framepager"
          role="group"
          aria-label="Chuyển trang"
          style={{
            top: BAR_Y * u,
            right: 40 * u,
            width: PAGER_W * u,
            height: BAR_H * u,
            gap: 14 * u,
            color: colorOf(theme, 'ink'),
          }}
        >
          {arrow('prev', pages.at <= 0)}
          {Array.from({ length: pages.count }, (_, i) => (
            <span
              key={i}
              className="lt-framepager__dot"
              aria-hidden="true"
              style={{
                width: 14 * u,
                height: 14 * u,
                background: i === pages.at ? colorOf(theme, 'primary') : line,
              }}
            />
          ))}
          <span className="lt-sr" data-testid="play-count">
            {pages.at + 1} / {pages.count}
          </span>
          {arrow('next', pages.at >= pages.count - 1)}
        </div>
      )}
    </>
  );
}
