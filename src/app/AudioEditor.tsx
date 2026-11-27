// Phần soạn của mục Audio ở màn sửa (SPEC §11.7): tệp âm, ảnh, script, quiz; đều tùy chọn và chỉ tải / tạo khi
// người dùng bấm. Mọi thay đổi nằm trong bản nháp của màn sửa, một nút "Lưu" ghi tất cả. Dòng script: Enter ngắt,
// Backspace ở đầu dòng gộp (§12.4). Mọi thao tác xóa đều hỏi (§8.8).
import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type KeyboardEvent,
  type SetStateAction,
} from 'react';
import {
  asType,
  emptyInteractive,
  imageFraming,
  LEVEL_NAME,
  MAX_QUESTIONS,
  OPTION_COUNT,
  questionError,
  SUGGEST_COUNTS,
  TYPE_NAME,
  typeOf,
  type AudioImage,
  type AudioInteractive,
  type AudioQuestion,
  type QuestionType,
  type SuggestLevel,
} from '../core/audioKit';
import { newId } from '../core/ids';
import type { AudioView, LibApi } from '../core/serverLib';
import type { AudioScript } from '../core/types';
import { plainText } from '../lecture/rich';
import { mergeLines, splitLine } from '../lecture/script';
import { confirmDialog, toast } from '../ui/overlay';
import { IconButton } from '../ui/IconButton';
import { useAccount } from './accountState';
import { AudioPicture } from './AudioPicture';
import { ACCEPT, kindOfFile, uploadBlob } from './libUpload';
import { Badge, Card } from './OpsKit';
import { guard } from './resourceActions';

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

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
  quiz: DraftQuestion[];
}

