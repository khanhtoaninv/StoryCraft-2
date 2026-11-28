// Bước 3 của Reading (SPEC §11.7): trình bày bài đọc và Bảng từ mới (ảnh, từ, phiên âm, giải thích, âm). Ảnh, âm,
// nội dung chỉ tạo khi bấm.
import { useRef, useState } from 'react';
import {
  blockText,
  IMAGES_MAX,
  keyOf,
  movePictures,
  sentencesOf,
  syncVocab,
  VOCAB_MAX,
  vocabFilled,
  vocabMarks,
  type Block,
  type FileRef,
  type Vocab,
} from '../core/readingKit';
import { newId } from '../core/ids';
import { IconButton } from '../ui/IconButton';
import { toast } from '../ui/overlay';
import { ACCEPT, kindOfFile } from './libUpload';
import { ask, Running } from './partsEdit';
import { guard } from './resourceActions';
import { ReadingImagePick } from './ReadingImagePick';
import { ReadingImages } from './ReadingImages';
import { ReadingRich } from './ReadingRich';
import type { ReadingStep } from './readingDraft';

type Slot = 'image' | 'wordAudio' | 'explainAudio';

function Btn({
  label,
  run,
  off,
  tid,
}: {
  label: string;
  run: () => void;
  off: boolean;
  tid: string;
}) {
  return (
    <button
      type="button"
      className="ui-btn ui-btn--line"
      disabled={off}
      data-testid={tid}
      onClick={run}
    >
      {label}
    </button>
  );
}

