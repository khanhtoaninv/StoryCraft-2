// Khung sửa của mục Audio (SPEC §11.8 "Vận hành: màn sửa"): cùng số đo, header, menu khung, khung nền và thanh phát
// với khi dạy; script, quiz, ảnh do nơi gọi vẽ vào đúng chỗ của chúng để chọn và sửa tại chỗ.
import { useMemo, type ReactNode } from 'react';
import type { Course, Layer, Obj } from '../../../core/types';
import type { ViewCtx } from '../../ObjectView';
import { LayerView } from '../../SlideView';
import { LectureIcon } from '../../icons';
import type { TrackAudio } from '../../track';
import { colorOf, unit } from '../../theme';
import { AUDIO_FRAME, AUDIO_IDS, type AudioState } from '../audioFrame';
import { FrameMenu } from '../FrameMenu';
import { FramePanels } from '../FramePanels';
import type { FrameRect } from '../types';
import { useFit } from '../useFit';

export interface EditSlots {
  image: FrameRect | null;
  script: FrameRect | null;
  quiz: FrameRect | null;
  /** Hệ số thu của khung trên màn. */
  scale: number;
}

/** Lệnh làm bài: ở màn sửa thì mờ (đáp án luôn hiện cho người soạn). */
const TASK_OFF = ['reveal', 'retry'];

export function EditFrame({
  course,
  has,
  state,
  onState,
  track,
  onTitle,
  empty,
  children,
}: {
  /** Course tạm chỉ có tệp âm: tên, theme, thanh phát. */
  course: Course;
  has: { image: boolean; script: boolean; quiz: boolean; masks: boolean };
  state: AudioState;
  onState: (s: AudioState) => void;
  track: (ref: string, source: string | null) => TrackAudio;
  /** Bấm tên trên khung. */
  onTitle: () => void;
  /** Chưa có gì ngoài tệp: biểu tượng giữa khung, bấm để chọn tệp. */
  empty: { selected: boolean; label: string; onPick: () => void };
  children: (slots: EditSlots) => ReactNode;
}) {
  const { w, h } = course.frame;
  const { ref, scale, narrow } = useFit(course.frame);
  const u = unit(course.frame);
  const base = course.scenes[0].slides[0].layers[0];
  const bar = base.objects.find((o) => o.id === AUDIO_IDS.bar)!;
  const layer = useMemo<Layer>(() => {
    const stub = (id: string, type: Obj['type'], extra?: Partial<Obj>): Obj => ({
      ...bar,
      id,
      type,
      config: {},
      ...extra,
    });
    return {
      ...base,
      objects: [
        bar,
        ...(has.image ? [stub(AUDIO_IDS.image, 'image')] : []),
        ...(has.script ? [stub(AUDIO_IDS.script, 'script', { config: { masks: has.masks } })] : []),
        ...(has.quiz ? [stub(AUDIO_IDS.quiz, 'quizCard')] : []),
      ],
    };
  }, [base, bar, has.image, has.script, has.quiz, has.masks]);
  const placed = AUDIO_FRAME.layer(course, layer, state, narrow);
  const rect = (id: string) => placed.objects.find((o) => o.id === id) ?? null;
  const pages = AUDIO_FRAME.pages(layer, state, narrow);
  const commands = AUDIO_FRAME.commands(layer, state, narrow).map((c) =>
    TASK_OFF.includes(c.id) ? { ...c, disabled: true, title: `${c.label}: dùng ở "Xem thử"` } : c,
  );
  const ctx = useMemo<Omit<ViewCtx, 'layer'>>(
    () => ({ course, play: true, shown: {}, track }),
    [course, track],
  );
  const isEmpty = AUDIO_FRAME.empty(layer, state, narrow);
  return (
    <div className="lt-editstage" ref={ref} data-testid="edit-stage">
      <div className="lt-editfit" style={{ width: w * scale, height: h * scale }}>
        <div
          className="lt-frame"
          data-play="1"
          data-lecture="play"
          data-testid="edit-frame"
          style={{ width: w, height: h, transform: `scale(${scale})` }}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('.lt-framehead__title')) onTitle();
          }}
        >
          <div className="lt-slide">
            <LayerView
              layer={{ ...placed, objects: placed.objects.filter((o) => o.id === AUDIO_IDS.bar) }}
              ctx={ctx}
              under={
                <FramePanels course={course} rects={AUDIO_FRAME.panels!(layer, state, narrow)} />
              }
            />
            {children({
              image: rect(AUDIO_IDS.image),
              script: rect(AUDIO_IDS.script),
              quiz: rect(AUDIO_IDS.quiz),
              scale,
            })}
          </div>
          <FrameMenu
            course={course}
            commands={commands}
            onRun={(id) => onState(AUDIO_FRAME.run(layer, state, id, narrow).state)}
            empty={false}
            pages={{ at: pages.page, count: pages.count }}
            onStep={(dir) =>
              onState(AUDIO_FRAME.goPage(state, pages.page + (dir === 'next' ? 1 : -1)))
            }
            picture={null}
            onPicture={() => undefined}
          />
          {isEmpty && (
            <div className="lt-frameempty">
              <button
                type="button"
                className="lt-btn lt-editempty"
                data-testid="frame-empty"
                data-on={empty.selected ? '1' : undefined}
                aria-label={empty.label}
                style={{ width: 288 * u, height: 288 * u, padding: 24 * u }}
                onClick={empty.onPick}
              >
                <span
                  style={{
                    display: 'block',
                    width: 240 * u,
                    height: 240 * u,
                    color: colorOf(course.theme, 'ink'),
                  }}
                >
                  <LectureIcon name="volume" />
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
