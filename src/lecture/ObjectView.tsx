import { PRESS_DEFAULT } from './fx';
import { resolveSrc } from '../core/assetUrl';
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { childrenOf } from '../core/courseOps';
import type { BlockLayout, Course, ImageItem, Layer, Obj, Theme } from '../core/types';
import { objAudio, type AudioCtl } from './audio';
import { AudioBadge, AudioCtlBar, stopEvents } from './AudioBadge';
import { AudioBarView, ScriptObjView } from './AudioTrack';
import { CardView } from './card/CardView';
import { isQuizType, type QuizAction, type QuizRun } from './card/quiz';
import { QuizObjView, QuizView } from './card/QuizView';
import { FreeQuizLayer } from './card/FreeQuizLayer';
import { LectureIcon } from './icons';
import { substVars } from './rich';
import { RichText } from './RichText';
import type { ScriptMask } from './ScriptLines';
import { ReadingView } from './ReadingView';
import { StageVideoView } from './StageVideo';
import { ImageStageView } from './ImageStage';
import { MapTourStageView } from './MapTourStage';
import type { TrackAudio } from './track';
import { buttonSiblings, contentAt, resolveStyle, type Resolved } from './style';
import { colorOf, spaceOf, speakerColors, unit } from './theme';
import { roleSize, typeOf } from '../core/typeScale';

/** Cỡ sẵn của Icon / Audio / Video (cạnh, hoặc chiều cao Video) và hệ số theo chữ thân (đợt 21). */
const ICON_STEPS: [number, number][] = [
  [48, 1.5],
  [64, 2],
  [96, 3],
  [128, 4],
];
/**
 * Đợt 21: Icon / Audio / Video / Icon Note nằm trong Block của Task, đang ở một cỡ sẵn (XS / S / M / L), thì cỡ
 * tính theo chữ thân của trang (S = 2 ×, M = 3 ×, L = 4 × chữ thân; sàn 48), nên đổi cùng mật độ và nút cỡ
 * chữ. Cỡ tự chỉnh (không trùng cỡ sẵn), đối tượng tự do và course cũ giữ px.
 */
export function textSizedObj(
  o: Obj,
  parent: Obj | null,
  ctx: Pick<ViewCtx, 'course' | 'layer' | 'density'>,
): Obj {
  if (!parent || o.free || ctx.layer.kind !== 'task') return o;
  if (o.type !== 'icon' && o.type !== 'audio' && o.type !== 'video') return o;
  const type = typeOf(ctx.course.theme);
  if (!type) return o;
  const u = unit(ctx.course.frame);
  const side = o.h / u;
  const step = ICON_STEPS.find(([n]) => Math.abs(side - n) <= 1);
  if (!step) return o;
  if (
    o.type === 'video'
      ? Math.abs(o.w / u - (step[0] * 16) / 9) > 2
      : Math.abs(o.w / u - step[0]) > 1
  )
    return o;
  const h = Math.round(Math.max(48, roleSize(type, 'body', ctx.density ?? 1) * step[1]) * u);
  const w = o.type === 'video' ? Math.round((h * 16) / 9) : h;
  return w === o.w && h === o.h ? o : { ...o, w, h };
}

