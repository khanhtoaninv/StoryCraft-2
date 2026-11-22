// Tính giá trị giao diện cuối của đối tượng: theme → chỉnh riêng của đối tượng (SPEC §7.3).
// Giá trị suy ra (bo theo cạnh ngắn…) tính lúc vẽ, không lưu.
import { borderFor, inkFor, isHex, shadowFor } from '../core/autoColor';
import {
  autoBorder,
  autoRadius,
  autoShadowScale,
  scaleShadow,
  shortSide,
  tintShadow,
} from '../core/autoStyle';
import type { Course, Obj, ObjStyle, Theme } from '../core/types';
import {
  boxSize,
  isHeadingRole,
  isTypeRole,
  roleLook,
  typeOf,
  type TextRoleKey,
} from '../core/typeScale';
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
  /** Khoảng cách chữ (em) theo vai trò (SPEC §7.5); vắng mặt = 0. */
  letterSpacing?: number;
}

type Tok = Theme['tokens'];
const grp = <T>(tokens: Tok, name: string) => (tokens[name] ?? {}) as T;

/** Giá trị "Auto" của màu viền / bóng / chữ: suy từ nền của chính khối (đứng chung chỗ với mã màu). */
export const AUTO = 'auto';

export const TEXT_TYPES = new Set(['text', 'button']);
export const hasText = (o: Obj) => TEXT_TYPES.has(o.type);

/**
 * Khóa kiểu riêng được từng khối (bản 7, đồng bộ 10): nền, ảnh nền, viền, bo, bóng, độ đậm; Text thêm cỡ,
 * màu chữ, căn lề.
 */
export const BLOCK_LOOK_KEYS = [
  'fill',
  'borderW',
  'borderColor',
  'radius',
  'shadow',
  'shadowColor',
  'opacity',
  'size',
  'color',
  'align',
] as const;
/** Sáu thông số "Đồng bộ với Khối 1" chép lại (đồng bộ 10, A1 / A2). */
export const SYNC_KEYS = [
  'fill',
  'borderW',
  'borderColor',
  'radius',
  'shadow',
  'shadowColor',
  'opacity',
] as const;

/** Kiểu chỉnh riêng của khối thứ `index`: kiểu chung (`style`) đè bởi `looks[index]`. */
export function ownStyle(obj: Obj, index = 0): ObjStyle | undefined {
  const look = index > 0 ? obj.looks?.[index] : null;
  if (!look) return obj.style;
  return { ...(obj.style ?? {}), ...look };
}

