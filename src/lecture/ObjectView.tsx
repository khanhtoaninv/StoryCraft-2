import type { CSSProperties, ReactNode } from 'react';
import { childrenOf } from '../core/courseOps';
import type { BlockLayout, Course, Layer, Obj, Theme } from '../core/types';
import { LectureIcon } from './icons';
import { resolveStyle, textOf, type Resolved } from './style';
import { colorOf, spaceOf, unit } from './theme';

export interface ViewCtx {
  course: Course;
  layer: Layer;
  /** Đối tượng đang sửa chữ tại chỗ (chỉ khi soạn). */
  editingId?: string | null;
  onTextCommit?: (id: string, text: string) => void;
  /** Dời tạm khi đang kéo (chưa ghi vào dữ liệu). */
  offsets?: Map<string, { dx: number; dy: number }>;
  /** Kích thước / góc tạm khi đang đổi cỡ, xoay. */
  preview?: Map<string, Partial<Pick<Obj, 'x' | 'y' | 'w' | 'h' | 'rot'>>>;
  /** true = khi dạy / ảnh thu nhỏ: đối tượng `hidden` không vẽ. */
  play?: boolean;
}

const JUSTIFY = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
  around: 'space-around',
};
const ALIGN = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch' };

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

function blockCss(theme: Theme, layout: BlockLayout, u: number, clip: boolean): CSSProperties {
  const [pt, pr, pb, pl] = paddingOf(theme, layout, u);
  const css: CSSProperties = {
    gap: gapOf(theme, layout, u),
    padding: `${pt}px ${pr}px ${pb}px ${pl}px`,
    overflow: clip ? 'hidden' : 'visible',
  };
  if (layout.mode === 'grid') {
    return {
      ...css,
      display: 'grid',
      gridTemplateColumns: `repeat(${layout.cols ?? 2}, minmax(0, 1fr))`,
      gridTemplateRows: layout.rows ? `repeat(${layout.rows}, minmax(0, 1fr))` : undefined,
      gridAutoRows: layout.rows ? undefined : 'minmax(0, 1fr)',
      justifyItems: ALIGN[
        layout.justify === 'between' || layout.justify === 'around'
          ? 'stretch'
          : (layout.justify ?? 'stretch')
      ] as CSSProperties['justifyItems'],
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
  const sw = o.sizing?.w ?? 'fixed';
  const sh = o.sizing?.h ?? 'fixed';
  const hug = canHug(o);
  const css: CSSProperties = { position: 'relative', transform, flex: '0 0 auto' };
  const selfAlign = o.style?.alignSelf ? ALIGN[o.style.alignSelf as keyof typeof ALIGN] : undefined;

  if (layout.mode === 'grid') {
    css.width =
      sw === 'fixed' || (sw === 'hug' && !hug) ? g.w : sw === 'hug' ? 'max-content' : undefined;
    css.height = sh === 'fixed' || (sh === 'hug' && !hug) ? g.h : undefined;
    css.justifySelf = sw === 'fill' ? 'stretch' : (selfAlign ?? 'start');
    css.alignSelf = sh === 'fill' ? 'stretch' : 'start';
    return css;
  }
  const row = (layout.dir ?? 'row') === 'row';
  const main = row ? sw : sh;
  const cross = row ? sh : sw;
  const mainProp = row ? 'width' : 'height';
  const crossProp = row ? 'height' : 'width';
  const mainSize = row ? g.w : g.h;
  const crossSize = row ? g.h : g.w;
  if (main === 'fill') {
    css.flex = '1 1 0';
    css[row ? 'minWidth' : 'minHeight'] = 0;
  } else if (main === 'fixed' || !hug) {
    css[mainProp] = mainSize;
  } else if (row) {
    css.width = 'max-content';
    css.maxWidth = '100%';
  }
  if (cross === 'fill') {
    css.alignSelf = 'stretch';
  } else {
    if (cross === 'fixed' || !hug) css[crossProp] = crossSize;
    else if (!row) css.width = 'max-content';
    css.alignSelf =
      selfAlign ?? (layout.align === 'stretch' || !layout.align ? 'flex-start' : undefined);
  }
  if (o.sizing?.min != null) css[row ? 'minWidth' : 'minHeight'] = o.sizing.min;
  if (o.sizing?.max != null) css[row ? 'maxWidth' : 'maxHeight'] = o.sizing.max;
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
    fontStyle: r.italic ? 'italic' : undefined,
    textDecoration: r.underline ? 'underline' : undefined,
    textAlign: r.align,
    justifyContent: { top: 'flex-start', middle: 'center', bottom: 'flex-end' }[r.valign],
  };
}

/** Ảnh mẫu vẽ theo màu theme (SPEC §3, Hình). */
function SampleImage({ theme }: { theme: Theme }) {
  const c = theme.tokens.color;
  return (
    <svg viewBox="0 0 40 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="40" height="30" fill={c.card} />
      <circle cx="30" cy="8" r="4" fill={c.reward} />
      <path d="M0 30 12 12l9 11 6-7 13 14z" fill={c.secondary} />
      <path d="M0 30 8 20l8 10z" fill={c.primary} />
    </svg>
  );
}

function assetSrc(course: Course, ref: string | undefined | null): string | null {
  if (!ref) return null;
  if (ref.startsWith('asset:')) return course.library[ref.slice(6)]?.src ?? null;
  return ref;
}

export function ObjectView({ obj, parent, ctx }: { obj: Obj; parent: Obj | null; ctx: ViewCtx }) {
  const { course, layer } = ctx;
  const theme = course.theme;
  if (ctx.play && obj.hidden) return null;
  const r = resolveStyle(obj, theme, course.frame);
  const u = unit(course.frame);
  const style: CSSProperties = { ...placement(obj, parent, ctx), ...boxCss(r) };
  const common = {
    'data-oid': obj.id,
    'data-type': obj.type,
    'data-hidden': obj.hidden ? '1' : undefined,
    'data-small': r.small ? '1' : undefined,
  };
  const editing = ctx.editingId === obj.id;

  const text = (
    <span
      className="lt-text__inner"
      data-text-of={obj.id}
      contentEditable={editing ? 'plaintext-only' : undefined}
      suppressContentEditableWarning
      onBlur={editing ? (e) => ctx.onTextCommit?.(obj.id, e.currentTarget.innerText) : undefined}
    >
      {textOf(obj)}
    </span>
  );

  let cls = 'lt-obj';
  let body: ReactNode = null;
  switch (obj.type) {
    case 'block': {
      Object.assign(style, blockCss(theme, obj.layout!, u, !!obj.clip));
      body = childrenOf(layer, obj.id).map((c) => (
        <ObjectView key={c.id} obj={c} parent={obj} ctx={ctx} />
      ));
      break;
    }
    case 'text':
    case 'button':
      cls += ' lt-text';
      Object.assign(style, textCss(r));
      if (obj.type === 'button') style.padding = `0 ${theme.tokens.space.sm * u}px`;
      body = text;
      break;
    case 'image': {
      cls += ' lt-img';
      const item = obj.img?.items?.[0] ?? { kind: 'color' as const };
      const src = item.kind === 'image' ? assetSrc(course, item.src) : null;
      if (item.kind === 'color' && item.color)
        style.background = colorOf(theme, item.color, 'secondary');
      if (item.kind !== 'color') style.background = undefined;
      body = src ? (
        <img src={src} alt="" draggable={false} />
      ) : item.kind !== 'color' ? (
        <SampleImage theme={theme} />
      ) : null;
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
      body = (
        <LectureIcon name={obj.type === 'audio' ? 'volume' : String(obj.config?.icon ?? 'star')} />
      );
      break;
    case 'video': {
      cls += ' lt-center lt-video';
      style.color = r.color;
      style.overflow = 'hidden';
      const src = assetSrc(course, obj.config?.src as string | null);
      body =
        src && !/youtu/.test(src) ? (
          <video src={src} muted />
        ) : (
          <div style={{ width: '25%', maxHeight: '60%', aspectRatio: '1' }}>
            <LectureIcon name="play" />
          </div>
        );
      break;
    }
    case 'backdrop':
    case 'hotspot':
      if (obj.type === 'hotspot' && obj.config?.shape === 'circle') style.borderRadius = '50%';
      break;
    default:
      // Card / quiz: chỗ giữ chỗ tới mốc 6.
      cls += ' lt-text';
      Object.assign(style, textCss(r));
      body = <span className="lt-text__inner">{obj.name}</span>;
  }
  return (
    <div className={cls} style={style} {...common}>
      {body}
    </div>
  );
}
