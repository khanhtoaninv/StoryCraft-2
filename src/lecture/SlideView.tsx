import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { childrenOf } from '../core/courseOps';
import { layerKind } from '../core/layerKinds';
import type { Box, Course, Layer, Slide } from '../core/types';
import './lecture.css';
import { assetSrc, ObjectView, type ViewCtx } from './ObjectView';
import { Ambient, SceneView, sceneOf } from './Scene';
import { colorOf } from './theme';
import { cleanTaskCss, taskScope } from '../core/taskCss';
import {
  autoOrder,
  DENSITIES,
  densityK,
  isDocLayer,
  ownDensity,
  shiftDensity,
  typeOf,
  type Density,
} from '../core/typeScale';
import { densityMemo, probeOverflows, reportDensity } from './density';

const fontsLoaded = () =>
  typeof document === 'undefined' || !document.fonts || document.fonts.status === 'loaded';

/**
 * Mật độ chữ của layer (SPEC §7.5, mốc 10 đợt 17). Course dùng thang mới: layer chọn tay thì dùng mức đó;
 * trang tài liệu (Task, Task chung, layer nhiều chữ) thì đo trên một bản vẽ ẩn, mọi đối tượng hiện hết, thử
 * từ Thoáng tới Rất gọn, lấy mức lớn nhất không tràn; Rất gọn vẫn tràn thì báo tràn. Bản vẽ ẩn chỉ có trong
 * lúc đo (vài lần vẽ liền nhau trước khi trình duyệt vẽ ra màn), sau đó gỡ; kết quả ghi nhớ theo dữ liệu.
 */
function useDensity(
  layer: Layer,
  ctx: Omit<ViewCtx, 'layer'>,
  shift: number,
  ref: RefObject<HTMLDivElement | null>,
) {
  const course = ctx.course;
  const type = typeOf(course.theme);
  const own = type ? ownDensity(layer) : null;
  const autoOn = !!type && !own && isDocLayer(layer);
  const [fonts, setFonts] = useState(fontsLoaded);
  useEffect(() => {
    if (fonts || !document.fonts) return;
    let live = true;
    void document.fonts.ready.then(() => live && setFonts(true));
    return () => {
      live = false;
    };
  }, [fonts]);
  const sig = autoOn
    ? JSON.stringify([
        fonts,
        course.frame,
        course.theme.tokens.type,
        course.theme.tokens.font,
        layer.box,
        layer.objects,
      ])
    : '';
  const memo = autoOn ? densityMemo.get(sig) : undefined;
  const probing = autoOn && !memo;
  // Đợt 22: thử từ mức mặc định của theme (Gọn) trở xuống, chỉ hạ khi tràn.
  const order = type ? autoOrder(type) : DENSITIES;
  const [st, setSt] = useState({ sig: '', i: 0 });
  const pi = probing && st.sig === sig ? st.i : 0;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!probing || !el) return;
    const over = probeOverflows(el);
    if (over && pi < order.length - 1) {
      setSt({ sig, i: pi + 1 });
      return;
    }
    if (densityMemo.size > 400) densityMemo.delete(densityMemo.keys().next().value!);
    densityMemo.set(sig, { d: order[pi], over });
    setSt({ sig, i: -1 });
  });
  const base: Density = own ?? memo?.d ?? (probing ? order[pi] : autoOn ? order[0] : 'normal');
  const d = shift ? shiftDensity(base, shift) : base;
  useEffect(() => {
    if (type && (autoOn || own))
      reportDensity(layer.id, { d, auto: !own, over: !!memo?.over && !shift });
  });
  return {
    type,
    autoOn,
    k: type ? densityK(type, d) : undefined,
    d,
    probe: probing ? { i: pi, k: densityK(type!, order[pi]) } : null,
    over: !!memo?.over && !shift,
  };
}

export function LayerView({
  layer,
  ctx,
  dim,
  pass,
  paused,
  clip,
  shift = 0,
  under,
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
  /** A− / A+ của Task chung: dời mật độ bao nhiêu bậc (dương = thoáng hơn). */
  shift?: number;
  /** Vẽ dưới các đối tượng, trên nền của layer (khung nền của khung tương tác). */
  under?: ReactNode;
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
  const probeRef = useRef<HTMLDivElement>(null);
  const dens = useDensity(layer, ctx, shift, probeRef);
  const full: ViewCtx = { ...ctx, layer, density: dens.k };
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
      data-ts={dens.type ? '1' : undefined}
      data-density={dens.type && dens.k !== undefined ? dens.d : undefined}
      data-words={dens.autoOn || ownDensity(layer) ? 'whole' : undefined}
      data-text-over={dens.over ? '1' : undefined}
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
      {under}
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
      {dens.probe && (
        <div
          key={dens.probe.i}
          ref={probeRef}
          className="lt-layer__probe"
          aria-hidden="true"
          data-words="whole"
        >
          {childrenOf(layer, null).map((o) => (
            <ObjectView
              key={o.id}
              obj={o}
              parent={null}
              ctx={{ course: ctx.course, layer, shown: ctx.shown, density: dens.probe!.k }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Kết quả đo "bậc cỡ chữ có tràn không" (đợt 22) theo chữ ký dữ liệu. */
const levelMemo = new Map<string, boolean>();

/**
 * Đo ẩn một bậc cỡ chữ A1–A4 của nút "Aa" (đợt 22): vẽ layer với `ctx.course` đã đổi cỡ gốc, ở mật độ chọn tay
 * hoặc lần lượt các mức tự động; tràn cả ở mức cuối thì báo `onResult(true)`. Không ghi mật độ của layer.
 */
export function LevelProbe({
  layer,
  ctx,
  onResult,
}: {
  layer: Layer;
  ctx: Omit<ViewCtx, 'layer'>;
  onResult: (over: boolean) => void;
}) {
  const course = ctx.course;
  const type = typeOf(course.theme);
  const own = type ? ownDensity(layer) : null;
  const order: Density[] = own ? [own] : type ? autoOrder(type) : [];
  const sig = JSON.stringify([
    fontsLoaded(),
    course.frame,
    course.theme.tokens.type,
    layer.box,
    layer.objects,
    own,
  ]);
  const known = levelMemo.get(sig);
  const [i, setI] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (known !== undefined || !el) return;
    const over = probeOverflows(el);
    if (over && i < order.length - 1) return setI(i + 1);
    if (levelMemo.size > 200) levelMemo.delete(levelMemo.keys().next().value!);
    levelMemo.set(sig, over);
    onResult(over);
  });
  useEffect(() => {
    if (known !== undefined) onResult(known);
  }, [known, onResult]);
  if (known !== undefined || !type || !order.length) return null;
  return (
    <div className="lt-layer lt-layer--levelprobe" aria-hidden="true" data-words="whole">
      <div key={i} ref={ref} className="lt-layer__probe" data-words="whole">
        {childrenOf(layer, null).map((o) => (
          <ObjectView
            key={o.id}
            obj={o}
            parent={null}
            ctx={{ course, layer, shown: ctx.shown, density: densityK(type, order[i]) }}
          />
        ))}
      </div>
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
