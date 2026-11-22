// Mô hình Content Card (SPEC §4, CARD-QUIZ-CHI-TIET §1–2): dạng, phần, mẫu, giá trị nhìn theo theme.
// Không đụng DOM.
import type { Course, Theme } from '../../core/types';
import { borderFor, contrastOf, inkFor, isHex, mixHex, subTone } from '../../core/autoColor';
import { tintShadow } from '../../core/autoStyle';
import {
  DEFAULT_BASE,
  isHeadingRole,
  roleLook,
  TYPE_BASES,
  TYPE_ROLES,
  typeOf,
  type TypeTokens,
} from '../../core/typeScale';
import { colorOf, fontFamily, readableOn, speakerColors, unit } from '../theme';
import type { ReadData } from './readModel';

export type PartKind =
  'text' | 'img' | 'badge' | 'chip' | 'list' | 'button' | 'audio' | 'progress' | 'person' | 'video';
export interface PartDef {
  key: string;
  label: string;
  kind: PartKind;
  /** Độ ưu tiên khi tràn: số nhỏ = quan trọng; 0 = không bao giờ ẩn; null = nằm trên ảnh, không tính. */
  pri: number | null;
  /** Bật sẵn khi tạo card. */
  on?: boolean;
  /** Phần con của một phần khác (Panel thụt vào một cấp dưới phần đó). */
  under?: string;
}

export type CardForm = 'media' | 'info' | 'compare' | 'flash' | 'diagram' | 'read';
export type CardLayout = 'column' | 'row' | 'cover';
export const CARD_FORMS: { id: CardForm; label: string }[] = [
  { id: 'media', label: 'Card ảnh' },
  { id: 'info', label: 'Card thông tin' },
  { id: 'compare', label: 'So sánh' },
  { id: 'flash', label: 'Flashcard' },
  { id: 'diagram', label: 'Sơ đồ' },
  { id: 'read', label: 'Card Đọc' },
];
export const FORM_LAYOUTS: Record<CardForm, CardLayout[]> = {
  media: ['column', 'row', 'cover'],
  info: ['column', 'row'],
  compare: ['column'],
  flash: ['column'],
  diagram: ['column'],
  read: ['column', 'row'],
};
export const LAYOUT_LABEL: Record<CardLayout, string> = {
  column: 'Dọc',
  row: 'Ngang',
  cover: 'Phủ ảnh',
};
export const IMG_RATIOS = ['16:9', '4:3', '1:1', '3:4'];

const HEAD: PartDef = { key: 'title', label: 'Tiêu đề', kind: 'text', pri: 0 };
export const FORM_PARTS: Record<CardForm, PartDef[]> = {
  media: [
    { key: 'img', label: 'Ảnh', kind: 'img', pri: 4, on: true },
    { key: 'corner', label: 'Nhãn góc', kind: 'chip', pri: null },
    { key: 'play', label: 'Nút phát video', kind: 'button', pri: null },
    { key: 'dur', label: 'Thời lượng', kind: 'chip', pri: null },
    { key: 'chip', label: 'Nhãn', kind: 'chip', pri: 6, on: true },
    { key: 'title', label: 'Tiêu đề', kind: 'text', pri: 0, on: true },
    { key: 'aud', label: 'Nút nghe', kind: 'audio', pri: 5 },
    { key: 'meta', label: 'Dòng phụ', kind: 'text', pri: 8 },
    { key: 'sub', label: 'Mô tả', kind: 'text', pri: 8, on: true },
    { key: 'ex', label: 'Ví dụ', kind: 'text', pri: 7 },
    { key: 'tags', label: 'Thẻ', kind: 'list', pri: 7 },
    { key: 'prog', label: 'Tiến độ', kind: 'progress', pri: 5 },
    { key: 'who', label: 'Người', kind: 'person', pri: 7 },
  ],
  info: [
    { key: 'badge', label: 'Biểu tượng', kind: 'badge', pri: 6, on: true },
    { key: 'date', label: 'Ngày', kind: 'chip', pri: 7 },
    { key: 'chip', label: 'Nhãn', kind: 'chip', pri: 6 },
    { key: 'num', label: 'Con số', kind: 'text', pri: 6 },
    { key: 'title', label: 'Tiêu đề', kind: 'text', pri: 1, on: true },
    { key: 'sub', label: 'Mô tả', kind: 'text', pri: 8, on: true },
    { key: 'list', label: 'Danh sách', kind: 'list', pri: 3 },
    { key: 'btn', label: 'Nút', kind: 'button', pri: 2 },
  ],
  compare: [HEAD],
  flash: [],
  diagram: [HEAD],
  // Card Đọc (0.10.27): phần Nội dung cuộn trong khung riêng nên không bao giờ bị ẩn khi tràn (pri 0).
  read: [
    { key: 'img', label: 'Ảnh', kind: 'img', pri: 4, on: true },
    { key: 'chip', label: 'Nhãn', kind: 'chip', pri: 6, on: true },
    { key: 'title', label: 'Tiêu đề', kind: 'text', pri: 0, on: true },
    { key: 'aud', label: 'Nút nghe', kind: 'audio', pri: 0, on: true },
    { key: 'body', label: 'Nội dung', kind: 'text', pri: 0, on: true },
  ],
};

