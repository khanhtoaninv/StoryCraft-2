// Bộ màu chủ đạo của theme (đồng bộ 10, C1 / K4): từ 3 màu gốc (chủ đạo, phụ, nhấn) sinh đủ token màu của
// theme bài giảng trong không gian OKLCH, giới hạn độ rực và bảo đảm mọi cặp chữ / nền đạt 4,5 : 1.
import { contrastOf, hexToOklch, isHex, MAX_CHROMA, oklchToHex } from './autoColor';

export interface PaletteSeed {
  primary: string;
  secondary: string;
  accent: string;
}
export interface PalettePreset {
  id: string;
  name: string;
  seed: PaletteSeed;
}

/**
 * Bộ màu dựng sẵn. "Mặc định" trùng màu của theme mặc định (Soft Mono), "Ấm áp" trùng màu của
 * theme Ấm áp (SPEC §7.4 bản 2.4); hai bộ này lấy đúng màu của theme, không sinh từ màu gốc.
 */
export const PALETTES: PalettePreset[] = [
  {
    id: 'default',
    name: 'Mặc định',
    seed: { primary: '#18181B', secondary: '#3F3F46', accent: '#0A6FB8' },
  },
  {
    id: 'warm',
    name: 'Ấm áp',
    seed: { primary: '#2563EB', secondary: '#0B7A5F', accent: '#C8431F' },
  },
  {
    id: 'ocean',
    name: 'Biển',
    seed: { primary: '#0E7490', secondary: '#1D4ED8', accent: '#D97706' },
  },
  {
    id: 'forest',
    name: 'Rừng',
    seed: { primary: '#15803D', secondary: '#4D7C0F', accent: '#B45309' },
  },
  {
    id: 'sunset',
    name: 'Hoàng hôn',
    seed: { primary: '#C2410C', secondary: '#BE185D', accent: '#7C3AED' },
  },
  {
    id: 'candy',
    name: 'Kẹo ngọt',
    seed: { primary: '#DB2777', secondary: '#7C3AED', accent: '#0891B2' },
  },
  {
    id: 'calm',
    name: 'Trầm',
    seed: { primary: '#334155', secondary: '#475569', accent: '#B45309' },
  },
];

const WHITE = '#FFFFFF';
const BLACK = '#000000';

/** Đậm dần (giảm độ sáng) cho tới khi `color` đạt `min` : 1 với `bg`. */
function darkenUntil(color: string, bg: string, min: number): string {
  let c = hexToOklch(color);
  let out = color;
  for (let i = 0; i < 40 && contrastOf(out, bg) < min; i++) {
    c = { ...c, l: Math.max(0.05, c.l - 0.02) };
    out = oklchToHex(c);
  }
  return out;
}

/** Màu đậm dùng làm nền nút (chữ trắng ≥ 4,5 : 1), độ rực không quá `MAX_CHROMA`. */
function strong(hex: string): string {
  const c = hexToOklch(hex);
  const base = oklchToHex({ ...c, c: Math.min(c.c, MAX_CHROMA) });
  return darkenUntil(base, WHITE, 4.5);
}

/** Màu chủ đạo duy nhất → 3 màu gốc (phụ, nhấn xoay sắc độ). */
export function seedFromPrimary(primary: string): PaletteSeed {
  const p = hexToOklch(isHex(primary) ? primary : '#2563EB');
  const rot = (dh: number) => oklchToHex({ l: p.l, c: Math.max(p.c, 0.08), h: (p.h + dh) % 360 });
  return { primary, secondary: rot(150), accent: rot(40) };
}

/** Sinh đủ token màu của theme từ 3 màu gốc. Mọi cặp chữ / nền đạt 4,5 : 1. */
export function paletteTokens(seed: PaletteSeed): Record<string, string> {
  const primary = strong(seed.primary);
  const secondary = strong(seed.secondary);
  const accent = strong(seed.accent);
  const h = hexToOklch(primary).h;
  const paper = oklchToHex({ l: 0.985, c: 0.012, h });
  const card = WHITE;
  const ink = darkenUntil(oklchToHex({ l: 0.27, c: 0.035, h }), paper, 7);
  const muted = darkenUntil(oklchToHex({ l: 0.5, c: 0.03, h }), paper, 4.5);
  const line = oklchToHex({ l: 0.88, c: 0.03, h });
  const reward = '#FFC83D';
  return {
    ink,
    muted,
    paper,
    card,
    line,
    overlay: BLACK,
    primary,
    onPrimary: WHITE,
    secondary,
    onSecondary: WHITE,
    accent,
    onAccent: WHITE,
    reward,
    onReward: darkenUntil(ink, reward, 4.5),
    success: darkenUntil('#167A42', WHITE, 4.5),
    onSuccess: WHITE,
    danger: darkenUntil('#C73030', WHITE, 4.5),
    onDanger: WHITE,
  };
}
