// Phần soạn của mục Audio ở màn sửa (SPEC §11.7): tệp âm, ảnh, script, quiz; đều tùy chọn và chỉ tải / tạo khi
// người dùng bấm. Mọi thay đổi nằm trong bản nháp của màn sửa, một nút "Lưu" ghi tất cả. Dòng script: Enter ngắt,
// Backspace ở đầu dòng gộp (§12.4). Mọi thao tác xóa đều hỏi (§8.8).
import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  asType,
  emptyInteractive,
  imageFraming,
  MAX_QUESTIONS,
  type AudioImage,
  type AudioInteractive,
  type AudioQuestion,
  type QuestionType,
  type SuggestLevel,
} from '../core/audioKit';
import type { AudioView, LibApi } from '../core/serverLib';
import type { AudioScript } from '../core/types';
import { mergeLines, splitLine } from '../lecture/script';
import { toast } from '../ui/overlay';
import { useAccount } from './accountState';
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

/** Câu đang soạn: `draft` = câu AI gợi ý chưa lưu. */
export type DraftQuestion = AudioQuestion & { draft?: boolean };
export type AudioFile = { hash: string; size: number; name: string; mime: string };
/** Bản nháp của màn sửa. `file`: tệp âm mới đã tải lên, chưa gắn vào mục. */
export interface AudioDraft {
  file: AudioFile | null;
  image: AudioImage | null;
  /** Ảnh để xem trước (đường của máy chủ, hoặc ảnh vừa chọn). */
  imageUrl: string | null;
  script: AudioScript | null;
  /** Dạng câu chung của cả quiz. */
  qtype: QuestionType;
  quiz: DraftQuestion[];
}

export const audioDraft = (v: AudioView): AudioDraft => ({
  file: null,
  image: v.data.image ?? null,
  imageUrl: v.imageUrl,
  script: v.data.script ?? null,
  qtype: v.data.qtype ?? 'one',
  quiz: v.data.quiz ?? [],
});

/** Phần tương tác sẽ ghi (bỏ cờ nháp, bỏ phần trống). */
export function draftData(d: AudioDraft): AudioInteractive {
  const out = emptyInteractive();
  if (d.image) {
    const { hash, name, mime, size, fit, crop } = d.image;
    // Chuẩn hóa như máy chủ: đổi qua Fit ngang rồi về Normal không tính là đã sửa.
    out.image = { hash, name, mime, size, ...imageFraming(fit, crop) };
  }
  if (d.script?.lines.some((l) => l.html.trim())) out.script = d.script;
  if (d.quiz.length) {
    out.qtype = d.qtype;
    out.quiz = d.quiz.map((q) => {
      const x: DraftQuestion = { ...q };
      delete x.draft;
      return x;
    });
  }
  return out;
}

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
          'Ảnh, script và quiz đi theo tệp cũ sẽ bị xóa hết khi bấm "Lưu".',
          'Đổi tệp và xóa',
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
        toast('Đã tạo script. Xem lại rồi bấm "Lưu".');
      },
    );
  };
  const lines = script?.lines ?? [];
  const removeScript = async () => {
    if (await ask('Xóa script?', 'Toàn bộ script của bài nghe bị xóa khi bấm "Lưu".'))
      patch({ script: null });
  };

  // ----- Quiz -----
  const change = (qid: string, p: Partial<DraftQuestion>) =>
    patch({ quiz: quiz.map((q) => (q.id === qid ? { ...q, ...p } : q)) });
  const dropQuestion = async (q: DraftQuestion, i: number) => {
    if (!(await ask(`Xóa câu ${i + 1}?`, q.q || 'Câu chưa có nội dung.'))) return;
    setDraft((d) => ({ ...d, quiz: d.quiz.filter((x) => x.id !== q.id) }));
  };
  const suggest = (replace?: DraftQuestion) => {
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
            type: draft.qtype,
            avoid: quiz.map((q) => q.q).filter(Boolean),
          },
          signal,
        ),
      (r) => {
        const made: DraftQuestion[] = r.questions.map((q) => ({ ...q, draft: true }));
        // Đọc danh sách mới nhất: người dùng có thể đã sửa trong lúc chờ.
        setDraft((d) => ({
          ...d,
          quiz: replace
            ? d.quiz.map((x) => (x.id === replace.id ? { ...made[0], id: replace.id } : x))
            : [...d.quiz, ...made].slice(0, MAX_QUESTIONS),
        }));
        toast('Câu gợi ý là bản nháp: xem lại rồi bấm "Lưu".');
      },
    );
  };
  const setType = async (type: QuestionType) => {
    if (!(await confirmType(quiz, type))) return;
    setDraft((d) => ({
      ...d,
      qtype: type,
      quiz: d.quiz.map((q) => ({ ...q, answer: asType(q.answer, type) })),
    }));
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
            split={(l, a, b) => splitLine(l, a, b, script.words)}
            merge={mergeLines}
            edit={(l, html) => ({ ...l, html })}
          />
          <p className="acc-row">
            <button
              type="button"
              className="ui-btn ui-btn--danger-line"
              disabled={!idle}
              data-testid="audio-script-delete"
              onClick={() => void removeScript()}
            >
              Xóa script…
            </button>
          </p>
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
          onClick={() => suggest()}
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
              draft={q.draft}
              lines={lines}
              onChange={(p) => change(q.id, p)}
              onDrop={() => void dropQuestion(q, i)}
              onRegen={script && ready && q.draft ? () => suggest(q) : undefined}
              regenOff={!idle}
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
          onClick={() => patch({ quiz: [...quiz, blankQuestion(draft.qtype)] })}
        >
          + Thêm câu
        </button>
      </p>
    </Card>
  );
}