export interface FlashFace {
  text?: string;
  img?: string | null;
  audio?: string | null;
  /** Video của mặt thẻ (loại thẻ có video). */
  video?: string | null;
}
export interface FlashData {
  front: FlashFace;
  back: FlashFace;
  flip?: 'horizontal' | 'vertical' | 'fade';
  /**
   * Loại thẻ: chỉ chữ (mặc định); chữ – hình (mặt trước có hình); chữ – hình – video (mặt trước
   * hình, mặt sau video). Mặt nào cũng gắn thêm âm được.
   */
  kind?: FlashKind;
  /** Mặt đang soạn. */
  side?: 'front' | 'back';
}
export type FlashKind = 'text' | 'text-img' | 'text-img-video';
export const FLASH_KINDS: { id: FlashKind; label: string }[] = [
  { id: 'text', label: 'Chữ – Chữ' },
  { id: 'text-img', label: 'Chữ – Hình' },
  { id: 'text-img-video', label: 'Chữ – Hình – Video' },
];
/** Mặt thẻ có khung hình / khung video theo loại thẻ (kể cả khi chưa tải tệp: hiện ảnh mẫu). */
export function flashSlots(kind: FlashKind | undefined, side: 'front' | 'back') {
  return {
    img: kind === 'text-img' || kind === 'text-img-video' ? side === 'front' : false,
    video: kind === 'text-img-video' && side === 'back',
  };
}
export interface CompareCol {
  title: string;
  img?: string | null;
  items: string[];
}
export interface CompareData {
  cols: CompareCol[];
  mark?: 'dot' | 'tick' | 'none';
  headerStyle?: 'filled' | 'plain';
  /** Có ảnh đầu cột. */
  showImg?: boolean;
}
export type DiagramKind = 'spider' | 'venn' | 'tree' | 'flow';
export interface DiagramData {
  kind: DiagramKind;
  nodes: unknown;
  /** Hướng của flow. */
  dir?: 'row' | 'column';
  /** Khi dạy: nhánh / bước ẩn, mỗi lần bấm card hiện thêm một (mốc 10 đợt 9). */
  step?: boolean;
}
/** Đợt 21: cỡ chữ riêng của card: Theo slide, bậc A1–A4 (1–4); vắng = Theo khung (kéo góc co đều). */
export type CardTextSize = 'slide' | 1 | 2 | 3 | 4;
export interface CardData {
  form: CardForm;
  preset: string;
  layout?: CardLayout;
  scale?: number;
  textSize?: CardTextSize;
  ratio?: string;
  parts?: Record<string, boolean>;
  text?: Record<string, string | string[]>;
  media?: Record<string, string | null>;
  look?: Record<string, unknown>;
  flash?: FlashData | null;
  compare?: CompareData | null;
  diagram?: DiagramData | null;
  /** Card Đọc: chế độ phát âm, từ mới. */
  read?: ReadData | null;
}

export const MIN_SCALE = 0.5;
export const MAX_SCALE = 4;
export const DEFAULT_SCALE = 1.5;
/** Cỡ chữ gốc của card ở hệ số 1 (đơn vị thiết kế, khung có cạnh ngắn 1080). */
export const BASE_PX = 16;
/** Điểm gãy bố cục: rộng / cao vượt mức này thì card dọc chuyển ngang (và ngược lại). */
export const BREAKPOINT = 1.25;
export const clampScale = (v: number) =>
  Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(v * 100) / 100));

/**
 * Hệ số của card có Cỡ chữ riêng (đợt 21): Theo slide = 1,5 (chữ thân card = chữ thân của layer chứa); A1–A4 =
 * 1,5 × bậc (32 / 40 / 48 / 56) ÷ cỡ gốc theme. Theo khung (vắng) trả null: dùng `scale` như cũ.
 */
export function sizedScale(data: { textSize?: unknown }, theme: Theme): number | null {
  const t = data.textSize;
  if (t === 'slide') return DEFAULT_SCALE;
  if (typeof t === 'number' && t >= 1 && t <= 4) {
    const base = typeOf(theme)?.base ?? DEFAULT_BASE;
    return clampScale((DEFAULT_SCALE * TYPE_BASES[t - 1]) / base);
  }
  return null;
}
/** Card có Cỡ chữ riêng: kéo góc chỉ đổi khung, không đổi chữ. */
export const fixedText = (data: { textSize?: unknown } | null | undefined) =>
  !!data && data.textSize !== undefined;

// ---------- Mẫu ----------

export interface CardPreset {
  id: string;
  form: CardForm;
  name: string;
  layout: CardLayout;
  /** Các phần bật. */
  parts: string[];
  /** Chữ mẫu (chỉ điền vào phần chưa có nội dung). */
  text: Record<string, string | string[]>;
  ratio?: string;
  /** Cỡ lúc chèn (đơn vị thiết kế). */
  size: [number, number];
  flash?: FlashData;
  compare?: CompareData;
  diagram?: DiagramData;
}

