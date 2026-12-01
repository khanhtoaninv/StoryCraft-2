// Khung ảnh của Hình ảnh (SPEC §11.7 "Ảnh tương tác"): ảnh luôn vừa ngang khung (100 %), phóng to và dời tâm được,
// không thu nhỏ hơn bề ngang khung. Icon đứng yên: vị trí tính theo % của khung khi dạy, canh giữa theo chiều dọc
// nên khung cao hơn (màn sửa) vẫn thấy icon đúng chỗ. Hàm thuần.

/** Khung ảnh khi dạy (đơn vị của sân khấu 1920 × 1080, trong viền). */
export const FRAME_W = 1836;
export const FRAME_H = 894;
export const FRAME_RATIO = FRAME_W / FRAME_H;
/** Phóng tối đa khi soạn khung (cả ảnh trong thẻ Info) và khi dạy. */
export const EDIT_ZOOM = 2.5;
export const PLAY_ZOOM = 6;
/** Vùng đặt icon (% của khung khi dạy) để icon không bị cắt. */
export const PIN_X = [3, 97] as const;
export const PIN_Y = [5, 95] as const;

/** Độ phóng (1 = rộng bằng khung) và điểm của ảnh (%) nằm giữa khung. */
export interface Framing {
  z: number;
  x: number;
  y: number;
}
export const CENTERED: Framing = { z: 1, x: 50, y: 50 };

export interface Box {
  w: number;
  h: number;
}
export interface Rect extends Box {
  x: number;
  y: number;
}

const round = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const num = (v: unknown, min: number, max: number, or: number) =>
  typeof v === 'number' && Number.isFinite(v) ? round(clamp(v, min, max)) : or;

export const isCentered = (f: Framing | null | undefined) =>
  !f || (f.z === 1 && f.x === 50 && f.y === 50);

/** Đọc khung đã lưu; giữa, không phóng thì không ghi. */
export function readFraming(v: unknown): Framing | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const f = {
    z: num(o.z, 1, EDIT_ZOOM, 1),
    x: num(o.x, 0, 100, 50),
    y: num(o.y, 0, 100, 50),
  };
  return isCentered(f) ? undefined : f;
}

/** Chỗ của ảnh trong khung `box`: không hở hai bên; ảnh thấp hơn khung thì nằm giữa. */
export function imageRect(box: Box, ratio: number, f: Framing = CENTERED): Rect {
  const w = box.w * f.z;
  const h = w / (ratio > 0 ? ratio : 4 / 3);
  const room = (size: number, side: number) => Math.max(0, (size - side) / 2);
  const dx = clamp((0.5 - f.x / 100) * w, -room(w, box.w), room(w, box.w));
  const dy = clamp((0.5 - f.y / 100) * h, -room(h, box.h), room(h, box.h));
  return { w, h, x: (box.w - w) / 2 + dx, y: (box.h - h) / 2 + dy };
}

/** Khung sau khi đặt độ phóng `z` và dời ảnh khỏi giữa (dx, dy), đã giữ trong giới hạn. */
function framingAt(box: Box, ratio: number, z: number, dx: number, dy: number): Framing {
  const w = box.w * z;
  const h = w / (ratio > 0 ? ratio : 4 / 3);
  const room = (size: number, side: number) => Math.max(0, (size - side) / 2);
  const cx = clamp(dx, -room(w, box.w), room(w, box.w));
  const cy = clamp(dy, -room(h, box.h), room(h, box.h));
  return {
    z: round(z),
    x: round(clamp((0.5 - cx / w) * 100, 0, 100)),
    y: round(clamp((0.5 - cy / h) * 100, 0, 100)),
  };
}

const offset = (box: Box, r: Rect) => ({
  dx: r.x - (box.w - r.w) / 2,
  dy: r.y - (box.h - r.h) / 2,
});

export function panFraming(box: Box, ratio: number, f: Framing, mx: number, my: number): Framing {
  const { dx, dy } = offset(box, imageRect(box, ratio, f));
  return framingAt(box, ratio, f.z, dx + mx, dy + my);
}

/** Phóng tới `z` quanh điểm (cx, cy) tính từ góc trên trái khung. */
export function zoomFraming(
  box: Box,
  ratio: number,
  f: Framing,
  z: number,
  cx = box.w / 2,
  cy = box.h / 2,
  max = PLAY_ZOOM,
): Framing {
  const next = clamp(z, 1, max);
  const { dx, dy } = offset(box, imageRect(box, ratio, f));
  const k = next / f.z;
  const px = cx - box.w / 2;
  const py = cy - box.h / 2;
  return framingAt(box, ratio, next, px - (px - dx) * k, py - (py - dy) * k);
}

export const clampPinX = (v: number) => round(clamp(Number.isFinite(v) ? v : 50, ...PIN_X));
export const clampPinY = (v: number) => round(clamp(Number.isFinite(v) ? v : 50, ...PIN_Y));

/** Chiều cao khung khi dạy ứng với bề ngang `w`. */
const teachHeight = (w: number) => w / FRAME_RATIO;

/** Chỗ của icon trong một khung bất kỳ có cùng bề ngang. */
export function pinPoint(box: Box, x: number, y: number) {
  const h = teachHeight(box.w);
  return { x: (x / 100) * box.w, y: (box.h - h) / 2 + (y / 100) * h };
}

/** % (đã giữ trong vùng đặt) của một điểm trong khung. */
export function pinAt(box: Box, px: number, py: number) {
  const h = teachHeight(box.w);
  return {
    x: clampPinX((px / box.w) * 100),
    y: clampPinY(((py - (box.h - h) / 2) / h) * 100),
  };
}
