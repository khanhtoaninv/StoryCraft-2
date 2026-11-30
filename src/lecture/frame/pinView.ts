// Thu phóng ảnh có icon (SPEC §11.7 "Ảnh: thu phóng và icon"): phép tính thuần, dùng chung khung dạy và màn sửa.
// 100 % là ảnh vừa khung; tối đa 600 %. Icon đặt theo % của ảnh nên đi theo ảnh, còn cỡ icon không đổi.
import { MAX_ZOOM } from '../../core/imageKit';

export interface Size {
  w: number;
  h: number;
}
/** Mức phóng `s` (1 = vừa khung) và góc trên trái của ảnh trong khung. */
export interface View {
  s: number;
  x: number;
  y: number;
}

/** Dời dưới chừng này (điểm ảnh màn hình) tính là bấm. */
export const CLICK_SLOP = 6;
/** Phần ảnh tối thiểu còn thấy trong khung khi kéo (để không kéo mất ảnh). */
const KEEP = 80;

export const isClick = (dx: number, dy: number) => Math.hypot(dx, dy) < CLICK_SLOP;

/** Cỡ ảnh ở mức 100 %: vừa khung, giữ tỉ lệ (rộng / cao). */
export function fitSize(stage: Size, ratio: number): Size {
  const r = ratio > 0 ? ratio : 4 / 3;
  const w = Math.min(stage.w, stage.h * r);
  return { w, h: w / r };
}

export function resetView(stage: Size, ratio: number): View {
  const base = fitSize(stage, ratio);
  return { s: 1, x: (stage.w - base.w) / 2, y: (stage.h - base.h) / 2 };
}

function clamp(v: View, stage: Size, ratio: number): View {
  const base = fitSize(stage, ratio);
  const side = (at: number, size: number, room: number) => {
    const keep = Math.min(KEEP, size, room);
    return Math.min(room - keep, Math.max(keep - size, at));
  };
  return {
    s: v.s,
    x: side(v.x, base.w * v.s, stage.w),
    y: side(v.y, base.h * v.s, stage.h),
  };
}

/** Phóng theo hệ số quanh điểm (cx, cy) của khung; về 100 % thì ảnh trở lại giữa khung. */
export function zoomAt(
  v: View,
  factor: number,
  cx: number,
  cy: number,
  stage: Size,
  ratio: number,
): View {
  const s = Math.min(MAX_ZOOM, Math.max(1, v.s * factor));
  if (s <= 1.001) return resetView(stage, ratio);
  const k = s / v.s;
  return clamp({ s, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k }, stage, ratio);
}

export const panBy = (v: View, dx: number, dy: number, stage: Size, ratio: number): View =>
  clamp({ ...v, x: v.x + dx, y: v.y + dy }, stage, ratio);

/** Vị trí trên khung của một điểm theo % của ảnh. */
export function toScreen(v: View, base: Size, px: number, py: number) {
  return { x: v.x + (px / 100) * base.w * v.s, y: v.y + (py / 100) * base.h * v.s };
}

/** % của ảnh tại một điểm của khung (có thể ngoài 0–100 khi điểm nằm ngoài ảnh). */
export function toPct(v: View, base: Size, x: number, y: number) {
  return { x: ((x - v.x) / (base.w * v.s)) * 100, y: ((y - v.y) / (base.h * v.s)) * 100 };
}
