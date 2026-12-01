// Quiz trên khung sửa (SPEC §11.8 "câu hỏi"): cùng kiểu với khung quiz khi dạy; đáp án đúng luôn được đánh dấu,
// câu chưa đủ có cảnh báo tại chỗ; bấm câu hoặc đáp án là chọn.
import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react';
import {
  AUDIO_MIN_OPTIONS,
  audioQuestionError,
  OPTION_COUNT,
  type AudioQuestion,
  type QuestionType,
} from '../../../core/audioKit';
import { densityK, typeOf } from '../../../core/typeScale';
import type { Course } from '../../../core/types';
import { DEFAULT_SCALE, lookVars } from '../../card/model';
import '../../card/quiz.css';
import { AUDIO_DENSITY, AUDIO_IDS } from '../audioFrame';
import { LectureIcon } from '../../icons';
import type { FrameRect } from '../types';
import { ClearButton } from './ClearButton';
import { GrowField, typingSize } from './GrowField';

/** Gõ ngay trên khung. */
export interface QuizTyping {
  scale: number;
  locked: boolean;
  onStem: (i: number, text: string) => void;
  onOption: (i: number, k: number, text: string) => void;
  onMark: (i: number, k: number) => void;
  onDropOption: (i: number, k: number) => void;
  onAddOption: (i: number) => void;
  /** Bấm lại mục đang chọn. */
  onAgain: () => void;
}

const pressKey = (run: () => void) => (e: KeyboardEvent) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  run();
};

