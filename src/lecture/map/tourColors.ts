// Màu điểm trên bản đồ Map tour theo token theme (SPEC §11.7 "Map tour: khi dạy", §7.6): điểm thường sắc xanh,
// điểm có quiz sắc đỏ.
import type { CSSProperties } from 'react';
import { markTokens } from '../../core/markColors';
import type { Theme } from '../../core/types';
import { colorOf } from '../theme';

export function tourColors(theme: Theme): CSSProperties {
  const c = (name: string, back: string) => colorOf(theme, name, back);
  const hue = markTokens(theme);
  const on = (token: string) => c(`on${token[0].toUpperCase()}${token.slice(1)}`, 'card');
  return {
    '--mt-plain': c(hue.blue, 'ink'),
    '--mt-onPlain': on(hue.blue),
    '--mt-quiz': c(hue.red, 'ink'),
    '--mt-onQuiz': on(hue.red),
    '--mt-edge': c('card', 'paper'),
    '--mt-ink': c('ink', 'ink'),
    '--mt-shade': c('ink', 'ink'),
    '--mt-now': c('accent', 'primary'),
    '--mt-done': c('success', 'primary'),
    '--mt-onDone': c('onSuccess', 'card'),
  } as CSSProperties;
}