export interface ViewCtx {
  course: Course;
  layer: Layer;
  /** Hệ số mật độ chữ của trang (SPEC §7.5, mốc 10 đợt 17; 1 = Vừa). LayerView đặt cho trang tài liệu. */
  density?: number;
  /** Đối tượng đang sửa chữ tại chỗ (chỉ khi soạn). */
  editingId?: string | null;
  onTextCommit?: (id: string, el: HTMLElement) => void;
  /** Dời tạm khi đang kéo (chưa ghi vào dữ liệu). */
  offsets?: Map<string, { dx: number; dy: number }>;
  /** Kích thước / góc tạm khi đang đổi cỡ, xoay. */
  preview?: Map<string, Partial<Pick<Obj, 'x' | 'y' | 'w' | 'h' | 'rot'>>>;
  /** Nội dung / hình đang hiện của đối tượng nhiều nội dung (id → chỉ số). */
  shown?: Record<string, number>;
  /** true = khi dạy / ảnh thu nhỏ: đối tượng `hidden` không vẽ. */
  play?: boolean;
  /** Trạng thái đang áp cho đối tượng (id → click | selected | disabled). */
  states?: Record<string, string>;
  /** Khi dạy: hiện / ẩn do trigger, đè lên `hidden`. */
  vis?: Record<string, boolean>;
  /** Khi dạy: giá trị biến để thay `%tên%` trong chữ. */
  vars?: Record<string, unknown>;
  /** Khi dạy: đối tượng đang được bấm (trạng thái Click + hiệu ứng bấm). */
  pressed?: string | null;
  /** Đối tượng có biểu tượng báo trước media (SPEC §10.2). */
  badges?: Record<string, 'audio' | 'video'>;
  /** Khi soạn: đối tượng có biểu tượng loa đang được chọn (quick menu của âm). */
  pickedBadge?: string | null;
  /** Khi dạy: bấm biểu tượng âm ở góc đối tượng (phát / dừng âm của hình, nội dung đang hiện). */
  onBadge?: (id: string) => void;
  /** Khi dạy: điều khiển âm đang phát (thanh thời gian, nghe lại). */
  audioCtl?: AudioCtl;
  /** Khi dạy: điều khiển một tệp âm cho thanh phát / khối script đặt trên slide (`source` = id đối tượng). */
  track?: (ref: string, source: string) => TrackAudio;
  /** Khi dạy: cỡ chữ giáo viên chọn cho khối script và quiz cuộn (1 = 100 %). */
  textZoom?: number;
  /** Khi dạy trong khung tương tác: che / mở chữ trong ngoặc của khối script. */
  scriptMask?: ScriptMask;
  /** Khung tương tác video: báo thẻ video vừa gắn (null = gỡ) để thanh phát và script dùng chung. */
  mountVideo?: (ref: string, el: HTMLVideoElement | null) => void;
  /** Khung tương tác: gửi một lệnh của khung từ đối tượng (icon số, phóng to, mốc trên thanh phát). */
  frameRun?: (id: string) => void;
  /** Khi dạy: đối tượng bấm được (con trỏ tay). */
  clickable?: (id: string) => boolean;
  /** Khi dạy: đối tượng có âm đang phát. */
  playing?: string | null;
  /** Khi dạy: video của đối tượng bắt đầu phát / kết thúc. */
  onMedia?: (id: string, ev: 'play' | 'end', el: HTMLMediaElement) => void;
  /** Khi dạy: vẽ hiệu ứng nền động của theme trên layer nền (ảnh thu nhỏ thì không). */
  ambient?: boolean;
  /** Khi soạn: phần chữ của card / quiz đang sửa tại chỗ (đường dẫn trong dữ liệu card). */
  editPath?: string | null;
  /** Khi dạy: trạng thái làm bài của các quiz trên slide và hàm gửi một bước làm bài. */
  quizRuns?: Record<string, QuizRun>;
  /** Quiz phải hiện đáp án theo lệnh "Hiện đáp án" của Task (id đối tượng → true; SPEC §6.9). */
  quizReveal?: Record<string, boolean>;
  onQuiz?: (id: string, action: QuizAction) => void;
  /** Khi soạn: các đối tượng đang chọn (FreeQuiz đang chọn thì đánh dấu các đáp án của nó). */
  selection?: string[];
  /** Khi soạn: kéo nút Submit của một câu FreeQuiz (độ lệch so với chỗ mặc định). */
  onFreeQuizBtn?: (id: string, qid: string, off: { x: number; y: number }) => void;
  /** Khi dạy: phát âm của một phần trong card (nút nghe, mặt flashcard, câu hỏi). */
  onSound?: (id: string, key: string, ref: string | { tts: string }) => void;
  /** Card Đọc (0.10.27): phát khoảng [t0, t1] giây của tệp âm (một đoạn / câu). */
  onSoundRange?: (id: string, key: string, ref: string, t0: number, t1: number) => void;
  /** Đợt 23: Block có nút phóng to (id) và lệnh mở khung phóng to (`el` = Block đang vẽ, để đo cỡ). */
  zoomable?: ReadonlySet<string>;
  onZoomBlock?: (id: string, el: HTMLElement) => void;
  /** Đợt 23: Block đang hiện trong khung phóng to: bản ở trang ẩn đi (giữ chỗ), chỉ một bản thấy được. */
  zoomHidden?: string | null;
  /** 0.10.24: khi dạy, mở khung xem ảnh phóng to cho ảnh của card / Quiz Card (`obj` = id card). */
  onZoomImage?: (src: string, obj: string) => void;
}

