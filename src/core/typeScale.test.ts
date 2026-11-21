// Mốc 10 đợt 14 (SPEC §7.5): thang chữ theo vai trò.
import { describe, expect, it } from 'vitest';
import defaultTheme from '../../docs/theme-mac-dinh.json';
import amAp from '../lecture/themes/am-ap.json';
import ocean from '../lecture/themes/ocean.json';
import type { Theme } from './types';
import {
  boxSize,
  boxSteps,
  DEFAULT_TYPE,
  DENSITIES,
  discasBase,
  roleSize,
  TYPE_BASES,
  TYPE_ROLES,
  typeOf,
  usesTypeScale,
} from './typeScale';

const withBase = (base: number) => ({ ...DEFAULT_TYPE, base });

describe('thang chữ (kế hoạch mục 3)', () => {
  it('gốc 32, mật độ Vừa: đúng bảng', () => {
    const t = DEFAULT_TYPE;
    const got = Object.fromEntries(TYPE_ROLES.map((r) => [r, Math.round(roleSize(t, r))]));
    expect(got).toEqual({
      lg: 80,
      h1: 60,
      h2: 48,
      h3: 40,
      em: 32,
      body: 32,
      cmd: 29,
      label: 27,
      aux: 24,
    });
  });
  it('mọi vai trò × 4 mức × 4 gốc: không dưới sàn, thứ bậc không đảo', () => {
    for (const b of TYPE_BASES)
      for (const d of DENSITIES) {
        const t = withBase(b);
        const sizes = TYPE_ROLES.map((r) => roleSize(t, r, d));
        TYPE_ROLES.forEach((r, i) => expect(sizes[i]).toBeGreaterThanOrEqual(t.roles[r].min));
        for (let i = 1; i < sizes.length; i++)
          expect(sizes[i - 1]).toBeGreaterThanOrEqual(sizes[i]);
      }
  });
  it('mật độ lớn hơn thì chữ không nhỏ hơn; tiêu đề co chậm hơn thân', () => {
    const t = withBase(48);
    for (const r of TYPE_ROLES) {
      const s = DENSITIES.map((d) => roleSize(t, r, d));
      for (let i = 1; i < s.length; i++) expect(s[i - 1]).toBeGreaterThanOrEqual(s[i]);
    }
    const ratio = (r: (typeof TYPE_ROLES)[number]) =>
      roleSize(t, r, 'compact') / roleSize(t, r, 'normal');
    expect(ratio('h1')).toBeGreaterThan(ratio('body'));
  });
  it('gốc lớn hơn thì mọi vai trò không nhỏ hơn', () => {
    for (const r of TYPE_ROLES)
      for (let i = 1; i < TYPE_BASES.length; i++)
        expect(roleSize(withBase(TYPE_BASES[i]), r)).toBeGreaterThanOrEqual(
          roleSize(withBase(TYPE_BASES[i - 1]), r),
        );
  });
});

describe('theme', () => {
  it('ba theme có sẵn có `type` đúng thang mặc định, gốc 32', () => {
    for (const th of [defaultTheme, amAp, ocean] as unknown as Theme[]) {
      expect(usesTypeScale(th)).toBe(true);
      expect(typeOf(th)).toEqual(DEFAULT_TYPE);
    }
  });
  it('theme chưa có `type` (course cũ) thì không dùng thang mới', () => {
    const old = structuredClone(defaultTheme) as unknown as Theme;
    delete (old.tokens as Record<string, unknown>).type;
    expect(typeOf(old)).toBeNull();
  });
  it('khóa thiếu lấy theo thang mặc định', () => {
    const th = { tokens: { type: { base: 40 } } } as unknown as Theme;
    expect(typeOf(th)?.roles.body).toEqual(DEFAULT_TYPE.roles.body);
    expect(typeOf(th)?.base).toBe(40);
  });
});

describe('chế độ 2 (theo khối chứa)', () => {
  it('bậc có 24, 30 và các vai trò', () => {
    expect(boxSteps(DEFAULT_TYPE)).toEqual([24, 27, 29, 30, 32, 40, 48, 60, 80]);
  });
  it('không quá 0,45 chiều cao khối, vừa bề ngang', () => {
    // Nút 360 × 110, chữ "Start": 0,45 × 110 = 49,5 → 48.
    expect(boxSize(DEFAULT_TYPE, 'Start', { w: 360, h: 110 }, 16)).toBe(48);
    // Chữ dài trong nút hẹp: co theo bề ngang.
    const s = boxSize(DEFAULT_TYPE, 'Check your answers now', { w: 360, h: 110 }, 16);
    expect(s * 0.56 * 22).toBeLessThanOrEqual(360 - 32);
    // Khối quá nhỏ: bậc nhỏ nhất.
    expect(boxSize(DEFAULT_TYPE, 'Rất dài rất dài rất dài', { w: 60, h: 30 })).toBe(24);
  });
});

describe('gợi ý phòng học (AVIXA DISCAS)', () => {
  it('ví dụ', () => {
    expect(discasBase(75, 7)).toEqual({ need: 56, base: 56 });
    expect(discasBase(100, 8)).toEqual({ need: 48, base: 48 });
    expect(discasBase(65, 5)).toEqual({ need: 46, base: 48 });
    expect(discasBase(55, 2.5).base).toBe(32);
    expect(discasBase(65, 12).base).toBe(56);
  });
});
