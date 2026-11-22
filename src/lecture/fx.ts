// Hiệu ứng của đối tượng bài giảng (SPEC §2.4 fx, §10.2). Tôn trọng prefers-reduced-motion.
import type { Theme } from '../core/types';

/** Loại nút: mặc định có hiệu ứng nhún khi bấm (theo theme), đổi hoặc tắt được. */
export const PRESS_DEFAULT: ReadonlySet<string> = new Set(['button', 'audio', 'icon', 'video']);
export const PRESS_FX = ['theme', 'sink', 'slide', 'clay', 'scale', 'none'] as const;
export const ENTER_FX = [
  'none',
  'fade',
  'up',
  'down',
  'left',
  'right',
  'zoom',
  'pop',
  'flip',
] as const;
export const EMPHASIS_FX = ['theme', 'pulse', 'shake', 'bounce', 'flash', 'tada'] as const;

const EMPHASIS: Record<string, Keyframe[]> = {
  pulse: [{ scale: '1' }, { scale: '1.1' }, { scale: '1' }],
  shake: [
    { translate: '0 0' },
    { translate: '-12px 0' },
    { translate: '12px 0' },
    { translate: '-7px 0' },
    { translate: '7px 0' },
    { translate: '0 0' },
  ],
  bounce: [
    { translate: '0 0' },
    { translate: '0 -28px' },
    { translate: '0 0' },
    { translate: '0 -12px' },
    { translate: '0 0' },
  ],
  flash: [{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }],
  tada: [
    { scale: '1', rotate: '0deg' },
    { scale: '0.92', rotate: '-4deg' },
    { scale: '1.12', rotate: '4deg' },
    { scale: '1.12', rotate: '-4deg' },
    { scale: '1', rotate: '0deg' },
  ],
};

/**
 * Có giảm chuyển động không: theo hệ điều hành, trừ khi người dùng chọn trong app
 * (`data-motion` trên thẻ gốc: "reduce" = luôn giảm, "full" = không giảm).
 */
export const reducedMotion = () => {
  const pref =
    typeof document !== 'undefined' ? document.documentElement.dataset.motion : undefined;
  if (pref === 'reduce') return true;
  if (pref === 'full') return false;
  return (
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  );
};

/** Tên hiệu ứng nhấn mạnh thực: "theme" lấy theo token chuyển động của theme. */
export function emphasisName(name: string, theme: Theme): string {
  const n =
    name === 'theme'
      ? String((theme.tokens.motion as { emphasis?: string } | undefined)?.emphasis ?? 'pulse')
      : name;
  return n in EMPHASIS ? n : 'pulse';
}

/** Phát hiệu ứng nhấn mạnh trên phần tử của đối tượng. Trả về tên đã phát (null nếu bỏ qua). */
export function playEmphasis(el: Element, name: string, theme: Theme): string | null {
  const n = emphasisName(name, theme);
  (el as HTMLElement).dataset.emph = n;
  if (reducedMotion() || typeof el.animate !== 'function') return null;
  el.animate(EMPHASIS[n], { duration: 600, easing: 'ease-in-out' });
  return n;
}