/** Kiểu bấm thực của đối tượng: "theme" lấy theo token chuyển động của theme. */
export function pressFxOf(obj: Obj, theme: Theme): string {
  const p = String(obj.fx?.press ?? (PRESS_DEFAULT.has(obj.type) ? 'theme' : 'none'));
  if (p !== 'theme') return p;
  return String((theme.tokens.motion as { press?: string } | undefined)?.press ?? 'sink');
}

/** Mã video YouTube trong link (null nếu không phải YouTube). */
export function youtubeId(url: string | null | undefined): string | null {
  const m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/.exec(
    url ?? '',
  );
  return m ? m[1] : null;
}

const JUSTIFY = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
  around: 'space-around',
};
const ALIGN = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch' };

/** Lề trong [trên, phải, dưới, trái]. */
export function paddingOf(
  theme: Theme,
  layout: BlockLayout,
  u: number,
): [number, number, number, number] {
  const p = layout.padding;
  if (Array.isArray(p)) return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0, p[3] ?? 0];
  const v = spaceOf(theme, p, u);
  return [v, v, v, v];
}
export function gapOf(theme: Theme, layout: BlockLayout, u: number): number {
  return spaceOf(theme, layout.gap, u);
}

/** Rãnh lưới: có trọng số thì `fr` theo trọng số, không thì chia đều. */
function tracksCss(weights: number[] | undefined, n: number): string {
  if (!weights?.length) return `repeat(${n}, minmax(0, 1fr))`;
  return Array.from({ length: n }, (_, i) => `minmax(0, ${weights[i] ?? 1}fr)`).join(' ');
}

function blockCss(theme: Theme, layout: BlockLayout, u: number, clip: boolean): CSSProperties {
  const [pt, pr, pb, pl] = paddingOf(theme, layout, u);
  const css: CSSProperties = {
    gap: gapOf(theme, layout, u),
    padding: `${pt}px ${pr}px ${pb}px ${pl}px`,
    overflow: clip ? 'hidden' : 'visible',
  };
  if (layout.mode === 'grid') {
    const j =
      layout.justify === 'between' || layout.justify === 'around'
        ? 'stretch'
        : (layout.justify ?? 'stretch');
    return {
      ...css,
      display: 'grid',
      gridTemplateColumns: tracksCss(layout.colW, layout.cols ?? 2),
      gridTemplateRows: layout.rowH?.length
        ? tracksCss(layout.rowH, layout.rowH.length)
        : layout.rows
          ? `repeat(${layout.rows}, minmax(0, 1fr))`
          : undefined,
      gridAutoRows: layout.rows || layout.rowH?.length ? undefined : 'minmax(0, 1fr)',
      justifyItems: ALIGN[j] as CSSProperties['justifyItems'],
      alignItems: ALIGN[layout.align ?? 'stretch'],
    };
  }
  return {
    ...css,
    display: 'flex',
    flexDirection: layout.dir ?? 'row',
    flexWrap: layout.wrap ? 'wrap' : 'nowrap',
    justifyContent: JUSTIFY[layout.justify ?? 'start'],
    alignItems: ALIGN[layout.align ?? 'stretch'],
  };
}

/** Loại tự co theo nội dung được (các loại khác coi "vừa nội dung" như cố định). */
const canHug = (o: Obj) => o.type === 'text' || o.type === 'button' || o.type === 'block';