const MEDIA_TEXT = {
  chip: 'Animal',
  title: 'Tiêu đề',
  sub: 'Mô tả ngắn',
  corner: 'New',
  dur: '2:30',
  meta: 'Unit 1 · Lesson 2',
  ex: 'This is an example.',
  tags: ['pet', 'animal'],
  prog: '60',
  who: 'Teacher',
};
const INFO_TEXT = {
  badge: 'star',
  date: '12/11',
  chip: 'Note',
  num: '12',
  title: 'Tiêu đề',
  sub: 'Mô tả ngắn',
  list: ['Ý thứ nhất', 'Ý thứ hai', 'Ý thứ ba'],
  btn: 'Start',
};
const READ_TEXT = {
  chip: 'Reading',
  title: 'Tiêu đề bài đọc',
  body:
    'Brackish-water shrimp is one of the key seafood exports. The farming area keeps growing every year.\n' +
    'Many farms now rotate rice and shrimp. This model is friendly to the environment.',
};
const COMPARE: CompareData = {
  cols: [
    { title: 'Dog', img: null, items: ['barks', 'has a tail'] },
    { title: 'Cat', img: null, items: ['meows', 'has a tail'] },
  ],
  mark: 'dot',
  headerStyle: 'filled',
  showImg: false,
};
const FLASH: FlashData = {
  front: { text: 'cat', img: null, audio: null },
  back: { text: 'con mèo', img: null, audio: null },
  flip: 'horizontal',
  side: 'front',
};

export const CARD_PRESETS: CardPreset[] = [
  {
    id: 'media-vertical',
    form: 'media',
    name: 'Ảnh trên',
    layout: 'column',
    parts: ['img', 'chip', 'title', 'sub'],
    text: MEDIA_TEXT,
    ratio: '16:9',
    size: [560, 600],
  },
  {
    id: 'media-horizontal',
    form: 'media',
    name: 'Ảnh trái',
    layout: 'row',
    parts: ['img', 'chip', 'title', 'sub'],
    text: MEDIA_TEXT,
    ratio: '4:3',
    size: [860, 380],
  },
  {
    id: 'media-cover',
    form: 'media',
    name: 'Ảnh phủ chữ',
    layout: 'cover',
    parts: ['img', 'title', 'sub'],
    text: MEDIA_TEXT,
    ratio: '4:3',
    size: [600, 460],
  },
  {
    id: 'media-video',
    form: 'media',
    name: 'Video',
    layout: 'column',
    parts: ['img', 'play', 'dur', 'title', 'sub'],
    text: MEDIA_TEXT,
    ratio: '16:9',
    size: [560, 560],
  },
  {
    id: 'media-vocab',
    form: 'media',
    name: 'Từ vựng',
    layout: 'column',
    parts: ['img', 'title', 'aud', 'ex'],
    text: { ...MEDIA_TEXT, title: 'cat', ex: 'The cat is on the mat.' },
    ratio: '4:3',
    size: [520, 640],
  },
  {
    id: 'info-icon',
    form: 'info',
    name: 'Biểu tượng + chữ',
    layout: 'column',
    parts: ['badge', 'title', 'sub'],
    text: INFO_TEXT,
    size: [520, 400],
  },
  {
    id: 'info-number',
    form: 'info',
    name: 'Con số nổi bật',
    layout: 'column',
    parts: ['num', 'title', 'sub'],
    text: INFO_TEXT,
    size: [460, 400],
  },
  {
    id: 'info-list',
    form: 'info',
    name: 'Danh sách đánh dấu',
    layout: 'column',
    parts: ['title', 'list'],
    text: INFO_TEXT,
    size: [560, 440],
  },
  {
    id: 'info-notice',
    form: 'info',
    name: 'Thông báo có nút',
    layout: 'row',
    parts: ['badge', 'title', 'sub', 'btn'],
    text: INFO_TEXT,
    size: [820, 300],
  },
  {
    id: 'compare-basic',
    form: 'compare',
    name: 'Hai cột',
    layout: 'column',
    parts: [],
    text: { title: 'So sánh' },
    size: [900, 480],
    compare: COMPARE,
  },
  {
    id: 'compare-plain',
    form: 'compare',
    name: 'Đầu cột trơn, dấu tích',
    layout: 'column',
    parts: [],
    text: { title: 'So sánh' },
    size: [900, 480],
    compare: { ...COMPARE, mark: 'tick', headerStyle: 'plain' },
  },
  {
    id: 'compare-img',
    form: 'compare',
    name: 'Có ảnh đầu cột',
    layout: 'column',
    parts: [],
    text: { title: 'So sánh' },
    size: [900, 620],
    compare: { ...COMPARE, showImg: true },
  },
  {
    id: 'flash-basic',
    form: 'flash',
    name: 'Chữ hai mặt',
    layout: 'column',
    parts: [],
    text: {},
    size: [520, 400],
    flash: FLASH,
  },
  {
    id: 'flash-vertical',
    form: 'flash',
    name: 'Lật dọc',
    layout: 'column',
    parts: [],
    text: {},
    size: [520, 400],
    flash: { ...FLASH, flip: 'vertical' },
  },
  {
    id: 'flash-fade',
    form: 'flash',
    name: 'Mờ dần',
    layout: 'column',
    parts: [],
    text: {},
    size: [520, 400],
    flash: { ...FLASH, flip: 'fade' },
  },
  {
    id: 'flash-text-img',
    form: 'flash',
    name: 'Chữ – Hình',
    layout: 'column',
    parts: [],
    text: {},
    size: [520, 480],
    flash: { ...FLASH, kind: 'text-img' },
  },
  {
    id: 'flash-img-video',
    form: 'flash',
    name: 'Chữ – Hình – Video',
    layout: 'column',
    parts: [],
    text: {},
    size: [640, 520],
    flash: { ...FLASH, kind: 'text-img-video' },
  },
  {
    id: 'read-vertical',
    form: 'read',
    name: 'Ảnh trên',
    layout: 'column',
    parts: ['img', 'chip', 'title', 'aud', 'body'],
    text: READ_TEXT,
    ratio: '16:9',
    size: [640, 820],
  },
  {
    id: 'read-horizontal',
    form: 'read',
    name: 'Ảnh trái',
    layout: 'row',
    parts: ['img', 'chip', 'title', 'aud', 'body'],
    text: READ_TEXT,
    ratio: '3:4',
    size: [1000, 600],
  },
  {
    id: 'read-text',
    form: 'read',
    name: 'Chỉ chữ',
    layout: 'column',
    parts: ['chip', 'title', 'aud', 'body'],
    text: READ_TEXT,
    size: [640, 600],
  },
  {
    id: 'diagram-spider',
    form: 'diagram',
    name: 'Spider',
    layout: 'column',
    parts: [],
    text: { title: 'Sơ đồ' },
    size: [860, 600],
    diagram: {
      kind: 'spider',
      nodes: { center: 'Animals', items: ['dog', 'cat', 'bird', 'fish'] },
    },
  },
  {
    id: 'diagram-venn',
    form: 'diagram',
    name: 'Venn',
    layout: 'column',
    parts: [],
    text: { title: 'Sơ đồ' },
    size: [860, 560],
    diagram: {
      kind: 'venn',
      nodes: [
        { pos: 'L', text: 'barks' },
        { pos: 'B', text: 'has a tail' },
        { pos: 'R', text: 'meows' },
      ],
    },
  },
  {
    id: 'diagram-tree',
    form: 'diagram',
    name: 'Tree',
    layout: 'column',
    parts: [],
    text: { title: 'Sơ đồ' },
    size: [860, 520],
    diagram: { kind: 'tree', nodes: { top: 'Food', bottom: ['fruit', 'meat', 'veg'] } },
  },
  {
    id: 'diagram-flow',
    form: 'diagram',
    name: 'Flow',
    layout: 'column',
    parts: [],
    text: { title: 'Sơ đồ' },
    size: [1000, 360],
    diagram: {
      kind: 'flow',
      dir: 'row',
      nodes: [
        { stage: '1', text: 'Wake up' },
        { stage: '2', text: 'Brush teeth' },
        { stage: '3', text: 'Go to school' },
      ],
    },
  },
];
export const cardPreset = (id: string) => CARD_PRESETS.find((p) => p.id === id) ?? null;
export const presetsOf = (form: CardForm) => CARD_PRESETS.filter((p) => p.form === form);

