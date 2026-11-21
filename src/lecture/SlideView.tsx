import type { CSSProperties, ReactNode } from 'react';
import { childrenOf } from '../core/courseOps';
import { layerKind } from '../core/layerKinds';
import type { Box, Course, Layer, Slide } from '../core/types';
import './lecture.css';
import { assetSrc, ObjectView, type ViewCtx } from './ObjectView';
import { Ambient, SceneView, sceneOf } from './Scene';
import { colorOf } from './theme';
import { cleanTaskCss, taskScope } from '../core/taskCss';

export function LayerView({
  layer,
  ctx,
  dim,
  pass,
  paused,
  clip,
  children,
}: {
  layer: Layer;
  ctx: Omit<ViewCtx, 'layer'>;
  dim?: boolean;
  /** Khi dạy: layer không chặn bấm xuống layer dưới (`blockBelow` tắt). */
  pass?: boolean;
  /** Khi dạy: layer nền đang tạm dừng (một layer phụ đang mở có `pauseBase`). */
  paused?: boolean;
  /** Khi dạy: cắt đối tượng theo khung của layer cha (Task lấy khung bài học, SPEC §6.5). */
  clip?: { box: Box; radius?: number };
  /** Phần thêm của layer: media theo loại, nút ✕. */
  children?: ReactNode;
}) {
  const theme = ctx.course.theme;
  const bg = layer.bg;
  const own = layer.kind === 'task' ? layer.task?.css : undefined;
  // CSS riêng của Task (mốc 10 đợt 13, SPEC §12.3): gắn tiền tố khung Task, bỏ dòng vượt luật; màu dùng biến
  // theme `--t-<tên màu>` đặt trên khung Task.
  const ownCss = own ? cleanTaskCss(own, taskScope(layer.id)).css : '';
  const vars = ownCss
    ? (Object.fromEntries(
        Object.keys(theme.tokens.color).map((k) => [`--t-${k}`, colorOf(theme, k)]),
      ) as CSSProperties)
    : undefined;
  const style: CSSProperties | undefined = dim
    ? { ...vars, opacity: 0.35, pointerEvents: 'none' }
    : vars;
  const full: ViewCtx = { ...ctx, layer };
  const scene = sceneOf(layer, theme);
  const { w: fw, h: fh } = ctx.course.frame;
  // Khung nội dung riêng của layer thường: khi dạy cắt đối tượng theo khung; khi soạn chỉ vẽ viền.
  const box =
    clip?.box ?? (!layer.base && layerKind(layer.kind).box === 'clip' ? (layer.box ?? null) : null);
  const round = clip?.radius ? ` round ${clip.radius}px` : '';
  const objects = childrenOf(layer, null).map((o) => (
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
            clipPath: `inset(${box.y}px ${fw - box.x - box.w}px ${fh - box.y - box.h}px ${box.x}px${round})`,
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
      {ownCss && <style data-testid="task-css">{ownCss}</style>}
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
