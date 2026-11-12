import { describe, expect, it } from 'vitest';
import { newLayer } from '../core/courseOps';
import type { Theme } from '../core/types';
import { ambientOf, pressSoundOf, sceneList, sceneOf } from './Scene';
import { BUILTIN_THEMES, checkTheme, DEFAULT_THEME } from './theme';

const ocean = BUILTIN_THEMES.find((t) => t.id === 'ocean')!;
const withTokens = (patch: Record<string, unknown>): Theme => ({
  ...DEFAULT_THEME,
  tokens: { ...DEFAULT_THEME.tokens, ...patch },
});

describe('cảnh nền, nền động, âm bấm của theme', () => {
  it('theme mặc định: không có cảnh nền, không nền động, âm bấm "click"', () => {
    expect(sceneList(DEFAULT_THEME)).toEqual([]);
    expect(ambientOf(DEFAULT_THEME)).toBe('none');
    expect(pressSoundOf(DEFAULT_THEME)).toBe('click');
  });
  it('theme Biển đêm: có cảnh nền, nền động bong bóng, âm bấm "pop", vẫn qua kiểm theme', () => {
    expect(sceneList(ocean).map((s) => s.id)).toEqual(['deep', 'waves', 'dots']);
    expect(ambientOf(ocean)).toBe('bubbles');
    expect(pressSoundOf(ocean)).toBe('pop');
    expect(checkTheme(ocean).ok).toBe(true);
  });
  it('mục cảnh nền sai cấu trúc bị bỏ qua; giá trị lạ coi như không có', () => {
    const t = withTokens({
      scene: {
        list: [{ id: 'a', name: 'A', kind: 'la' }, null, { id: 'b', name: 'B', kind: 'dots' }],
      },
      motion: { ambient: 'la', pressSound: 'la' },
    });
    expect(sceneList(t).map((s) => s.id)).toEqual(['b']);
    expect(ambientOf(t)).toBe('none');
    expect(pressSoundOf(t)).toBe('none');
  });
  it('cảnh nền chỉ áp cho layer nền và chỉ khi theme có cảnh đó', () => {
    const base = { ...newLayer(true, 'Nền'), media: { scene: 'waves' } };
    const sub = { ...newLayer(false, 'Phụ'), media: { scene: 'waves' } };
    expect(sceneOf(base, ocean)?.id).toBe('waves');
    expect(sceneOf(sub, ocean)).toBeNull();
    expect(sceneOf(base, DEFAULT_THEME)).toBeNull();
    expect(sceneOf({ ...base, media: null }, ocean)).toBeNull();
  });
});