/** Các phần đang bật của card (phần chưa khai báo lấy mặc định của dạng). */
export function partOn(card: Pick<CardData, 'form' | 'parts'>, key: string): boolean {
  const v = card.parts?.[key];
  if (v !== undefined) return v;
  return !!FORM_PARTS[card.form]?.find((p) => p.key === key)?.on;
}

// ---------- Sơ đồ: đổi qua lại giữa các kiểu mà không mất chữ ----------

export const DIAGRAM_LIMITS: Record<DiagramKind, [number, number]> = {
  spider: [3, 8],
  venn: [2, 3],
  tree: [1, 8],
  flow: [2, 6],
};
type VennNode = { pos: string; text: string };
type FlowNode = { stage: string; text: string };

/** Mọi ô chữ của sơ đồ thành một danh sách (ô đầu = tâm / đỉnh nếu có). */
export function diagramTexts(d: DiagramData): string[] {
  const n = d.nodes;
  if (d.kind === 'spider') {
    const s = (n ?? {}) as { center?: string; items?: string[] };
    return [s.center ?? '', ...(s.items ?? [])];
  }
  if (d.kind === 'tree') {
    const t = (n ?? {}) as { top?: string; bottom?: string[] };
    return [t.top ?? '', ...(t.bottom ?? [])];
  }
  if (d.kind === 'venn') {
    const v = (Array.isArray(n) ? n : []) as VennNode[];
    const b = v.find((x) => x.pos === 'B')?.text ?? '';
    return [b, ...v.filter((x) => x.pos !== 'B').map((x) => x.text)];
  }
  return ((Array.isArray(n) ? n : []) as FlowNode[]).map((x) => x.text);
}
const pad = (list: string[], n: number, fill: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => list[i] ?? fill(i));

