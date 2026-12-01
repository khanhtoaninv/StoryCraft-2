// Phần soạn của mục Audio ở màn sửa (SPEC §11.7, §11.8): tệp âm, ảnh, script, quiz; đều tùy chọn và chỉ tải / tạo
// khi người dùng bấm. Mọi thay đổi nằm trong bản đang sửa (tự lưu). Dòng script: Enter ngắt, Backspace ở đầu dòng
// gộp (§12.4). Mọi thao tác xóa đều hỏi (§8.8).
import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  AUDIO_MIN_OPTIONS,
  audioQuestionError,
  MAX_QUESTIONS,
  type QuestionType,
  type SuggestLevel,
} from '../core/audioKit';
import type { AudioView, LibApi } from '../core/serverLib';
import { toast } from '../ui/overlay';
import { useAccount } from './accountState';
import type { AudioDraft, DraftQuestion } from './audioDraft';
import {
  addOption,
  addQuestion,
  dropOption,
  dropQuestion as removeQuestion,
  mergeLine,
  putQuestions,
  setType as typed,
  splitAt,
} from './audioOps';
import { AudioPicture } from './AudioPicture';
import { ACCEPT, kindOfFile, uploadBlob } from './libUpload';
import { Card } from './OpsKit';
import {
  ask,
  blankQuestion,
  confirmType,
  QuestionFields,
  QuizSettings,
  Running,
  ScriptLinesEdit,
  ScriptMaker,
  useService,
} from './partsEdit';
import { guard } from './resourceActions';

