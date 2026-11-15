// Sổ đăng ký kiểu layer (SPEC §6.2). Trình soạn, Panel, thanh bên và trình dạy đọc luật từ đây,
// không viết điều kiện riêng theo từng kiểu. Thêm kiểu layer mới = thêm một mục vào LAYER_KINDS.
import type { Layer, LayerKind, LayerProp } from './types';

/** Các mục Panel của layer (thứ tự hiện do Panel quyết định). */
export type LayerSection = 'bg' | 'props' | 'revisit' | 'media' | 'box' | 'lesson' | 'task';

export interface LayerKindSpec {
  /** Tên hiện ở thanh bên, Panel, menu "Layer mới". */
  label: string;
  /** Tên biểu tượng trong bộ icon UI của app (src/ui/Icon.tsx). */
  icon: string;
  /** `stack` = mở thì chồng lên; `slot` = mở thì thay layer con đang hiện trong layer cha. */
  open: 'stack' | 'slot';
  /** Kiểu cha bắt buộc (`null` = layer cấp slide). */
  parent: LayerKind | null;
  /** Số layer kiểu này tối đa trên một slide (`null` = không giới hạn). */
  max: number | null;
  /** Thuộc tính layer dùng được. */
  props: readonly LayerProp[];
  /**
   * Khung nội dung (`box`): `clip` = khung cắt của layer thường; `media` = chỗ đặt media và nút ✕;
   * `frame` = khung nội dung chung của bài học; `parent` = không có khung riêng, lấy khung của cha.
   */
  box: 'clip' | 'media' | 'frame' | 'parent';
  /** Nút ✕ luôn có (không phụ thuộc `props.closeButton`). */
  closeAlways: boolean;
  /** Giá trị mặc định của "Khi mở lại". */
  revisit: 'keep' | 'reset';
  /** Các mục Panel hiện khi chọn layer kiểu này. */
  panel: readonly LayerSection[];
  /** `media` mặc định của layer mới (kiểu media). */
  media: Record<string, unknown> | null;
  /** Có trong menu "Layer mới" của thanh công cụ (kiểu có cha thì tạo trong layer cha). */
  menu: boolean;
}

const ALL_PROPS: readonly LayerProp[] = ['hideOthers', 'blockBelow', 'closeButton', 'pauseBase'];
const STACK = {
  open: 'stack',
  parent: null,
  max: null,
  props: ALL_PROPS,
  closeAlways: false,
  revisit: 'keep',
  menu: true,
} as const;
const MEDIA_PANEL: readonly LayerSection[] = ['bg', 'props', 'revisit', 'media', 'box'];

export const LAYER_KINDS: Record<LayerKind, LayerKindSpec> = {
  normal: {
    ...STACK,
    label: 'Thường',
    icon: 'layers',
    box: 'clip',
    panel: ['bg', 'props', 'revisit', 'box'],
    media: null,
  },
  audio: {
    ...STACK,
    label: 'Audio',
    icon: 'audio',
    box: 'media',
    panel: MEDIA_PANEL,
    media: { src: null, autoplay: true, timebar: true, loop: false, closeOnEnd: false },
  },
  video: {
    ...STACK,
    label: 'Video',
    icon: 'video',
    box: 'media',
    panel: MEDIA_PANEL,
    media: { src: null, autoplay: true, controls: true, closeOnEnd: false },
  },
  gallery: {
    ...STACK,
    label: 'Ảnh',
    icon: 'image',
    box: 'media',
    panel: MEDIA_PANEL,
    media: { mode: 'thumbs', items: [], loop: true },
  },
  link: {
    ...STACK,
    label: 'Link',
    icon: 'layers',
    box: 'media',
    panel: MEDIA_PANEL,
    media: { url: null },
  },
  lesson: {
    ...STACK,
    label: 'Bài học',
    icon: 'card',
    max: 1,
    // Nút ✕ luôn có ở đầu khung nên không có công tắc `closeButton`. Bài học không có "Khi mở lại"
    // riêng: mỗi Task tự quyết (SPEC §6.3).
    props: ['hideOthers', 'blockBelow', 'pauseBase'],
    closeAlways: true,
    box: 'frame',
    panel: ['lesson', 'bg', 'props', 'box'],
    media: null,
  },
  task: {
    label: 'Task',
    icon: 'block',
    open: 'slot',
    parent: 'lesson',
    max: null,
    props: [],
    closeAlways: false,
    box: 'parent',
    revisit: 'reset',
    panel: ['task', 'revisit'],
    media: null,
    menu: false,
  },
};

export const LAYER_KIND_IDS = Object.keys(LAYER_KINDS) as LayerKind[];

/** Luật của một kiểu layer; kiểu lạ (dữ liệu hỏng) coi như layer thường. */
export function layerKind(kind: LayerKind | string): LayerKindSpec {
  return LAYER_KINDS[kind as LayerKind] ?? LAYER_KINDS.normal;
}

/** Layer có dùng thuộc tính này không (theo kiểu). */
export function layerHasProp(layer: Layer, prop: LayerProp): boolean {
  return layerKind(layer.kind).props.includes(prop);
}

/** Giá trị đang áp dụng của một thuộc tính: kiểu không dùng thuộc tính đó thì luôn tắt. */
export function layerProp(layer: Layer, prop: LayerProp): boolean {
  return layerHasProp(layer, prop) && !!layer.props?.[prop];
}

/** Khi dạy layer có nút ✕ không: layer nền không có; kiểu `closeAlways` luôn có. */
export function hasCloseButton(layer: Layer): boolean {
  if (layer.base) return false;
  return layerKind(layer.kind).closeAlways || layerProp(layer, 'closeButton');
}

/**
 * "Khi mở lại" của layer: giá trị lưu ở `media.onRevisit` (`props` cấm khóa lạ trong schema);
 * chưa đặt thì lấy mặc định của kiểu (layer thường `keep`, Task `reset`).
 */
export function layerRevisit(layer: Layer): 'reset' | 'keep' {
  const v = (layer.media as { onRevisit?: unknown } | null | undefined)?.onRevisit;
  return v === 'reset' || v === 'keep' ? v : layerKind(layer.kind).revisit;
}

/** Số layer kiểu `kind` còn thêm được vào slide (Infinity = không giới hạn). */
export function kindRoom(layers: readonly Layer[], kind: LayerKind): number {
  const max = layerKind(kind).max;
  if (max === null) return Infinity;
  return Math.max(0, max - layers.filter((l) => l.kind === kind).length);
}