/** CSS vị trí / cỡ của đối tượng: đặt tự do (x, y) hoặc nằm trong dòng dàn trang của Block cha. */
function placement(o: Obj, parent: Obj | null, ctx: ViewCtx): CSSProperties {
  const pv = ctx.preview?.get(o.id);
  const g = { x: o.x, y: o.y, w: o.w, h: o.h, rot: o.rot ?? 0, ...pv };
  const off = ctx.offsets?.get(o.id);
  const transforms = [
    off ? `translate(${off.dx}px, ${off.dy}px)` : '',
    g.rot ? `rotate(${g.rot}deg)` : '',
  ].filter(Boolean);
  const transform = transforms.length ? transforms.join(' ') : undefined;
  const fit = (o.style?.fit as string | undefined) ?? 'fixed';

  if (!parent || o.free) {
    return {
      position: 'absolute',
      left: g.x,
      top: g.y,
      width: o.type === 'text' && fit === 'width' ? 'max-content' : g.w,
      height: o.type === 'text' && fit !== 'fixed' ? 'auto' : g.h,
      transform,
    };
  }
  const layout = parent.layout!;
  const z = o.sizing ?? {};
  const sw = z.w ?? 'fixed';
  const sh = z.h ?? 'fixed';
  const hug = canHug(o);
  // Cỡ cố định: px, hoặc % của Block cha khi có wPct / hPct (đang đổi cỡ bằng tay nắm thì dùng px tạm).
  const fixedW = z.wPct != null && pv?.w === undefined ? `${z.wPct}%` : g.w;
  const fixedH = z.hPct != null && pv?.h === undefined ? `${z.hPct}%` : g.h;
  const css: CSSProperties = { position: 'relative', transform, flex: '0 0 auto' };
  const selfAlign = o.style?.alignSelf ? ALIGN[o.style.alignSelf as keyof typeof ALIGN] : undefined;
  if (z.min != null) css.minWidth = z.min;
  if (z.max != null) css.maxWidth = z.max;
  if (z.minH != null) css.minHeight = z.minH;
  if (z.maxH != null) css.maxHeight = z.maxH;

  if (layout.mode === 'grid') {
    css.width =
      sw === 'fixed' || (sw === 'hug' && !hug) ? fixedW : sw === 'hug' ? 'max-content' : undefined;
    css.height = sh === 'fixed' || (sh === 'hug' && !hug) ? fixedH : undefined;
    css.justifySelf = sw === 'fill' ? 'stretch' : (selfAlign ?? 'start');
    css.alignSelf = sh === 'fill' ? 'stretch' : 'start';
    return css;
  }
  const row = (layout.dir ?? 'row') === 'row';
  const main = row ? sw : sh;
  const cross = row ? sh : sw;
  const mainProp = row ? 'width' : 'height';
  const crossProp = row ? 'height' : 'width';
  const mainSize = row ? fixedW : fixedH;
  const crossSize = row ? fixedH : fixedW;
  if (main === 'fill') {
    css.flex = `${z.grow ?? 1} 1 0`;
    if (css[row ? 'minWidth' : 'minHeight'] === undefined) css[row ? 'minWidth' : 'minHeight'] = 0;
  } else if (main === 'fixed' || !hug) {
    css[mainProp] = mainSize;
  } else if (row) {
    css.width = 'max-content';
    if (css.maxWidth === undefined) css.maxWidth = '100%';
  }
  if (cross === 'fill') {
    css.alignSelf = 'stretch';
  } else {
    if (cross === 'fixed' || !hug) css[crossProp] = crossSize;
    else if (!row) css.width = 'max-content';
    css.alignSelf =
      selfAlign ?? (layout.align === 'stretch' || !layout.align ? 'flex-start' : undefined);
  }
  return css;
}

function boxCss(r: Resolved): CSSProperties {
  return {
    background: r.fill ?? undefined,
    border: r.borderW ? `${r.borderW}px solid ${r.borderColor}` : undefined,
    borderRadius: r.radius || undefined,
    boxShadow: r.shadow !== 'none' ? r.shadow : undefined,
    opacity: r.opacity !== 1 ? r.opacity : undefined,
  };
}

function textCss(r: Resolved): CSSProperties {
  return {
    color: r.color,
    fontFamily: r.fontFamily,
    fontWeight: r.fontWeight,
    fontSize: r.fontSize,
    lineHeight: r.lineHeight,
    letterSpacing: r.letterSpacing ? `${r.letterSpacing}em` : undefined,
    fontStyle: r.italic ? 'italic' : undefined,
    textDecoration: r.underline ? 'underline' : undefined,
    textAlign: r.align,
    justifyContent: { top: 'flex-start', middle: 'center', bottom: 'flex-end' }[r.valign],
    WebkitTextStroke: r.textStroke ? `${r.textStroke}px ${r.textStrokeColor}` : undefined,
    paintOrder: r.textStroke ? 'stroke fill' : undefined,
    textShadow: r.textShadow !== 'none' ? r.textShadow.split(/,(?![^(]*\))/)[0] : undefined,
  };
}