export function ReadingTextStep(p: ReadingStep) {
  const { lib, id, draft, setDraft, service, ready, locked, fileUrl, put, voice } = p;
  const { busy, setBusy, call, cancel } = service;
  const idle = busy === null;
  /** Dòng đang tạo (để hiện tiến trình ở đúng chỗ). */
  const [working, setWorking] = useState('');
  const [picking, setPicking] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const target = useRef<{ row: string; slot: Slot } | null>(null);
  const [accept, setAccept] = useState('');
  /** Đang chèn ảnh minh họa sau bao nhiêu đoạn. */
  const [inserting, setInserting] = useState<number | null>(null);

  const marks = vocabMarks(draft.blocks);
  const surface = new Map(marks.map((m) => [m.mark, m.surface]));
  const patch = (row: string, v: Partial<Vocab>) =>
    setDraft((d) => ({
      ...d,
      vocab: d.vocab.map((x) => (x.id === row ? { ...x, ...v } : x)),
    }));
  /** `drop`: dòng từ mới người dùng vừa đồng ý xóa cùng lần bỏ dấu (một bước Hoàn tác). */
  const setBlocks = (blocks: Block[], drop: string[] = []) =>
    setDraft((d) => ({
      ...d,
      blocks,
      images: movePictures(d.blocks, blocks, d.images),
      vocab: syncVocab(
        blocks,
        d.vocab.filter((v) => !drop.includes(v.id)),
        () => newId('v'),
      ),
    }));

  /** Đánh / bỏ dấu: chặn quá 50 từ; bỏ dấu cuối của từ đã có nội dung thì hỏi rồi xóa dòng. */
  const allow = async (next: Block[]) => {
    const after = new Set(vocabMarks(next).map((m) => m.mark));
    const gone = draft.vocab.filter((v) => surface.has(v.mark) && !after.has(v.mark));
    if (after.size > marks.length && after.size > VOCAB_MAX) {
      toast(`Bảng từ mới tối đa ${VOCAB_MAX} từ.`, 'warn');
      return null;
    }
    const filled = gone.filter(vocabFilled);
    if (!filled.length) return [];
    const ok = await ask(
      `Xóa từ "${filled[0].word}" khỏi bảng từ mới?`,
      'Phiên âm, giải thích, ảnh và âm của từ này bị xóa.',
    );
    return ok ? filled.map((v) => v.id) : null;
  };

  const sentences = sentencesOf(draft.blocks);
  const sentenceOf = (v: Vocab) =>
    sentences.find((s) => ` ${s.key} `.includes(` ${v.mark || keyOf(v.word)} `))?.text ?? '';

  /** `rows`: các từ cần tạo; `over`: ghi đè ô đã có (tạo lại một từ), không thì chỉ điền ô trống. */
  const content = (rows: Vocab[], over: boolean) => {
    setWorking(rows.length === 1 ? rows[0].id : '');
    call(
      'vocab',
      (signal) =>
        lib.readingVocab(
          id,
          rows.map((v) => ({ word: v.word, sentence: sentenceOf(v) })),
          draft.bodyLevel ?? draft.materials.find((m) => m.level)?.level ?? '',
          signal,
        ),
      (r) =>
        setDraft((d) => ({
          ...d,
          vocab: d.vocab.map((v) => {
            const i = rows.findIndex((x) => x.id === v.id);
            const got = r.items[i];
            if (!got) return v;
            return {
              ...v,
              ipa: (over || !v.ipa ? got.ipa : v.ipa) || v.ipa,
              explain: (over || !v.explain ? got.explain : v.explain) || v.explain,
            };
          }),
        })),
    );
  };
  const one = async (v: Vocab) => {
    if (
      (v.ipa || v.explain) &&
      !(await ask('Tạo lại nội dung?', 'Phiên âm và giải thích đang có được thay.', 'Tạo lại'))
    )
      return;
    content([v], true);
  };
  const missing = draft.vocab.filter((v) => v.word && (!v.ipa || !v.explain));

  const replaceOk = async (v: Vocab, slot: Slot) =>
    !v[slot] ||
    (await ask(
      slot === 'image' ? 'Thay ảnh đang có?' : 'Thay âm đang có?',
      `Từ "${v.word}".`,
      'Thay',
    ));
  const attach = (row: string, slot: Slot, file: FileRef) => patch(row, { [slot]: file });

  const drawing = async (v: Vocab) => {
    if (!(await replaceOk(v, 'image'))) return;
    setWorking(v.id);
    call(
      'vocab',
      async (signal) => {
        const blob = await lib.readingImage(id, v.word, v.explain, signal);
        return put(new File([blob], `${v.word}.webp`, { type: 'image/webp' }));
      },
      (f) => attach(v.id, 'image', f),
    );
  };
  const speaking = async (v: Vocab, slot: 'wordAudio' | 'explainAudio') => {
    const text = slot === 'wordAudio' ? v.word : v.explain;
    if (!text.trim() || !(await replaceOk(v, slot))) return;
    setWorking(v.id);
    call(
      'vocab',
      async (signal) => {
        const blob = await lib.readingSpeech(id, text, voice, signal);
        return put(new File([blob], `${v.word}.mp3`, { type: 'audio/mpeg' }));
      },
      (f) => attach(v.id, slot, f),
    );
  };
  const choose = async (v: Vocab, slot: Slot) => {
    if (!(await replaceOk(v, slot))) return;
    target.current = { row: v.id, slot };
    const types = slot === 'image' ? ACCEPT.image! : ACCEPT.audio!;
    setAccept(types);
    if (picker.current) picker.current.accept = types;
    picker.current?.click();
  };
  const upload = (f: File) =>
    void guard(async () => {
      const at = target.current;
      if (!at) return;
      const want = at.slot === 'image' ? 'image' : 'audio';
      if (kindOfFile(f) !== want)
        throw new Error(want === 'image' ? 'Chỉ nhận ảnh PNG, JPG, GIF, WebP.' : 'Chọn tệp âm.');
      setBusy('file');
      try {
        attach(at.row, at.slot, await put(f));
      } finally {
        setBusy(null);
      }
    });
  const detach = async (v: Vocab, slot: Slot, what: string) => {
    if (await ask(`Gỡ ${what}?`, `Từ "${v.word}".`, 'Gỡ')) patch(v.id, { [slot]: null });
  };
  const remove = async (v: Vocab) => {
    if (await ask(`Xóa từ "${v.word}" khỏi bảng?`, 'Nội dung của từ này bị xóa.'))
      setDraft((d) => ({ ...d, vocab: d.vocab.filter((x) => x.id !== v.id) }));
  };

  const sound = (v: Vocab, slot: 'wordAudio' | 'explainAudio', what: string) => {
    const f = v[slot];
    const text = slot === 'wordAudio' ? v.word : v.explain;
    return (
      <p className="acc-row">
        <span className="rd-slot">{what}</span>
        {f && <audio className="rd-clip" controls preload="none" src={fileUrl(f)} />}
        <Btn
          label={'Gen âm'}
          run={() => void speaking(v, slot)}
          off={!idle || !ready || !text}
          tid={`reading-${slot}-gen`}
        />
        <Btn
          label={'Tải lên'}
          run={() => void choose(v, slot)}
          off={!idle}
          tid={`reading-${slot}-upload`}
        />
        {f && (
          <IconButton
            icon="trash"
            label={`Gỡ ${what.toLowerCase()} của "${v.word}"`}
            onClick={() => void detach(v, slot, what.toLowerCase())}
          />
        )}
      </p>
    );
  };

  return (
    <div className="rd-two">
      <section className="rd-pane">
        <ReadingRich
          blocks={draft.blocks}
          disabled={locked}
          onChange={setBlocks}
          allow={allow}
          pictures={draft.images.map((x) => x.after)}
          onPicture={(after) => {
            if (draft.images.length >= IMAGES_MAX)
              return toast(`Tối đa ${IMAGES_MAX} ảnh minh họa.`, 'warn');
            setInserting(after);
          }}
        />
        <p className="acc-muted">
          Bôi chọn chữ rồi bấm nút; bấm lại để bỏ. Đã đánh {marks.length} từ mới.{' '}
          {draft.blocks.reduce((n, b) => n + blockText(b).length, 0)} ký tự.
        </p>
        <ReadingImages {...p} at={inserting} onDone={() => setInserting(null)} />
      </section>
      <section className="rd-pane" aria-label="Bảng từ mới">
        <p className="acc-row">
          <b>Bảng từ mới</b>
          <span className="acc-muted">{draft.vocab.length} từ · theo thứ tự trong bài</span>
          <span className="aud-grow" />
          <Btn
            label={'Gen nội dung cả bảng'}
            run={() => {
              if (!missing.length) return toast('Mọi ô phiên âm, giải thích đã có nội dung.');
              content(missing, false);
            }}
            off={!idle || !ready || !draft.vocab.length}
            tid="reading-vocab-all"
          />
          {busy === 'vocab' && <Running tid="reading" text="Đang tạo…" onCancel={cancel} />}
        </p>
        <input
          ref={picker}
          type="file"
          hidden
          accept={accept}
          data-testid="reading-vocab-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) upload(f);
          }}
        />
        {!draft.vocab.length && (
          <p className="acc-muted">Chưa có từ nào. Bôi chọn từ trong bài rồi bấm "[[x]] Từ mới".</p>
        )}
        <ol className="rd-vocab">
          {draft.vocab.map((v) => (
            <li key={v.id} data-testid="reading-vocab-row" data-busy={working === v.id && !idle}>
              <div className="rd-vocab__pic">
                {v.image ? (
                  <img src={fileUrl(v.image)} alt={`Ảnh của từ ${v.word}`} />
                ) : (
                  <span>Không có ảnh</span>
                )}
                <Btn
                  label={'Gen ảnh'}
                  run={() => void drawing(v)}
                  off={!idle || !ready || !v.word}
                  tid="reading-image-gen"
                />
                <Btn
                  label={'Tải ảnh'}
                  run={() => void choose(v, 'image')}
                  off={!idle}
                  tid="reading-image-upload"
                />
                <Btn
                  label={'Thư viện'}
                  run={() => void replaceOk(v, 'image').then((ok) => ok && setPicking(v.id))}
                  off={!idle}
                  tid="reading-image-library"
                />
                {v.image && (
                  <Btn
                    label="Gỡ ảnh…"
                    run={() => void detach(v, 'image', 'ảnh')}
                    off={!idle}
                    tid="reading-image-remove"
                  />
                )}
              </div>
              <div className="rd-vocab__body">
                <div className="rd-vocab__head">
                  <input
                    className="ui-input"
                    aria-label="Từ"
                    value={v.word}
                    maxLength={200}
                    data-testid="reading-word"
                    onChange={(e) => patch(v.id, { word: e.target.value })}
                  />
                  <input
                    className="ui-input"
                    aria-label={`Phiên âm của ${v.word}`}
                    placeholder="Phiên âm"
                    value={v.ipa}
                    maxLength={200}
                    data-testid="reading-ipa"
                    onChange={(e) => patch(v.id, { ipa: e.target.value })}
                  />
                </div>
                <textarea
                  className="ui-input"
                  rows={2}
                  aria-label={`Giải thích của ${v.word}`}
                  placeholder="Giải thích (tiếng Anh)"
                  value={v.explain}
                  maxLength={1000}
                  data-testid="reading-explain"
                  onChange={(e) => patch(v.id, { explain: e.target.value })}
                />
                <p className="acc-row">
                  {surface.has(v.mark) ? (
                    <span className="acc-muted">Trong bài: {surface.get(v.mark)}</span>
                  ) : (
                    <span className="aud-error">Không còn trong bài</span>
                  )}
                  <span className="aud-grow" />
                  <Btn
                    label={'Gen nội dung'}
                    run={() => void one(v)}
                    off={!idle || !ready || !v.word}
                    tid="reading-vocab-one"
                  />
                  {!surface.has(v.mark) && (
                    <IconButton
                      icon="trash"
                      label={`Xóa từ "${v.word}"`}
                      onClick={() => void remove(v)}
                    />
                  )}
                </p>
                {sound(v, 'wordAudio', 'Âm từ')}
                {sound(v, 'explainAudio', 'Âm giải thích')}
              </div>
            </li>
          ))}
        </ol>
      </section>
      {picking && (
        <ReadingImagePick
          lib={lib}
          onClose={() => setPicking(null)}
          onPick={(f) => {
            const row = picking;
            setPicking(null);
            void guard(async () => {
              setBusy('file');
              try {
                attach(row, 'image', await put(f));
              } finally {
                setBusy(null);
              }
            });
          }}
        />
      )}
    </div>
  );
}
