// Phần Quiz của màn sửa Video (SPEC §11.7): kiểu quiz, dạng câu chung, "Gen Quiz"; ở Quiz trên video có Set Cue,
// thẻ mốc, liên kết hai chiều giữa mốc trên thanh thời gian và thẻ, kéo icon số trên video.
import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { asType, MAX_QUESTIONS, type QuestionType, type SuggestLevel } from '../core/audioKit';
import { newId } from '../core/ids';
import type { LibApi } from '../core/serverLib';
import { cueGroups, MAX_CUES, placeQuestions, type QuizMode } from '../core/videoKit';
import { toast } from '../ui/overlay';
import {
  ask,
  blankQuestion,
  confirmType,
  QuestionFields,
  QuizSettings,
  Running,
} from './partsEdit';
import { VideoCueBoard } from './VideoCueBoard';
import type { DraftVideoQuestion, VideoDraft } from './VideoEditor';

const MODES: [QuizMode, string, string][] = [
  ['cue', 'Quiz trên video', 'Video tự dừng ở mốc, câu hỏi hiện ngay trên video.'],
  ['separate', 'Quiz riêng', 'Xem video rồi làm quiz ở trang riêng hoặc chung màn.'],
];

export function VideoQuizEditor({
  lib,
  id,
  videoUrl,
  draft,
  setDraft,
  ready,
  busy,
  call,
  cancel,
}: {
  lib: LibApi;
  id: string;
  videoUrl: string | null;
  draft: VideoDraft;
  setDraft: Dispatch<SetStateAction<VideoDraft>>;
  /** Dịch vụ đã cài khóa. */
  ready: boolean;
  busy: string | null;
  call: <T>(kind: 'quiz', run: (signal: AbortSignal) => Promise<T>, done: (v: T) => void) => void;
  cancel: () => void;
}) {
  const [count, setCount] = useState<number>(5);
  const [level, setLevel] = useState<SuggestLevel>('medium');
  const { script, quiz, quizMode, qtype } = draft;
  const lines = script?.lines ?? [];
  const idle = busy === null;
  /** Câu vừa thêm tay: cuộn tới. */
  const added = useRef<string | null>(null);

  const change = (qid: string, p: Partial<DraftVideoQuestion>) =>
    setDraft((d) => ({ ...d, quiz: d.quiz.map((q) => (q.id === qid ? { ...q, ...p } : q)) }));
  const drop = async (q: DraftVideoQuestion, no: number) => {
    if (!(await ask(`Xóa câu ${no}?`, q.q || 'Câu chưa có nội dung.'))) return;
    setDraft((d) => ({ ...d, quiz: d.quiz.filter((x) => x.id !== q.id) }));
  };
  const add = (cue?: string) => {
    const q: DraftVideoQuestion = { ...blankQuestion(qtype), ...(cue ? { cue } : {}) };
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

  const suggest = (replace?: DraftVideoQuestion) => {
    if (!script) return;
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
        const made: DraftVideoQuestion[] = r.questions.map((q) => ({ ...q, draft: true }));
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
          const room = made.slice(0, MAX_QUESTIONS - d.quiz.length);
          if (d.quizMode !== 'cue') return { ...d, quiz: [...d.quiz, ...room] };
          const placed = placeQuestions(d.cues, room, d.script?.lines ?? [], () => newId('c'));
          return { ...d, cues: placed.cues, quiz: [...d.quiz, ...placed.questions] };
        });
        toast('Câu gợi ý là bản nháp: xem lại rồi bấm "Lưu".');
      },
    );
  };

  const groups = cueGroups(draft);
  /** Một câu trong thẻ mốc hoặc trong danh sách. */
  const card = (q: DraftVideoQuestion, no: number) => (
    <li
      key={q.id}
      data-testid="video-question"
      ref={(el) => {
        if (el && added.current === q.id) {
          added.current = null;
          el.scrollIntoView({ block: 'nearest' });
        }
      }}
    >
      <QuestionFields
        tid="video"
        q={q}
        no={no}
        type={qtype}
        draft={q.draft}
        lines={lines}
        onChange={(p) => change(q.id, p)}
        onDrop={() => void drop(q, no)}
        onRegen={script && ready && q.draft ? () => suggest(q) : undefined}
        regenOff={!idle}
        extra={
          quizMode === 'cue' && (
            <select
              className="ui-input aud-qtype"
              aria-label={`Mốc của câu ${no}`}
              value={q.cue ?? ''}
              data-testid="video-q-cue"
              // Đổi mốc thì icon về chỗ mặc định.
              onChange={(e) => change(q.id, { cue: e.target.value || undefined, pos: undefined })}
            >
              <option value="">Chưa chọn mốc</option>
              {groups.map((g) => (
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
    <>
      <h3 className="acc-h3">Quiz</h3>
      <div className="acc-row" role="radiogroup" aria-label="Kiểu quiz">
        {MODES.map(([k, name, hint]) => (
          <label key={k} title={hint}>
            <input
              type="radio"
              name="video-quiz-mode"
              checked={quizMode === k}
              data-testid={`video-mode-${k}`}
              onChange={() => setDraft((d) => ({ ...d, quizMode: k }))}
            />{' '}
            {name}
          </label>
        ))}
      </div>
      <p className="acc-muted">{MODES.find((m) => m[0] === quizMode)![2]}</p>
      <div className="acc-row aud-suggest">
        <QuizSettings
          tid="video"
          count={count}
          setCount={setCount}
          level={level}
          setLevel={setLevel}
          type={qtype}
          onType={(t) => void setType(t)}
        />
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle || !script || !ready || quiz.length >= MAX_QUESTIONS}
          title={script ? 'Gợi ý câu hỏi từ script' : 'Cần có script'}
          data-testid="video-suggest"
          onClick={() => suggest()}
        >
          Gen Quiz
        </button>
        {busy === 'quiz' && <Running tid="video" text="Đang tạo câu hỏi…" onCancel={cancel} />}
      </div>

      {quizMode === 'cue' ? (
        <VideoCueBoard
          videoUrl={videoUrl}
          draft={draft}
          setDraft={setDraft}
          full={draft.cues.length >= MAX_CUES}
          question={card}
          onAdd={add}
        />
      ) : (
        <>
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
        </>
      )}
    </>
  );
}
