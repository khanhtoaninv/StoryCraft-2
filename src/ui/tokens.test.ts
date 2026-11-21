import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/ui/tokens.css', 'utf8');

/** Lấy các token của một chế độ (sáng nằm ở :root[data-ui-theme='light'], tối ở 'dark'). */
function block(mode: 'light' | 'dark'): Record<string, string> {
  const re = new RegExp(`:root\\[data-ui-theme='${mode}'\\]\\s*\\{([^}]*)\\}`);
  const body = css.match(re)?.[1] ?? '';
  return Object.fromEntries(
    [...body.matchAll(/--(ui-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
  );
}

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const REQUIRED = [
  'ui-bg',
  'ui-surface',
  'ui-surfaceAlt',
  'ui-surfaceHover',
  'ui-border',
  'ui-borderStrong',
  'ui-text',
  'ui-textMuted',
  'ui-primary',
  'ui-onPrimary',
  'ui-accent',
  'ui-onAccent',
  'ui-danger',
  'ui-warning',
  'ui-focus',
  'ui-selection',
];
const KINDS = [
  'block',
  'text',
  'image',
  'line',
  'backdrop',
  'audio',
  'video',
  'icon',
  'button',
  'hotspot',
  'card',
  'quiz',
  'lesson',
];

describe('bộ token UI (SPEC §9.3)', () => {
  for (const mode of ['light', 'dark'] as const) {
    const t = block(mode);
    it(`${mode}: đủ token bắt buộc và token loại đối tượng`, () => {
      for (const k of REQUIRED) expect(t[k], k).toMatch(/^#[0-9a-f]{6}$/);
      for (const k of KINDS) expect(t[`ui-kind-${k}`], k).toMatch(/^#[0-9a-f]{6}$/);
    });
    it(`${mode}: tương phản chữ đạt AA (≥ 4,5)`, () => {
      expect(contrast(t['ui-text'], t['ui-bg'])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t['ui-text'], t['ui-surface'])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t['ui-textMuted'], t['ui-surface'])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t['ui-textMuted'], t['ui-bg'])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t['ui-textMuted'], t['ui-surfaceAlt'])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t['ui-onPrimary'], t['ui-primary'])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t['ui-primary'], t['ui-surface'])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t['ui-danger'], t['ui-surface'])).toBeGreaterThanOrEqual(4.5);
    });
    it(`${mode}: vòng tiêu điểm và màu nhấn thấy rõ (≥ 3)`, () => {
      expect(contrast(t['ui-focus'], t['ui-surface'])).toBeGreaterThanOrEqual(3);
      expect(contrast(t['ui-accent'], t['ui-surface'])).toBeGreaterThanOrEqual(3);
      expect(contrast(t['ui-accent'], t['ui-surfaceAlt'])).toBeGreaterThanOrEqual(3);
      expect(t['ui-focus']).toBe(t['ui-accent']);
    });
    it(`${mode}: Soft Mono: bo, hàng, thanh trên (SPEC §9.3)`, () => {
      const root = css.match(/:root\s*\{([^}]*)\}/)?.[1] ?? '';
      expect(root).toMatch(/--ui-radius-lg:\s*14px/);
      expect(root).toMatch(/--ui-radius-pill:\s*999px/);
      expect(root).toMatch(/--ui-rowH:\s*32px/);
      expect(root).toMatch(/--ui-topH:\s*52px/);
      expect(root).toMatch(/--ui-font:\s*'Inter Variable'/);
    });
  }
  it('sáng và tối có giá trị khác nhau', () => {
    const l = block('light');
    const d = block('dark');
    for (const k of ['ui-bg', 'ui-surface', 'ui-text', 'ui-border']) expect(l[k]).not.toBe(d[k]);
  });
});

describe('tách hai lớp giao diện (SPEC §1.2)', () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? walk(p) : [p];
    });
  const uiFiles = [...walk('src/ui'), ...walk('src/app')].filter(
    (f) => /\.(css|tsx?)$/.test(f) && !f.endsWith('tokens.css') && !f.endsWith('.test.ts'),
  );
  it('thành phần UI không có mã màu cứng (chỉ tokens.css được có)', () => {
    for (const f of uiFiles) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    }
  });
  it('lớp UI không dùng token bài giảng', () => {
    for (const f of uiFiles) expect(readFileSync(f, 'utf8'), f).not.toMatch(/--lecture|--theme/);
  });
  it('cỡ chữ UI không nhỏ hơn 12 px', () => {
    for (const f of uiFiles.filter((x) => x.endsWith('.css'))) {
      for (const m of readFileSync(f, 'utf8').matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) {
        expect(Number(m[1]), f).toBeGreaterThanOrEqual(12);
      }
    }
    for (const m of css.matchAll(/--ui-size-\w+:\s*(\d+)px/g)) {
      expect(Number(m[1])).toBeGreaterThanOrEqual(12);
    }
  });
  const lectureFiles = walk('src/lecture').filter(
    (f) => /\.(css|tsx?)$/.test(f) && !f.includes('.test.'),
  );
  it('thành phần bài giảng không có mã màu cứng và không dùng token UI', () => {
    expect(lectureFiles.length).toBeGreaterThan(3);
    for (const f of lectureFiles) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/#[0-9a-fA-F]{6}\b|rgba?\(|hsla?\(/);
      expect(src, f).not.toMatch(/--ui-/);
    }
  });
});
