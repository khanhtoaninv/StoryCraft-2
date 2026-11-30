// Phần khung quanh nội dung của tài nguyên tương tác (SPEC §11.7), theo theme bài giảng: header (tên và menu,
// đường kẻ ngang), biểu tượng khi thân trống, cụm chuyển trang ở hàng chân.
import type { Course } from '../../core/types';
import { DEFAULT_TYPE, roleSize, typeOf } from '../../core/typeScale';
import { LectureIcon } from '../icons';
import { colorOf, fontFamily, unit } from '../theme';
import { AUDIO_DENSITY, BAR_H, BAR_Y, HEAD_LINE, PAGER_W } from './audioFrame';
import { longPress } from './holdTip';
import { Tip } from './tip';
import type { FrameCommand, FramePicture } from './types';

export function FrameMenu({
  course,
  commands,
  onRun,
  empty,
  pages,
  onStep,
  picture,
  onPicture,
  bare,
  subtitle,
  noPager,
}: {
  /** Video đang phóng to: ẩn header và cụm chuyển trang. */
  bare?: boolean;
  /** Dòng phụ dưới tên bài. */
  subtitle?: string;
  noPager?: boolean;
  course: Course;
  commands: FrameCommand[];
  onRun: (id: string) => void;
  /** Thân không hiện gì: vẽ biểu tượng âm thanh. */
  empty: boolean;
  pages: { at: number; count: number };
  onStep: (dir: 'prev' | 'next') => void;
  /** Ảnh đang thấy: bấm vào để phóng to che cả khung. */
  picture: FramePicture | null;
  onPicture: (p: FramePicture) => void;
}) {
  const theme = course.theme;
  const u = unit(course.frame);
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  const size = (role: 'h3' | 'label') => roleSize(type, role, type.density[AUDIO_DENSITY]) * u;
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
  if (bare) return null;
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
        <div className="lt-framehead__name">
          <h1
            className="lt-framehead__title"
            data-testid="frame-title"
            title={course.title}
            style={{
              fontSize: size('h3'),
              fontWeight: type.roles.h3.w,
              lineHeight: subtitle ? 1.2 : type.roles.h3.line,
            }}
          >
            {course.title}
          </h1>
          {subtitle && (
            <p data-testid="frame-subtitle" style={{ fontSize: size('label') * 0.85 }}>
              {subtitle}
            </p>
          )}
        </div>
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
                .map((c) =>
                  c.counter ? (
                    <span
                      key={c.id}
                      className="lt-framemenu__count"
                      data-testid={`frame-${c.id}`}
                      style={{
                        minWidth: 110 * u,
                        fontSize: size('label'),
                        fontWeight: type.roles.h3.w,
                      }}
                    >
                      {c.label}
                    </span>
                  ) : (
                    <button
                      key={c.id}
                      type="button"
                      className="lt-btn lt-framemenu__btn lt-tipped"
                      {...longPress}
                      data-testid={`frame-${c.id}`}
                      aria-pressed={c.active === undefined ? undefined : c.active}
                      aria-label={c.title ?? c.label}
                      disabled={c.disabled}
                      onClick={() => onRun(c.id)}
                      style={{
                        height: 56 * u,
                        minWidth: 56 * u,
                        padding: `0 ${13 * u}px`,
                        borderColor: line,
                        fontSize: size('label'),
                        fontWeight: type.roles.label.w,
                        background: c.active ? colorOf(theme, 'primary') : 'transparent',
                        color: colorOf(theme, c.active ? 'onPrimary' : 'ink'),
                      }}
                    >
                      {/* Nút chỉ có icon (A− A A+ là ký hiệu chữ); tên hiện khi rê chuột / nhấn giữ. */}
                      {c.icon ? (
                        <span
                          className="lt-framemenu__face"
                          style={{ width: 28 * u, height: 28 * u }}
                        >
                          <LectureIcon name={c.icon} />
                        </span>
                      ) : (
                        <span className="lt-framemenu__face">{c.label}</span>
                      )}
                      {c.text && (
                        <span className="lt-framemenu__text" style={{ marginLeft: 8 * u }}>
                          {c.label}
                        </span>
                      )}
                      {!c.text && <Tip theme={theme} u={u} text={c.title ?? c.label} />}
                    </button>
                  ),
                )}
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
      {picture && (
        <button
          type="button"
          className="lt-framepic"
          aria-label="Phóng to ảnh"
          data-testid="frame-picture"
          onClick={() => onPicture(picture)}
          style={{
            left: picture.x,
            top: picture.y,
            width: picture.w,
            height: picture.h,
            borderRadius: (theme.tokens.radius.card ?? 0) * u,
          }}
        />
      )}
      {empty && (
        <div className="lt-frameempty" data-testid="frame-empty">
          <span style={{ width: 240 * u, height: 240 * u, color: colorOf(theme, 'ink') }}>
            <LectureIcon name="volume" />
          </span>
        </div>
      )}
      {!noPager && pages.count > 1 && (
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
