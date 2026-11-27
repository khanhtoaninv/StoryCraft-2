import { describe, expect, it } from 'vitest';
import sample from '../../docs/vi-du/course-mau.json';
import { DEFAULT_THEME, WARM_THEME } from '../lecture/theme';
import { newCourse } from './courseOps';
import { renderTheme, withSystemTheme } from './systemTheme';
import type { Course, Theme } from './types';
import { validateCourse } from './validate';

const system = (base: number): Theme => {
  const t = structuredClone(WARM_THEME);
  (t.tokens.type as { base: number }).base = base;
  return t;
};

describe('theme chung của hệ thống', () => {
  it('bài mới: màu, phông, cỡ gốc theo theme chung', () => {
    const c = newCourse('Mới', '16:9', DEFAULT_THEME);
    const out = withSystemTheme(c, system(48));
    expect(out.theme.id).toBe('default');
    expect((out.theme.tokens.type as { base: number }).base).toBe(48);
    expect(c.theme.id).toBe('soft-mono');
    const v = validateCourse(out);
    expect(v.ok ? [] : v.errors).toEqual([]);
  });
  it('dữ liệu bài cũ: đổi màu, phông nhưng giữ cỡ S / M / L / XL', () => {
    const own = structuredClone(DEFAULT_THEME);
    delete own.tokens.type;
    own.tokens.text = { ...own.tokens.text, L: { pct: 99, line: 1.2 } };
    const t = renderTheme(system(56), own);
    expect(t.tokens.type).toBeUndefined();
    expect(t.tokens.text?.L?.pct).toBe(99);
    expect(t.tokens.color).toEqual(WARM_THEME.tokens.color);
    expect(validateCourse(withSystemTheme(sample as unknown as Course, system(40))).ok).toBe(true);
  });
  it('không có theme chung (dùng trên máy) hoặc trùng theme thì giữ nguyên bài', () => {
    const c = newCourse('Mới', '16:9', DEFAULT_THEME);
    expect(withSystemTheme(c, null)).toBe(c);
    expect(withSystemTheme(c, DEFAULT_THEME)).toBe(c);
  });
});
