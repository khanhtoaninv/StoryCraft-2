import { describe, expect, it } from 'vitest';
import warm from '../lecture/themes/am-ap.json';
import soft from '../../docs/theme-mac-dinh.json';
import { markTokens } from './markColors';
import type { Theme } from './types';

describe('màu icon của khung Ảnh', () => {
  it('Soft Mono: xanh, đỏ, xanh lá lấy từ token có sắc đó', () => {
    expect(markTokens(soft as unknown as Theme)).toEqual({
      blue: 'accent',
      red: 'danger',
      green: 'success',
    });
  });
  it('Ấm áp: mỗi sắc một token riêng', () => {
    const t = markTokens(warm as unknown as Theme);
    expect(t.blue).toBe('primary');
    expect(t.red).toBe('danger');
    expect(new Set(Object.values(t)).size).toBe(3);
  });
});