export function AudioEditor({
  lib,
  id,
  view,
  draft,
  setDraft,
}: {
  lib: LibApi;
  id: string;
  /** Bản đã lưu. */
  view: AudioView;
  draft: AudioDraft;
  setDraft: Dispatch<SetStateAction<AudioDraft>>;
}) {
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const [paste, setPaste] = useState<string | null>(null);
  const { busy, setBusy, call, cancel } = useService<'image' | 'script' | 'quiz' | 'file'>(user);
  const [count, setCount] = useState<number>(5);
  const [level, setLevel] = useState<SuggestLevel>('medium');
  const imageInput = useRef<HTMLInputElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);

  const services = view.services;
  const script = draft.script;
  const quiz = draft.quiz;
  const ready = !!services?.ready;
  const patch = (p: Partial<AudioDraft>) => setDraft((d) => ({ ...d, ...p }));

  // ----- Tệp âm, ảnh -----
  const replaceAudio = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'audio') throw new Error('Chọn tệp âm thanh (MP3, M4A, WAV, OGG).');
      if (
        (draft.image || draft.script || draft.quiz.length) &&
        !(await ask(
          'Đổi tệp âm?',
          'Ảnh, script và quiz đi theo tệp cũ bị bỏ khỏi bản đang sửa. Có thể hoàn tác.',
          'Đổi tệp',
        ))
      )
        return;
      setBusy('file');
      try {
        const file = await uploadBlob(lib, f);
        setDraft({ file, image: null, imageUrl: null, script: null, qtype: 'one', quiz: [] });
        setPaste(null);
      } finally {
        setBusy(null);
      }
    });
  const pickImage = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'image') throw new Error('Chỉ nhận ảnh PNG, JPG, GIF, WebP.');
      setBusy('image');
      try {
        const image = await uploadBlob(lib, f);
        const imageUrl = URL.createObjectURL(f);
        // Đổi ảnh: giữ kiểu khung đang chọn, tâm và độ phóng về mặc định.
        setDraft((d) => ({ ...d, image: { ...image, fit: d.image?.fit }, imageUrl }));
      } finally {
        setBusy(null);
      }
    });
  const removeImage = async () => {
    if (await ask('Gỡ ảnh?', 'Bài nghe không còn ảnh đại diện.', 'Gỡ ảnh'))
      patch({ image: null, imageUrl: null });
  };

  // ----- Script -----
  const makeScript = async (mode: 'auto' | 'paste') => {
    if (
      script &&
      !(await ask('Tạo lại script?', 'Script đang soạn được thay bằng bản mới.', 'Tạo lại'))
    )
      return;
    call(
      'script',
      (signal) =>
        lib.audioScript(
          id,
          { mode, text: paste ?? undefined, file: draft.file ?? undefined },
          signal,
        ),
      (r) => {
        patch({ script: r.script });
        setPaste(null);
        toast('Đã tạo script. Xem lại các dòng.');
      },
    );
  };
  const lines = script?.lines ?? [];

  // ----- Quiz -----
  const change = (qid: string, p: Partial<DraftQuestion>) =>
    patch({ quiz: quiz.map((q) => (q.id === qid ? { ...q, ...p } : q)) });
  const dropQuestion = async (q: DraftQuestion, i: number) => {
    if (!(await ask(`Xóa câu ${i + 1}?`, q.q || 'Câu chưa có nội dung.'))) return;
    setDraft((d) => removeQuestion(d, q.id));
  };
  const removeOption = async (q: DraftQuestion, k: number) => {
    const letter = 'ABCD'[k];
    if (!(await ask(`Xóa đáp án ${letter}?`, 'Các đáp án sau dồn lên. Có thể hoàn tác.'))) return;
    setDraft((d) => dropOption(d, q.id, k));
  };
  /** Không có `replace`: tạo lại cả quiz, câu cũ chỉ bị thay khi câu mới đã về. */
  const suggest = async (replace?: DraftQuestion) => {
    if (!script) return;
    if (
      !replace &&
      quiz.length &&
      !(await ask(
        'Tạo lại toàn bộ quiz?',
        `Đang có ${quiz.length} câu hỏi (gồm cả câu soạn tay). Tất cả được thay khi câu mới về.`,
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
            type: draft.qtype,
            avoid: quiz.map((q) => q.q).filter(Boolean),
          },
          signal,
        ),
      (r) => {
        const made: DraftQuestion[] = r.questions.map((q) => ({ ...q, draft: true }));
        // Đọc danh sách mới nhất: người dùng có thể đã sửa trong lúc chờ.
        setDraft((d) => putQuestions(d, made, replace?.id));
        toast('Đã tạo câu hỏi. Xem lại trước khi thoát.');
      },
    );
  };
  const setType = async (type: QuestionType) => {
    if (!(await confirmType(quiz, type))) return;
    setDraft((d) => typed(d, type));
  };
  const idle = busy === null;

  return (
    <Card title="Tệp âm, ảnh, script, quiz" testId="audio-editor" className="aud-editor">
      <p className="acc-muted">
        Ảnh, script, quiz đều tùy chọn. Khi dạy, giáo viên bật script, quiz ở menu của khung.
      </p>
      <p className="acc-row">
        <span>
          Tệp âm: <b data-testid="audio-file-name">{draft.file?.name ?? view.audio.name}</b>
        </span>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle}
          data-testid="audio-replace"
          onClick={() => audioInput.current?.click()}
        >
          {busy === 'file' ? 'Đang tải…' : 'Đổi tệp…'}
        </button>
        <input
          ref={audioInput}
          type="file"
          hidden
          accept={ACCEPT.audio}
          data-testid="audio-replace-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) replaceAudio(f);
          }}
        />
      </p>

      <h3 className="acc-h3">Ảnh</h3>
      {draft.image && draft.imageUrl && (
        <AudioPicture
          image={draft.image}
          url={draft.imageUrl}
          withText={!!draft.script?.lines.length}
          disabled={!idle}
          onChange={(p) => setDraft((d) => (d.image ? { ...d, image: { ...d.image, ...p } } : d))}
        />
      )}
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle}
          data-testid="audio-image-pick"
          onClick={() => imageInput.current?.click()}
        >
          {busy === 'image' ? 'Đang tải…' : draft.image ? 'Đổi ảnh…' : 'Chọn ảnh…'}
        </button>
        {draft.image && (
          <button
            type="button"
            className="ui-btn ui-btn--danger-line"
            disabled={!idle}
            data-testid="audio-image-remove"
            onClick={() => void removeImage()}
          >
            Gỡ ảnh…
          </button>
        )}
        <input
          ref={imageInput}
          type="file"
          hidden
          accept={ACCEPT.image}
          data-testid="audio-image-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) pickImage(f);
          }}
        />
      </p>

      <h3 className="acc-h3">Script</h3>
      {services && !ready && (
        <p className="acc-muted" data-testid="audio-no-stt">
          Admin chưa nhập khóa dịch vụ nên chưa tạo script, gợi ý câu hỏi được.
        </p>
      )}
      <ScriptMaker
        tid="audio"
        disabled={!idle || !ready}
        paste={paste}
        setPaste={setPaste}
        onMake={(mode) => void makeScript(mode)}
        running={
          busy === 'script' && <Running tid="audio" text="Đang tạo script…" onCancel={cancel} />
        }
      />
      {script && (
        <>
          <p className="acc-muted">
            Enter ngắt dòng tại con trỏ, Backspace ở đầu dòng gộp với dòng trên. Chữ trong [ ] được
            che khi dạy.
          </p>
          <ScriptLinesEdit
            tid="audio"
            lines={lines}
            onChange={(next) => patch({ script: { ...script, lines: next } })}
            onSplit={(i, a, b) => setDraft((d) => splitAt(d, i, a, b))}
            onMerge={(i) => setDraft((d) => mergeLine(d, i))}
            edit={(l, html) => ({ ...l, html })}
          />
        </>
      )}

      <h3 className="acc-h3">Quiz</h3>
      <div className="acc-row aud-suggest">
        <QuizSettings
          tid="audio"
          count={count}
          setCount={setCount}
          level={level}
          setLevel={setLevel}
          type={draft.qtype}
          onType={(t) => void setType(t)}
        />
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle || !script || !ready}
          title={script ? undefined : 'Cần có script'}
          data-testid="audio-suggest"
          onClick={() => void suggest()}
        >
          Gợi ý câu hỏi từ script
        </button>
        {busy === 'quiz' && <Running tid="audio" text="Đang tạo câu hỏi…" onCancel={cancel} />}
      </div>
      <ol className="aud-quiz">
        {quiz.map((q, i) => (
          <li key={q.id} data-testid="audio-question">
            <QuestionFields
              tid="audio"
              q={q}
              no={i + 1}
              type={draft.qtype}
              lines={lines}
              onChange={(p) => change(q.id, p)}
              onDrop={() => void dropQuestion(q, i)}
              onRegen={script && ready && q.draft ? () => void suggest(q) : undefined}
              regenOff={!idle}
              error={audioQuestionError(q)}
              minOptions={AUDIO_MIN_OPTIONS}
              onAddOption={() => setDraft((d) => addOption(d, q.id))}
              onDropOption={(k) => void removeOption(q, k)}
            />
          </li>
        ))}
      </ol>
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={quiz.length >= MAX_QUESTIONS}
          data-testid="audio-add-question"
          onClick={() => setDraft((d) => addQuestion(d, blankQuestion(d.qtype)))}
        >
          + Thêm câu
        </button>
      </p>
    </Card>
  );
}
