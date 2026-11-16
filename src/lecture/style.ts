// Tính giá trị giao diện cuối của đối tượng: theme → chỉnh riêng của đối tượng (SPEC §7.3).
// Giá trị suy ra (bo theo cạnh ngắn…) tính lúc vẽ, không lưu.
import { borderFor, isHex, shadowFor } from '../core/autoColor';
import { autoShadowScale, scaleShadow, shortSide, tintShadow } from '../core/autoStyle';
import type { Course, Obj, ObjStyle, Theme } from '../core/types';
import { plainText } from './rich';
import { colorOf, contrast, fontFamily, MIN_CONTRAST, SMALL_TEXT_PX, unit } from './theme';

export interface Resolved {
  fill: string | null;
  color: string;
  fontFamily: string;
  fontWeight: number;
  fontSize: number;
  lineHeight: number;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right';
  valign: 'top' | 'middle' | 'bottom';
  borderW: number;
  borderColor: string;
  radius: number;
  shadow: string;
  /** Ảnh nền của Block ("asset:<id>" hoặc link); null = không có. */
  fillImage: string | null;
  opacity: number;
  strokeW: number;
  cap: 'round' | 'butt';
  textStroke: number;
  textStrokeColor: string;
  /** Bóng chữ (giá trị CSS) hoặc 'none'. */
  textShadow: string;
  /** Chữ nhỏ hơn ngưỡng chiếu. */
  small: boolean;
}

type Tok = Theme['tokens'];
const grp = <T>(tokens: Tok, name: string) => (tokens[name] ?? {}) as T;

export const TEXT_TYPES = new Set(['text', 'button']);
export const hasText = (o: Obj) => TEXT_TYPES.has(o.type);

/** Kiểu mặc định của một loại đối tượng theo theme (chưa tính chỉnh riêng). */
export function themeDefaults(
  obj: Obj,
  theme: Theme,
  frame: Course['frame'],
  index = 0,
): Required<ObjStyle> {
  const t = theme.tokens;
  const u = unit(frame);
  const border = t.border ?? { thin: 2, thick: 4, color: 'line' };
  const button = grp<{ shadow?: string; fill?: string; text?: string; radius?: string }>(
    t,
    'button',
  );
  const image = grp<{ border?: boolean; borderPct?: number; rounded?: boolean; shadow?: boolean }>(
    t,
    'image',
  );
  const frameTok = grp<{ radius?: number; border?: number; shadow?: string }>(t, 'frame');
  const short = Math.min(obj.w, obj.h);
  const base: Required<ObjStyle> = {
    fill: 'none',
    color: 'token:color.ink',
    size: 'M',
    bold: false,
    italic: false,
    underline: false,
    align: 'left',
    valign: 'middle',
    fit: 'fixed',
    borderW: 0,
    borderColor: `token:color.${border.color}`,
    radius: 0,
    shadow: 'none',
    shadowColor: '',
    fillImage: '',
    opacity: 1,
    strokeW: border.thick * u,
    cap: 'round',
    alignSelf: 'start',
    textStroke: 0,
    textStrokeColor: 'token:color.card',
    textShadow: 'none',
  };
  switch (obj.type) {
    case 'button':
      return {
        ...base,
        fill: `token:color.${button.fill ?? 'primary'}`,
        color: `token:color.${button.text ?? 'onPrimary'}`,
        align: 'center',
        radius: Math.min((t.radius[button.radius ?? 'pill'] ?? 0) * u, short / 2),
        shadow: button.shadow ?? 'none',
      };
    case 'image': {
      const circle = (obj.img?.items?.[index] ?? obj.img?.items?.[0])?.shape === 'circle';
      return {
        ...base,
        fill: 'token:color.secondary',
        color: 'token:color.onSecondary',
        align: 'center',
        radius: circle
          ? short / 2
          : image.rounded
            ? Math.min((short * (t.radius.pct ?? 0)) / 100, (t.radius.max ?? 0) * u)
            : 0,
        borderW: image.border ? Math.max(1, (short * (image.borderPct ?? 1.5)) / 100) : 0,
        shadow: image.shadow ? 'soft' : 'none',
      };
    }
    case 'backdrop':
      return { ...base, fill: 'token:color.overlay', opacity: 0.8 };
    case 'line':
      return { ...base, color: 'token:color.ink' };
    case 'icon':
      // Icon trong hình tròn: thông số như nút Audio (đợt dùng thử A7): nền thẻ, viền mảnh màu chữ,
      // bóng nhẹ, tròn theo cạnh ngắn.
      if (obj.config?.shape === 'circle')
        return {
          ...base,
          fill: 'token:color.card',
          color: 'token:color.ink',
          borderW: border.thin * u,
          borderColor: 'token:color.ink',
          radius: short / 2,
          shadow: 'soft',
        };
      return { ...base, color: 'token:color.primary' };
    case 'audio':
      // Nút Audio tròn: nền thẻ, viền mảnh màu chữ, bóng nhẹ (giống Icon tròn), SPEC §3.
      return {
        ...base,
        fill: 'token:color.card',
        color: 'token:color.ink',
        borderW: border.thin * u,
        borderColor: 'token:color.ink',
        radius: short / 2,
        shadow: 'soft',
      };
    case 'video':
      // Nút Video chữ nhật (đợt dùng thử A6): thông số như nút Audio (nền thẻ, viền mảnh màu chữ,
      // bóng nhẹ); dấu Play màu đỏ vẽ riêng (`color` = màu dấu Play).
      return {
        ...base,
        fill: 'token:color.card',
        color: 'token:color.danger',
        borderW: border.thin * u,
        borderColor: 'token:color.ink',
        radius: (frameTok.radius ?? 0) * u,
        shadow: 'soft',
      };
    case 'block':
    case 'text':
    case 'hotspot':
      return base;
    default:
      // Content Card / Quiz Card tự vẽ khung theo `look`; Quiz đối tượng không có khung.
      return base;
  }
}

