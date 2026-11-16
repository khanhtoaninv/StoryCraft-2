// Công thức viền / bo góc tự động theo kích thước (đợt dùng thử, A1; người dùng duyệt 16/11/2026).
// Dùng chung cho mọi khối: bật ô tích Viền / Bo góc thì đặt giá trị theo công thức này.

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Bo góc theo cạnh ngắn `s` (đơn vị logic): 12 % cạnh ngắn, trong khoảng 4–48, không vượt nửa cạnh. */
export function autoRadius(s: number): number {
  if (!(s > 0)) return 0;
  return Math.min(clamp(Math.round(s * 0.12), 4, 48), Math.floor(s / 2));
}

/** Độ dày viền theo cạnh ngắn `s`: s / 80, trong khoảng 2–6. */
export function autoBorder(s: number): number {
  if (!(s > 0)) return 0;
  return clamp(Math.round(s / 80), 2, 6);
}

/**
 * Hệ số bóng theo cạnh ngắn `s` (đợt D–L 6): khối 400 là chuẩn (hệ số 1); khối nhỏ bóng nhỏ, khối lớn
 * bóng lớn, trong khoảng 0,5–2.
 */
export function autoShadowScale(s: number): number {
  if (!(s > 0)) return 1;
  return clamp(Math.round((s / 400) * 20) / 20, 0.5, 2);
}

/** Nhân mọi số đo px của một bóng CSS với `k` (độ lệch, độ nhòe, độ lan); màu giữ nguyên. */
export function scaleShadow(css: string, k: number): string {
  if (!css || css === 'none' || k === 1) return css;
  return css.replace(
    /(-?\d*\.?\d+)px/g,
    (_, n: string) => `${Math.round(Number(n) * k * 100) / 100}px`,
  );
}

/**
 * Luật cỡ chữ theo vai trò (đợt D–L 6): trong một Block, các Text cùng vai trò phải cùng cỡ. Vai trò suy
 * từ cỡ đang dùng: "tiêu đề" (bậc L, XL, hoặc số px từ bậc L trở lên) và "nội dung" (còn lại).
 * `sizes` = cỡ của từng Text (bậc `S | M | L | XL` hoặc số px); `lPx` = số px của bậc L.
 * Trả về cỡ đích cho từng Text (cỡ dùng nhiều nhất trong vai trò; bằng nhau thì lấy cỡ lớn hơn).
 */
export type TextSize = string | number;
const RANK: Record<string, number> = { S: 1, M: 2, L: 3, XL: 4 };
export const textRole = (size: TextSize, lPx: number): 'heading' | 'body' =>
  (typeof size === 'number' ? size >= lPx : size === 'L' || size === 'XL') ? 'heading' : 'body';
export function syncedSizes(sizes: TextSize[], lPx: number): TextSize[] {
  const target: Partial<Record<'heading' | 'body', TextSize>> = {};
  for (const role of ['heading', 'body'] as const) {
    const mine = sizes.filter((s) => textRole(s, lPx) === role);
    if (!mine.length) continue;
    const count = new Map<TextSize, number>();
    mine.forEach((s) => count.set(s, (count.get(s) ?? 0) + 1));
    const bigger = (a: TextSize, b: TextSize) =>
      typeof a === 'number' && typeof b === 'number'
        ? a > b
        : typeof a === 'string' && typeof b === 'string'
          ? (RANK[a] ?? 0) > (RANK[b] ?? 0)
          : typeof a === 'string';
    target[role] = [...count.entries()].reduce((best, cur) =>
      cur[1] > best[1] || (cur[1] === best[1] && bigger(cur[0], best[0])) ? cur : best,
    )[0];
  }
  return sizes.map((s) => target[textRole(s, lPx)] ?? s);
}

/** Cạnh ngắn của một hộp. */
export const shortSide = (o: { w: number; h: number }) => Math.min(o.w, o.h);

/**
 * Đổi màu một bóng CSS của theme (ví dụ "0 6px 18px rgba(30,41,59,0.12)") sang màu người dùng chọn.
 * Bóng có độ nhòe (bóng nhẹ) giữ 35 % độ đậm của màu; bóng đặc dùng nguyên màu.
 */
export function tintShadow(css: string, color: string | null | undefined): string {
  if (!color || !css || css === 'none') return css;
  const COLOR = /rgba?\([^)]*\)|hsla?\([^)]*\)|#[0-9a-fA-F]{3,8}\b/;
  return css
    .split(/,(?![^(]*\))/)
    .map((part) => {
      const rest = part.replace(COLOR, '').trim();
      const nums = rest.split(/\s+/).filter((x) => /^-?[\d.]+(px)?$/.test(x));
      const blur = nums.length >= 3 ? parseFloat(nums[2]) : 0;
      const c = blur > 0 ? `color-mix(in srgb, ${color} 35%, transparent)` : color;
      return `${rest} ${c}`.trim();
    })
    .join(', ');
}
