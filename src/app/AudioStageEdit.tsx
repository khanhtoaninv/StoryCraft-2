// Vùng giữa của màn sửa Audio: đúng khung "Xem thử", hiện theo dữ liệu đang có, chọn tại chỗ (SPEC §11.8).
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { CROP_ZOOM_MAX } from '../core/audioKit';
import type { Course } from '../core/types';
import { EditFrame } from '../lecture/frame/edit/EditFrame';
import { QuizEdit } from '../lecture/frame/edit/QuizEdit';
import { ScriptEdit } from '../lecture/frame/edit/ScriptEdit';
import type { TrackAudio } from '../lecture/track';
import { unit } from '../lecture/theme';
import type { LineCommands } from './audioLines';
import * as ops from './audioOps';
import { zoomIn } from './cropFrame';
import { PictureEdit, ZOOM_STEP } from './PictureEdit';
import { QuickBar, type QuickAction } from './QuickBar';
import type { AudioWork } from './useAudioWork';

export function AudioStageEdit({
  work,
  course,
  track,
  trackOf,
  cmd,
  listening,
  onName,
}: {
  /** Màn đang nghe phím. */
  listening: boolean;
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
  const area = useRef<HTMLDivElement>(null);
  /** Hệ số thu của khung đang vẽ. */
  const scale = useCallback(() => {
    const el = area.current?.querySelector('.lt-editfit');
    return el ? el.getBoundingClientRect().width / course.frame.w : 1;
  }, [course.frame.w]);
  // Chọn trên khung (hay sau một lệnh): đưa con trỏ vào ô của mục.
  useLayoutEffect(() => {
    if (!work.takeFocus()) return;
    const el = area.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      '[data-on] [data-field], [data-on][data-testid="frame-empty"]',
    );
    if (!el) return;
    el.focus({ preventScroll: true });
    const caret = cmd.takeCaret();
    if (caret) el.setSelectionRange(caret.from, caret.to);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work.moves]);

  const q = quiz[sel.qi];
  const quick: QuickAction[] = [];
  let below = false;
  const crop = ops.cropOf(draft);
  const zoomBy = (step: number) =>
    work.apply((d) => ops.setCrop(d, { zoom: zoomIn(ops.cropOf(d).zoom + step) }));
  /** Thoát chế độ chỉnh ảnh. */
  const endCrop = () => work.select({ crop: false });
  if ((sel.quick || sel.crop) && !work.locked) {
    if (sel.tab === 'image' && draft.image) {
      const reset: QuickAction = {
        id: 'reset',
        label: 'Đặt lại',
        icon: 'reset',
        disabled: ops.isCentered(draft),
        run: () => work.apply((d) => ops.setCrop(d, { x: 50, y: 50, zoom: 1 })),
      };
      if (sel.crop)
        quick.push(
          {
            id: 'zoom-out',
            label: 'Thu nhỏ',
            icon: 'minus',
            disabled: crop.zoom <= 1,
            run: () => zoomBy(-ZOOM_STEP),
          },
          {
            id: 'zoom-in',
            label: 'Phóng to',
            icon: 'plus',
            disabled: crop.zoom >= CROP_ZOOM_MAX,
            run: () => zoomBy(ZOOM_STEP),
          },
          reset,
          { id: 'done', label: 'Xong', icon: 'check', run: endCrop },
        );
      else
        quick.push(
          {
            id: 'upload',
            label: 'Tải ảnh',
            icon: 'upload',
            disabled: !work.idle,
            run: work.openImageDialog,
          },
          reset,
          {
            id: 'remove',
            label: 'Gỡ ảnh',
            icon: 'close',
            danger: true,
            disabled: !work.idle,
            run: () => void work.removeImage(),
          },
        );
    } else if (sel.tab === 'sound' && sel.file)
      quick.push({
        id: 'swap',
        label: 'Đổi tệp âm',
        icon: 'upload',
        disabled: !work.idle,
        run: work.openAudioDialog,
      });
    else if (sel.tab === 'sound' && work.lines[sel.line] && work.paste === null) {
      below = true;
      quick.push(
        { id: 'hear', label: 'Nghe dòng này', icon: 'play', disabled: !cmd.canHear, run: cmd.hear },
        { id: 'cover', label: 'Che chữ đã bôi đen', icon: 'cover', run: cmd.cover },
        { id: 'split', label: 'Ngắt dòng tại con trỏ', icon: 'splitLine', run: () => cmd.split() },
        {
          id: 'merge',
          label: 'Gộp với dòng trên',
          icon: 'mergeLine',
          disabled: !sel.line,
          run: cmd.merge,
        },
      );
    } else if (sel.tab === 'quiz' && q && sel.opt === null) {
      below = true;
      quick.push(
        {
          id: 'regen',
          label: 'Tạo lại câu này',
          icon: 'sparkle',
          disabled: !work.idle || !work.ready || !draft.script,
          run: () => void work.suggest(q),
        },
        {
          id: 'delete',
          label: 'Xóa câu hỏi',
          icon: 'trash',
          danger: true,
          run: () => void work.removeQuestion(sel.qi),
        },
      );
    }
  }

  // Esc lùi từng lớp (hộp thoại, ô đang gõ do nơi khác lo), hết lớp mới "Thoát"; Delete xóa câu đang chọn.
  const keys = useRef<(e: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    keys.current = (e) => {
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (el?.matches('input, textarea, select')) return;
      if (e.key === 'Escape' && sel.crop) {
        e.preventDefault();
        endCrop();
      } else if (e.key === 'Escape') {
        const menu = area.current?.querySelector<HTMLElement>('.quickbar');
        if (menu && !menu.hidden) {
          e.preventDefault();
          work.select({ quick: false });
        }
      } else if (e.key === 'Delete' && sel.tab === 'quiz' && q && !work.locked) {
        e.preventDefault();
        void work.removeQuestion(sel.qi);
      }
    };
  });
  useEffect(() => {
    if (!listening) return;
    const onKey = (e: KeyboardEvent) => keys.current(e);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [listening]);

  const again = () => {
    if (!sel.quick) work.select({ quick: true });
  };
  const withQuestion = (i: number, f: (d: typeof draft, id: string) => typeof draft) => {
    const id = quiz[i]?.id;
    if (id) work.apply((d) => f(d, id));
  };
  return (
    <div className="audedit" ref={area}>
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
              <PictureEdit
                url={draft.imageUrl}
                crop={crop}
                rect={slots.image}
                radius={(course.theme.tokens.radius.card ?? 0) * u}
                selected={sel.tab === 'image'}
                cropping={sel.crop}
                locked={work.locked}
                onPick={() => work.pick({ part: 'image' })}
                onCrop={() => work.select({ tab: 'image', crop: true, quick: true })}
                onChange={(next) => work.apply((d) => ops.setCrop(d, next))}
              />
            )}
            {slots.script && (draft.script || work.paste !== null) && (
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
                paste={
                  work.paste === null
                    ? null
                    : {
                        value: work.paste,
                        disabled: !work.idle || !work.ready || !work.paste.trim(),
                        onChange: work.setPaste,
                        onAlign: () => void work.makeScript('paste'),
                      }
                }
                typing={{
                  scale: slots.scale,
                  locked: work.locked,
                  onText: (i, v) => work.apply((d) => ops.setLine(d, i, v)),
                  onField: cmd.remember,
                  onAgain: again,
                  onKey: (e) => {
                    const el = e.currentTarget;
                    if (e.nativeEvent.isComposing || work.locked) return;
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      cmd.split(el);
                    } else if (
                      e.key === 'Backspace' &&
                      sel.line > 0 &&
                      !el.selectionStart &&
                      !el.selectionEnd
                    ) {
                      e.preventDefault();
                      cmd.merge();
                    }
                  },
                }}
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
                typing={{
                  scale: slots.scale,
                  locked: work.locked,
                  onStem: (i, v) => withQuestion(i, (d, id) => ops.setStem(d, id, v)),
                  onOption: (i, k, v) => withQuestion(i, (d, id) => ops.setOption(d, id, k, v)),
                  onMark: (i, k) => withQuestion(i, (d, id) => ops.markAnswer(d, id, k)),
                  onDropOption: (i, k) => void work.removeOption(i, k),
                  onAddOption: work.addOption,
                  onAgain: again,
                }}
              />
            )}
          </>
        )}
      </EditFrame>
      {!!quick.length && <QuickBar area={area} items={quick} below={below} scale={scale} />}
    </div>
  );
}
