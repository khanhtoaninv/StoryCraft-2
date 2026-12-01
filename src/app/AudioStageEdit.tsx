// Vùng giữa của màn sửa Audio: đúng khung "Xem thử", hiện theo dữ liệu đang có, chọn tại chỗ (SPEC §11.8).
import type { Course } from '../core/types';
import { EditFrame } from '../lecture/frame/edit/EditFrame';
import { QuizEdit } from '../lecture/frame/edit/QuizEdit';
import { ScriptEdit } from '../lecture/frame/edit/ScriptEdit';
import { cropCss } from '../lecture/ObjectView';
import type { TrackAudio } from '../lecture/track';
import { unit } from '../lecture/theme';
import type { LineCommands } from './audioLines';
import * as ops from './audioOps';
import type { AudioWork } from './useAudioWork';

export function AudioStageEdit({
  work,
  course,
  track,
  trackOf,
  onName,
}: {
  work: AudioWork;
  course: Course;
  track: TrackAudio;
  trackOf: (ref: string, source: string | null) => TrackAudio;
  cmd: LineCommands;
  onName: () => void;
}) {
  const { draft, sel, frame, quiz } = work;
  const u = unit(course.frame);
  const zoom = frame.zoom / 100;
  return (
    <EditFrame
      course={course}
      has={{ ...work.has, masks: work.lines.some((l) => l.html.includes('[')) }}
      state={frame}
      onState={work.setFrame}
      track={trackOf}
      onTitle={onName}
      empty={{
        selected: sel.file,
        label: `Tệp âm ${work.fileName}: bấm để chọn`,
        onPick: () => work.pick({ part: 'file' }),
      }}
    >
      {(slots) => (
        <>
          {slots.image && draft.imageUrl && (
            <button
              type="button"
              className="lt-btn lt-editpic"
              data-on={sel.tab === 'image' ? '1' : undefined}
              aria-label="Ảnh: bấm để chọn"
              style={{
                left: slots.image.x,
                top: slots.image.y,
                width: slots.image.w,
                height: slots.image.h,
                borderRadius: (course.theme.tokens.radius.card ?? 0) * u,
              }}
              onClick={() => work.pick({ part: 'image' })}
            >
              <img
                src={draft.imageUrl}
                alt="Ảnh của bài nghe"
                draggable={false}
                data-testid="audio-image"
                style={cropCss(ops.cropOf(draft))}
              />
            </button>
          )}
          {slots.script && draft.script && (
            <ScriptEdit
              theme={course.theme}
              u={u}
              rect={slots.script}
              script={draft.script}
              zoom={zoom}
              marked={frame.mask}
              selected={sel.tab === 'sound' && !sel.file ? sel.line : null}
              reveal={work.moves}
              track={track}
              onPick={(i) => work.pick({ part: 'line', i })}
            />
          )}
          {slots.quiz && !!quiz.length && (
            <QuizEdit
              course={course}
              rect={slots.quiz}
              quiz={quiz}
              qtype={draft.qtype}
              zoom={zoom}
              oneByOne={frame.oneByOne}
              at={sel.qi}
              selected={sel.tab === 'quiz' ? sel.qi : null}
              option={sel.opt}
              reveal={work.moves}
              onPick={(i, k) => work.pick(k === null ? { part: 'q', i } : { part: 'opt', i, k })}
              onStep={(i) => work.select({ tab: 'quiz', qi: i, opt: null, quick: false })}
            />
          )}
        </>
      )}
    </EditFrame>
  );
}
