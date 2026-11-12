import type { CSSProperties, ReactNode } from 'react';
import { childrenOf } from '../core/courseOps';
import type { Course, Layer, Slide } from '../core/types';
import './lecture.css';
import { assetSrc, ObjectView, type ViewCtx } from './ObjectView';
import { colorOf } from './theme';

/**
 * Đối tượng gốc cần vẽ của một layer. Layer Bài học (mốc 7 mới làm đầy đủ): tạm chỉ vẽ Task đầu
 * và đối tượng chung để các Task không chồng lên nhau.
 */
export function rootObjects(layer: Layer) {
  const roots = childrenOf(layer, null);
  if (layer.kind !== 'lesson') return roots;
  const first = layer.lesson?.tasks[0]?.id ?? null;
  return roots.filter((o) => !o.task || o.task === first);
}

export function LayerView({
  layer,
  ctx,
  dim,
  pass,
  children,
}: {
  layer: Layer;
  ctx: Omit<ViewCtx, 'layer'>;
  dim?: boolean;
  /** Khi dạy: layer không chặn bấm xuống layer dưới (`blockBelow` tắt). */
  pass?: boolean;
  /** Phần thêm của layer: media theo loại, nút ✕. */
  children?: ReactNode;
}) {
  const theme = ctx.course.theme;
  const bg = layer.bg;
  const style: CSSProperties | undefined = dim
    ? { opacity: 0.35, pointerEvents: 'none' }
    : undefined;
  const full: ViewCtx = { ...ctx, layer };
  return (
    <div
      className="lt-layer"
      data-layer={layer.id}
      data-kind={layer.kind}
      data-pass={pass ? '1' : undefined}
      style={style}
    >
      {bg?.color && (
        <div
          className="lt-layer__bg"
          style={{ background: colorOf(theme, bg.color, 'paper'), opacity: bg.opacity ?? 1 }}
        />
      )}
      {bg?.image && assetSrc(ctx.course, bg.image) && (
        <img
          className="lt-layer__bgimg"
          src={assetSrc(ctx.course, bg.image)!}
          alt=""
          draggable={false}
          style={{ opacity: bg.opacity ?? 1 }}
        />
      )}
      {rootObjects(layer).map((o) => (
        <ObjectView key={o.id} obj={o} parent={null} ctx={full} />
      ))}
      {children}
    </div>
  );
}

/** Ảnh thu nhỏ của slide: chỉ layer nền, không tương tác. */
export function SlideThumb({
  course,
  slide,
  width,
}: {
  course: Course;
  slide: Slide;
  width: number;
}) {
  const { w, h } = course.frame;
  const scale = width / w;
  const base = slide.layers.find((l) => l.base) ?? slide.layers[0];
  return (
    <div
      data-lecture="thumb"
      style={{ width, height: h * scale, overflow: 'hidden', flex: 'none' }}
      aria-hidden="true"
    >
      <div
        className="lt-frame"
        style={{ width: w, height: h, transform: `scale(${scale})`, pointerEvents: 'none' }}
      >
        <LayerView layer={base} ctx={{ course, play: true }} />
      </div>
    </div>
  );
}