/** Dựng `nodes` của một kiểu sơ đồ từ danh sách chữ. */
export function diagramFrom(kind: DiagramKind, texts: string[], count?: number): DiagramData {
  const [lo, hi] = DIAGRAM_LIMITS[kind];
  const clamp = (n: number) => Math.min(hi, Math.max(lo, n));
  if (kind === 'flow') {
    const n = clamp(count ?? texts.filter(Boolean).length);
    const src = texts.filter(Boolean);
    return {
      kind,
      dir: 'row',
      nodes: pad(src, n, (i) => `Bước ${i + 1}`).map((text, i) => ({ stage: String(i + 1), text })),
    };
  }
  const [head, ...rest] = texts;
  const n = clamp(count ?? rest.length);
  const items = pad(rest, n, (i) => `Ý ${i + 1}`);
  if (kind === 'spider') return { kind, nodes: { center: head || 'Chủ đề', items } };
  if (kind === 'tree') return { kind, nodes: { top: head || 'Chủ đề', bottom: items } };
  const pos = n === 2 ? ['L', 'R'] : ['L', 'R', 'D'];
  return {
    kind,
    nodes: [
      { pos: 'B', text: head || 'Chung' },
      ...items.map((text, i) => ({ pos: pos[i], text })),
    ],
  };
}
/** Số nhánh / vòng / bước hiện có. */
export function diagramCount(d: DiagramData): number {
  const n = diagramTexts(d).length;
  return d.kind === 'flow' ? n : n - 1;
}

// ---------- Tạo và đổi mẫu ----------

function fillText(
  cur: Record<string, string | string[]>,
  sample: Record<string, string | string[]>,
) {
  const out = { ...cur };
  for (const [k, v] of Object.entries(sample)) if (out[k] === undefined) out[k] = v;
  return out;
}

/** Card mới theo một mẫu. */
export function makeCard(presetId: string): CardData {
  const p = cardPreset(presetId) ?? CARD_PRESETS[0];
  return applyPreset(
    { form: p.form, preset: p.id, scale: DEFAULT_SCALE, parts: {}, text: {}, media: {}, look: {} },
    p.id,
  );
}

/**
 * Đổi mẫu. Trong cùng dạng: giữ nguyên nội dung đã nhập (phần mẫu mới không dùng chỉ bị ẩn).
 * Khác dạng: giữ chữ / ảnh trùng khóa, dữ liệu riêng của dạng cũ vẫn nằm đó để quay lại được.
 */
export function applyPreset(card: CardData, presetId: string): CardData {
  const p = cardPreset(presetId);
  if (!p) return card;
  const defs = FORM_PARTS[p.form];
  const parts: Record<string, boolean> = { ...(card.parts ?? {}) };
  for (const d of defs) parts[d.key] = p.parts.includes(d.key);
  const next: CardData = {
    ...card,
    form: p.form,
    preset: p.id,
    layout: p.layout,
    parts,
    text: fillText(card.text ?? {}, p.text),
    media: card.media ?? {},
    look: card.look ?? {},
  };
  if (p.ratio) next.ratio = card.form === p.form ? (card.ratio ?? p.ratio) : p.ratio;
  if (p.form === 'flash') {
    const cur = card.flash;
    next.flash = cur
      ? { ...cur, flip: p.flash!.flip, kind: p.flash!.kind ?? cur.kind }
      : (structuredClone(p.flash) as FlashData);
  }
  if (p.form === 'compare') {
    const cur = card.compare;
    const c = p.compare!;
    next.compare = cur
      ? { ...cur, mark: c.mark, headerStyle: c.headerStyle, showImg: c.showImg }
      : (structuredClone(c) as CompareData);
  }
  if (p.form === 'diagram') {
    const cur = card.diagram;
    const d = p.diagram!;
    next.diagram = !cur
      ? (structuredClone(d) as DiagramData)
      : cur.kind === d.kind
        ? cur
        : diagramFrom(d.kind, diagramTexts(cur));
  }
  return next;
}

// ---------- Hình thức theo theme + chỉnh riêng (`look`) ----------

export interface CardLook {
  fill: string;
  ink: string;
  muted: string;
  accent: string;
  onAccent: string;
  line: string;
  radius: number;
  border: number;
  shadow: string;
  pad: number;
  gap: number;
  upper: boolean;
  /** Nền nhãn (chip) và chữ trên nhãn; chưa chỉnh riêng (`look.labelColor`) = Auto theo màu nhấn. */
  label: string;
  onLabel: string;
}
export const LOOK_KEYS = [
  'fill',
  'ink',
  'accent',
  'labelColor',
  'radius',
  'border',
  'shadow',
  'pad',
  'gap',
  // Kiểu ô đáp án của Quiz Card (đợt dùng thử C2-02).
  'optFill',
  'optBorder',
  'optBorderColor',
  'optRadius',
  // Màu viền khung, màu bóng (đồng bộ 10, C2).
  'lineColor',
  'shadowColor',
];

type Tok = Record<string, unknown>;
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clampNum = (v: unknown, lo: number, hi: number, d: number) =>
  Math.min(hi, Math.max(lo, num(v, d)));