export function assetSrc(course: Course, ref: string | undefined | null): string | null {
  if (!ref) return null;
  if (ref.startsWith('asset:')) {
    const src = course.library[ref.slice(6)]?.src;
    return src ? resolveSrc(src) : null;
  }
  return ref;
}

/** Hình đang hiện của đối tượng Hình (nhiều hình: tối đa 12). */
export function imageItemAt(obj: Obj, index = 0): ImageItem {
  const items = obj.img?.items ?? [];
  return items[Math.min(Math.max(index, 0), items.length - 1)] ?? {};
}

/** CSS vùng cắt ảnh: neo tại (x %, y %), phóng 100–250 %. */
export function cropCss(crop: ImageItem['crop']): CSSProperties {
  const c = crop ?? { x: 50, y: 50, zoom: 1 };
  return {
    objectPosition: `${c.x}% ${c.y}%`,
    transform: c.zoom !== 1 ? `scale(${c.zoom})` : undefined,
    transformOrigin: `${c.x}% ${c.y}%`,
  };
}

/**
 * Card có nút loa ở góc trên (đợt dùng thử C1-02): đặt tâm nút loa thẳng hàng ngang với tâm nhãn của
 * card (ví dụ "Animal"). Đo sau khi vẽ vì chiều cao nhãn theo cỡ chữ và đệm của card. Không có nhãn
 * thì nút loa giữ chỗ ở góc như các đối tượng khác.
 */
function BadgeAlign() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const box = ref.current?.parentElement;
    const badge = box?.querySelector<HTMLElement>(':scope > .lt-badge');
    if (!box || !badge) return;
    const chip = box.querySelector<HTMLElement>('[data-part="chip"]');
    const top = (badge.dataset.pos ?? 'tr').startsWith('t');
    if (!chip || !top || !box.offsetHeight) {
      badge.style.top = '';
      return;
    }
    const br = box.getBoundingClientRect();
    const scale = br.height / box.offsetHeight || 1;
    const cr = chip.getBoundingClientRect();
    const center = (cr.top + cr.height / 2 - br.top) / scale;
    const margin = parseFloat(getComputedStyle(badge).marginTop) || 0;
    badge.style.top = `${Math.max(0, center - badge.offsetHeight / 2 - margin)}px`;
  });
  return <span ref={ref} hidden data-badge-align />;
}

