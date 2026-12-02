// Popup câu hỏi của mốc (SPEC §11.7): nền tối 60 % phủ cả khung, Quiz Card ở giữa; đóng bằng ✕, Esc hoặc bấm vùng
// tối. Thẻ vẽ bằng đúng đối tượng Quiz Card của course tạm nên chấm, đáp án và trạng thái giữ khi đóng mở.
import type { CSSProperties } from 'react';
import { DEFAULT_TYPE, roleSize, typeOf } from '../../core/typeScale';
import type { Layer } from '../../core/types';
import { LectureIcon } from '../icons';
import { pinColors } from '../ImageStage';
import type { ViewCtx } from '../ObjectView';
import { LayerView } from '../SlideView';
import { colorOf, fontFamily, unit } from '../theme';
import { AUDIO_DENSITY, CTRL, HALF_W } from './audioFrame';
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
  const closeStyle: CSSProperties = {
    width: 64 * u,
    height: 64 * u,
    padding: 16 * u,
    borderRadius: 999,
    background: colorOf(theme, 'card'),
    color: colorOf(theme, 'ink'),
    border: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
  };
  const close = (
    <button
      type="button"
      className={popup.titled ? 'lt-btn' : 'lt-btn lt-cuepop__close'}
      data-testid="cue-popup-close"
      aria-label="Đóng câu hỏi"
      title="Đóng"
      onClick={onClose}
      style={
        popup.titled
          ? // Khung có tên (icon Quiz trên ảnh): ✕ cùng cỡ với khung Thông tin, Map.
            { ...closeStyle, width: CTRL * u, height: CTRL * u, padding: 10 * u, flex: 'none' }
          : { ...closeStyle, left: (BOX.x + BOX.w - 28) * u, top: (BOX.y - 28) * u }
      }
    >
      <LectureIcon name="close" />
    </button>
  );
  const questions = (
    <LayerView
      layer={{
        ...layer,
        base: false,
        bg: undefined,
        objects: [card],
      }}
      ctx={ctx}
    />
  );
  const paper = {
    borderRadius: (theme.tokens.radius.card ?? 0) * u,
    background: colorOf(theme, 'paper'),
  };
  const type = typeOf(theme) ?? DEFAULT_TYPE;
  return (
    <div
      className="lt-cuepop"
      role="dialog"
      aria-label={popup.title || popup.label}
      data-testid="cue-popup"
    >
      <div
        className="lt-float__dim"
        data-testid="cue-popup-dim"
        style={{ background: colorOf(theme, 'overlay'), opacity: 0.6 }}
        onClick={onClose}
      />
      {popup.titled ? (
        <div
          className="lt-pinpop__slot"
          style={{ left: BOX.x * u, top: BOX.y * u, width: BOX.w * u, height: BOX.h * u }}
        >
          <div
            className="lt-pinquiz"
            data-testid="cue-popup-box"
            style={
              {
                ...paper,
                color: colorOf(theme, 'ink'),
                fontFamily: fontFamily(theme.tokens.font.body),
                // Viền và nền đáp án đang chọn: sắc xanh của khung Ảnh.
                '--pinquiz-pick': pinColors(theme).select,
              } as CSSProperties
            }
          >
            <div
              className={popup.title ? 'lt-pinpop__head' : 'lt-pinpop__head is-corner'}
              style={{ padding: `${16 * u}px ${32 * u}px`, gap: 14 * u }}
            >
              {popup.title && (
                <h2
                  data-testid="cue-popup-title"
                  style={{
                    // Tiêu đề cùng cỡ với khung Thông tin, Map.
                    fontSize: roleSize(type, 'body', type.density[AUDIO_DENSITY]) * u,
                    fontWeight: type.roles.h3.w,
                    lineHeight: type.roles.h3.line,
                  }}
                >
                  {popup.title}
                </h2>
              )}
              {close}
            </div>
            {questions}
          </div>
        </div>
      ) : (
        <>
          <div
            className="lt-cuepop__box"
            data-testid="cue-popup-box"
            style={{
              left: BOX.x * u,
              top: BOX.y * u,
              width: BOX.w * u,
              height: BOX.h * u,
              ...paper,
            }}
          >
            {questions}
          </div>
          {close}
        </>
      )}
    </div>
  );
}
