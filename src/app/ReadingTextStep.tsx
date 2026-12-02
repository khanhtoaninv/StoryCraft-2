// Phần "Trình bày" của Reading (SPEC §11.7): chữ bài đọc sửa ngay trên khung (`ReadingBody`, menu nhanh khi bôi chọn
// chữ, ảnh minh họa) và panel Từ mới (`ReadingVocab`: ảnh, từ, phiên âm, giải thích, âm). Logic dùng chung của hai nơi
// nằm ở `useReadingText`. Ảnh, âm, nội dung chỉ tạo khi bấm.
import { useEffect, useState, type ClipboardEvent } from 'react';
import {
  IMAGES_MAX,
  TEXT_MAX,
  blockText,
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
  type Pos,
  type Vocab,
} from '../core/readingKit';
import { newId } from '../core/ids';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { toast } from '../ui/overlay';
import { ACCEPT, kindOfFile } from './libUpload';
import { ask, Running } from './partsEdit';
import { guard } from './resourceActions';
import { sizeOf } from './readingDom';
import { ReadingImagePick } from './ReadingImagePick';
import { ReadingImages, type NewPicture } from './ReadingImages';
import { ReadingPictureEdit, type PictureActions } from './ReadingPictureEdit';
import { ReadingPop } from './ReadingPop';
import { ReadingRich } from './ReadingRich';
import type { ReadingStep } from './readingDraft';

type Slot = 'image' | 'wordAudio' | 'explainAudio';

function Btn({
  label,
  run,
  off,
  tid,
  kind = 'ui-btn--line rd-mini',
}: {
  label: string;
  run: () => void;
  off: boolean;
  tid: string;
  /** Lớp kiểu của nút. */
  kind?: string;
}) {
  return (
    <button
      type="button"
      className={`ui-btn ${kind}`}
      disabled={off}
      data-testid={tid}
      onClick={run}
    >
      {label}
    </button>
  );
}

/** Logic chữ, ảnh minh họa và từ mới, dùng chung cho khung (`ReadingBody`) và panel (`ReadingVocab`). */
export function useReadingText(p: ReadingStep) {
  const { draft, setDraft, service, ready, locked, seal, put } = p;
  const { busy, setBusy } = service;
  const idle = busy === null;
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

  return {
    marks,
    surface,
    patch,
    setBlocks,
    allow,
    full,
    addFiles,
    pictureActions,
    inserting,
    setInserting,
    selected,
    insert,
    idle,
    ready,
  };
}
export type ReadingText = ReturnType<typeof useReadingText>;

/** Bài đọc sửa ngay trên khung: chữ, menu nhanh, ảnh minh họa. */
export function ReadingBody({
  p,
  t,
  onCaret,
}: {
  p: ReadingStep;
  t: ReadingText;
  /** Con trỏ đổi chỗ trong bài (liên kết với từ mới). */
  onCaret?: (at: Pos | null) => void;
}) {
  const { draft, locked, fileUrl } = p;
  const length = draft.blocks.reduce((n, b) => n + blockText(b).length, 0);
  return (
    <>
      <ReadingRich
        quick
        blocks={draft.blocks}
        disabled={locked}
        onChange={t.setBlocks}
        allow={t.allow}
        images={draft.images}
        onCaret={onCaret}
        picture={(x, n) => (
          <ReadingPictureEdit
            picture={x}
            n={n}
            src={fileUrl(x.file)}
            selected={t.selected === x.id}
            disabled={locked}
            actions={t.pictureActions}
          />
        )}
        onPicture={(after) => {
          if (draft.images.length >= IMAGES_MAX) return t.full();
          t.setInserting(after);
        }}
        onFiles={(files, after) => t.addFiles(after, files)}
      />
      {t.inserting !== null && (
        <ReadingImages
          {...p}
          at={t.inserting}
          onFile={(f) => t.addFiles(t.inserting!, [f])}
          onMade={(x) => t.insert(t.inserting!, [x])}
          onClose={() => t.setInserting(null)}
        />
      )}
      {length > TEXT_MAX && (
        <p className="rd-hint aud-error" role="alert">
          Bài dài {length} ký tự, tối đa {TEXT_MAX}.
        </p>
      )}
    </>
  );
}

