// Luật màu tự thích ứng (đợt D–L 6, ý kiến K; docs/LUAT-THIET-KE.md): từ một màu sinh ra các màu đi
// kèm trong phạm vi cho phép. Tính trong không gian OKLCH (đổi độ sáng, giữ sắc độ, giới hạn độ rực để
// không lòe loẹt). Hàm thuần, không đọc theme; nơi dùng là src/lecture/style.ts và bảng màu của app.

const HEX = /^#[0-9a-fA-F]{6}$/;
export const isHex = (s: unknown): s is string => typeof s === 'string' && HEX.test(s);

interface Oklch {
  l: number;
  c: number;
  h: number;
}

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

export function hexToOklch(hex: string): Oklch {
  const n = parseInt(hex.slice(1), 16);
  const r = toLinear(((n >> 16) & 255) / 255);
  const g = toLinear(((n >> 8) & 255) / 255);
  const b = toLinear((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: L, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180) / Math.PI };
}

function rgbOf({ l: L, c, h }: Oklch): [number, number, number] {
  const A = c * Math.cos((h * Math.PI) / 180);
  const B = c * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
const inGamut = (rgb: number[]) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);

/** Màu #RRGGBB của một điểm OKLCH; ngoài gam sRGB thì giảm độ rực cho tới khi vừa. */
export function oklchToHex(color: Oklch): string {
  let c = Math.max(0, color.c);
  let rgb = rgbOf({ ...color, c });
  for (let i = 0; i < 24 && !inGamut(rgb); i++) {
    c *= 0.9;
    rgb = rgbOf({ ...color, c });
  }
  const to = (v: number) =>
    Math.round(Math.min(1, Math.max(0, toSrgb(Math.min(1, Math.max(0, v))))) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${to(rgb[0])}${to(rgb[1])}${to(rgb[2])}`.toUpperCase();
}

/** Độ rực tối đa của màu sinh tự động (để bảng màu không lòe loẹt). */
export const MAX_CHROMA = 0.16;
/** Độ sáng của 5 bậc: rất nhạt → đậm. */
export const TONE_L = [0.96, 0.88, 0.76, 0.55, 0.42] as const;

/**
 * Bảng 5 bậc từ một màu chủ đạo: cùng sắc độ, độ sáng theo `TONE_L`, độ rực giảm dần ở bậc nhạt và
 * không vượt `MAX_CHROMA`. Màu không hợp lệ trả mảng rỗng.
 */
export function tonesOf(hex: string): string[] {
  if (!isHex(hex)) return [];
  const base = hexToOklch(hex);
  const c = Math.min(base.c, MAX_CHROMA);
  return TONE_L.map((l, i) => oklchToHex({ l, c: c * [0.25, 0.5, 0.8, 1, 1][i], h: base.h }));
}

/** Độ sáng tương đối (WCAG) và tỉ lệ tương phản của hai màu #RRGGBB. */
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => toLinear(v / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastOf(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/**
 * Màu viền đi với một màu nền: cùng sắc, tối hơn nền (sáng hơn nếu nền đã rất tối), độ rực có giới hạn;
 * dò thêm cho tới khi tách khỏi nền ít nhất `min` : 1 (mặc định 1,6).
 */
export function borderFor(fill: string, min = 1.6): string {
  if (!isHex(fill)) return fill;
  const f = hexToOklch(fill);
  const dir = f.l < 0.35 ? 1 : -1;
  const c = Math.min(f.c, MAX_CHROMA);
  let out = fill;
  for (let step = 0.14; step <= 0.6; step += 0.04) {
    out = oklchToHex({ l: Math.min(0.97, Math.max(0.12, f.l + dir * step)), c, h: f.h });
    if (contrastOf(out, fill) >= min) break;
  }
  return out;
}

/** Màu bóng đi với một màu nền: cùng sắc, tối, ít rực (nơi vẽ tự pha trong suốt). */
export function shadowFor(fill: string): string {
  if (!isHex(fill)) return fill;
  const f = hexToOklch(fill);
  return oklchToHex({ l: Math.min(0.32, f.l * 0.5), c: Math.min(f.c, 0.08), h: f.h });
}

/**
 * Màu chữ trên một nền: chọn trong `candidates` (thường là gần đen và gần trắng của theme) màu đầu tiên
 * đạt `min` : 1; không màu nào đạt thì lấy màu tương phản cao nhất.
 */
export function inkFor(bg: string, candidates: string[], min = 4.5): string {
  const list = candidates.filter(isHex);
  if (!isHex(bg) || !list.length) return candidates[0] ?? bg;
  return (
    list.find((c) => contrastOf(c, bg) >= min) ??
    list.reduce((best, c) => (contrastOf(c, bg) > contrastOf(best, bg) ? c : best))
  );
}

/**
 * Bậc kế cận của một màu nền (đồng bộ 10, C1): nền sáng thì đậm hơn một chút, nền tối thì sáng hơn; dùng cho
 * nền phụ (tag, ô phụ) nằm trên nền card.
 */
export function subTone(fill: string): string {
  if (!isHex(fill)) return fill;
  const f = hexToOklch(fill);
  const l = f.l > 0.6 ? f.l - 0.07 : f.l + 0.1;
  return oklchToHex({ l: Math.min(0.98, Math.max(0.1, l)), c: Math.min(f.c, MAX_CHROMA), h: f.h });
}

/** Pha hai màu #RRGGBB theo tỉ lệ `t` của `a` (0–1). */
export function mixHex(a: string, b: string, t: number): string {
  if (!isHex(a) || !isHex(b)) return a;
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (n: number, sh: number) => (n >> sh) & 255;
  const m = [16, 8, 0].map((sh) => Math.round(ch(pa, sh) * t + ch(pb, sh) * (1 - t)));
  return `#${m
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}
