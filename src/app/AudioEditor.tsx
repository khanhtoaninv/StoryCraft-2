// Tạo / sửa phần tương tác của mục Audio ở trang Chi tiết (SPEC §11.7): Ảnh, Script, Quiz đều tùy chọn và chỉ
// tải / tạo khi người dùng bấm. Script và quiz sửa xong bấm Lưu mới dùng khi dạy; ảnh lưu ngay khi chọn / gỡ.
// Mọi thao tác xóa đều hỏi (SPEC §8.8).
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LEVEL_NAME,
  MAX_QUESTIONS,
  OPTION_COUNT,
  PROVIDER_NAME,
  questionError,
  SUGGEST_COUNTS,
  type AudioInteractive,
  type AudioQuestion,
  type QuizProvider,
  type SuggestLevel,
} from '../core/audioKit';
import { newId } from '../core/ids';
import type { AudioView, LibApi } from '../core/serverLib';
import type { AudioScript } from '../core/types';
import { plainText } from '../lecture/rich';
import { confirmDialog, toast } from '../ui/overlay';
import { IconButton } from '../ui/IconButton';
import { useAccount } from './accountState';
import { ACCEPT, kindOfFile, uploadBlob } from './libUpload';
import { Badge, Card } from './OpsKit';
import { guard } from './resourceActions';

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** Câu đang soạn: `draft` = câu AI gợi ý chưa lưu. */
type Draft = AudioQuestion & { draft?: boolean };

