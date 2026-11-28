// Bước 3 của Reading (SPEC §11.7): trình bày bài đọc và Bảng từ mới (ảnh, từ, phiên âm, giải thích, âm). Ảnh, âm,
// nội dung chỉ tạo khi bấm.
import { useEffect, useRef, useState, type ClipboardEvent } from 'react';
import {
  blockText,
  IMAGES_MAX,
  keyOf,
  movePictures,
  movePictureTo,
  PICTURE_DEFAULT_WIDTH,
  picturesInOrder,
  sentencesOf,
  shiftPicture,
  syncVocab,
  VOCAB_MAX,
  vocabFilled,
  vocabMarks,
  type Block,
  type FileRef,
  type Picture,
  type Vocab,
} from '../core/readingKit';
import { newId } from '../core/ids';
import { IconButton } from '../ui/IconButton';
import { toast } from '../ui/overlay';
import { ACCEPT, kindOfFile } from './libUpload';
import { ask, Running } from './partsEdit';
import { guard } from './resourceActions';
import { sizeOf } from './readingDom';
import { ReadingImagePick } from './ReadingImagePick';
import { ReadingImages, type NewPicture } from './ReadingImages';
import { ReadingPictureEdit, type PictureActions } from './ReadingPictureEdit';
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
  const { lib, id, draft, setDraft, service, ready, locked, seal, fileUrl, put, voice } = p;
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
  /** Ảnh minh họa đang chọn trong ô soạn. */
  const [selected, setSelected] = useState<string | null>(null);

  // Thả tệp trượt ra ngoài ô soạn không làm trình duyệt mở tệp.
  useEffect(() => {
    const stop = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    addEventListener('dragover', stop);
    addEventListener('drop', stop);
    return () => {
      removeEventListener('dragover', stop);
      removeEventListener('drop', stop);
    };
  }, []);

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

  // ---------- Ảnh minh họa ----------

  const full = () => toast(`Tối đa ${IMAGES_MAX} ảnh minh họa.`, 'warn');
  /** Chèn ảnh (đã tải lên) dưới `after` đoạn; ảnh đầu được chọn sẵn. */
  const insert = (after: number, list: NewPicture[]) => {
    const made = list.map((x) => ({ id: newId('p'), ...x }));
    seal();
    setDraft((d) => ({
      ...d,
      images: picturesInOrder([
        ...d.images,
        ...made.slice(0, Math.max(0, IMAGES_MAX - d.images.length)).map((x) => ({
          ...x,
          width: PICTURE_DEFAULT_WIDTH,
          // Bài có thể ngắn đi trong lúc tải.
          after: Math.min(after, d.blocks.length),
        })),
      ]),
    }));
    setInserting(null);
    setSelected(made[0]?.id ?? null);
  };
  /** Tệp ảnh dán, thả hoặc tải lên: chèn theo thứ tự tới đủ số tối đa. */
  const addFiles = (after: number, files: File[]) => {
    if (locked) return;
    if (!idle) return toast('Đang có việc chạy, chờ xong rồi thêm ảnh.', 'warn');
    const good = files.filter((f) => kindOfFile(f) === 'image');
    if (good.length < files.length) toast('Chỉ nhận ảnh PNG, JPG, GIF, WebP.', 'error');
    if (!good.length) return;
    const room = IMAGES_MAX - draft.images.length;
    if (room <= 0) return full();
    if (good.length > room)
      toast(`Tối đa ${IMAGES_MAX} ảnh minh họa: ${good.length - room} ảnh chưa được chèn.`, 'warn');
    void guard(async () => {
      setBusy('file');
      const made: NewPicture[] = [];
      try {
        for (const f of good.slice(0, room)) {
          const size = await sizeOf(f);
          made.push({ file: await put(f), ...size });
        }
      } finally {
        setBusy(null);
        // Ảnh đã tải xong vẫn được giữ khi ảnh sau bị lỗi.
        if (made.length) insert(after, made);
      }
    });
  };
  const patchPicture = (pid: string, v: Partial<Picture>) =>
    setDraft((d) => ({
      ...d,
      images: d.images.map((x) => {
        if (x.id !== pid) return x;
        const next = { ...x, ...v };
        if (next.ratio === undefined) delete next.ratio;
        if (next.crop === undefined) delete next.crop;
        return next;
      }),
    }));
  const pictureActions: PictureActions = {
    select: (pid) => setSelected(pid),
    patch: (pid, v, step) => {
      if (step) seal();
      patchPicture(pid, v);
      if (step) seal();
    },
    remove: (pid) =>
      void ask('Gỡ ảnh minh họa?', 'Ảnh và chú thích của ảnh bị gỡ khỏi bài.', 'Gỡ').then((ok) => {
        if (!ok) return;
        setDraft((d) => ({ ...d, images: d.images.filter((x) => x.id !== pid) }));
        setSelected(null);
      }),
    shift: (pid, step) => {
      seal();
      setDraft((d) => {
        const images = shiftPicture(d.images, pid, step, d.blocks.length);
        return images === d.images ? d : { ...d, images };
      });
      seal();
    },
    move: (pid, after, index) => {
      seal();
      setDraft((d) => {
        const images = movePictureTo(d.images, pid, after, index);
        return images === d.images ? d : { ...d, images };
      });
      seal();
    },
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
  /** Dán ảnh vào ô ảnh của một từ. */
  const pasteImage = (v: Vocab, e: ClipboardEvent) => {
    e.preventDefault();
    if (locked) return;
    const f = [...e.clipboardData.files].find((x) => kindOfFile(x) === 'image');
    if (!f) return toast('Bảng tạm không có ảnh PNG, JPG, GIF, WebP.', 'warn');
    if (!idle) return toast('Đang có việc chạy, chờ xong rồi dán.', 'warn');
    void replaceOk(v, 'image').then((ok) => {
      if (!ok) return;
      target.current = { row: v.id, slot: 'image' };
      upload(f);
    });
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
          images={draft.images}
          picture={(x, n) => (
            <ReadingPictureEdit
              picture={x}
              n={n}
              src={fileUrl(x.file)}
              selected={selected === x.id}
              disabled={locked}
              actions={pictureActions}
            />
          )}
          onPicture={(after) => {
            if (draft.images.length >= IMAGES_MAX) return full();
            setInserting(after);
          }}
          onFiles={(files, after) => addFiles(after, files)}
        />
        <p className="acc-muted">
          Bôi chọn chữ rồi bấm nút; bấm lại để bỏ. Đã đánh {marks.length} từ mới.{' '}
          {draft.blocks.reduce((n, b) => n + blockText(b).length, 0)} ký tự.{' '}
          <span data-testid="reading-picture-count">
            {draft.images.length} / {IMAGES_MAX} ảnh.
          </span>{' '}
          Dán hoặc kéo thả ảnh vào bài; bấm ảnh để chỉnh, nháy đúp để dời tâm.
        </p>
        {inserting !== null && (
          <ReadingImages
            {...p}
            at={inserting}
            onFile={(f) => addFiles(inserting, [f])}
            onMade={(x) => insert(inserting, [x])}
            onClose={() => setInserting(null)}
          />
        )}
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
                <div
                  className="rd-vocab__cell"
                  tabIndex={0}
                  role="group"
                  aria-label={`Ô ảnh của từ ${v.word}: bấm rồi Ctrl+V để dán ảnh`}
                  title="Bấm rồi Ctrl+V để dán ảnh"
                  data-testid="reading-image-cell"
                  onPaste={(e) => pasteImage(v, e)}
                >
                  {v.image ? (
                    <img src={fileUrl(v.image)} alt={`Ảnh của từ ${v.word}`} />
                  ) : (
                    <span>Không có ảnh</span>
                  )}
                </div>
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