/** Giá trị gốc theo theme (đơn vị thiết kế, chưa nhân hệ số) để Panel hiện và "về theme". */
export function themeLook(theme: Theme, group: 'card' | 'quiz'): Record<string, unknown> {
  const card = (theme.tokens.card ?? {}) as Tok;
  const quiz = (theme.tokens.quiz ?? {}) as Tok;
  // Quiz Card: khoảng giữa đáp án / các phần mặc định là `space.md` cho thoáng (SPEC §5.1, bản 1.4).
  const space = theme.tokens.space ?? {};
  const gap =
    group === 'quiz' ? num(quiz.gap, num(space.md, num(card.gap, 12))) : num(card.gap, 12);
  return {
    fill: 'token:color.card',
    ink: 'token:color.ink',
    accent: `token:color.${group === 'quiz' ? String(quiz.accent ?? 'primary') : 'primary'}`,
    radius: num(group === 'quiz' ? quiz.radius : card.radius, num(card.radius, 20)),
    border: num(card.border, 2),
    shadow: String(card.shadow ?? 'none'),
    pad: num(card.pad, 20),
    gap,
  };
}

const roleOn = (role: string | undefined) =>
  role ? `on${role[0].toUpperCase()}${role.slice(1)}` : '';

/** Giá trị nhìn cuối: theme → chỉnh riêng. Cỡ đã nhân theo `k` (hệ số card × đơn vị khung). */
export function resolveLook(
  theme: Theme,
  look: Record<string, unknown> | undefined,
  group: 'card' | 'quiz',
  k: number,
): CardLook {
  const t = theme.tokens;
  const v = { ...themeLook(theme, group), ...(look ?? {}) };
  const card = (t.card ?? {}) as Tok;
  const accent = colorOf(theme, String(v.accent), 'primary');
  const role = Object.entries(t.color).find(([, c]) => c === accent)?.[0];
  const on = role ? `on${role[0].toUpperCase()}${role.slice(1)}` : '';
  const k15 = k / DEFAULT_SCALE;
  const fill = colorOf(theme, String(v.fill), 'card');
  const c = t.color;
  // Màu chữ / màu nhấn chưa chỉnh riêng = Auto: theo theme, nền không đủ tương phản thì đổi sang
  // màu khác của theme dễ đọc trên nền (chữ ≥ 4,5 : 1, màu nhấn ≥ 3 : 1).
  const ink =
    look?.ink === undefined
      ? readableOn(colorOf(theme, String(v.ink), 'ink'), fill, [c.ink, c.paper, c.onPrimary], 4.5)
      : colorOf(theme, String(v.ink), 'ink');
  const autoAccent =
    look?.accent === undefined
      ? readableOn(accent, fill, [c.primary, c.secondary, c.accent, ink], 3)
      : accent;
  const autoRole =
    autoAccent === accent ? on : roleOn(Object.entries(c).find(([, x]) => x === autoAccent)?.[0]);
  // Chữ trên màu nhấn: theo cặp "on" của theme; nếu không đạt 4,5 : 1 (nhấn tự đổi sang màu khác, ví dụ
  // trắng trên card nền đỏ) thì chọn màu chữ dễ đọc nhất trên chính màu nhấn đó.
  const pairOn = t.color[autoRole] ?? t.color.onPrimary;
  const onAccent =
    isHex(pairOn) && isHex(autoAccent) && contrastOf(pairOn, autoAccent) < 4.5
      ? inkFor(autoAccent, [c.ink, c.card, c.paper, c.onPrimary], 4.5)
      : pairOn;
  // Màu nhãn (SPEC §4.3): Auto = màu nhấn (đã tự đổi cho dễ thấy trên nền); chọn riêng thì dùng màu
  // đó. Chữ trên nhãn tự chọn màu dễ đọc (≥ 4,5 : 1).
  const label =
    look?.labelColor === undefined
      ? autoAccent
      : colorOf(theme, String(look.labelColor), 'primary');
  const labelRole = roleOn(Object.entries(c).find(([, x]) => x === label)?.[0]);
  const onLabel = readableOn(
    label === autoAccent ? onAccent : (t.color[labelRole] ?? c.onPrimary),
    label,
    [c.onPrimary, c.card, c.ink, c.paper],
    4.5,
  );
  return {
    fill,
    ink,
    muted: t.color.muted,
    accent: autoAccent,
    onAccent,
    line: t.color[t.border?.color ?? 'line'] ?? t.color.line,
    radius: num(v.radius, 0) * k15,
    border: num(v.border, 0) * k15,
    shadow: (t.shadow ?? {})[String(v.shadow)] ?? 'none',
    pad: num(v.pad, 0) * k15,
    gap: num(v.gap, 0) * k15,
    upper: !!card.upper,
    label,
    onLabel,
  };
}

/**
 * Biến CSS của thang chữ trong card (SPEC §7.5, đợt 16): cỡ từng vai trò tính bằng em so với chữ thân của
 * card (`--ts-<vai trò>`), khoảng dòng (`--tl-…`), độ đậm (`--tw-…`). CSS dùng `var(--ts-h2, <cỡ cũ>)` nên
 * course cũ (không có biến) vẽ như trước.
 */
