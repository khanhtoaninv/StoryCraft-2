// Mốc 10 đợt 14 (SPEC §7.5): thang chữ theo vai trò.
import { describe, expect, it } from 'vitest';
import defaultTheme from '../../docs/theme-mac-dinh.json';
import amAp from '../lecture/themes/am-ap.json';
import ocean from '../lecture/themes/ocean.json';
import type { Obj, Theme } from './types';
import {
  boxSize,
  boxSteps,
  DEFAULT_TYPE,
  dynTrack,
  DENSITIES,
  discasBase,
  isDocLayer,
  nearestRole,
  roleSize,
  roleLook,
  roleSizes,
  shiftDensity,
  STEP_MIN,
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

describe('mật độ tự động (đợt 17)', () => {
  const ob = (type: string, parent: string | null = null) =>
    ({ id: Math.random().toString(36), type, parent, x: 0, y: 0, w: 1, h: 1 }) as Obj;
  it('trang tài liệu: Task luôn; layer thường khi Block có ≥ 2 chữ hoặc ≥ 3 đối tượng chữ', () => {
    const base = { id: 'l', name: 'l', base: false } as const;
    expect(isDocLayer({ ...base, kind: 'task', objects: [] })).toBe(true);
    expect(isDocLayer({ ...base, kind: 'normal', objects: [ob('text'), ob('image')] })).toBe(false);
    expect(
      isDocLayer({ ...base, kind: 'normal', objects: [ob('text'), ob('text'), ob('quizCard')] }),
    ).toBe(true);
    const b = { ...ob('block'), id: 'b' };
    expect(
      isDocLayer({ ...base, kind: 'normal', objects: [b, ob('text', 'b'), ob('text', 'b')] }),
    ).toBe(true);
    expect(
      isDocLayer({ ...base, kind: 'audio', objects: [ob('text'), ob('text'), ob('text')] }),
    ).toBe(false);
  });
  it('A− / A+ dời mật độ một bậc, giữ trong 4 mức', () => {
    expect(shiftDensity('normal', 1)).toBe('airy');
    expect(shiftDensity('normal', -1)).toBe('compact');
    expect(shiftDensity('airy', 2)).toBe('airy');
    expect(shiftDensity('compact', -3)).toBe('tight');
  });
  it('vai trò theo mật độ: Rất gọn nhỏ hơn Vừa, không dưới sàn', () => {
    // Đợt 24: Thân ở Rất gọn được nâng từ 26 lên 28,04 để giữ khoảng bậc với Lệnh.
    expect(roleSize(DEFAULT_TYPE, 'body', 'tight')).toBeCloseTo(28.04, 1);
    expect(roleSize(DEFAULT_TYPE, 'h1', 'airy')).toBeGreaterThan(60);
  });
});

describe('đợt 24: khoảng bậc tối thiểu, khoảng dòng, chữ chiếu xa', () => {
  const ORDER = ['aux', 'label', 'cmd', 'body', 'h3', 'h2', 'h1', 'lg'] as const;
  it('P1: mọi gốc × mọi mật độ, mỗi bậc ≥ bậc dưới × hệ số tối thiểu', () => {
    for (const b of TYPE_BASES)
      for (const d of DENSITIES) {
        const sz = roleSizes(withBase(b), d);
        for (let i = 1; i < ORDER.length; i++)
          expect(sz[ORDER[i]], `${b}/${d}/${ORDER[i]}`).toBeGreaterThanOrEqual(
            sz[ORDER[i - 1]] * (STEP_MIN[ORDER[i]] ?? 1) - 0.011,
          );
      }
  });
  it('P1: Thoáng và Vừa ở gốc 32 không đổi so với bảng cũ', () => {
    const r = (d: 'airy' | 'normal') =>
      Object.fromEntries(TYPE_ROLES.map((k) => [k, Math.round(roleSize(DEFAULT_TYPE, k, d))]));
    expect(r('normal')).toEqual({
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
    expect(r('airy').body).toBe(37);
  });
  it('P1: Gọn ở gốc 32, Nhãn không còn bằng Phụ', () => {
    const sz = roleSizes(DEFAULT_TYPE, 'compact');
    expect(sz.label).toBeGreaterThan(sz.aux);
    expect(sz.cmd).toBeGreaterThan(sz.label);
    expect(sz.body).toBeGreaterThan(sz.cmd);
  });
  it('P2: khoảng dòng tiêu đề theo bảng đề xuất', () => {
    const l = Object.fromEntries(TYPE_ROLES.map((r) => [r, DEFAULT_TYPE.roles[r].line]));
    expect(l).toMatchObject({ lg: 1.2, h1: 1.22, h2: 1.25, h3: 1.28, label: 1.25, body: 1.4 });
  });
  it('P3: mặc định độ đậm 400; bật "Chiếu xa" thì Thân / Lệnh / Phụ 500, Nhấn 700', () => {
    expect(DEFAULT_TYPE.far).toBe(false);
    expect(roleLook(DEFAULT_TYPE, 'body').weight).toBe(400);
    const far = { ...DEFAULT_TYPE, far: true };
    expect(roleLook(far, 'body').weight).toBe(500);
    expect(roleLook(far, 'cmd').weight).toBe(500);
    expect(roleLook(far, 'aux').weight).toBe(500);
    expect(roleLook(far, 'em').weight).toBe(700);
    expect(roleLook(far, 'h1').weight).toBe(DEFAULT_TYPE.roles.h1.w);
  });
  it('P3: `far` đọc từ theme', () => {
    const th = { tokens: { type: { base: 32, far: true } } } as unknown as Theme;
    expect(typeOf(th)?.far).toBe(true);
  });
});

describe('đợt 27: khoảng cách chữ theo cỡ (Inter Dynamic Metrics)', () => {
  it('khớp công thức: 16 px ≈ −0,011 em; từ 32 px trở lên ≈ −0,022 em', () => {
    expect(dynTrack(16)).toBeCloseTo(-0.011, 3);
    expect(dynTrack(32)).toBeCloseTo(-0.0216, 3);
    expect(dynTrack(80)).toBeCloseTo(-0.0223, 3);
  });
  it('kẹp trong [−0,022; +0,01]; cỡ rất nhỏ không vượt +0,01', () => {
    for (const px of [4, 8, 16, 24, 32, 56, 80, 200]) {
      expect(dynTrack(px)).toBeGreaterThanOrEqual(-0.022);
      expect(dynTrack(px)).toBeLessThanOrEqual(0.01);
    }
  });
  it('font không phải Inter lấy một nửa', () => {
    expect(dynTrack(48, 'Nunito')).toBeCloseTo(dynTrack(48, 'Inter') / 2, 4);
    expect(dynTrack(48, '"Inter Variable", sans-serif')).toBeCloseTo(dynTrack(48), 4);
  });
  it('theme có `dyn` thì khoảng cách chữ theo cỡ; theme cũ (không `dyn`) giữ `track` của vai trò', () => {
    expect(DEFAULT_TYPE.dyn).toBe(true);
    expect(roleLook(DEFAULT_TYPE, 'h1').track).toBe(dynTrack(roleSize(DEFAULT_TYPE, 'h1')));
    const old = { ...DEFAULT_TYPE, dyn: false };
    expect(roleLook(old, 'h1').track).toBe(DEFAULT_TYPE.roles.h1.track);
    const th = { tokens: { type: { base: 32 } } } as unknown as Theme;
    expect(typeOf(th)?.dyn).toBe(false);
  });
});

describe('đợt 28: gợi ý vai trò gần nhất cho Text chưa có vai trò', () => {
  it('cỡ trùng bậc thì gợi ý đúng vai trò, độ lệch 0', () => {
    expect(nearestRole(DEFAULT_TYPE, 60)).toMatchObject({ role: 'h1', dist: 0 });
    expect(nearestRole(DEFAULT_TYPE, 80)).toMatchObject({ role: 'lg', dist: 0 });
    expect(nearestRole(DEFAULT_TYPE, 24)).toMatchObject({ role: 'aux' });
  });
  it('cỡ lệch thì lấy bậc gần nhất; không bao giờ gợi ý "Nhấn" (cùng cỡ Thân)', () => {
    expect(nearestRole(DEFAULT_TYPE, 44).role).toBe('h3');
    expect(nearestRole(DEFAULT_TYPE, 33).role).toBe('body');
    expect(nearestRole(DEFAULT_TYPE, 100).role).toBe('lg');
    for (const px of [10, 24, 32, 50, 200])
      expect(nearestRole(DEFAULT_TYPE, px).role).not.toBe('em');
  });
});