/** Kiểu mặc định của một loại đối tượng theo theme (chưa tính chỉnh riêng). */
export function themeDefaults(
  obj: Obj,
  theme: Theme,
  frame: Course['frame'],
  _index = 0,
): Required<ObjStyle> {
  void _index; // Bản 7: dạng tròn là chung cho mọi hình (img.shape), không còn theo hình thứ n.
  const t = theme.tokens;
  const u = unit(frame);
  const border = t.border ?? { thin: 2, thick: 4, color: 'line' };
  const button = grp<{
    shadow?: string;
    fill?: string;
    text?: string;
    radius?: string;
    border?: string;
  }>(t, 'button');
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
    // Vai trò chữ: mặc định chưa gán (SPEC §7.5); chỉ có khi người soạn / chuẩn hóa gán.
    role: undefined as unknown as TextRoleKey,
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
      // Đồng bộ 10, A9: nút mặc định nền trắng (`card`), chữ / viền đen (`ink`), không bóng; bo góc và độ dày
      // viền theo công thức của cạnh ngắn (`radius: "auto"`). Đổi nền thì chữ, viền tự đổi theo luật màu.
      return {
        ...base,
        fill: `token:color.${button.fill ?? 'card'}`,
        color: `token:color.${button.text ?? 'ink'}`,
        align: 'center',
        radius:
          (button.radius ?? 'auto') === 'auto'
            ? autoRadius(short)
            : Math.min((t.radius[button.radius!] ?? 0) * u, short / 2),
        borderW: button.border ? autoBorder(short) : 0,
        borderColor: `token:color.${button.border ?? border.color}`,
        shadow: button.shadow ?? 'none',
      };
    case 'image': {
      const circle = obj.img?.shape === 'circle';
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

/** Thông tin thêm khi vẽ (mốc 10 đợt 17): mật độ của trang, các khối anh em của chế độ 2. */
export interface StyleOpts {
  /** Hệ số mật độ của trang (1 = Vừa). */
  density?: number;
  /** Đối tượng cùng hàng / cùng Block (Nút anh em cùng một cỡ, kế hoạch Q5). */
  siblings?: Obj[];
}

/** Cỡ chế độ 2 (px ở khung 1080) của một Nút / chữ trên Hình; null = không theo chế độ 2. */
export function box2Size(obj: Obj, theme: Theme, frame: Course['frame'], index = 0): number | null {
  const type = typeOf(theme);
  const own = ownStyle(obj, index);
  if (!type || own?.role === 'free' || isTypeRole(own?.role) || typeof own?.size === 'number')
    return null;
  if (obj.type !== 'button' && obj.type !== 'image') return null;
  const u = unit(frame);
  const text =
    obj.type === 'button'
      ? textOf(obj, index)
      : plainText(String((obj.img?.items?.[index] ?? obj.img?.items?.[0])?.text ?? ''));
  const box = { w: obj.w / u, h: obj.h / u };
  return boxSize(type, text, box, Math.min(box.w, box.h) * 0.15);
}

/**
 * Nút anh em (kế hoạch Q5): Nút chế độ 2 cùng Block cha, hoặc cùng hàng (cùng cạnh trên, cùng chiều cao)
 * khi nằm thẳng trên layer.
 */
export function buttonSiblings(obj: Obj, objects: Obj[]): Obj[] {
  if (obj.type !== 'button') return [];
  return objects.filter(
    (o) =>
      o.type === 'button' &&
      (o.parent ?? null) === (obj.parent ?? null) &&
      (obj.parent || (Math.abs(o.y - obj.y) < 2 && Math.abs(o.h - obj.h) < 2)),
  );
}

export function resolveStyle(
  obj: Obj,
  theme: Theme,
  frame: Course['frame'],
  index = 0,
  opts: StyleOpts = {},
): Resolved {
  const t = theme.tokens;
  const u = unit(frame);
  const own = ownStyle(obj, index);
  const s = {
    ...themeDefaults(obj, theme, frame, index),
    ...(own ?? {}),
  } as Required<ObjStyle>;
  const scale = t.text ?? {};
  const step = typeof s.size === 'string' ? (scale[s.size] ?? scale.M) : null;
  let fontSize = typeof s.size === 'number' ? s.size : (step?.pct ?? 50) * u;
  let heading = s.size === 'L' || s.size === 'XL';
  const weights = t.weight ?? {};
  let baseWeight =
    obj.type === 'button'
      ? (weights.button ?? 700)
      : heading
        ? (weights.heading ?? 800)
        : (weights.body ?? 500);
  let lineHeight = step?.line ?? 1.35;
  let letterSpacing = 0;
  let italic = s.italic;
  let mutedRole = false;
  // Thang chữ theo vai trò (SPEC §7.5, mốc 10 đợt 15). Chỉ khi theme của course có `type`; course cũ vẽ như cũ.
  const type = typeOf(theme);
  const role = s.role;
  if (type && isTypeRole(role) && (obj.type === 'text' || obj.type === 'button')) {
    // Chế độ 1: theo vai trò. Cỡ số riêng (`size` là số) vẫn là chỉnh riêng.
    const look = roleLook(
      type,
      role,
      opts.density ?? 1,
      isHeadingRole(role) ? theme.tokens.font.heading : theme.tokens.font.body,
    );
    if (typeof s.size !== 'number') fontSize = look.size * u;
    heading = isHeadingRole(role);
    baseWeight = look.weight;
    lineHeight = look.line;
    letterSpacing = look.track;
    if (role === 'cmd' && own?.italic === undefined) italic = true;
    mutedRole = role === 'cmd' || role === 'aux';
  } else {
    // Chế độ 2: theo khối chứa (Nút, chữ trên Hình): bậc lớn nhất không quá 0,45 chiều cao khối và vừa
    // bề ngang (trừ đệm). Nút anh em cùng một cỡ (bậc nhỏ nhất của nhóm). Không theo mật độ.
    const own2 = box2Size(obj, theme, frame, index);
    if (type && own2 !== null) {
      const sib = (opts.siblings ?? [])
        .filter((o) => o.id !== obj.id)
        .map((o) => box2Size(o, theme, frame))
        .filter((x): x is number => x !== null);
      fontSize = Math.min(own2, ...sib) * u;
      heading = false;
      if (obj.type === 'button') baseWeight = type.roles.label.w;
      lineHeight = 1.2;
    }
  }
  const shadows = t.shadow ?? {};
  const fill = s.fill === 'none' ? null : colorOf(theme, s.fill, 'card');
  let color = colorOf(theme, s.color, 'ink');
  // Lệnh, Phụ (SPEC §7.5): màu phụ của theme khi chưa chọn màu riêng.
  if (own?.color === undefined && mutedRole) color = t.color.muted ?? color;
  // Giá trị suy ra (SPEC §7.3): màu chữ theo theme tự đổi cho đủ tương phản trên nền của chính đối tượng.
  const item = obj.img?.items?.[index] ?? obj.img?.items?.[0];
  const solidBg = obj.type !== 'image' || !item?.src;
  // Dấu Play của nút Video (đồng bộ 10, A7): mặc định đỏ, chỉ đổi khi đỏ tách khỏi nền dưới 3 : 1.
  const minC = obj.type === 'video' ? 3 : MIN_CONTRAST;
  if (own?.color === undefined && fill && solidBg && contrast(color, fill) < minC) {
    const c = t.color;
    color = [c.ink, c.card, c.paper].reduce((best, x) =>
      contrast(x, fill) > contrast(best, fill) ? x : best,
    );
  }
  // Auto (0.10.32): màu viền / bóng / chữ suy từ nền của chính khối; nền trống hoặc trong suốt thì lấy màu
  // thẻ của theme làm gốc.
  const autoBase = fill && isHex(fill) ? fill : colorOf(theme, 'token:color.card', 'card');
  if (own?.color === AUTO && isHex(autoBase)) {
    const c = t.color;
    color = inkFor(autoBase, [c.ink, c.card, c.paper].filter(Boolean));
  }
  // Màu nền do người soạn chọn riêng cho khối (mã màu), không phải màu của theme.
  const ownFill = own?.fill !== undefined && fill && isHex(fill) ? fill : null;
  return {
    fill,
    color,
    fontFamily: fontFamily(heading ? t.font.heading : t.font.body),
    fontWeight: s.bold ? Math.max(baseWeight, 800) : baseWeight,
    fontSize,
    lineHeight,
    italic,
    underline: s.underline,
    align: s.align,
    valign: s.valign,
    borderW: s.borderW,
    // Luật màu trong một khối (đợt D–L 6): khối có màu nền chỉnh riêng mà chưa chọn màu viền / màu bóng
    // thì viền và bóng suy từ chính màu nền (cùng sắc, đậm hơn), không lấy màu đường kẻ chung của theme.
    borderColor:
      s.borderColor === AUTO && isHex(autoBase)
        ? borderFor(autoBase)
        : own?.borderColor === undefined && ownFill
          ? borderFor(ownFill)
          : colorOf(theme, s.borderColor, 'line'),
    radius: s.radius,
    // Bóng theo kích thước khối (cạnh ngắn): khối lớn bóng lớn, khối nhỏ bóng nhỏ.
    shadow: scaleShadow(
      tintShadow(
        shadows[s.shadow] ?? 'none',
        s.shadowColor === AUTO
          ? isHex(autoBase) && s.shadow !== 'none'
            ? shadowFor(autoBase)
            : null
          : s.shadowColor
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
    ...(letterSpacing ? { letterSpacing } : {}),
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