/** Panel "Từ mới": ảnh (dán, kéo thả, chọn tệp), từ, phiên âm, giải thích, âm. */
export function ReadingVocab({
  p,
  t,
  on,
  onPick,
}: {
  p: ReadingStep;
  t: ReadingText;
  /** Từ đang chọn (khóa của từ): sáng cả ở khung. */
  on: string | null;
  onPick: (mark: string) => void;
}) {
  const { lib, id, draft, setDraft, locked, voice, fileUrl, put, service } = p;
  const { busy, setBusy, call, cancel } = service;
  const { idle, ready, patch } = t;
  /** Dòng đang tạo (để hiện tiến trình ở đúng chỗ). */
  const [working, setWorking] = useState('');
  const [picking, setPicking] = useState<string | null>(null);
  const [picker, setPicker] = useState<HTMLInputElement | null>(null);
  /** Ô đang chờ tệp từ hộp chọn tệp. */
  const [target, setTarget] = useState<{ row: string; slot: Slot } | null>(null);
  const [accept, setAccept] = useState('');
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
  const upload = (f: File, to: { row: string; slot: Slot } | null = target) =>
    void guard(async () => {
      const at = to;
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
  const choose = async (v: Vocab, slot: Slot) => {
    if (!(await replaceOk(v, slot))) return;
    setTarget({ row: v.id, slot });
    const types = slot === 'image' ? ACCEPT.image! : ACCEPT.audio!;
    setAccept(types);
    if (picker) {
      picker.setAttribute('accept', types);
      picker.click();
    }
  };
  /** Ảnh dán hoặc thả vào ô ảnh của một từ. */
  const giveImage = (v: Vocab, f: File | undefined) => {
    if (locked) return;
    if (!f || kindOfFile(f) !== 'image') return toast('Chỉ nhận ảnh PNG, JPG, GIF, WebP.', 'warn');
    if (!idle) return toast('Đang có việc chạy, chờ xong rồi thêm ảnh.', 'warn');
    void replaceOk(v, 'image').then((ok) => {
      if (!ok) return;
      upload(f, { row: v.id, slot: 'image' });
    });
  };
  const detach = async (v: Vocab, slot: Slot, what: string) => {
    if (await ask(`Gỡ ${what}?`, `Từ "${v.word}".`, 'Gỡ')) patch(v.id, { [slot]: null });
  };
  const remove = async (v: Vocab) => {
    if (await ask(`Xóa từ "${v.word}" khỏi bảng?`, 'Nội dung của từ này bị xóa.'))
      setDraft((d) => ({ ...d, vocab: d.vocab.filter((x) => x.id !== v.id) }));
  };

  /** "Âm từ", "Âm giải thích": mở khung nghe, tạo, tải, gỡ. */
  const sound = (v: Vocab, slot: 'wordAudio' | 'explainAudio', what: string) => {
    const f = v[slot];
    const text = slot === 'wordAudio' ? v.word : v.explain;
    return (
      <ReadingPop
        name={`${what} của từ ${v.word}`}
        face={
          <>
            {f && <Icon name="check" />}
            {what}
          </>
        }
        button={{
          className: 'ui-btn ui-btn--line rd-mini',
          title: f ? 'Đã có âm' : 'Chưa có âm',
          'data-testid': `reading-${slot}`,
        }}
      >
        {(close) => (
          <>
            {f && <audio className="rd-clip" controls preload="none" src={fileUrl(f)} />}
            <Btn
              label={'Gen âm'}
              run={() => {
                close();
                void speaking(v, slot);
              }}
              off={!idle || !ready || !text}
              tid={`reading-${slot}-gen`}
            />
            <Btn
              label={'Tải lên'}
              run={() => {
                close();
                void choose(v, slot);
              }}
              off={!idle}
              tid={`reading-${slot}-upload`}
            />
            {f && (
              <Btn
                label="Gỡ âm…"
                run={() => {
                  close();
                  void detach(v, slot, what.toLowerCase());
                }}
                off={!idle}
                tid={`reading-${slot}-remove`}
              />
            )}
          </>
        )}
      </ReadingPop>
    );
  };

  /** Ô ảnh: bấm rồi Ctrl+V, kéo tệp thả vào, hoặc chọn tệp, ảnh Thư viện, gỡ. */
  const imageCell = (v: Vocab) => (
    <div
      className="rd-vocab__pic"
      data-intake="off"
      onPaste={(e: ClipboardEvent) => {
        e.preventDefault();
        giveImage(
          v,
          [...e.clipboardData.files].find((x) => kindOfFile(x) === 'image'),
        );
      }}
      onDragOver={(e) => e.dataTransfer.types.includes('Files') && e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        giveImage(v, e.dataTransfer.files[0]);
      }}
    >
      <ReadingPop
        name={`Ảnh của từ ${v.word}`}
        face={
          v.image ? (
            <img src={fileUrl(v.image)} alt={`Ảnh của từ ${v.word}`} />
          ) : (
            <span>
              Ảnh
              <br />
              dán, thả
            </span>
          )
        }
        button={{
          className: 'rd-vocab__cell',
          'aria-label': `Ảnh của từ ${v.word}: dán Ctrl+V, kéo tệp thả vào, hoặc bấm chọn tệp`,
          title: 'Dán Ctrl+V, kéo tệp thả vào, hoặc bấm để chọn',
          'data-testid': 'reading-image-cell',
        }}
      >
        {(close) => (
          <>
            <Btn
              label={'Chọn tệp'}
              run={() => {
                close();
                void choose(v, 'image');
              }}
              off={!idle}
              tid="reading-image-upload"
            />
            <Btn
              label={'Thư viện'}
              run={() => {
                close();
                void replaceOk(v, 'image').then((ok) => ok && setPicking(v.id));
              }}
              off={!idle}
              tid="reading-image-library"
            />
            {v.image && (
              <Btn
                label="Gỡ ảnh…"
                run={() => {
                  close();
                  void detach(v, 'image', 'ảnh');
                }}
                off={!idle}
                tid="reading-image-remove"
              />
            )}
          </>
        )}
      </ReadingPop>
    </div>
  );

  return (
    <>
      <p className="acc-row">
        <b className="rd-title">Từ mới</b>
        <span className="aud-grow" />
        <Btn
          label={'Gen nội dung cả bảng'}
          kind="ui-btn--primary"
          run={() => {
            if (!missing.length) return toast('Mọi ô phiên âm, giải thích đã có nội dung.');
            content(missing, false);
          }}
          off={!idle || !ready || !draft.vocab.length}
          tid="reading-vocab-all"
        />
      </p>
      {busy === 'vocab' && (
        <p className="acc-row">
          <Running tid="reading" text="Đang tạo…" onCancel={cancel} />
        </p>
      )}
      <input
        ref={setPicker}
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
          <li
            key={v.id}
            data-testid="reading-vocab-row"
            data-on={on === v.mark}
            data-busy={working === v.id && !idle}
            onFocusCapture={() => v.mark && onPick(v.mark)}
            onClick={() => v.mark && onPick(v.mark)}
          >
            {imageCell(v)}
            <div className="rd-vocab__body">
              <div className="rd-vocab__head">
                <input
                  className="ui-input rd-vocab__word"
                  aria-label="Từ"
                  value={v.word}
                  maxLength={200}
                  data-testid="reading-word"
                  onChange={(e) => t.patch(v.id, { word: e.target.value })}
                />
                <input
                  className="ui-input"
                  aria-label={`Phiên âm của ${v.word}`}
                  placeholder="Phiên âm"
                  value={v.ipa}
                  maxLength={200}
                  data-testid="reading-ipa"
                  onChange={(e) => t.patch(v.id, { ipa: e.target.value })}
                />
              </div>
              <textarea
                className="ui-input rd-vocab__explain"
                rows={1}
                aria-label={`Giải thích của ${v.word}`}
                placeholder="Giải thích (tiếng Anh)"
                value={v.explain}
                maxLength={1000}
                data-testid="reading-explain"
                onChange={(e) => t.patch(v.id, { explain: e.target.value })}
              />
              {!t.surface.has(v.mark) ? (
                <p className="acc-row">
                  <span className="aud-error">Không còn trong bài</span>
                  <IconButton
                    icon="trash"
                    label={`Xóa từ "${v.word}"`}
                    onClick={() => void remove(v)}
                  />
                </p>
              ) : (
                t.surface.get(v.mark) !== v.word && (
                  <p className="acc-muted">Trong bài: {t.surface.get(v.mark)}</p>
                )
              )}
              <div className="rd-vocab__acts">
                {sound(v, 'wordAudio', 'Âm từ')}
                {sound(v, 'explainAudio', 'Âm giải thích')}
                <Btn
                  label={'Gen nội dung'}
                  run={() => void one(v)}
                  off={!idle || !ready || !v.word}
                  tid="reading-vocab-one"
                />
              </div>
            </div>
          </li>
        ))}
      </ol>
      {picking && (
        <ReadingImagePick
          lib={lib}
          onClose={() => setPicking(null)}
          onPick={(f) => {
            const row = picking!;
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
    </>
  );
}
