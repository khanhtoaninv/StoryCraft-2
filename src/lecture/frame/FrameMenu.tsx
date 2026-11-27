// Menu của khung tương tác (SPEC §11.7): hàng nút ở góc phải trên, theo theme bài giảng.
import type { Course } from '../../core/types';
import { colorOf, fontFamily, unit } from '../theme';
import type { FrameCommand } from './types';

export function FrameMenu({
  course,
  commands,
  onRun,
}: {
  course: Course;
  commands: FrameCommand[];
  onRun: (id: string) => void;
}) {
  const theme = course.theme;
  const u = unit(course.frame);
  const radius = (theme.tokens.radius.card ?? 0) * u * 0.5;
  const groups = [...new Set(commands.map((c) => c.group))];
  return (
    <div
      className="lt-framemenu"
      role="toolbar"
      aria-label="Menu khung"
      data-testid="frame-menu"
      style={{
        top: 36 * u,
        right: 40 * u,
        gap: 14 * u,
        fontFamily: fontFamily(theme.tokens.font.body),
      }}
    >
      {groups.map((g) => (
        <div
          key={g}
          className="lt-framemenu__group"
          style={{
            borderRadius: radius,
            background: colorOf(theme, 'card'),
            boxShadow: `0 0 0 ${2 * u}px ${colorOf(theme, 'line')}`,
          }}
        >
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
                  height: 60 * u,
                  minWidth: 60 * u,
                  padding: `0 ${18 * u}px`,
                  borderRadius: radius,
                  fontSize: 26 * u,
                  fontWeight: 700,
                  background: c.active ? colorOf(theme, 'primary') : 'transparent',
                  color: colorOf(theme, c.active ? 'onPrimary' : 'ink'),
                }}
              >
                {c.label}
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}