export function QuizEdit({
  course,
  rect,
  quiz,
  qtype,
  zoom,
  oneByOne,
  at,
  selected,
  option,
  reveal,
  onPick,
  onStep,
  typing,
}: {
  typing: QuizTyping;
  course: Course;
  rect: FrameRect;
  quiz: AudioQuestion[];
  qtype: QuestionType;
  zoom: number;
  oneByOne: boolean;
  /** Câu đang xem (chế độ "Từng câu"). */
  at: number;
  /** Câu đang chọn (null = không chọn gì trong quiz). */
  selected: number | null;
  /** Đáp án đang chọn của câu đó (null = đang chọn câu). */
  option: number | null;
  /** Đổi thì cuộn tới mục đang chọn. */
  reveal: number;
  onPick: (i: number, k: number | null) => void;
  onStep: (i: number) => void;
}) {
  const type = typeOf(course.theme);
  const { vars, fontPx } = lookVars(
    course.theme,
    course.frame,
    DEFAULT_SCALE * zoom,
    undefined,
    'quiz',
    type ? densityK(type, AUDIO_DENSITY) : undefined,
  );
  const n = quiz.length;
  const qi = Math.max(0, Math.min(at, n - 1));
  const list = oneByOne ? [qi] : quiz.map((_, i) => i);
  const main = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const body = main.current;
    const el = body?.querySelector<HTMLElement>('[data-on]');
    if (!body || !el) return;
    if (el.offsetTop < body.scrollTop) body.scrollTop = el.offsetTop;
    else if (el.offsetTop + el.offsetHeight > body.scrollTop + body.clientHeight)
      body.scrollTop = el.offsetTop + el.offsetHeight - body.clientHeight;
  }, [reveal, selected, option]);
  return (
    <div
      className="lc lq lt-editquiz"
      data-oid={AUDIO_IDS.quiz}
      data-testid="edit-quiz"
      style={{
        ...(vars as CSSProperties),
        fontSize: fontPx,
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
      }}
    >
      <div className="lq-head">
        <span className="lq-grow" />
        <span className="lq-score">{oneByOne ? `Câu ${qi + 1}/${n}` : `${n} câu`}</span>
      </div>
      <div className="lq-main" ref={main} data-scrollbox="quiz">
        {list.map((i) => {
          const q = quiz[i];
          const right = [q.answer].flat();
          const here = selected === i;
          const error = audioQuestionError(q);
          return (
            <div key={q.id} className="lq-q" data-testid="edit-question">
              {here && option === null ? (
                <div
                  className="lc-row lq-prompt lt-editstem"
                  data-testid="edit-stem"
                  data-on="1"
                  onClick={typing.onAgain}
                >
                  <span className="lq-qtag">Q{i + 1}</span>
                  <span className="lt-editclearbox">
                    <GrowField
                      className="lt-editfield lq-prompt__text"
                      aria-label={`Câu hỏi ${i + 1}`}
                      placeholder="Câu hỏi"
                      data-testid="edit-stem-field"
                      readOnly={typing.locked}
                      value={q.q}
                      style={{ minHeight: typingSize(fontPx, typing.scale) }}
                      onChange={(e) => typing.onStem(i, e.target.value.replace(/[\r\n]+/g, ' '))}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                        e.preventDefault();
                        e.currentTarget.blur();
                      }}
                    />
                    {!!q.q && !typing.locked && (
                      <ClearButton scale={typing.scale} onClear={() => typing.onStem(i, '')} />
                    )}
                  </span>
                </div>
              ) : (
                <div
                  className="lc-row lq-prompt lt-editstem"
                  role="button"
                  tabIndex={0}
                  data-testid="edit-stem"
                  onClick={() => onPick(i, null)}
                  onKeyDown={pressKey(() => onPick(i, null))}
                >
                  <span className="lq-qtag">Q{i + 1}</span>
                  <span className="lq-prompt__text">{q.q || 'Chưa có câu hỏi'}</span>
                </div>
              )}
              <div
                className="lq-opts"
                role={qtype === 'many' ? 'group' : 'list'}
                aria-label="Đáp án"
              >
                {q.options.map((o, k) => {
                  const ok = right.includes(k);
                  const letter = 'ABCD'[k];
                  if (here && option === k)
                    return (
                      <div
                        key={k}
                        className="lq-opt"
                        data-testid="edit-opt"
                        data-mark={ok ? 'ok' : undefined}
                        data-on="1"
                        onClick={typing.onAgain}
                      >
                        <button
                          type="button"
                          className="lt-btn lq-opt__key lt-editkey"
                          aria-pressed={ok}
                          aria-label={`${letter} là đáp án đúng`}
                          title="Đánh dấu đáp án đúng"
                          data-testid="edit-mark"
                          disabled={typing.locked}
                          onClick={() => typing.onMark(i, k)}
                        >
                          {letter}
                        </button>
                        <span className="lt-editclearbox">
                          <input
                            className="lt-editfield"
                            data-field="1"
                            aria-label={`Đáp án ${letter}`}
                            placeholder="Đáp án trống"
                            data-testid="edit-opt-field"
                            readOnly={typing.locked}
                            value={o}
                            style={{ fontSize: typingSize(fontPx, typing.scale) }}
                            onChange={(e) => typing.onOption(i, k, e.target.value)}
                          />
                          {!!o && !typing.locked && (
                            <ClearButton
                              scale={typing.scale}
                              onClear={() => typing.onOption(i, k, '')}
                            />
                          )}
                        </span>
                        <button
                          type="button"
                          className="lt-btn lt-editdrop"
                          aria-label={`Xóa đáp án ${letter}`}
                          title={`Xóa đáp án ${letter}`}
                          data-testid="edit-opt-drop"
                          disabled={typing.locked || q.options.length <= AUDIO_MIN_OPTIONS}
                          onClick={(e) => {
                            e.stopPropagation();
                            typing.onDropOption(i, k);
                          }}
                        >
                          <LectureIcon name="trash" />
                        </button>
                      </div>
                    );
                  return (
                    <div
                      key={k}
                      className="lq-opt"
                      role="button"
                      tabIndex={0}
                      data-testid="edit-opt"
                      data-mark={ok ? 'ok' : undefined}
                      onClick={() => onPick(i, k)}
                      onKeyDown={pressKey(() => onPick(i, k))}
                    >
                      <span className="lq-opt__key">{letter}</span>
                      <span className="lq-opt__text">{o || 'Đáp án trống'}</span>
                    </div>
                  );
                })}
                {here && q.options.length < OPTION_COUNT && !typing.locked && (
                  <button
                    type="button"
                    className="lt-btn lt-editbtn"
                    data-testid="edit-opt-add"
                    onClick={() => typing.onAddOption(i)}
                  >
                    + Thêm đáp án
                  </button>
                )}
              </div>
              {error && (
                <p className="lt-editwarn" data-testid="edit-warn">
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="lq-foot">
        <span className="lq-fb lt-edithint">
          Viền xanh lá: đáp án đúng. Chọn một đáp án rồi bấm chữ cái để đánh dấu.
        </span>
        {oneByOne && (
          <>
            <button
              type="button"
              className="lq-btn lq-btn--line"
              aria-label="Câu trước"
              disabled={qi <= 0}
              onClick={() => onStep(qi - 1)}
            >
              ‹
            </button>
            <button
              type="button"
              className="lq-btn lq-btn--line"
              aria-label="Câu sau"
              data-testid="edit-next"
              disabled={qi >= n - 1}
              onClick={() => onStep(qi + 1)}
            >
              ›
            </button>
          </>
        )}
      </div>
    </div>
  );
}
