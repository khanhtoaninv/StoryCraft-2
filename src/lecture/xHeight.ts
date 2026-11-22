// Đo chiều cao chữ x thật của font (SPEC §7.5, mốc 10 đợt 27): tỉ lệ chiều cao chữ "x" / cỡ chữ, đo bằng canvas.
// Thang chữ cân giữa các font bằng `font-size-adjust` (trình duyệt tự lấy chiều cao chữ x của từng font).
// Hàm đo dùng để kiểm (các font của theme lệch ≤ 3 %) và để báo khi trình duyệt chưa hỗ trợ `font-size-adjust`.

/** Chiều cao chữ x chuẩn của Inter (tỉ lệ so với cỡ chữ); cũng là giá trị `font-size-adjust` của app. */
export const INTER_X_HEIGHT = 0.546;

/** Trình duyệt có hỗ trợ `font-size-adjust` không (không có CSS thì coi là có, để kiểm đơn vị không báo nhầm). */
export function fontSizeAdjustSupported(): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return true;
  return CSS.supports('font-size-adjust', '0.5');
}

const cache = new Map<string, number | null>();

/**
 * Tỉ lệ chiều cao chữ x của một font ("Inter", "Nunito"…) ở độ đậm `weight`; null khi không có canvas.
 * Font phải đã tải (dùng `document.fonts.load` trước khi đo).
 */
export function xHeightRatio(family: string, weight = 400): number | null {
  const key = `${family}|${weight}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  let out: number | null = null;
  if (typeof document !== 'undefined') {
    const ctx = document.createElement('canvas').getContext('2d');
    if (ctx) {
      const px = 200;
      ctx.font = `${weight} ${px}px "${family}"`;
      const m = ctx.measureText('x');
      out = m.actualBoundingBoxAscent > 0 ? m.actualBoundingBoxAscent / px : null;
    }
  }
  // Chỉ nhớ kết quả đo được: font chưa tải thì lần sau đo lại.
  if (out !== null) cache.set(key, out);
  return out;
}

/** Độ lệch tương đối (0–1) của chiều cao chữ x giữa các font so với Inter; null nếu không đo được font nào. */
export function xHeightSpread(families: string[], weight = 400): number | null {
  const ratios = families
    .map((f) => xHeightRatio(f, weight))
    .filter((x): x is number => x !== null);
  if (!ratios.length) return null;
  return (Math.max(...ratios) - Math.min(...ratios)) / INTER_X_HEIGHT;
}
