// Thẻ câu hỏi trên khung của màn sửa Hình ảnh: giống khi dạy; bấm phần nào thì panel tới ô đó, bấm chữ A–D để đánh
// dấu đúng, ‹ › đi qua các câu của ảnh (SPEC §11.8).
import type { CSSProperties } from 'react';
import { markAnswer, questionOf } from '../core/imageOps';
import { pinNo, pinsOfKind, type SetPin } from '../core/imageSet';
import type { Theme } from '../core/types';
import { BOX } from '../lecture/frame/CuePopup';
import { pinColors } from '../lecture/ImageStage';
import { LectureIcon } from '../lecture/icons';
import { colorOf, fontFamily, unit } from '../lecture/theme';
import { Icon } from '../ui/Icon';
import type { SetWork } from './useSetWork';

export function SetQuizCard({
  work,
  pin,
  theme,
  frame,
}: {
  work: SetWork;
  pin: SetPin;
  theme: Theme;
  frame: { w: number; h: number };
}) {
  const u = unit(frame as Parameters<typeof unit>[0]);
  const { draft, sel } = work;
  const q = questionOf(draft, pin.id);
  const options = q?.options ?? ['', '', '', ''];
  const marks = q ? [q.answer].flat() : [];
  const many = work.qtype === 'many';
  const list = pinsOfKind(work.picture, 'quiz');
  const at = list.findIndex((p) => p.id === pin.id);
  const label = `Q${pinNo(draft, pin.id)}`;
  const on = (field: string) => (sel.field === field ? '1' : undefined);
  const round: CSSProperties = {
    width: 56 * u,
    height: 56 * u,
    padding: 14 * u,
    borderRadius: 999,
    flex: 'none',
    background: colorOf(theme, 'card'),
    border: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
  };
  return (
    <div className="lt-cuepop" role="group" aria-label={label} data-testid="cue-popup">
      <div
        className="lt-float__dim"
        data-testid="cue-popup-dim"
        style={{ background: colorOf(theme, 'overlay'), opacity: 0.6 }}
        onClick={work.closeCard}
      />
      <div
        className="lt-pinpop__slot"
        style={{ left: BOX.x * u, top: BOX.y * u, width: BOX.w * u, height: BOX.h * u }}
      >
        <div
          className="lt-pinquiz setq"
          data-testid="cue-popup-box"
          style={
            {
              borderRadius: (theme.tokens.radius.card ?? 0) * u,
              background: colorOf(theme, 'paper'),
              color: colorOf(theme, 'ink'),
              fontFamily: fontFamily(theme.tokens.font.body),
              fontSize: 30 * u,
              padding: 28 * u,
              gap: 16 * u,
              '--pin-select': pinColors(theme).select,
              '--setq-line': colorOf(theme, 'line'),
              '--setq-ink': colorOf(theme, 'ink'),
              '--setq-paper': colorOf(theme, 'paper'),
            } as CSSProperties
          }
        >
          <div className="setq__row">
            <b className="setq__tag">{label}</b>
            <button
              type="button"
              className="setq__text"
              data-on={on('q')}
              onClick={() => work.pickField('q')}
              style={{ fontSize: 35 * u, fontWeight: 600 }}
            >
              {q?.q || <span className="setq__ph">Câu hỏi</span>}
            </button>
            <button
              type="button"
              className="lt-btn"
              aria-label="Xóa câu hỏi"
              title="Xóa câu hỏi"
              data-testid="image-card-remove"
              style={round}
              onClick={() => void work.removePin(pin.id)}
            >
              <Icon name="trash" size={20} />
            </button>
            <button
              type="button"
              className="lt-btn"
              aria-label="Đóng"
              title="Đóng"
              data-testid="cue-popup-close"
              style={round}
              onClick={work.closeCard}
            >
              <LectureIcon name="close" />
            </button>
          </div>
          {options.map((o, k) => (
            <div key={k} className="setq__opt" data-on={on(`opt:${k}`)}>
              <button
                type="button"
                className={many ? 'setq__key is-box' : 'setq__key'}
                aria-label={`Đánh dấu đáp án ${'ABCD'[k]} đúng`}
                aria-pressed={marks.includes(k)}
                data-testid="image-card-mark"
                onClick={() => {
                  work.apply((d) => markAnswer(d, pin.id, k));
                  work.pickField(`opt:${k}`);
                }}
              >
                {'ABCD'[k]}
              </button>
              <button
                type="button"
                className="setq__text"
                onClick={() => work.pickField(`opt:${k}`)}
              >
                {o || <span className="setq__ph">Đáp án {'ABCD'[k]}</span>}
              </button>
            </div>
          ))}
          <div className="setq__row setq__foot">
            <button type="button" className="setq__submit" disabled>
              Submit
            </button>
            {list.length > 1 &&
              ([-1, 1] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  className="lt-btn"
                  aria-label={d < 0 ? 'Câu trước' : 'Câu sau'}
                  disabled={!list[at + d]}
                  data-testid={d < 0 ? 'quiz-pin-prev' : 'quiz-pin-next'}
                  style={round}
                  onClick={() => work.choose(list[at + d].id)}
                >
                  {d < 0 ? '‹' : '›'}
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