export function ObjectView({
  obj: raw,
  parent,
  ctx,
}: {
  obj: Obj;
  parent: Obj | null;
  ctx: ViewCtx;
}) {
  const { course, layer } = ctx;
  const theme = course.theme;
  if (ctx.play && !(ctx.vis?.[raw.id] ?? !raw.hidden)) return null;
  // Trạng thái (SPEC §2.4): chỉ lưu khác biệt so với Thường; đang bấm thì là Click.
  const base = ctx.states?.[raw.id];
  const st = ctx.pressed === raw.id && base !== 'disabled' ? 'click' : base;
  const diff = st && st !== 'normal' ? (raw.states?.[st] as Obj['style'] | null | undefined) : null;
  const obj: Obj = textSizedObj(
    diff ? { ...raw, style: { ...(raw.style ?? {}), ...diff } } : raw,
    parent,
    ctx,
  );
  const index = ctx.shown?.[obj.id] ?? 0;
  const r = resolveStyle(obj, theme, course.frame, index, {
    density: ctx.density,
    siblings: obj.type === 'button' ? buttonSiblings(obj, layer.objects) : undefined,
  });
  const u = unit(course.frame);
  const style: CSSProperties = { ...placement(obj, parent, ctx), ...boxCss(r) };
  // Giá trị suy ra: Disabled chưa chỉnh riêng thì mờ đi.
  if (st === 'disabled' && !diff) style.opacity = r.opacity * 0.5;
  // Click / Selected chưa chỉnh riêng: giao diện mặc định theo theme để thấy khác Thường.
  if (st === 'click' && !diff) style.filter = 'brightness(0.86)';
  if (st === 'selected' && !diff) {
    style.outline = `${Math.max(2, 4 * u)}px solid ${colorOf(theme, 'token:color.primary', 'primary')}`;
    style.outlineOffset = Math.max(1, 3 * u);
  }
  const enter = ctx.play && ctx.vis !== undefined ? String(obj.fx?.enter ?? 'none') : 'none';
  if (enter !== 'none' && obj.fx?.enterDelay)
    style.animationDelay = `${Number(obj.fx.enterDelay)}s`;
  const badge = ctx.badges?.[obj.id];
  /** Màu nền của khối mang nút loa (đồng bộ 10): khối có ảnh hoặc không nền thì null (nút theo theme). */
  const behindBadge = (): string | null => {
    if (obj.type === 'image' && imageItemAt(obj, index).src) return null;
    return r.fill;
  };
  const common = {
    'data-oid': obj.id,
    'data-type': obj.type,
    'data-hidden': obj.hidden ? '1' : undefined,
    'data-small': r.small ? '1' : undefined,
    'data-state': st && st !== 'normal' ? st : undefined,
    'data-press': ctx.pressed === raw.id ? pressFxOf(obj, theme) : undefined,
    'data-enter': enter !== 'none' ? enter : undefined,
    'data-click': ctx.clickable?.(obj.id) && st !== 'disabled' ? '1' : undefined,
  };
  const editing = ctx.editingId === obj.id;

  let cls = 'lt-obj';
  let body: ReactNode = null;
  switch (obj.type) {
    case 'block': {
      Object.assign(style, blockCss(theme, obj.layout!, u, !!obj.clip));
      // Đợt 25: layer bật "Cho cuộn khi dạy": Block cấp ngoài cùng cuộn dọc, không cắt chữ.
      if (ctx.play && ctx.layer.scroll && (obj.parent ?? null) === null) {
        style.overflowY = 'auto';
        style.overflowX = 'hidden';
        cls += ' lt-obj--scroll';
      }
      // Ảnh nền của Block (đợt dùng thử B1-05): phủ kín, cắt theo bo góc.
      const bgSrc = r.fillImage ? assetSrc(course, r.fillImage) : null;
      if (bgSrc) {
        style.backgroundImage = `url("${bgSrc.replace(/"/g, '%22')}")`;
        style.backgroundSize = 'cover';
        style.backgroundPosition = 'center';
      }
      body = childrenOf(layer, obj.id).map((c) => (
        <ObjectView key={c.id} obj={c} parent={obj} ctx={ctx} />
      ));
      break;
    }
    case 'text':
    case 'button': {
      cls += ' lt-text';
      Object.assign(style, textCss(r));
      if (obj.type === 'button') style.padding = `0 ${theme.tokens.space.sm * u}px`;
      const content = ctx.vars ? substVars(contentAt(obj, index), ctx.vars) : contentAt(obj, index);
      body = (
        // Đổi key khi vào / ra chế độ sửa hoặc khi nội dung đổi: DOM do người dùng gõ không lẫn với DOM của React.
        <span
          key={`${editing ? 'e' : 'v'}:${index}:${content}`}
          className="lt-text__inner"
          data-text-of={obj.id}
          contentEditable={editing || undefined}
          suppressContentEditableWarning
          onBlur={editing ? (e) => ctx.onTextCommit?.(obj.id, e.currentTarget) : undefined}
        >
          <RichText content={content} theme={theme} />
        </span>
      );
      break;
    }
    case 'image': {
      cls += ' lt-img';
      const item = imageItemAt(obj, index);
      // Bản 7: có ảnh thì ảnh phủ khối; không có thì khối tô màu nền (đã ở `boxCss`).
      const src = assetSrc(course, item.src);
      if (src) style.background = undefined;
      // Chế độ Block (SPEC §3, bản 2.1): các đối tượng con nằm trong khung Hình, phóng theo khi Hình phóng to.
      const frameKids = childrenOf(layer, obj.id);
      body = (
        <>
          <span className="lt-img__clip">
            {src && <img src={src} alt="" draggable={false} style={cropCss(item.crop)} />}
            {(item.text || editing) && (
              <span
                className="lt-img__text"
                data-img-text
                style={textCss({ ...r, align: 'center', valign: 'middle' })}
              >
                {/* Chữ trên hình có định dạng trong dòng như Text; sửa tại chỗ từ quick menu "Sửa chữ".
                  Vùng sửa là phần tử con không có kiểu riêng để màu / cỡ của hình không lẫn vào dữ liệu. */}
                <span
                  key={`${editing ? 'e' : 'v'}:${index}:${item.text ?? ''}`}
                  data-text-of={editing ? obj.id : undefined}
                  data-edit={editing ? 'img.text' : undefined}
                  contentEditable={editing || undefined}
                  suppressContentEditableWarning
                  onBlur={editing ? (e) => ctx.onTextCommit?.(obj.id, e.currentTarget) : undefined}
                >
                  <RichText content={item.text ?? ''} theme={theme} />
                </span>
              </span>
            )}
          </span>
          {frameKids.map((c) => (
            <ObjectView key={c.id} obj={c} parent={obj} ctx={ctx} />
          ))}
        </>
      );
      break;
    }
    case 'line':
      cls += ' lt-center';
      style.background = undefined;
      body = (
        <div
          style={{
            width: '100%',
            height: r.strokeW,
            background: r.color,
            borderRadius: r.cap === 'round' ? r.strokeW / 2 : 0,
          }}
        />
      );
      break;
    case 'icon':
    case 'audio':
      cls += ' lt-center';
      style.color = r.color;
      // Đối tượng Audio đang phát: đảo màu như nút loa (đồng bộ 10).
      if (obj.type === 'audio' && ctx.play && ctx.playing === obj.id) {
        const sc = speakerColors(theme, r.fill, true);
        style.background = sc.bg;
        style.color = sc.fg;
        if (r.borderW) style.border = `${r.borderW}px solid ${sc.border}`;
      }
      // Icon trong hình tròn và nút Audio (luôn tròn): chừa lề để biểu tượng nằm gọn trong vòng tròn.
      if (obj.type === 'audio' || (obj.type === 'icon' && obj.config?.shape === 'circle'))
        style.padding = Math.min(obj.w, obj.h) * 0.22 * u;
      body = (
        <LectureIcon
          name={
            obj.type === 'audio'
              ? // Cùng bộ icon với nút loa của Hình / Text: loa khi nghỉ, Dừng khi đang phát.
                ctx.playing === obj.id
                ? 'stop'
                : 'volume'
              : String(obj.config?.icon ?? 'star')
          }
        />
      );
      break;
    case 'video': {
      // Video là nút bấm (không phát tại chỗ, không thumbnail): biểu tượng Play màu đỏ ở giữa;
      // bấm khi dạy thì mở khung xem nhanh (SPEC §3, §10.4).
      cls += ' lt-center lt-video';
      // Đợt dùng thử A6: dấu Play màu đỏ vẽ thẳng trên nền nút (không còn vòng tròn đỏ).
      const d = Math.min(obj.w, obj.h) * 0.56;
      body = (
        <span
          className="lt-video__play"
          data-testid="video-play"
          style={{ width: d, height: d, color: r.color }}
        >
          <LectureIcon name="play" />
        </span>
      );
      break;
    }
    case 'backdrop':
    case 'hotspot':
      if (obj.type === 'hotspot' && obj.config?.shape === 'circle') style.borderRadius = '50%';
      break;
    case 'contentCard':
    case 'quizCard': {
      // Card tự vẽ khung của nó theo theme + `look`; lớp ngoài chỉ giữ vị trí và độ mờ.
      // Khi soạn (màn thao tác): phần đang bật mà chưa có nội dung vẫn vẽ khung để thấy và bấm vào
      // (SPEC §4.3 bản 1.10, đợt dùng thử C1-01 / C2-01). Khi dạy / xem trước: phần rỗng không hiện.
      const env = { obj, ctx, live: !!ctx.play && ctx.vis !== undefined, sample: !ctx.play };
      const stagger = enter !== 'none';
      body =
        obj.type === 'contentCard' && obj.card ? (
          <CardView env={env} stagger={stagger} />
        ) : obj.type === 'quizCard' &&
          (obj.quiz as { questions?: unknown[] } | undefined)?.questions?.length ? (
          <QuizView env={env} stagger={stagger} />
        ) : null;
      break;
    }
    case 'audioBar':
    case 'script':
    case 'stageVideo':
    case 'imageStage':
    case 'mapTour':
      style.background = undefined;
      style.border = undefined;
      style.boxShadow = undefined;
      style.overflow = 'visible';
      body =
        obj.type === 'audioBar' ? (
          <AudioBarView obj={obj} ctx={ctx} />
        ) : obj.type === 'script' && obj.config?.reading ? (
          <ReadingView obj={obj} ctx={ctx} />
        ) : obj.type === 'stageVideo' ? (
          <StageVideoView obj={obj} ctx={ctx} />
        ) : obj.type === 'imageStage' ? (
          <ImageStageView obj={obj} ctx={ctx} />
        ) : obj.type === 'mapTour' ? (
          <MapTourStageView obj={obj} ctx={ctx} />
        ) : (
          <ScriptObjView obj={obj} ctx={ctx} />
        );
      break;
    case 'freequiz':
      // FreeQuiz không có khung: chỉ lớp tương tác chồng lên các đáp án, nằm trên các đối tượng khác.
      cls += ' lt-freequiz';
      style.background = undefined;
      style.border = undefined;
      style.boxShadow = undefined;
      style.overflow = 'visible';
      style.zIndex = 1;
      body = <FreeQuizLayer obj={obj} ctx={ctx} />;
      break;
    default:
      if (isQuizType(obj.type))
        body = <QuizObjView env={{ obj, ctx, live: !!ctx.play && ctx.vis !== undefined }} />;
  }
  // Đợt 23: Block đang phóng to: bản trên trang giữ chỗ nhưng ẩn, không nhận bấm / tiêu điểm.
  const zoomHole = ctx.play && ctx.zoomHidden === obj.id;
  if (zoomHole) style.visibility = 'hidden';
  const zoomBtn = ctx.play && obj.type === 'block' && !zoomHole && ctx.zoomable?.has(obj.id);
  return (
    <div
      className={cls}
      style={style}
      {...common}
      inert={zoomHole || undefined}
      data-zoomable={zoomBtn ? '1' : undefined}
    >
      {body}
      {zoomBtn && (
        <button
          type="button"
          className="lt-zoomblk"
          data-testid="block-zoom"
          data-block={obj.id}
          aria-label="Phóng to Block"
          title="Phóng to"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            const el = e.currentTarget.parentElement;
            if (el) ctx.onZoomBlock?.(obj.id, el);
          }}
          style={{
            width: 44 * u,
            height: 44 * u,
            top: 6 * u,
            right: 6 * u,
            padding: 9 * u,
            background: colorOf(theme, 'card'),
            color: colorOf(theme, 'ink'),
            border: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
          }}
        >
          <LectureIcon name="expand" />
        </button>
      )}
      {obj.type === 'audio' && ctx.play && ctx.audioCtl && ctx.playing === obj.id && (
        // Đối tượng Audio đang phát: rê chuột (hoặc đưa tiêu điểm) vào thì hiện bảng điều khiển
        // như nút loa (thanh thời gian, Tạm dừng, Nghe lại, Script), mở về phía còn chỗ.
        <span
          className="lt-actl"
          data-side={obj.x + obj.w / 2 > course.frame.w / 2 ? 'l' : 'r'}
          style={{ top: `calc(50% - ${22 * u}px)`, height: 44 * u, fontSize: 16 * u }}
          {...stopEvents}
        >
          <AudioCtlBar ctl={ctx.audioCtl} playing u={u} theme={theme} />
        </span>
      )}
      {badge && (obj.type === 'contentCard' || obj.type === 'quizCard') && <BadgeAlign />}
      {badge === 'audio' && ctx.onBadge && objAudio(obj, index) ? (
        // Đối tượng có âm riêng: biểu tượng là nút nghe (bấm phát, bấm lần nữa dừng).
        <AudioBadge
          id={obj.id}
          pos={String(obj.config?.badgePos ?? 'tr')}
          playing={ctx.playing === obj.id}
          disabled={st === 'disabled'}
          u={u}
          theme={theme}
          onToggle={ctx.onBadge}
          ctl={ctx.audioCtl}
          behind={behindBadge()}
        />
      ) : (
        badge &&
        (() => {
          const sc = speakerColors(theme, behindBadge(), false);
          return (
            <span
              className="lt-badge"
              data-badge={badge}
              data-picked={ctx.pickedBadge === obj.id ? '1' : undefined}
              data-pos={String(obj.config?.badgePos ?? 'tr')}
              style={{
                width: 44 * u,
                height: 44 * u,
                margin: 6 * u,
                padding: 9 * u,
                background: sc.bg,
                color: sc.fg,
                border: `${Math.max(1, 2 * u)}px solid ${sc.border}`,
                boxShadow: `0 ${u}px ${4 * u}px ${sc.shadow}`,
              }}
            >
              <LectureIcon name={badge === 'video' ? 'play' : 'volume'} />
            </span>
          );
        })()
      )}
    </div>
  );
}
