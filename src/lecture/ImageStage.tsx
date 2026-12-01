// Đối tượng `imageStage` (SPEC §11.7 "Ảnh tương tác"): ảnh thu phóng kèm icon, không có hàng chân (ảnh chiếm hết
// phần thân; phóng bằng cuộn chuột, chụm hai ngón). Icon nào hiện và dấu ✓ do khung đặt vào `config`.
import { useEffect, useRef } from 'react';
import { markTokens } from '../core/markColors';
import type { Obj, Theme } from '../core/types';
import type { ImageStageConfig } from './frame/imageFrame';
import { assetSrc, type ViewCtx } from './ObjectView';
import type { PinColors } from './PinStage';
import { SetStage } from './SetStage';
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
    kinds: {
      info: kind(hue.blue),
      audio: kind('accent'),
      quiz: kind(hue.red),
      map: kind(hue.green),
    },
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
  const root = useRef<HTMLDivElement>(null);
  // Đóng khung nổi thì tiêu điểm về icon.
  const open = config.open ?? null;
  const last = useRef(open);
  useEffect(() => {
    if (last.current && !open)
      root.current?.querySelector<HTMLElement>(`[data-pin="${CSS.escape(last.current)}"]`)?.focus();
    last.current = open;
  }, [open]);
  const at = config.at ?? 0;
  const picture = config.images[at] ?? config.images[0];
  return (
    <div
      className="lt-imagestage"
      ref={root}
      data-testid="image-stage"
      data-image={at + 1}
      style={{ fontFamily: fontFamily(theme.tokens.font.body), color: colorOf(theme, 'ink') }}
    >
      <SetStage
        src={assetSrc(ctx.course, picture.src) ?? ''}
        ratio={picture.ratio}
        saved={picture.crop}
        pins={config.pins ?? picture.pins}
        colors={pinColors(theme)}
        showNames={!!config.names}
        pinSize={PIN * u}
        resetKey={`${at}:${config.fit ?? 0}`}
        inert={!!open}
        onOpen={(id) => ctx.frameRun?.(`open:${id}`)}
        onMoved={(moved) => ctx.frameRun?.(`moved:${moved ? 1 : 0}`)}
      />
    </div>
  );
}
