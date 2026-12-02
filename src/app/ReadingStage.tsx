// Khung giữa của màn "2. Trình bày" (SPEC §11.7, §11.8): đúng khung khi dạy Reading (header, menu khung, thanh phát,
// khung nền, chia hai trang hoặc chung màn); bài đọc và quiz do nơi gọi vẽ vào đúng chỗ của chúng để sửa tại chỗ.
import { useMemo, type ReactNode } from 'react';
import type { Course, Layer, Obj } from '../core/types';
import { AUDIO_IDS } from '../lecture/frame/audioFrame';
import { FrameMenu } from '../lecture/frame/FrameMenu';
import { FramePanels } from '../lecture/frame/FramePanels';
import { READING_FRAME, type ReadingState } from '../lecture/frame/readingFrame';
import type { FrameRect } from '../lecture/frame/types';
import { useFit } from '../lecture/frame/useFit';
import type { ViewCtx } from '../lecture/ObjectView';
import { LayerView } from '../lecture/SlideView';
import type { TrackAudio } from '../lecture/track';

export interface StageSlots {
  script: FrameRect | null;
  quiz: FrameRect | null;
  /** Hệ số thu của khung trên màn. */
  scale: number;
  narrow: boolean;
}

/** Lệnh làm bài: ở màn sửa thì mờ (đáp án luôn hiện cho người soạn). */
const TASK_OFF = ['reveal', 'retry'];

export function ReadingStage({
  course,
  state,
  onState,
  track,
  onTitle,
  children,
}: {
  course: Course;
  state: ReadingState;
  onState: (s: ReadingState) => void;
  track: (ref: string, source: string | null) => TrackAudio;
  /** Bấm tên trên khung. */
  onTitle: () => void;
  children: (slots: StageSlots) => ReactNode;
}) {
  const { w, h } = course.frame;
  const { ref, scale, narrow } = useFit(course.frame);
  const base: Layer = course.scenes[0].slides[0].layers[0];
  const placed = READING_FRAME.layer(course, base, state, narrow);
  const rect = (id: string): FrameRect | null => {
    const o: Obj | undefined = placed.objects.find((x) => x.id === id);
    return o ? { x: o.x, y: o.y, w: o.w, h: o.h } : null;
  };
  const script = rect(AUDIO_IDS.script);
  const quiz = rect(AUDIO_IDS.quiz);
  const pages = READING_FRAME.pages(base, state, narrow);
  const commands = READING_FRAME.commands(base, state, narrow).map((c) =>
    TASK_OFF.includes(c.id) ? { ...c, disabled: true, title: `${c.label}: dùng ở "Xem thử"` } : c,
  );
  const ctx = useMemo<Omit<ViewCtx, 'layer'>>(
    () => ({ course, play: true, shown: {}, track }),
    [course, track],
  );
  const panels = [script, quiz].filter((r): r is FrameRect => !!r);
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
              under={<FramePanels course={course} rects={panels} />}
            />
            {children({ script, quiz, scale, narrow })}
          </div>
          <FrameMenu
            course={course}
            commands={commands}
            onRun={(id) => onState(READING_FRAME.run(base, state, id, narrow).state)}
            empty={false}
            pages={{ at: pages.page, count: pages.count }}
            onStep={(dir) =>
              onState(READING_FRAME.goPage(state, pages.page + (dir === 'next' ? 1 : -1)))
            }
            picture={null}
            onPicture={() => undefined}
          />
        </div>
      </div>
    </div>
  );
}