export const audioDraft = (v: AudioView): AudioDraft => ({
  file: null,
  image: v.data.image ?? null,
  imageUrl: v.imageUrl,
  script: v.data.script ?? null,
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
  if (d.quiz.length)
    out.quiz = d.quiz.map((q) => {
      const x: DraftQuestion = { ...q };
      delete x.draft;
      return x;
    });
  return out;
}

const blank = (): DraftQuestion => ({
  id: newId('q'),
  q: '',
  options: Array.from({ length: OPTION_COUNT }, () => ''),
  answer: 0,
});

/** Xác nhận gửi nội dung ra dịch vụ ngoài: hỏi lần đầu của mỗi tài khoản trên máy này. */
async function consent(user: string) {
  const key = `sc.audio.consent.${user}`;
  try {
    if (localStorage.getItem(key)) return true;
  } catch {
    /* không đọc được thì hỏi */
  }
  const r = await confirmDialog({
    title: 'Gửi nội dung ra dịch vụ ngoài?',
    body: 'Tệp âm hoặc script của bài được gửi tới dịch vụ trí tuệ nhân tạo bên ngoài (OpenAI) để tạo script, gợi ý câu hỏi. Không gửi nội dung có thông tin riêng của học sinh.',
    confirmLabel: 'Đồng ý gửi',
  });
  if (!r.ok) return false;
  try {
    localStorage.setItem(key, '1');
  } catch {
    /* lần sau hỏi lại */
  }
  return true;
}

/** Bật / tắt một đáp án đúng của câu "Chọn nhiều". */
const toggle = (marks: number[], k: number) =>
  marks.includes(k) ? marks.filter((a) => a !== k) : [...marks, k].sort((a, b) => a - b);

const typeOptions = (Object.keys(TYPE_NAME) as QuestionType[]).map((k) => (
  <option key={k} value={k}>
    {TYPE_NAME[k]}
  </option>
));

const ask = async (title: string, body: string, confirmLabel = 'Xóa') =>
  (await confirmDialog({ title, body, confirmLabel, danger: true })).ok;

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
  const [busy, setBusy] = useState<'image' | 'script' | 'quiz' | 'file' | null>(null);
  const [count, setCount] = useState<number>(5);
  const [level, setLevel] = useState<SuggestLevel>('medium');
  const [type, setType] = useState<QuestionType>('one');
  /** Lệnh gọi dịch vụ đang chạy; "Hủy" làm kết quả về sau bị bỏ. */
  const running = useRef<AbortController | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLOListElement>(null);
  /** Dòng và vị trí con trỏ cần đặt sau khi ngắt / gộp. */
  const [caret, setCaret] = useState<{ i: number; at: number } | null>(null);
  useEffect(() => () => running.current?.abort(), []);
  useEffect(() => {
    if (!caret) return;
    const el = list.current?.querySelectorAll<HTMLInputElement>('input')[caret.i];
    el?.focus();
    el?.setSelectionRange(caret.at, caret.at);
  }, [caret]);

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
        setDraft({ file, image: null, imageUrl: null, script: null, quiz: [] });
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

  // ----- Gọi dịch vụ (hủy được) -----
  const call = <T,>(
    kind: 'script' | 'quiz',
    run: (signal: AbortSignal) => Promise<T>,
    done: (v: T) => void,
  ) =>
    void guard(async () => {
      if (!(await consent(user))) return;
      const ctl = new AbortController();
      running.current = ctl;
      setBusy(kind);
      try {
        const v = await run(ctl.signal);
        if (!ctl.signal.aborted) done(v);
      } catch (e) {
        if (!ctl.signal.aborted) throw e;
      } finally {
        if (running.current === ctl) {
          running.current = null;
          setBusy(null);
        }
      }
    });
  const cancel = () => {
    running.current?.abort();
    running.current = null;
    setBusy(null);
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
  const setLines = (next: AudioScript['lines']) =>
    script && patch({ script: { ...script, lines: next } });
  const setLine = (i: number, html: string) =>
    setLines(lines.map((l, k) => (k === i ? { ...l, html } : l)));
  const dropLine = async (i: number) => {
    if (!(await ask('Xóa dòng script?', plainText(lines[i].html)))) return;
    setLines(lines.filter((_, k) => k !== i));
  };
  const onLineKey = (e: KeyboardEvent<HTMLInputElement>, i: number) => {
    const el = e.currentTarget;
    const from = el.selectionStart ?? 0;
    const to = el.selectionEnd ?? from;
    if (e.key === 'Enter') {
      e.preventDefault();
      const [a, b] = splitLine(
        lines[i],
        el.value.slice(0, from),
        el.value.slice(to),
        script?.words,
      );
      setLines([...lines.slice(0, i), a, b, ...lines.slice(i + 1)]);
      setCaret({ i: i + 1, at: 0 });
    } else if (e.key === 'Backspace' && i > 0 && from === 0 && to === 0) {
      e.preventDefault();
      setLines([
        ...lines.slice(0, i - 1),
        mergeLines(lines[i - 1], lines[i]),
        ...lines.slice(i + 1),
      ]);
      setCaret({ i: i - 1, at: lines[i - 1].html.length });
    }
  };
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
            // "Tạo lại" giữ dạng của câu đang thay.
            type: replace ? typeOf(replace) : type,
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
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle || !ready}
          data-testid="audio-script-auto"
          onClick={() => void makeScript('auto')}
        >
          Tạo script tự động
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle || !ready}
          aria-expanded={paste !== null}
          data-testid="audio-script-paste"
          onClick={() => setPaste(paste === null ? '' : null)}
        >
          Dán chữ có sẵn
        </button>
        {busy === 'script' && (
          <>
            <span role="status">Đang tạo script…</span>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="audio-cancel"
              onClick={cancel}
            >
              Hủy
            </button>
          </>
        )}
      </p>
      {paste !== null && (
        <div className="aud-paste">
          <label className="acc-field">
            <span>Chữ của bài nghe (mỗi dòng một dòng script)</span>
            <textarea
              className="ui-input"
              rows={6}
              value={paste}
              data-testid="audio-paste-text"
              onChange={(e) => setPaste(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!idle || !paste.trim()}
            data-testid="audio-paste-go"
            onClick={() => void makeScript('paste')}
          >
            Canh thời gian theo âm
          </button>
        </div>
      )}
      {script && (
        <>
          <p className="acc-muted">
            Enter ngắt dòng tại con trỏ, Backspace ở đầu dòng gộp với dòng trên. Chữ trong [ ] được
            che khi dạy.
          </p>
          <ol className="aud-lines" data-testid="audio-lines" ref={list}>
            {lines.map((l, i) => (
              <li key={i}>
                <span className="aud-time">{l.t1 > l.t0 ? clock(l.t0) : '—'}</span>
                <input
                  className="ui-input"
                  aria-label={`Dòng ${i + 1}`}
                  value={l.html}
                  data-testid="audio-line"
                  onKeyDown={(e) => onLineKey(e, i)}
                  onChange={(e) => setLine(i, e.target.value)}
                />
                <IconButton
                  icon="trash"
                  label={`Xóa dòng ${i + 1}`}
                  onClick={() => void dropLine(i)}
                />
              </li>
            ))}
          </ol>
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
        <label>
          Số câu{' '}
          <select
            className="ui-input"
            value={count}
            data-testid="audio-count"
            onChange={(e) => setCount(Number(e.target.value))}
          >
            {SUGGEST_COUNTS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          Độ khó{' '}
          <select
            className="ui-input"
            value={level}
            data-testid="audio-level"
            onChange={(e) => setLevel(e.target.value as SuggestLevel)}
          >
            {(Object.keys(LEVEL_NAME) as SuggestLevel[]).map((k) => (
              <option key={k} value={k}>
                {LEVEL_NAME[k]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Dạng câu{' '}
          <select
            className="ui-input"
            value={type}
            data-testid="audio-type"
            onChange={(e) => setType(e.target.value as QuestionType)}
          >
            {typeOptions}
          </select>
        </label>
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
        {busy === 'quiz' && (
          <>
            <span role="status">Đang tạo câu hỏi…</span>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="audio-cancel"
              onClick={cancel}
            >
              Hủy
            </button>
          </>
        )}
      </div>
      <ol className="aud-quiz">
        {quiz.map((q, i) => {
          const error = questionError(q);
          return (
            <li key={q.id} data-testid="audio-question">
              <p className="acc-row">
                <b>Câu {i + 1}</b>
                {q.draft && <Badge tone="info">Nháp</Badge>}
                <span className="aud-grow" />
                <select
                  className="ui-input aud-qtype"
                  aria-label={`Dạng của câu ${i + 1}`}
                  value={typeOf(q)}
                  data-testid="audio-q-type"
                  onChange={(e) =>
                    change(q.id, { answer: asType(q.answer, e.target.value as QuestionType) })
                  }
                >
                  {typeOptions}
                </select>
                {script && ready && q.draft && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    disabled={!idle}
                    data-testid="audio-regen"
                    onClick={() => suggest(q)}
                  >
                    Tạo lại
                  </button>
                )}
                <IconButton
                  icon="trash"
                  label={`Xóa câu ${i + 1}`}
                  onClick={() => void dropQuestion(q, i)}
                />
              </p>
              <input
                className="ui-input"
                aria-label={`Câu hỏi ${i + 1}`}
                placeholder="Câu hỏi"
                value={q.q}
                data-testid="audio-q"
                onChange={(e) => change(q.id, { q: e.target.value })}
              />
              {q.options.map((o, k) => (
                <label key={k} className="aud-option">
                  <input
                    type={Array.isArray(q.answer) ? 'checkbox' : 'radio'}
                    name={`answer-${q.id}`}
                    aria-label={
                      Array.isArray(q.answer)
                        ? `Câu ${i + 1}: ${'ABCD'[k]} là đáp án đúng`
                        : `Đáp án đúng của câu ${i + 1} là ${'ABCD'[k]}`
                    }
                    checked={[q.answer].flat().includes(k)}
                    onChange={() =>
                      change(q.id, {
                        answer: Array.isArray(q.answer) ? toggle(q.answer, k) : k,
                      })
                    }
                  />
                  <span>{'ABCD'[k]}</span>
                  <input
                    className="ui-input"
                    aria-label={`Câu ${i + 1}, đáp án ${'ABCD'[k]}`}
                    value={o}
                    data-testid="audio-opt"
                    onChange={(e) =>
                      change(q.id, {
                        options: q.options.map((x, j) => (j === k ? e.target.value : x)),
                      })
                    }
                  />
                </label>
              ))}
              {q.line != null && lines[q.line] && (
                <p className="acc-muted" data-testid="audio-source">
                  Căn cứ ({clock(lines[q.line].t0)}): {plainText(lines[q.line].html)}
                </p>
              )}
              {error && <p className="aud-error">{error}</p>}
            </li>
          );
        })}
      </ol>
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={quiz.length >= MAX_QUESTIONS}
          data-testid="audio-add-question"
          onClick={() => patch({ quiz: [...quiz, blank()] })}
        >
          + Thêm câu
        </button>
      </p>
    </Card>
  );
}
