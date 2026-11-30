// Popup câu hỏi của mốc (SPEC §11.7): nền tối 60 % phủ cả khung, Quiz Card ở giữa; đóng bằng ✕, Esc hoặc bấm vùng
// tối. Thẻ vẽ bằng đúng đối tượng Quiz Card của course tạm nên chấm, đáp án và trạng thái giữ khi đóng mở.
import type { Layer } from '../../core/types';
import { LectureIcon } from '../icons';
import type { ViewCtx } from '../ObjectView';
import { LayerView } from '../SlideView';
import { colorOf, unit } from '../theme';
import { HALF_W } from './audioFrame';
import type { FramePopup } from './types';

/** Khung của popup (đơn vị logic): rộng bằng một nửa Chung màn. */
export const BOX = { x: (1920 - HALF_W) / 2, y: 130, w: HALF_W, h: 820 };
const PAD = 24;

export function CuePopup({
  popup,
  layer,
  ctx,
  onClose,
}: {
  popup: FramePopup;
  layer: Layer;
  ctx: Omit<ViewCtx, 'layer'>;
  onClose: () => void;
}) {
  const theme = ctx.course.theme;
  const u = unit(ctx.course.frame);
  const card = {
    ...popup.card,
    x: PAD * u,
    y: PAD * u,
    w: (BOX.w - PAD * 2) * u,
    h: (BOX.h - PAD * 2) * u,
  };
  return (
    <div className="lt-cuepop" role="dialog" aria-label={popup.title} data-testid="cue-popup">
      <div
        className="lt-float__dim"
        data-testid="cue-popup-dim"
        style={{ background: colorOf(theme, 'overlay'), opacity: 0.6 }}
        onClick={onClose}
      />
      <div
        className="lt-cuepop__box"
        data-testid="cue-popup-box"
        style={{
          left: BOX.x * u,
          top: BOX.y * u,
          width: BOX.w * u,
          height: BOX.h * u,
          borderRadius: (theme.tokens.radius.card ?? 0) * u,
          background: colorOf(theme, 'paper'),
        }}
      >
        <LayerView
          layer={{
            ...layer,
            base: false,
            bg: undefined,
            objects: [card],
          }}
          ctx={ctx}
        />
      </div>
      <button
        type="button"
        className="lt-btn lt-cuepop__close"
        data-testid="cue-popup-close"
        aria-label="Đóng câu hỏi"
        title="Đóng"
        onClick={onClose}
        style={{
          left: (BOX.x + BOX.w - 28) * u,
          top: (BOX.y - 28) * u,
          width: 64 * u,
          height: 64 * u,
          padding: 16 * u,
          background: colorOf(theme, 'card'),
          color: colorOf(theme, 'ink'),
          border: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
        }}
      >
        <LectureIcon name="close" />
      </button>
    </div>
  );
}
