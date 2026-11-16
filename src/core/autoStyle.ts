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