const blank = (): Draft => ({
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
    body: 'Tệp âm hoặc script của bài được gửi tới dịch vụ trí tuệ nhân tạo bên ngoài (OpenAI, Claude) để tạo script, gợi ý câu hỏi. Không gửi nội dung có thông tin riêng của học sinh.',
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

const ask = async (title: string, body: string, confirmLabel = 'Xóa') =>
  (await confirmDialog({ title, body, confirmLabel, danger: true })).ok;

export function AudioEditor({
  lib,
  id,
  rev,
  onChanged,
}: {
  lib: LibApi;
  id: string;
  /** Đổi khi mục đổi (khóa / mở, tên…): đọc lại quyền sửa. */
  rev: string;
  onChanged: () => void;
}) {
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const [view, setView] = useState<AudioView | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** `undefined` = chưa đổi so với bản đã lưu; `null` (script) = đã bỏ. */
  const [script, setScript] = useState<AudioScript | undefined>(undefined);
  const [quiz, setQuiz] = useState<Draft[] | undefined>(undefined);
  const [paste, setPaste] = useState<string | null>(null);
  const [busy, setBusy] = useState<'image' | 'script' | 'quiz' | 'file' | 'save' | null>(null);
  const [count, setCount] = useState<number>(5);
  const [level, setLevel] = useState<SuggestLevel>('medium');
  const [provider, setProvider] = useState<QuizProvider>('openai');
  /** Lệnh gọi dịch vụ đang chạy; "Hủy" làm kết quả về sau bị bỏ. */
  const running = useRef<AbortController | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);

  const load = useCallback(
    () =>
      lib.audio(id).then(
        (v) => {
          setView(v);
          setError(null);
        },
        (e: Error) => setError(e.message),
      ),
    [lib, id],
  );
  useEffect(() => {
    void load();
  }, [load, rev]);
  useEffect(() => () => running.current?.abort(), []);

  if (error)
    return (
      <Card title="Ảnh, script, quiz" testId="audio-editor">
        <p className="acc-warn" role="alert">
          {error}
        </p>
      </Card>
    );
  if (!view) return null;
  // Người không quản mục thì không thấy phần soạn.
  if (!view.canEdit && !view.editReason) return null;
  if (!view.canEdit)
    return (
      <Card title="Ảnh, script, quiz" testId="audio-editor">
        <p className="acc-muted" data-testid="audio-locked">
          {view.editReason}
        </p>
      </Card>
    );

  const data = view.data;
  const services = view.services;
  const shownScript = script ?? data.script ?? null;
  const shownQuiz: Draft[] = quiz ?? data.quiz ?? [];
  const providers = (['openai', 'claude'] as const).filter((p) => services?.[p]);
  const chosen: QuizProvider = providers.includes(provider) ? provider : (providers[0] ?? provider);

  const save = async (next: AudioInteractive, msg: string) => {
    await lib.saveAudio(id, next);
    await load();
    onChanged();
    toast(msg);
  };
  const saving = (fn: () => Promise<void>) =>
    void guard(async () => {
      setBusy('save');
      try {
        await fn();
      } finally {
        setBusy(null);
      }
    });

  // ----- Tệp âm, ảnh -----
  const replaceAudio = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'audio') throw new Error('Chọn tệp âm thanh (MP3, M4A, WAV, OGG).');
      const has = !!(data.image || data.script || data.quiz?.length || script || quiz?.length);
      if (
        has &&
        !(await ask(
          'Đổi tệp âm?',
          'Ảnh, script và quiz đi theo tệp cũ sẽ bị xóa hết. Không hoàn tác được.',
          'Đổi tệp và xóa',
        ))
      )
        return;
      setBusy('file');
      try {
        await lib.patchItem(id, { file: await uploadBlob(lib, f) });
        setScript(undefined);
        setQuiz(undefined);
        setPaste(null);
        await load();
        onChanged();
        toast('Đã đổi tệp âm.');
      } finally {
        setBusy(null);
      }
    });
  const pickImage = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'image') throw new Error('Chỉ nhận ảnh PNG, JPG, GIF, WebP.');
      setBusy('image');
      try {
        await save({ ...data, image: await uploadBlob(lib, f) }, 'Đã đặt ảnh.');
      } finally {
        setBusy(null);
      }
    });
  const removeImage = () =>
    saving(async () => {
      if (!(await ask('Gỡ ảnh?', 'Bài nghe không còn ảnh đại diện.', 'Gỡ ảnh'))) return;
      await save({ ...data, image: null }, 'Đã gỡ ảnh.');
    });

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
      shownScript &&
      !(await ask(
        'Tạo lại script?',
        'Script đang có được thay bằng bản mới (bản đã lưu chỉ đổi khi bấm "Lưu script").',
        'Tạo lại',
      ))
    )
      return;
    call(
      'script',
      (signal) => lib.audioScript(id, { mode, text: paste ?? undefined }, signal),
      (r) => {
        setScript(r.script);
        setPaste(null);
        toast('Đã tạo script. Xem lại rồi bấm "Lưu script".');
      },
    );
  };
  const setLine = (i: number, html: string) =>
    shownScript &&
    setScript({
      ...shownScript,
      lines: shownScript.lines.map((l, k) => (k === i ? { ...l, html } : l)),
    });
  const dropLine = async (i: number) => {
    if (!shownScript || !(await ask('Xóa dòng script?', plainText(shownScript.lines[i].html))))
      return;
    setScript({ ...shownScript, lines: shownScript.lines.filter((_, k) => k !== i) });
  };
  const saveScript = () =>
    saving(async () => {
      await save({ ...data, script: shownScript }, 'Đã lưu script.');
      setScript(undefined);
    });
  const removeScript = () =>
    saving(async () => {
      if (!(await ask('Xóa script?', 'Toàn bộ script của bài nghe bị xóa. Không hoàn tác được.')))
        return;
      if (data.script) await save({ ...data, script: null }, 'Đã xóa script.');
      setScript(undefined);
    });

  // ----- Quiz -----
  const change = (qid: string, patch: Partial<Draft>) =>
    setQuiz(shownQuiz.map((q) => (q.id === qid ? { ...q, ...patch } : q)));
  const dropQuestion = async (q: Draft, i: number) => {
    if (!(await ask(`Xóa câu ${i + 1}?`, q.q || 'Câu chưa có nội dung.'))) return;
    setQuiz(shownQuiz.filter((x) => x.id !== q.id));
  };
  const suggest = (replace?: Draft) => {
    if (!shownScript) return;
    call(
      'quiz',
      (signal) =>
        lib.audioSuggest(
          id,
          {
            script: shownScript,
            count: replace ? 1 : count,
            level,
            provider: chosen,
            avoid: shownQuiz.map((q) => q.q).filter(Boolean),
          },
          signal,
        ),
      (r) => {
        const made: Draft[] = r.questions.map((q) => ({ ...q, draft: true }));
        // Đọc danh sách mới nhất: người dùng có thể đã sửa trong lúc chờ.
        setQuiz((cur) => {
          const list: Draft[] = cur ?? data.quiz ?? [];
          if (replace)
            return list.map((x) => (x.id === replace.id ? { ...made[0], id: replace.id } : x));
          return [...list, ...made].slice(0, MAX_QUESTIONS);
        });
        toast('Câu gợi ý là bản nháp: xem lại rồi bấm "Lưu quiz".');
      },
    );
  };
  const errors = shownQuiz.map((q) => questionError(q));
  const saveQuiz = () =>
    saving(async () => {
      const list = shownQuiz.map((q) => {
        const out: Draft = { ...q };
        delete out.draft;
        return out;
      });
      await save({ ...data, quiz: list }, 'Đã lưu quiz.');
      setQuiz(undefined);
    });

  const lines = shownScript?.lines ?? [];
  const idle = busy === null;

  return (
    <Card title="Ảnh, script, quiz" testId="audio-editor">
      <p className="acc-muted">
        Đều tùy chọn. Bấm "Dạy" để xem khung nghe; giáo viên bật script, quiz ở menu góc phải trên.
      </p>
      <p className="acc-row">
        <span>
          Tệp âm: <b data-testid="audio-file-name">{view.audio.name}</b>
        </span>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle}
          data-testid="audio-replace"
          onClick={() => audioInput.current?.click()}
        >
          {busy === 'file' ? 'Đang tải…' : 'Đổi tệp âm…'}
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
      {view.imageUrl && (
        <img
          className="aud-image"
          src={view.imageUrl}
          alt="Ảnh của bài nghe"
          data-testid="audio-image"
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
          {busy === 'image' ? 'Đang tải…' : view.imageUrl ? 'Đổi ảnh…' : 'Chọn ảnh…'}
        </button>
        {view.imageUrl && (
          <button
            type="button"
            className="ui-btn ui-btn--danger-line"
            disabled={!idle}
            data-testid="audio-image-remove"
            onClick={removeImage}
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
      {services && !services.stt && (
        <p className="acc-muted" data-testid="audio-no-stt">
          Máy chủ chưa cài khóa dịch vụ nên chưa tạo script được. Báo người quản trị.
        </p>
      )}
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle || !services?.stt}
          data-testid="audio-script-auto"
          onClick={() => void makeScript('auto')}
        >
          Tạo script tự động
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle || !services?.stt}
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
      {shownScript && (
        <>
          <ol className="aud-lines" data-testid="audio-lines">
            {lines.map((l, i) => (
              <li key={i}>
                <span className="aud-time">{clock(l.t0)}</span>
                <input
                  className="ui-input"
                  aria-label={`Dòng ${i + 1}`}
                  value={l.html}
                  data-testid="audio-line"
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
              className="ui-btn ui-btn--primary"
              disabled={!idle || script === undefined}
              data-testid="audio-script-save"
              onClick={saveScript}
            >
              Lưu script
            </button>
            {script !== undefined && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!idle}
                onClick={async () => {
                  if (await ask('Bỏ thay đổi của script?', 'Về bản đã lưu.', 'Bỏ thay đổi'))
                    setScript(undefined);
                }}
              >
                Bỏ thay đổi
              </button>
            )}
            <button
              type="button"
              className="ui-btn ui-btn--danger-line"
              disabled={!idle}
              data-testid="audio-script-delete"
              onClick={removeScript}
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
          Dịch vụ{' '}
          <select
            className="ui-input"
            value={chosen}
            data-testid="audio-provider"
            onChange={(e) => setProvider(e.target.value as QuizProvider)}
          >
            {(Object.keys(PROVIDER_NAME) as QuizProvider[]).map((k) => (
              <option key={k} value={k} disabled={!services?.[k]}>
                {PROVIDER_NAME[k]}
                {services?.[k] ? '' : ' (chưa cài khóa)'}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle || !shownScript || !providers.length}
          title={shownScript ? undefined : 'Cần có script'}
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
        {shownQuiz.map((q, i) => (
          <li key={q.id} data-testid="audio-question">
            <p className="acc-row">
              <b>Câu {i + 1}</b>
              {q.draft && <Badge tone="info">Nháp</Badge>}
              <span className="aud-grow" />
              {shownScript && providers.length > 0 && q.draft && (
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
                  type="radio"
                  name={`answer-${q.id}`}
                  aria-label={`Đáp án đúng của câu ${i + 1} là ${'ABCD'[k]}`}
                  checked={q.answer === k}
                  onChange={() => change(q.id, { answer: k })}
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
            {errors[i] && <p className="aud-error">{errors[i]}</p>}
          </li>
        ))}
      </ol>
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={shownQuiz.length >= MAX_QUESTIONS}
          data-testid="audio-add-question"
          onClick={() => setQuiz([...shownQuiz, blank()])}
        >
          + Thêm câu
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          disabled={!idle || quiz === undefined || errors.some(Boolean)}
          data-testid="audio-quiz-save"
          onClick={saveQuiz}
        >
          Lưu quiz
        </button>
        {quiz !== undefined && (
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!idle}
            onClick={async () => {
              if (await ask('Bỏ thay đổi của quiz?', 'Về bản đã lưu.', 'Bỏ thay đổi'))
                setQuiz(undefined);
            }}
          >
            Bỏ thay đổi
          </button>
        )}
      </p>
    </Card>
  );
}
