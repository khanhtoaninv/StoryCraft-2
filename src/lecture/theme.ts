// Theme bài giảng (SPEC §7). Lớp này KHÔNG dùng token của UI app.
import defaultTheme from '../../docs/theme-mac-dinh.json';
import type { Course, Theme } from '../core/types';
import { inkFor, shadowFor } from '../core/autoColor';
import amAp from './themes/am-ap.json';
import ocean from './themes/ocean.json';

/** Theme mặc định cho course mới: Soft Mono (SPEC §7.4 bản 2.4). */
export const DEFAULT_THEME = defaultTheme as unknown as Theme;
/** Theme "Ấm áp": theme mặc định cũ, giữ id "default" để course đã có không đổi. */
export const WARM_THEME = amAp as unknown as Theme;
export const BUILTIN_THEMES: Theme[] = [DEFAULT_THEME, WARM_THEME, ocean as unknown as Theme];

/** Ngưỡng chữ nhỏ khi chiếu: 24 px ở khung 1080 (SPEC §7.4). */
export const SMALL_TEXT_PX = 24;
export const MIN_CONTRAST = 4.5;

/** Hệ số đơn vị: giá trị token tính ở khung có cạnh ngắn 1080. */
export function unit(frame: Course['frame']): number {
  return Math.min(frame.w, frame.h) / 1080;
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Đổi tham chiếu màu ("token:color.x", tên vai trò "x", hoặc "#RRGGBB") thành mã màu. */
export function colorOf(theme: Theme, ref: string | undefined, fallbackRole = 'ink'): string {
  const colors = theme.tokens.color;
  if (!ref) return colors[fallbackRole];
  if (HEX.test(ref)) return ref;
  const name = ref.startsWith('token:color.') ? ref.slice('token:color.'.length) : ref;
  return colors[name] ?? colors[fallbackRole];
}

export function isTokenRef(ref: unknown): boolean {
  return typeof ref === 'string' && ref.startsWith('token:');
}

/** Giá trị khoảng cách: số (đơn vị logic) hoặc "token:space.md" (theo theme, co theo khung). */
export function spaceOf(
  theme: Theme,
  v: string | number | undefined,
  u: number,
  fallback = 'md',
): number {
  if (typeof v === 'number') return v;
  const name = typeof v === 'string' && v.startsWith('token:space.') ? v.slice(12) : fallback;
  return (theme.tokens.space[name] ?? theme.tokens.space[fallback] ?? 0) * u;
}

export function fontFamily(name: string): string {
  return `'${name} Variable', '${name}', system-ui, sans-serif`;
}

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Màu "Auto": giữ `fg` nếu đủ tương phản với `bg` (ngưỡng `min`); không thì lấy màu đầu tiên trong
 * `pool` (màu của theme) đạt ngưỡng, hoặc màu tương phản cao nhất. `bg` không phải mã #RRGGBB thì giữ `fg`.
 */
export function readableOn(fg: string, bg: string, pool: string[], min: number): string {
  const hex = /^#[0-9a-f]{6}$/i;
  if (!hex.test(bg) || !hex.test(fg) || contrast(fg, bg) >= min) return fg;
  const list = pool.filter((c) => hex.test(c));
  return (
    list.find((c) => contrast(c, bg) >= min) ??
    list.reduce((best, c) => (contrast(c, bg) > contrast(best, bg) ? c : best), fg)
  );
}

/**
 * Màu nút loa (SPEC §10.2; luật đồng bộ 10, thay luật "một kiểu cho cả slide").
 * - Khối có màu nền (`fill`, mã #RRGGBB, không ảnh): nền nút = màu nền khối; icon và viền = màu tương phản
 *   (đen / trắng của theme, đạt 4,5 : 1); bóng cùng sắc với nền khối.
 * - Khối có ảnh hoặc không nền (`fill` = null): theo bảng màu theme: nền = `accent`, hoặc `ink` / `card` khi
 *   `accent` không tách được khỏi nền slide (`paper`, < 3 : 1).
 * - Đang phát: đảo màu (nền = màu tương phản, icon = màu nền nút), không còn nền đỏ.
 * - `ctl`: màu icon, thanh thời gian, viền của thanh hover (nền `card`); < 3 : 1 với `card` thì lấy `ink`.
 * Mọi nút có bóng đổ.
 */
export function speakerColors(
  theme: Theme,
  fill: string | null,
  playing: boolean,
): { bg: string; fg: string; border: string; shadow: string; ctl: string } {
  const c = theme.tokens.color;
  const hex = /^#[0-9a-f]{6}$/i;
  let bg: string;
  let fg: string;
  let border: string;
  let shadow = `color-mix(in srgb, ${c.ink} 35%, transparent)`;
  if (fill && hex.test(fill)) {
    bg = fill;
    fg = inkFor(fill, [c.ink, c.card, c.paper, c.onAccent], MIN_CONTRAST);
    border = fg;
    shadow = `color-mix(in srgb, ${shadowFor(fill)} 45%, transparent)`;
  } else {
    const slide = c.paper;
    const pool = [c.accent, c.ink, c.card].filter((x) => hex.test(x));
    bg =
      hex.test(slide) && pool.length
        ? (pool.find((x) => contrast(x, slide) >= 3) ??
          pool.reduce((best, x) => (contrast(x, slide) > contrast(best, slide) ? x : best)))
        : c.accent;
    const own = bg === c.accent ? c.onAccent : bg === c.ink ? c.card : c.ink;
    fg = readableOn(own, bg, [c.onAccent, c.card, c.ink, c.paper], MIN_CONTRAST);
    const white = c.onAccent;
    border = hex.test(white) && hex.test(bg) && contrast(white, bg) < 3 ? c.ink : white;
  }
  const ctl = hex.test(border) && hex.test(c.card) && contrast(border, c.card) < 3 ? c.ink : border;
  if (playing) return { bg: fg, fg: bg, border: bg, shadow, ctl };
  return { bg, fg, border, shadow, ctl };
}

/** Các cặp chữ / nền phải đạt tương phản tối thiểu khi nhập theme. */
const CONTRAST_PAIRS: [string, string][] = [
  ['ink', 'paper'],
  ['ink', 'card'],
  ['muted', 'paper'],
  ['onPrimary', 'primary'],
  ['onSecondary', 'secondary'],
  ['onAccent', 'accent'],
  ['onReward', 'reward'],
  ['onSuccess', 'success'],
  ['onDanger', 'danger'],
];

export type ThemeCheck =
  { ok: true; theme: Theme; filled: string[] } | { ok: false; errors: string[] };

/**
 * Kiểm theme khi nhập (SPEC §7.4): khóa thiếu thì lấy từ theme mặc định (và báo qua `filled`);
 * sai kiểu giá trị hoặc tương phản không đạt thì từ chối.
 */
export function checkTheme(data: unknown): ThemeCheck {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, errors: ['Tệp không phải là một theme (cần một đối tượng JSON).'] };
  }
  const src = data as Record<string, unknown>;
  const errors: string[] = [];
  const filled: string[] = [];

  const merge = (def: unknown, val: unknown, path: string): unknown => {
    if (val === undefined) {
      filled.push(path);
      return structuredClone(def);
    }
    const isObj = (x: unknown) => typeof x === 'object' && x !== null && !Array.isArray(x);
    if (isObj(def)) {
      if (!isObj(val)) {
        errors.push(`${path}: cần một nhóm giá trị.`);
        return def;
      }
      const out: Record<string, unknown> = { ...(val as Record<string, unknown>) };
      for (const [k, d] of Object.entries(def as Record<string, unknown>)) {
        out[k] = merge(d, (val as Record<string, unknown>)[k], `${path}.${k}`);
      }
      return out;
    }
    if (Array.isArray(def) ? !Array.isArray(val) : typeof def !== typeof val) {
      errors.push(
        `${path}: sai kiểu giá trị (cần ${Array.isArray(def) ? 'danh sách' : typeof def}).`,
      );
      return def;
    }
    return val;
  };

  const tokens = merge(DEFAULT_THEME.tokens, src.tokens, 'tokens') as Theme['tokens'];
  for (const [k, v] of Object.entries(tokens.color)) {
    if (typeof v !== 'string' || !HEX.test(v))
      errors.push(`tokens.color.${k}: cần mã màu dạng #RRGGBB.`);
  }
  if (errors.length === 0) {
    for (const [fg, bg] of CONTRAST_PAIRS) {
      const c = contrast(tokens.color[fg], tokens.color[bg]);
      if (c < MIN_CONTRAST) {
        errors.push(
          `Tương phản ${fg} / ${bg} = ${c.toFixed(2)} : 1, chưa đạt ${MIN_CONTRAST} : 1.`,
        );
      }
    }
  }
  if (errors.length) return { ok: false, errors: errors.slice(0, 8) };
  const theme: Theme = {
    id: typeof src.id === 'string' && src.id ? src.id : 'custom',
    name: typeof src.name === 'string' && src.name ? src.name : 'Theme nhập',
    version: Number.isInteger(src.version) ? (src.version as number) : 1,
    ...(typeof src.desc === 'string' ? { desc: src.desc } : {}),
    tokens,
  };
  return { ok: true, theme, filled };
}

export function parseThemeJson(text: string): ThemeCheck {
  try {
    return checkTheme(JSON.parse(text));
  } catch {
    return { ok: false, errors: ['Tệp không phải JSON hợp lệ.'] };
  }
}

/** Theme có sẵn cùng id nhưng bản mới hơn bản course đang dùng (để hỏi "Cập nhật theme"). */
export function newerBuiltin(theme: Theme): Theme | null {
  const b = BUILTIN_THEMES.find((t) => t.id === theme.id);
  return b && b.version > theme.version ? b : null;
}