export function resolveStyle(obj: Obj, theme: Theme, frame: Course['frame'], index = 0): Resolved {
  const t = theme.tokens;
  const u = unit(frame);
  const s = {
    ...themeDefaults(obj, theme, frame, index),
    ...(obj.style ?? {}),
  } as Required<ObjStyle>;
  const scale = t.text ?? {};
  const step = typeof s.size === 'string' ? (scale[s.size] ?? scale.M) : null;
  const fontSize = typeof s.size === 'number' ? s.size : (step?.pct ?? 50) * u;
  const heading = s.size === 'L' || s.size === 'XL';
  const weights = t.weight ?? {};
  const baseWeight =
    obj.type === 'button'
      ? (weights.button ?? 700)
      : heading
        ? (weights.heading ?? 800)
        : (weights.body ?? 500);
  const shadows = t.shadow ?? {};
  const fill = s.fill === 'none' ? null : colorOf(theme, s.fill, 'card');
  let color = colorOf(theme, s.color, 'ink');
  // Giá trị suy ra (SPEC §7.3): màu chữ theo theme tự đổi cho đủ tương phản trên nền của chính đối tượng.
  const item = obj.img?.items?.[index] ?? obj.img?.items?.[0];
  const solidBg = obj.type !== 'image' || (item?.kind ?? 'color') === 'color';
  if (
    obj.type !== 'video' &&
    obj.style?.color === undefined &&
    fill &&
    solidBg &&
    contrast(color, fill) < MIN_CONTRAST
  ) {
    const c = t.color;
    color = [c.ink, c.card, c.paper].reduce((best, x) =>
      contrast(x, fill) > contrast(best, fill) ? x : best,
    );
  }
  // Màu nền do người soạn chọn riêng cho khối (mã màu), không phải màu của theme.
  const ownFill = obj.style?.fill !== undefined && fill && isHex(fill) ? fill : null;
  return {
    fill,
    color,
    fontFamily: fontFamily(heading ? t.font.heading : t.font.body),
    fontWeight: s.bold ? Math.max(baseWeight, 800) : baseWeight,
    fontSize,
    lineHeight: step?.line ?? 1.35,
    italic: s.italic,
    underline: s.underline,
    align: s.align,
    valign: s.valign,
    borderW: s.borderW,
    // Luật màu trong một khối (đợt D–L 6): khối có màu nền chỉnh riêng mà chưa chọn màu viền / màu bóng
    // thì viền và bóng suy từ chính màu nền (cùng sắc, đậm hơn), không lấy màu đường kẻ chung của theme.
    borderColor:
      obj.style?.borderColor === undefined && ownFill
        ? borderFor(ownFill)
        : colorOf(theme, s.borderColor, 'line'),
    radius: s.radius,
    // Bóng theo kích thước khối (cạnh ngắn): khối lớn bóng lớn, khối nhỏ bóng nhỏ.
    shadow: scaleShadow(
      tintShadow(
        shadows[s.shadow] ?? 'none',
        s.shadowColor
          ? colorOf(theme, s.shadowColor, 'ink')
          : ownFill && s.shadow !== 'none'
            ? shadowFor(ownFill)
            : null,
      ),
      autoShadowScale(shortSide(obj)),
    ),
    fillImage: s.fillImage || null,
    opacity: s.opacity,
    strokeW: s.strokeW,
    cap: s.cap,
    textStroke: s.textStroke,
    textStrokeColor: colorOf(theme, s.textStrokeColor, 'card'),
    textShadow: shadows[s.textShadow] ?? 'none',
    small: hasText(obj) && fontSize < SMALL_TEXT_PX * u,
  };
}

/** Các nội dung của Text / Nút (đối tượng nhiều nội dung: tối đa 12, SPEC §3). */
export function contentsOf(obj: Obj): string[] {
  return Array.isArray(obj.text) ? (obj.text.length ? obj.text : ['']) : [obj.text ?? ''];
}
/** Nội dung thô (có thể có định dạng) đang hiện. */
export function contentAt(obj: Obj, index = 0): string {
  const list = contentsOf(obj);
  return list[Math.min(Math.max(index, 0), list.length - 1)];
}
/** Chữ thuần của nội dung đang hiện. */
export function textOf(obj: Obj, index = 0): string {
  return plainText(contentAt(obj, index));
}
