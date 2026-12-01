// Cột trái của màn sửa Video (SPEC §11.7, §11.8): khối video, kiểu quiz, dạng câu chung, "Gen Quiz", rồi các câu
// hỏi (ở Quiz trên video là thẻ mốc); mỗi câu 2–4 đáp án.
import { useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import {
  asType,
  AUDIO_MIN_OPTIONS,
  audioQuestionError,
  MAX_QUESTIONS,
  type QuestionType,
  type SuggestLevel,
} from '../core/audioKit';
import { newId } from '../core/ids';
import type { LibApi } from '../core/serverLib';
import { placeQuestions, type QuizMode, type VideoQuestion } from '../core/videoKit';
import { toast } from '../ui/overlay';
import {
  ask,
  blankQuestion,
  confirmType,
  QuestionFields,
  QuizSettings,
  Running,
} from './partsEdit';
import { VideoCueCards, VideoPlayerBox } from './VideoCueBoard';
import * as ops from './audioOps';
import type { VideoDraft } from './videoDraft';
import type { VideoPlay } from './videoSync';

const MODES: [QuizMode, string, string][] = [
  ['cue', 'Quiz trên video', 'Video tự dừng ở mốc, câu hỏi hiện ngay trên video.'],
  ['separate', 'Quiz riêng', 'Xem video rồi làm quiz ở trang riêng hoặc chung màn.'],
];

export function VideoQuizEditor({
  lib,
  id,
  videoRef,
  videoUrl,
  draft,
  setDraft,
  ready,
  service,
  play,
  onPick,
  onRemove,
}: {
  /** Chọn tệp video (tải lên, đổi tệp). */
  onPick: () => void;
  /** Gỡ video. */
  onRemove: () => void;
  lib: LibApi;
  id: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  videoUrl: string | null;
  draft: VideoDraft;
  setDraft: Dispatch<SetStateAction<VideoDraft>>;
  /** Dịch vụ đã cài khóa. */
  ready: boolean;
  service: {
    busy: string | null;
    call: <T>(kind: 'quiz', run: (signal: AbortSignal) => Promise<T>, done: (v: T) => void) => void;
    cancel: () => void;
  };
  play: VideoPlay;
}) {
  const { busy, call, cancel } = service;
  const [count, setCount] = useState<number>(5);
  const [level, setLevel] = useState<SuggestLevel>('medium');
  const { script, quiz, quizMode, qtype } = draft;
  const lines = script?.lines ?? [];
  const idle = busy === null;
  /** Câu vừa thêm tay: cuộn tới. */
  const added = useRef<string | null>(null);

  const change = (qid: string, p: Partial<VideoQuestion>) =>
    setDraft((d) => ({ ...d, quiz: d.quiz.map((q) => (q.id === qid ? { ...q, ...p } : q)) }));
  const drop = async (q: VideoQuestion, no: number) => {
    if (!(await ask(`Xóa câu ${no}?`, q.q || 'Câu chưa có nội dung.'))) return;
    setDraft((d) => ({ ...d, quiz: d.quiz.filter((x) => x.id !== q.id) }));
  };
  const dropOption = async (q: VideoQuestion, k: number) => {
    const letter = 'ABCD'[k];
    if (!(await ask(`Xóa đáp án ${letter}?`, 'Các đáp án sau dồn lên. Có thể hoàn tác.'))) return;
    setDraft((d) => ops.dropOption(d, q.id, k));
  };
  const add = (cue?: string) => {
    const q: VideoQuestion = { ...blankQuestion(qtype), ...(cue ? { cue } : {}) };
    added.current = q.id;
    setDraft((d) => (d.quiz.length >= MAX_QUESTIONS ? d : { ...d, quiz: [...d.quiz, q] }));
  };
  const setType = async (type: QuestionType) => {
    if (!(await confirmType(quiz, type))) return;
    setDraft((d) => ({
      ...d,
      qtype: type,
      quiz: d.quiz.map((q) => ({ ...q, answer: asType(q.answer, type) })),
    }));
  };

  /** Không có `replace`: tạo lại cả quiz, câu và mốc cũ chỉ bị thay khi câu mới đã về. */
  const suggest = async (replace?: VideoQuestion) => {
    if (!script) return;
    if (
      !replace &&
      (quiz.length || draft.cues.length) &&
      !(await ask(
        'Tạo lại toàn bộ quiz?',
        `Đang có ${quiz.length} câu hỏi (gồm cả câu soạn tay) và ${draft.cues.length} mốc. Tất cả được thay khi câu mới về.`,
        'Tạo lại',
      ))
    )
      return;
    call(
      'quiz',
      (signal) =>
        lib.audioSuggest(
          id,
          {
            script,
            count: replace ? 1 : count,
            level,
            type: qtype,
            avoid: quiz.map((q) => q.q).filter(Boolean),
          },
          signal,
        ),
      (r) => {
        const made: VideoQuestion[] = r.questions;
        // Đọc bản nháp mới nhất: người dùng có thể đã sửa trong lúc chờ.
        setDraft((d) => {
          if (replace)
            return {
              ...d,
              // "Tạo lại" giữ mốc và chỗ icon của câu đang thay.
              quiz: d.quiz.map((x) =>
                x.id === replace.id ? { ...made[0], id: x.id, cue: x.cue, pos: x.pos } : x,
              ),
            };
          if (!made.length) return d;
          const fresh = made.slice(0, MAX_QUESTIONS);
          if (d.quizMode !== 'cue') return { ...d, cues: [], quiz: fresh };
          const placed = placeQuestions(
            [],
            fresh,
            d.script?.lines ?? [],
            () => newId('c'),
            d.script?.words,
          );
          return { ...d, cues: placed.cues, quiz: placed.questions };
        });
        toast('Đã tạo câu hỏi. Xem lại trước khi thoát.');
      },
    );
  };

  /** Một câu trong thẻ mốc hoặc trong danh sách. */
  const card = (q: VideoQuestion, no: number, loose?: boolean) => (
    <li
      key={q.id}
      data-testid="video-question"
      data-loose={loose ? '1' : undefined}
      ref={(el) => {
        if (el && added.current === q.id) {
          added.current = null;
          el.scrollIntoView({ block: 'nearest' });
        }
      }}
    >
      {loose && <p className="vid-loose__note">Không hiện khi dạy: chọn mốc cho câu này.</p>}
      <QuestionFields
        tid="video"
        q={q}
        no={no}
        type={qtype}
        lines={lines}
        error={audioQuestionError(q)}
        clearable
        minOptions={AUDIO_MIN_OPTIONS}
        onAddOption={() => setDraft((d) => ops.addOption(d, q.id))}
        onDropOption={(k) => void dropOption(q, k)}
        onChange={(p) => change(q.id, p)}
        onDrop={() => void drop(q, no)}
        onRegen={script && ready ? () => void suggest(q) : undefined}
        regenOff={!idle}
        extra={
          quizMode === 'cue' && (
            <select
              className="ui-input aud-qtype"
              aria-label={`Mốc của câu ${no}`}
              value={q.cue ?? ''}
              data-testid="video-q-cue"
              // Đổi mốc thì icon về chỗ mặc định.
              onChange={(e) => {
                change(q.id, { cue: e.target.value || undefined, pos: undefined });
                if (e.target.value) play.setSel(e.target.value);
              }}
            >
              <option value="">Chưa chọn mốc</option>
              {play.groups.map((g) => (
                <option key={g.cue.id} value={g.cue.id}>
                  Mốc {g.no}
                </option>
              ))}
            </select>
          )
        }
      />
    </li>
  );

  return (
    <div className="vid-left">
      <VideoPlayerBox
        videoRef={videoRef}
        videoUrl={videoUrl}
        draft={draft}
        setDraft={setDraft}
        play={play}
        loading={busy === 'file'}
        idle={idle}
        onPick={onPick}
        onRemove={onRemove}
      />
      {videoUrl && (
        <>
          <div className="ui-seg vid-modes" role="radiogroup" aria-label="Kiểu quiz">
            {MODES.map(([k, name, hint]) => (
              <button
                key={k}
                type="button"
                role="radio"
                className="ui-seg__btn"
                title={hint}
                aria-checked={quizMode === k}
                data-testid={`video-mode-${k}`}
                onClick={() => setDraft((d) => ({ ...d, quizMode: k }))}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="vid-panel acc-row aud-suggest vid-gen">
            <QuizSettings
              tid="video"
              typeName="Dạng"
              count={count}
              setCount={setCount}
              level={level}
              setLevel={setLevel}
              type={qtype}
              onType={(t) => void setType(t)}
            />
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              disabled={!idle || !script || !ready}
              title={script ? 'Gợi ý câu hỏi từ Caption' : 'Cần có Caption'}
              data-testid="video-suggest"
              onClick={() => void suggest()}
            >
              Gen Quiz
            </button>
            {busy === 'quiz' && <Running tid="video" text="Đang tạo câu hỏi…" onCancel={cancel} />}
          </div>

          {quizMode === 'cue' ? (
            <VideoCueCards draft={draft} play={play} question={card} onAdd={add} />
          ) : (
            <div className="vid-panel">
              <ol className="aud-quiz">{quiz.map((q, i) => card(q, i + 1))}</ol>
              <p className="acc-row">
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  disabled={quiz.length >= MAX_QUESTIONS}
                  data-testid="video-add-question"
                  onClick={() => add()}
                >
                  + Thêm câu
                </button>
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
