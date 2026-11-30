// Đối tượng `imageStage` (SPEC §11.7 "Ảnh tương tác"): ảnh thu phóng kèm icon và hàng chân (− % + "Đặt lại",
// "Đã xem a/b · Quiz c/d"). Icon nào hiện, dấu ✓ và số đếm do khung đặt vào `config`.
import { useEffect, useRef } from 'react';
import { markTokens } from '../core/markColors';
import type { Obj, Theme } from '../core/types';
import { DEFAULT_TYPE, roleSize, typeOf } from '../core/typeScale';
import { AUDIO_DENSITY, BAR_H } from './frame/audioFrame';
import type { ImageStageConfig } from './frame/imageFrame';
import { assetSrc, type ViewCtx } from './ObjectView';
import { PinStage, type PinColors } from './PinStage';
import { colorOf, fontFamily, unit } from './theme';
import './pinStage.css';

/** Màu icon theo token theme: Thông tin sắc xanh dương, Quiz sắc đỏ, Map sắc xanh lá (`markTokens`). */
export function pinColors(theme: Theme): PinColors {
  const c = (name: string, back: string) => colorOf(theme, name, back);
  const hue = markTokens(theme);
  const kind = (token: string) => ({
    bg: c(token, 'ink'),
    fg: c(`on${token[0].toUpperCase()}${token.slice(1)}`, 'card'),
  });
  return {
    kinds: { info: kind(hue.blue), quiz: kind(hue.red), map: kind(hue.green) },
    edge: c('card', 'paper'),
    ink: c('ink', 'ink'),
    select: c(hue.blue, 'ink'),
    done: { bg: c('success', 'primary'), fg: c('onSuccess', 'card') },
  };
}

/** Cỡ icon theo khung 1080. */
const PIN = 78;

export function ImageStageView({ obj, ctx }: { obj: Obj; ctx: ViewCtx }) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const config = obj.config as unknown as ImageStageConfig;
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  const size = roleSize(type, 'label', type.density[AUDIO_DENSITY]) * u;
  const root = useRef<HTMLDivElement>(null);
  // Đóng khung nổi thì tiêu điểm về icon.
  const open = config.open ?? null;
  const last = useRef(open);
  useEffect(() => {
    if (last.current && !open)
      root.current?.querySelector<HTMLElement>(`[data-pin="${CSS.escape(last.current)}"]`)?.focus();
    last.current = open;
  }, [open]);
  const pill = {
    height: BAR_H * u,
    minWidth: BAR_H * u,
    padding: `0 ${18 * u}px`,
    borderRadius: 999,
    background: colorOf(theme, 'card'),
    color: colorOf(theme, 'ink'),
    border: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
    fontSize: size,
    fontWeight: type.roles.label.w,
  };
  return (
    <div
      className="lt-imagestage"
      ref={root}
      data-testid="image-stage"
      style={{ fontFamily: fontFamily(theme.tokens.font.body), color: colorOf(theme, 'ink') }}
    >
      <PinStage
        src={assetSrc(ctx.course, config.src) ?? ''}
        ratio={config.ratio}
        pins={config.pins ?? config.all}
        colors={pinColors(theme)}
        showNames={!!config.names}
        pinSize={PIN * u}
        resetKey={config.fit}
        inert={!!open}
        onOpen={(id) => ctx.frameRun?.(`open:${id}`)}
        footer={(z) => (
          <div
            className="lt-imagestage__foot"
            style={{ height: BAR_H * u, gap: 12 * u, marginTop: 24 * u }}
          >
            <button
              type="button"
              className="lt-btn"
              aria-label="Thu nhỏ ảnh"
              title="Thu nhỏ"
              data-testid="image-zoom-out"
              disabled={z.percent <= 100}
              onClick={z.zoomOut}
              style={pill}
            >
              −
            </button>
            <span data-testid="image-zoom" style={{ fontSize: size, minWidth: 90 * u }}>
              {z.percent} %
            </span>
            <button
              type="button"
              className="lt-btn"
              aria-label="Phóng to ảnh"
              title="Phóng to"
              data-testid="image-zoom-in"
              disabled={z.percent >= 600}
              onClick={z.zoomIn}
              style={pill}
            >
              +
            </button>
            <button
              type="button"
              className="lt-btn"
              data-testid="image-zoom-reset"
              onClick={z.reset}
              style={pill}
            >
              Đặt lại
            </button>
            <span
              className="lt-imagestage__count"
              data-testid="image-progress"
              style={{ fontSize: size }}
            >
              {config.progress}
            </span>
          </div>
        )}
      />
    </div>
  );
}
