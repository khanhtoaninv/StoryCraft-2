// Màu phân biệt loại icon của khung Ảnh (SPEC §11.7 "Ảnh tương tác"): xanh dương, đỏ, xanh lá như bản phác,
// nhưng luôn là TOKEN của theme: mỗi sắc chọn token có màu gần nhất. Theme không có sắc đó thì dùng token dự phòng.
import type { Theme } from './types';

export type MarkHue = 'blue' | 'red' | 'green';
export type MarkToken = 'primary' | 'secondary' | 'accent' | 'danger' | 'success';

const CANDIDATES: MarkToken[] = ['primary', 'secondary', 'accent', 'danger', 'success'];
const WANT: Record<MarkHue, { hue: number; back: MarkToken }> = {
  blue: { hue: 220, back: 'accent' },
  red: { hue: 355, back: 'danger' },
  green: { hue: 145, back: 'success' },
};
/** Độ lệch giữa kênh lớn nhất và nhỏ nhất dưới mức này là màu xám, đen, trắng. */
const MIN_CHROMA = 50;
const MAX_GAP = 60;

/** Góc màu (0–360) của mã #RRGGBB; null khi không đọc được hoặc gần như xám. */
function hueOf(hex: string | undefined): number | null {
  const m = /^#([0-9a-f]{6})/i.exec(hex ?? '');
  if (!m) return null;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  const max = Math.max(r, g, b);
  const chroma = max - Math.min(r, g, b);
  if (chroma < MIN_CHROMA) return null;
  const at = max === r ? (g - b) / chroma : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
  return (at * 60 + 360) % 360;
}

/** Token cho từng sắc; hai sắc không dùng chung một token. */
export function markTokens(theme: Theme): Record<MarkHue, MarkToken> {
  const colors = theme.tokens.color as unknown as Record<string, string | undefined>;
  const used = new Set<MarkToken>();
  const pick = (name: MarkHue) => {
    const { hue, back } = WANT[name];
    let best: MarkToken | null = null;
    let gap = MAX_GAP;
    for (const token of CANDIDATES) {
      const at = hueOf(colors[token]);
      if (at === null || used.has(token)) continue;
      const d = Math.min(Math.abs(at - hue), 360 - Math.abs(at - hue));
      if (d <= gap) {
        best = token;
        gap = d;
      }
    }
    const out = best ?? back;
    used.add(out);
    return out;
  };
  return { blue: pick('blue'), red: pick('red'), green: pick('green') };
}
