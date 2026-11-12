import type { CSSProperties, ReactNode } from 'react';
import { childrenOf } from '../core/courseOps';
import type { Course, Layer, Slide } from '../core/types';
import './lecture.css';
import { assetSrc, ObjectView, type ViewCtx } from './ObjectView';
import { Ambient, SceneView, sceneOf } from './Scene';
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
  paused,
  children,
}: {
  layer: Layer;
  ctx: Omit<ViewCtx, 'layer'>;
  dim?: boolean;
  /** Khi dạy: layer không chặn bấm xuống layer dưới (`blockBelow` tắt). */
  pass?: boolean;
  /** Khi dạy: layer nền đang tạm dừng (một layer phụ đang mở có `pauseBase`). */
  paused?: boolean;
  /** Phần thêm của layer: media theo loại, nút ✕. */
  children?: ReactNode;
}) {
  const theme = ctx.course.theme;
  const bg = layer.bg;
  const style: CSSProperties | undefined = dim
    ? { opacity: 0.35, pointerEvents: 'none' }
    : undefined;
  const full: ViewCtx = { ...ctx, layer };
  const scene = sceneOf(layer, theme);
  const { w: fw, h: fh } = ctx.course.frame;
  // Khung nội dung riêng của layer thường: khi dạy cắt đối tượng theo khung; khi soạn chỉ vẽ viền.
  const box = !layer.base && layer.kind === 'normal' ? (layer.box ?? null) : null;
  const objects = rootObjects(layer).map((o) => (
    <ObjectView key={o.id} obj={o} parent={null} ctx={full} />
  ));
  return (
    <div
      className="lt-layer"
      data-layer={layer.id}
      data-kind={layer.kind}
      data-pass={pass ? '1' : undefined}
      data-paused={paused ? '1' : undefined}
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
      {scene && <SceneView scene={scene} theme={theme} />}
      {layer.base && ctx.play && ctx.ambient && <Ambient course={ctx.course} />}
      {box && ctx.play ? (
        <div
          className="lt-layer__clip"
          data-testid="layer-clip"
          style={{
            clipPath: `inset(${box.y}px ${fw - box.x - box.w}px ${fh - box.y - box.h}px ${box.x}px)`,
          }}
        >
          {objects}
        </div>
      ) : (
        objects
      )}
      {box && !ctx.play && (
        <div
          className="lt-layer__box"
          data-testid="layer-box"
          style={{
            left: box.x,
            top: box.y,
            width: box.w,
            height: box.h,
            color: colorOf(theme, 'primary'),
          }}
        />
      )}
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