export function typeVars(
  type: TypeTokens,
  bodyPx: number,
  density = 1,
  fonts?: { heading?: string; body?: string },
): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const r of TYPE_ROLES) {
    const k = roleLook(type, r, density, isHeadingRole(r) ? fonts?.heading : fonts?.body);
    out[`--ts-${r}`] = `${Math.round((k.size / bodyPx) * 1000) / 1000}em`;
    out[`--tl-${r}`] = k.line;
    out[`--tw-${r}`] = k.weight;
    if (k.track) out[`--tt-${r}`] = `${k.track}em`;
  }
  return out;
}

/** Biến CSS của card: phần vẽ chỉ dùng các biến này, không có mã màu cứng. */
export function lookVars(
  theme: Theme,
  frame: Course['frame'],
  scale: number,
  look: Record<string, unknown> | undefined,
  group: 'card' | 'quiz',
  /** Hệ số mật độ của trang chứa card (mốc 10 đợt 17; 1 = Vừa). */
  density = 1,
): { vars: Record<string, string | number>; fontPx: number; small: boolean; l: CardLook } {
  const u = unit(frame);
  // Cảnh báo chữ nhỏ theo hệ số người soạn đặt (trước khi nhân thang).
  const small = scale < 1 - 0.001;
  // Thang chữ theo vai trò (SPEC §7.5, mốc 10 đợt 16): course có `type` thì chữ thân của card = vai trò
  // Thân; `scale` thành hệ số nhân trên thang (1,5 = × 1). Đệm, bo, khoảng cách co theo cùng hệ số.
  const type = typeOf(theme);
  const body = type ? roleLook(type, 'body', density) : null;
  if (body) scale = (scale * body.size) / (BASE_PX * DEFAULT_SCALE);
  const l = resolveLook(theme, look, group, scale * u);
  // "Không nền": card trong suốt, bỏ viền và bóng (chữ nằm thẳng trên nền slide).
  if (look?.noFill) {
    l.fill = 'transparent';
    l.border = 0;
    l.shadow = 'none';
  }
  // Màu bóng chọn riêng (đồng bộ 10, C2).
  if (look?.shadowColor !== undefined)
    l.shadow = tintShadow(l.shadow, colorOf(theme, String(look.shadowColor), 'ink'));
  const c = theme.tokens.color;
  // Ô đáp án (và các ô con của quiz) có kiểu riêng, tách khỏi khung card (đợt dùng thử C2-02):
  // mặc định theo theme, chỉnh riêng ở `look.optFill / optBorder / optBorderColor / optRadius`.
  const base = themeLook(theme, group);
  const k15 = (scale * u) / DEFAULT_SCALE;
  const optFill =
    look?.optFill === undefined
      ? colorOf(theme, String(base.fill), 'card')
      : look.optFill === 'none'
        ? 'transparent'
        : colorOf(theme, String(look.optFill), 'card');
  const optBorder = num(look?.optBorder, num(base.border, 0)) * k15;
  const optLine =
    look?.optBorderColor === undefined
      ? isHex(l.fill) && l.fill.toUpperCase() !== String(c.card).toUpperCase()
        ? borderFor(l.fill)
        : l.line
      : colorOf(theme, String(look.optBorderColor), 'line');
  const optRadius = num(look?.optRadius, num(base.radius, 0)) * k15;
  const fontPx = BASE_PX * scale * u;
  const quiz = (theme.tokens.quiz ?? {}) as Tok;
  // Đồng bộ 10, C1 / C2: card có nền riêng (khác nền thẻ của theme) thì mọi màu phụ tính từ nền card: nền
  // phụ = bậc kế cận, viền = viền theo nền, chữ mờ = chữ pha 65 % với nền (vẫn ≥ 3 : 1), màu phụ / nhấn
  // tự đổi cho tách khỏi nền.
  // Đồng bộ 10, việc 14: card "Không nền" lấy nguồn màu từ nền đáp án nếu đã chọn riêng (`optFill`),
  // không có thì theo theme.
  const pickedOpt = look?.optFill !== undefined && look.optFill !== 'none' && isHex(optFill);
  const src = look?.noFill ? (pickedOpt ? optFill : null) : l.fill;
  const own = !!src && isHex(src) && src.toUpperCase() !== String(c.card).toUpperCase();
  const srcInk =
    own && look?.noFill ? inkFor(src!, [l.ink, c.ink, c.card, c.paper, c.onPrimary], 4.5) : l.ink;
  const darkPool = [c.ink, c.card, c.paper, c.onPrimary];
  const paper = own ? subTone(src!) : c.paper;
  // Màu viền khung chọn riêng (đồng bộ 10, C2: `look.lineColor`), không thì theo nền card / theme.
  const line =
    look?.lineColor !== undefined
      ? colorOf(theme, String(look.lineColor), 'line')
      : own && !look?.noFill
        ? borderFor(src!)
        : l.line;
  // Chữ mờ, viền nằm thẳng trên nền khi card "Không nền" nên giữ theo theme.
  const ownBg = own && !look?.noFill;
  const mutedMix = ownBg ? mixHex(l.ink, src!, 0.65) : l.muted;
  const muted = ownBg && contrastOf(mutedMix, src!) < 3 ? l.ink : mutedMix;
  const second = own
    ? readableOn(c.secondary, src!, [c.secondary, c.primary, c.accent, srcInk], 3)
    : c.secondary;
  const third = own
    ? readableOn(c.accent, src!, [c.accent, c.primary, c.secondary, srcInk], 3)
    : c.accent;
  const onOf = (bg: string, pref: string) => inkFor(bg, [pref, ...darkPool], 4.5);
  const optBg = optFill === 'transparent' ? l.fill : optFill;
  // Nút nghe trong card theo luật nút Audio (màu nền card; "Không nền" thì theo nền đáp án đã chọn riêng,
  // không có thì theo theme).
  const aud = speakerColors(theme, look?.noFill ? (pickedOpt ? optFill : null) : l.fill, false);
  return {
    l,
    fontPx,
    // Cảnh báo chữ nhỏ khi hệ số co dưới 1,0 (chữ gốc dưới 16 px ở khung 1080).
    small,
    vars: {
      ...(type && body ? typeVars(type, body.size, density, theme.tokens.font) : {}),
      '--lc-fill': l.fill,
      '--lc-ink': l.ink,
      '--lc-muted': muted,
      '--lc-accent': l.accent,
      '--lc-on-accent': l.onAccent,
      '--lc-label': l.label,
      '--lc-on-label': l.onLabel,
      '--lc-line': line,
      '--lc-paper': paper,
      '--lc-on-paper': onOf(paper, l.ink),
      '--lc-second': second,
      '--lc-on-second': onOf(second, c.onSecondary),
      '--lc-third': third,
      '--lc-on-third': onOf(third, c.onAccent),
      '--lc-aud-bg': aud.bg,
      '--lc-aud-fg': aud.fg,
      '--lc-aud-line': aud.border,
      '--lc-aud-shadow': aud.shadow,
      // Màu thanh hover của nút nghe (đồng bộ 10, việc 13): như nút loa ngoài slide (`speakerColors.ctl`).
      '--lc-aud-ctl': aud.ctl,
      '--lc-reward': c.reward,
      '--lc-on-reward': c.onReward,
      '--lc-ok': c[String(quiz.ok ?? 'success')] ?? c.success,
      '--lc-on-ok': c.onSuccess,
      '--lc-no': c[String(quiz.no ?? 'danger')] ?? c.danger,
      '--lc-on-no': c.onDanger,
      '--lc-overlay': c.overlay,
      '--lq-fill': optFill,
      '--lq-ink': isHex(optBg) ? inkFor(optBg, [l.ink, ...darkPool], 4.5) : l.ink,
      '--lq-border': `${optBorder}px`,
      '--lq-line': optLine,
      '--lq-radius': `${optRadius}px`,
      '--lc-radius': `${l.radius}px`,
      '--lc-border': `${l.border}px`,
      '--lc-shadow': l.shadow,
      '--lc-pad': `${l.pad}px`,
      '--lc-gap': `${l.gap}px`,
      '--lc-font-h': fontFamily(theme.tokens.font.heading),
      '--lc-font-b': fontFamily(theme.tokens.font.body),
      '--lc-font-q': fontFamily(theme.tokens.font.quiz ?? theme.tokens.font.heading),
      '--lc-weight-h': type ? type.roles.h2.w : (theme.tokens.weight?.heading ?? 800),
      '--lc-weight-b': type ? type.roles.body.w : (theme.tokens.weight?.body ?? 500),
      '--lc-weight-q': theme.tokens.weight?.quiz ?? 800,
      '--lc-upper': l.upper ? 'uppercase' : 'none',
      '--lc-lh': clampNum(look?.lineH, 1, 2.4, body?.line ?? 1.35),
      '--lc-media': `${clampNum(look?.mediaPct, 20, 80, 42)}%`,
      '--lc-media-col': `${clampNum(look?.mediaPct, 20, 80, 62)}%`,
      '--lc-node-k': clampNum(look?.nodeScale, 0.5, 2.5, 1),
      '--lc-stage-k': clampNum(look?.stageScale, 0.5, 2.5, 1),
    },
  };
}

// ---------- Đường dẫn vào dữ liệu card (sửa tại chỗ, Panel) ----------

export function getPath(root: unknown, path: string): unknown {
  let cur = root;
  for (const k of path.split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[k];
  }
  return cur;
}
/** Đặt giá trị theo đường dẫn "a.b.0.c"; tự tạo nhánh thiếu. Sửa trực tiếp `root` (bản nháp). */
export function setPath(root: Record<string, unknown>, path: string, value: unknown): void {
  const keys = path.split('.');
  let cur: Record<string, unknown> = root;
  keys.slice(0, -1).forEach((k, i) => {
    if (cur[k] === null || typeof cur[k] !== 'object') cur[k] = /^\d+$/.test(keys[i + 1]) ? [] : {};
    cur = cur[k] as Record<string, unknown>;
  });
  cur[keys[keys.length - 1]] = value;
}
