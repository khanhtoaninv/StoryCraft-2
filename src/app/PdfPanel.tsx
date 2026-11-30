// Panel bên phải của màn sửa PDF (SPEC §11.7 "PDF"): bốn nhóm có số lượng: Đáp án, Vùng chọn, Media, Trang.
import { useRef, useState } from 'react';
import {
  autoViews,
  emptyFills,
  moveStepTo,
  newId,
  reorderByPosition,
  stepCount,
  type PdfMedia,
  type PdfPage,
  type PdfRegion,
} from '../core/pdfKit';
import { Icon } from '../ui/Icon';

/** Nút 6 chấm: báo hàng này bấm giữ và kéo để đổi chỗ. */
function Grip() {
  return (
    <span className="pe-grip" aria-hidden="true" title="Kéo để đổi chỗ">
      <svg viewBox="0 0 8 14">
        {[2, 7, 12].flatMap((y) => [1.5, 6.5].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" />))}
      </svg>
    </span>
  );
}
import { confirmDialog, toast } from '../ui/overlay';
import { findItem, mapItem, type EditCtx, type Tab } from './pdfEditCtx';
import { uploadBlob } from './libUpload';
import { PageCanvas } from './pdfView';
import { PdfAudioScript, scriptFromText } from './PdfScriptEdit';
import {
  speechFileName,
  TTS_DEFAULT_VOICE,
  TTS_MAX_CHARS,
  TTS_VOICES,
} from '../core/tts';
import { AiLoginNote, useAiAvailable } from './aiUse';
import { consent } from './scriptOps';
import { arrayMove, useDragRows } from './pdfDrag';

const KIND_NAME: Record<PdfRegion['kind'], string> = {
  fill: 'Điền',
  ring: 'Đánh dấu',
  cover: 'Che',
  link: 'Nối',
  paint: 'Tô màu',
};
const MEDIA_NAME: Record<PdfMedia['kind'], string> = {
  audio: 'Audio',
  video: 'Video',
  image: 'Ảnh',
};

export function PdfPanel({ ctx, empties }: { ctx: EditCtx; empties: number }) {
  const { tab } = ctx;
  const tabs: [Tab, string][] = [
    ['view', 'Vùng chọn'],
    ['ans', 'Đáp án'],
    ['media', 'Media'],
    ['pages', 'Trang'],
  ];
  return (
    <aside className="pe-panel" aria-label="Panel" data-testid="pdf-panel">
      <div className="pe-tabs" role="tablist">
        {tabs.map(([id, name]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'pe-tab is-on' : 'pe-tab'}
            data-testid={`tab-${id}`}
            onClick={() => ctx.setTab(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="pe-panel__body">
        {tab === 'ans' && <Answers ctx={ctx} empties={empties} />}
        {tab === 'view' && <Views ctx={ctx} />}
        {tab === 'media' && <MediaTab ctx={ctx} />}
        {tab === 'pages' && <Pages ctx={ctx} />}
      </div>
    </aside>
  );
}

/** Khóa / Ẩn cho cả nhóm mục. */
function GroupFlags({ ctx, ids }: { ctx: EditCtx; ids: string[] }) {
  if (!ids.length) return null;
  const items = ids.map((i) => findItem(ctx.page, i)).filter((x) => !!x);
  const locked = items.every((i) => i!.v.lock);
  const hidden = items.every((i) => i!.v.hide);
  const set = (key: 'lock' | 'hide', on: boolean) =>
    ctx.upPage((p) => {
      let np = p;
      for (const i of ids) np = mapItem(np, i, (x) => ({ ...x, [key]: on ? true : undefined }));
      return np;
    });
  return (
    <span className="pe-flags">
      <button
        type="button"
        className="ui-btn"
        data-testid="grp-lock"
        onClick={() => set('lock', !locked)}
      >
        <Icon name={locked ? 'unlock' : 'lock'} /> {locked ? 'Mở khóa tất cả' : 'Khóa tất cả'}
      </button>
      <button
        type="button"
        className="ui-btn"
        data-testid="grp-hide"
        onClick={() => set('hide', !hidden)}
      >
        <Icon name={hidden ? 'eye' : 'eyeOff'} /> {hidden ? 'Hiện tất cả' : 'Ẩn tất cả'}
      </button>
    </span>
  );
}

function ItemFlags({
  ctx,
  id,
  lock,
  hide,
}: {
  ctx: EditCtx;
  id: string;
  lock?: boolean;
  hide?: boolean;
}) {
  const set = (key: 'lock' | 'hide') =>
    ctx.upPage((p) => mapItem(p, id, (x) => ({ ...x, [key]: x[key] ? undefined : true })));
  return (
    <>
      <button
        type="button"
        className="ui-iconbtn"
        aria-label={lock ? 'Mở khóa' : 'Khóa'}
        title={lock ? 'Mở khóa' : 'Khóa'}
        data-testid="item-lock"
        onClick={() => set('lock')}
      >
        <Icon name={lock ? 'lock' : 'unlock'} />
      </button>
      <button
        type="button"
        className="ui-iconbtn"
        aria-label={hide ? 'Hiện' : 'Ẩn'}
        title={hide ? 'Hiện' : 'Ẩn'}
        data-testid="item-hide"
        onClick={() => set('hide')}
      >
        <Icon name={hide ? 'eyeOff' : 'eye'} />
      </button>
    </>
  );
}

/* ------------------------------------------------------------------ Đáp án */

function Answers({ ctx, empties }: { ctx: EditCtx; empties: number }) {
  const { page, data } = ctx;
  const [row, setRow] = useState<string | null>(null);
  const lastClick = useRef<{ id: string; at: number } | null>(null);
  const sorted = [...page.regions].sort((a, b) => a.step - b.step || a.y - b.y || a.x - b.x);
  const drag = useDragRows((f, t) =>
    ctx.upPage((p) => ({ ...p, regions: moveStepTo(p.regions, sorted[f]!.step, sorted[t]!.step) })),
  );
  const toFirst = () => {
    for (let i = 0; i < data.pages.length; i++) {
      const r = emptyFills(data.pages[i]!)[0];
      if (r) {
        ctx.setPi(i);
        ctx.setSel([r.id]);
        ctx.setEditing(r.id);
        return;
      }
    }
  };
  const clearAll = async () => {
    const r = await confirmDialog({
      title: 'Xóa hết ở trang này?',
      body: 'Xóa mọi ô đáp án, vùng nhìn và media của trang, trừ mục đang khóa. Bấm Hoàn tác để lấy lại.',
      confirmLabel: 'Xóa hết',
      danger: true,
    });
    if (!r.ok) return;
    ctx.upPage((p) => ({
      ...p,
      views: p.views.filter((x) => x.lock),
      regions: p.regions.filter((x) => x.lock),
      media: p.media.filter((x) => x.lock),
    }));
    ctx.setSel([]);
    toast('Đã xóa hết ở trang này.');
  };
  const edit = (r: PdfRegion, f: (x: PdfRegion) => PdfRegion) =>
    ctx.upPage((p) => ({ ...p, regions: p.regions.map((x) => (x.id === r.id ? f(x) : x)) }));
  return (
    <div data-testid="pane-ans">
      {empties > 0 && (
        <div className="pe-warn" role="status" data-testid="pdf-empty-warn">
          <Icon name="warn" /> <span>{empties} ô Điền chưa có đáp án</span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="pdf-goto-empty"
            onClick={toFirst}
          >
            Tới ô đầu
          </button>
        </div>
      )}
      <div className="pe-actions">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="pdf-reorder"
          disabled={!page.regions.length}
          onClick={() => ctx.upPage((p) => ({ ...p, regions: reorderByPosition(p.regions) }))}
        >
          Sắp lại theo vị trí
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--danger-line"
          data-testid="pdf-clear"
          disabled={!page.regions.length && !page.views.length && !page.media.length}
          onClick={() => void clearAll()}
        >
          Xóa hết ở trang này
        </button>
      </div>
      <GroupFlags ctx={ctx} ids={page.regions.map((r) => r.id)} />
      <div className="pe-try" data-testid="pdf-try">
        <b>Thử nhanh</b>
        <ol>
          <li>
            Bấm <b>Dạy ▶</b>: Space hiện đáp án, Backspace lùi.
          </li>
          <li>
            Bấm <b>Xóa hết</b>, rồi <b>Tìm chỗ trống</b>, gõ đáp án, Tab sang ô kế.
          </li>
          <li>
            Công tắc <b>Khoanh</b>: bấm vào lựa chọn trên phiếu.
          </li>
        </ol>
      </div>
      {!sorted.length && (
        <p className="acc-muted">
          Trang này chưa có ô nào. Chọn công cụ Điền, Đánh dấu, Che, Nối hoặc Tô màu rồi bấm lên
          trang.
        </p>
      )}
      <ol className="pe-list" data-testid="pdf-steps">
        {sorted.map((r, ri) => (
          <li
            key={r.id}
            {...drag(ri, row !== r.id)}
            className={`pe-row${ctx.sel.includes(r.id) ? ' is-sel' : ''}${r.hide ? ' is-hide' : ''}`}
            data-testid="pdf-step-row"
            data-id={r.id}
            onClick={() => {
              const now = Date.now();
              const dbl = lastClick.current?.id === r.id && now - lastClick.current.at < 500;
              lastClick.current = { id: r.id, at: now };
              ctx.setSel([r.id]);
              if (dbl) setRow(r.id);
            }}
          >
            <Grip />
            <span className="pe-row__no">{r.step}</span>
            <span className="pe-row__kind">{KIND_NAME[r.kind]}</span>
            {row === r.id ? (
              <span className="pe-row__edit" onClick={(e) => e.stopPropagation()}>
                {r.kind === 'fill' && (
                  <input
                    className="ui-input"
                    autoFocus
                    aria-label="Đáp án"
                    defaultValue={r.text ?? ''}
                    data-testid="row-input"
                    onChange={(e) => edit(r, (x) => ({ ...x, text: e.target.value }))}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Enter' || e.key === 'Escape') setRow(null);
                    }}
                  />
                )}
                {(r.kind === 'ring' || r.kind === 'link') && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="row-ok"
                    onClick={() =>
                      edit(r, (x) => ({ ...x, ok: x.ok === false ? undefined : false }))
                    }
                  >
                    {r.ok === false ? '✗ Sai' : '✓ Đúng'}
                  </button>
                )}
                {r.kind === 'cover' && (
                  <input
                    className="ui-input"
                    autoFocus
                    aria-label="Tên vùng"
                    defaultValue={r.label ?? ''}
                    onChange={(e) => edit(r, (x) => ({ ...x, label: e.target.value }))}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Enter' || e.key === 'Escape') setRow(null);
                    }}
                  />
                )}
                <button type="button" className="ui-btn" onClick={() => setRow(null)}>
                  Xong
                </button>
              </span>
            ) : (
              <span
                className="pe-row__txt"
                data-empty={r.kind === 'fill' && !r.text?.trim() ? '1' : undefined}
              >
                {r.kind === 'fill'
                  ? r.text || 'chưa có đáp án'
                  : r.kind === 'ring' || r.kind === 'link'
                    ? `${r.label ?? ''} ${r.ok === false ? '(Sai)' : '(Đúng)'}`.trim()
                    : r.kind === 'cover'
                      ? (r.label ?? 'vùng che')
                      : 'tô màu'}
              </span>
            )}
            <span className="pe-row__btns" onClick={(e) => e.stopPropagation()}>
              <ItemFlags ctx={ctx} id={r.id} lock={r.lock} hide={r.hide} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ Vùng chọn */

function Views({ ctx }: { ctx: EditCtx }) {
  const { page, data } = ctx;
  const drag = useDragRows((f, t) =>
    ctx.upPage((p) => ({ ...p, views: arrayMove(p.views, f, t) })),
  );
  const auto = () => {
    const made = autoViews(page, ctx.blocks);
    if (!made.length) return toast('Mọi khối bài đã có vùng nhìn.', 'warn');
    ctx.upPage((p) => ({ ...p, views: [...p.views, ...made] }));
    toast(`Đã tạo ${made.length} vùng nhìn.`);
  };
  const copyOut = () => {
    if (!page.views.length) return toast('Trang này chưa có vùng nhìn để chép.', 'warn');
    let n = 0;
    ctx.change((d) => ({
      ...d,
      pages: d.pages.map((p) => {
        if (p === page || p.views.length) return p;
        n++;
        return { ...p, views: page.views.map((v) => ({ ...v, id: newId('v'), lock: undefined })) };
      }),
    }));
    toast(
      n ? `Đã chép sang ${n} trang trống.` : 'Không có trang trống để chép.',
      n ? 'info' : 'warn',
    );
  };
  void data;
  return (
    <div data-testid="pane-view">
      <div className="pe-actions">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="pdf-autoview"
          onClick={auto}
        >
          Tự chia theo bài
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="pdf-copyview"
          onClick={copyOut}
        >
          Chép sang trang trống
        </button>
      </div>
      <GroupFlags ctx={ctx} ids={page.views.map((v) => v.id)} />
      {!page.views.length && (
        <p className="acc-muted">
          Chưa có vùng nhìn. Chọn công cụ Vùng nhìn rồi kéo khung hoặc bấm một đoạn chữ.
        </p>
      )}
      <ol className="pe-list">
        {page.views.map((v, i) => (
          <li
            key={v.id}
            {...drag(i)}
            className={`pe-row${ctx.sel.includes(v.id) ? ' is-sel' : ''}${v.hide ? ' is-hide' : ''}`}
            data-testid="pdf-view-row"
            onClick={() => ctx.setSel([v.id])}
          >
            <Grip />
            <span className="pe-row__no">{i + 1}</span>
            <span className="pe-row__txt">Vùng nhìn {i + 1}</span>
            <span className="pe-row__btns" onClick={(e) => e.stopPropagation()}>
              <ItemFlags ctx={ctx} id={v.id} lock={v.lock} hide={v.hide} />
              <button
                type="button"
                className="ui-iconbtn"
                aria-label="Xóa vùng nhìn"
                onClick={() => ctx.remove([v.id])}
              >
                <Icon name="trash" />
              </button>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ Media */

const MEDIA_ORDER: PdfMedia['kind'][] = ['image', 'video', 'audio'];
const MEDIA_BLOCK: Record<PdfMedia['kind'], string> = {
  image: 'Ảnh',
  video: 'Video',
  audio: 'Audio',
};
const MEDIA_ACCEPT: Record<PdfMedia['kind'], string> = {
  image: 'image/png,image/jpeg,image/gif,image/webp',
  video: 'video/*',
  audio: 'audio/*',
};
/** Ô mặc định trên trang (tỉ lệ theo trang): ảnh là khung, Audio / Video là nút giữa trang. */
const MEDIA_BOX = {
  image: { x: 0.3, y: 0.3, w: 0.3, h: 0.2 },
  video: { x: 0.43, y: 0.45, w: 0.075, h: 0.052 },
  audio: { x: 0.43, y: 0.45, w: 0.075, h: 0.052 },
} as const;

function MediaTab({ ctx }: { ctx: EditCtx }) {
  const { page } = ctx;
  const cur = page.media.find((m) => ctx.sel.includes(m.id)) ?? null;
  const input = useRef<HTMLInputElement>(null);
  /** Việc đang chờ chọn tệp: thêm ô mới của loại `kind`, hoặc đổi tệp của ô `id`. */
  const want = useRef<{ kind: PdfMedia['kind']; id?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const drag = useDragRows((f, t) =>
    ctx.upPage((p) => ({ ...p, media: arrayMove(p.media, f, t) })),
  );
  const choose = (kind: PdfMedia['kind'], id?: string) => {
    want.current = { kind, id };
    if (input.current) {
      input.current.accept = MEDIA_ACCEPT[kind];
      input.current.click();
    }
  };
  /** Thêm ô mới đã có tệp (và script nếu có) rồi chọn nó. */
  const addWith = (kind: PdfMedia['kind'], file: PdfMedia['file'], script?: PdfMedia['script']) => {
    const m: PdfMedia = {
      id: newId('m'),
      kind,
      ...MEDIA_BOX[kind],
      file,
      ...(script ? { script } : {}),
    };
    ctx.upPage((p) => ({ ...p, media: [...p.media, m] }));
    ctx.setSel([m.id]);
  };
  /** Ô đang chọn cùng loại thì gán vào đó, không thì tạo ô mới. */
  const target = (kind: PdfMedia['kind']) => (cur?.kind === kind ? cur.id : undefined);
  const apply = (kind: PdfMedia['kind'], file: PdfMedia['file'], script?: PdfMedia['script']) => {
    const id = target(kind);
    if (!id) return addWith(kind, file, script);
    ctx.upPage((p) =>
      mapItem(p, id, (x) => ({ ...x, file, ...(script ? { script } : {}) }) as typeof x),
    );
  };
  const addEmpty = (kind: PdfMedia['kind']) => {
    const m: PdfMedia = { id: newId('m'), kind, ...MEDIA_BOX[kind] };
    ctx.upPage((p) => ({ ...p, media: [...p.media, m] }));
    ctx.setSel([m.id]);
  };
  const upload = async (f: File) => {
    const w = want.current;
    if (!w) return;
    setBusy(true);
    try {
      const file = await uploadBlob(ctx.lib, f);
      if (w.id) ctx.upPage((p) => mapItem(p, w.id!, (x) => ({ ...x, file }) as typeof x));
      else addWith(w.kind, file);
      toast(`Đã tải "${f.name}". Bấm Lưu để ghi vào phiếu.`);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div data-testid="pane-media">
      <input
        ref={input}
        type="file"
        hidden
        data-testid="media-file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void upload(f);
        }}
      />
      <GroupFlags ctx={ctx} ids={page.media.map((m) => m.id)} />
      {MEDIA_ORDER.map((kind) => {
        const mine = page.media.filter((m) => m.kind === kind);
        return (
          <section key={kind} className="pe-mblock" data-testid={`mblock-${kind}`}>
            <h4 className="pn-subhead">
              {MEDIA_BLOCK[kind]}
              {mine.length ? ` (${mine.length})` : ''}
            </h4>
            <div className="pe-actions">
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={busy}
                data-testid={`media-upload-${kind}`}
                onClick={() => choose(kind, target(kind))}
              >
                <Icon name="upload" /> Tải lên
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid={`media-add-${kind}`}
                onClick={() => addEmpty(kind)}
              >
                <Icon name="plus" /> Thêm ô
              </button>
              {kind === 'audio' && (
                <GenAudio ctx={ctx} busy={busy} setBusy={setBusy} onDone={apply} />
              )}
            </div>
            <ol className="pe-list">
              {mine.map((m) => (
                <li
                  key={m.id}
                  {...drag(page.media.indexOf(m))}
                  className={`pe-row${ctx.sel.includes(m.id) ? ' is-sel' : ''}${m.hide ? ' is-hide' : ''}`}
                  data-testid="pdf-media-row"
                  data-kind={kind}
                  onClick={() => ctx.setSel([m.id])}
                >
                  <Grip />
                  <span className="pe-row__txt" data-empty={m.file ? undefined : '1'}>
                    {m.file?.name ?? 'chưa có tệp'}
                  </span>
                  <span className="pe-row__btns" onClick={(e) => e.stopPropagation()}>
                    <ItemFlags ctx={ctx} id={m.id} lock={m.lock} hide={m.hide} />
                    <button
                      type="button"
                      className="ui-iconbtn"
                      aria-label="Xóa media"
                      onClick={() => ctx.remove([m.id])}
                    >
                      <Icon name="trash" />
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
      {cur && (
        <section className="pe-card" data-testid="media-detail">
          <p className="pe-crumb">
            Trang {ctx.pi + 1} › {MEDIA_NAME[cur.kind]}
            {cur.file ? ` › ${cur.file.name}` : ''}
          </p>
          <div className="pe-actions">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={busy}
              data-testid="media-upload"
              onClick={() => choose(cur.kind, cur.id)}
            >
              <Icon name="upload" /> {cur.file ? 'Đổi tệp' : 'Tải lên'}
            </button>
          </div>
          {cur.kind === 'audio' && cur.file && <PdfAudioScript ctx={ctx} media={cur} />}
        </section>
      )}
    </div>
  );
}

/** Gen Audio: nhập script, chọn giọng, OpenAI đọc thành mp3; mp3 và script thành một ô Audio mới. */
function GenAudio({
  ctx,
  busy,
  setBusy,
  onDone,
}: {
  ctx: EditCtx;
  busy: boolean;
  setBusy: (b: boolean) => void;
  onDone: (kind: PdfMedia['kind'], file: PdfMedia['file'], script: PdfMedia['script']) => void;
}) {
  const ai = useAiAvailable();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [voice, setVoice] = useState<string>(TTS_DEFAULT_VOICE);
  const abort = useRef<AbortController | null>(null);
  const n = text.trim().length;
  const run = async () => {
    if (busy || !n) return;
    if (n > TTS_MAX_CHARS) return toast(`Chữ dài ${n} ký tự, tối đa ${TTS_MAX_CHARS}.`, 'error');
    if (
      !(await consent(
        ['tts'],
        'Gửi chữ tới OpenAI?',
        `Đoạn chữ (${n} ký tự) sẽ được gửi tới dịch vụ của OpenAI để đọc thành âm thanh.`,
        'Đồng ý, tạo âm',
      ))
    )
      return;
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy(true);
    try {
      // Gọi theo mục (quyền sửa mục) để Vận hành cũng tạo được âm cho phiếu của mình.
      const raw = await ctx.lib.itemSpeech(ctx.itemId, text.trim(), voice, ctrl.signal);
      const blob = raw.type.startsWith('audio/') ? raw : new Blob([raw], { type: 'audio/mpeg' });
      const f = new File([blob], speechFileName(text), { type: 'audio/mpeg' });
      const file = await uploadBlob(ctx.lib, f);
      const url = URL.createObjectURL(blob);
      const script = await scriptFromText(text, url);
      URL.revokeObjectURL(url);
      onDone('audio', file, script);
      setOpen(false);
      setText('');
      toast('Đã tạo âm và thêm vào phiếu.');
    } catch (e) {
      const err = e as { message?: string };
      if (ctrl.signal.aborted) toast('Đã hủy tạo âm.');
      else toast(`Không tạo được âm: ${err.message ?? String(e)}`, 'error');
    } finally {
      abort.current = null;
      setBusy(false);
    }
  };
  return (
    <>
      <button
        type="button"
        className="ui-btn ui-btn--line"
        disabled={busy && !open}
        aria-expanded={open}
        data-testid="media-gen"
        onClick={() => setOpen((v) => !v)}
      >
        Gen Audio
      </button>
      {open && (
        <div className="pn-speech pe-gen" data-testid="gen-box">
          {ai ? (
            <>
              <textarea
                className="ui-input pn-text"
                aria-label="Script để đọc"
                rows={4}
                placeholder="Nhập script (mỗi dòng một dòng script), rồi bấm Gen…"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <div className="pn-speech__row">
                <select
                  className="ui-input"
                  aria-label="Giọng đọc"
                  title="Giọng đọc (Voice)"
                  value={voice}
                  onChange={(e) => setVoice(e.target.value)}
                >
                  {TTS_VOICES.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
                <span className="pn-speech__count" data-over={n > TTS_MAX_CHARS ? '1' : undefined}>
                  {n} / {TTS_MAX_CHARS}
                </span>
              </div>
              {busy ? (
                <div className="pn-script__busy" role="status">
                  <span>Đang tạo âm…</span>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    onClick={() => abort.current?.abort()}
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="ui-btn pn-wide"
                  disabled={!n || n > TTS_MAX_CHARS}
                  data-testid="media-gen-run"
                  onClick={() => void run()}
                >
                  Gen
                </button>
              )}
            </>
          ) : (
            <AiLoginNote what="tạo âm từ chữ" />
          )}
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Trang */

function Pages({ ctx }: { ctx: EditCtx }) {
  const { data } = ctx;
  const drag = useDragRows((f, t) => {
    ctx.change((d) => ({ ...d, pages: arrayMove(d.pages, f, t) }));
    const pi = ctx.pi;
    ctx.setPi(pi === f ? t : f < pi && t >= pi ? pi - 1 : f > pi && t <= pi ? pi + 1 : pi);
  });
  return (
    <ol className="pe-list pe-pages" data-testid="pane-pages">
      {data.pages.map((p: PdfPage, i) => (
        <li
          key={`${p.n}`}
          {...drag(i)}
          className={`pe-row pe-row--page${i === ctx.pi ? ' is-sel' : ''}${p.skip ? ' is-hide' : ''}`}
          data-testid="pdf-page-row"
          onClick={() => ctx.setPi(i)}
        >
          <Grip />
          <span className="pe-thumb">
            <PageCanvas file={ctx.file} n={p.n} width={64} />
          </span>
          <span className="pe-row__txt">
            <b>Trang {i + 1}</b>
            <small>
              {stepCount(p)} bước · {p.views.length} vùng nhìn{p.n !== i + 1 ? ` · PDF ${p.n}` : ''}
            </small>
          </span>
          <span className="pe-row__btns" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="ui-iconbtn"
              aria-label={p.skip ? 'Dạy trang này' : 'Bỏ qua khi dạy'}
              title={p.skip ? 'Đang bỏ qua khi dạy' : 'Dạy trang này'}
              data-testid="page-skip"
              onClick={() =>
                ctx.change((d) => ({
                  ...d,
                  pages: d.pages.map((x, k) =>
                    k === i ? { ...x, skip: x.skip ? undefined : true } : x,
                  ),
                }))
              }
            >
              <Icon name={p.skip ? 'eyeOff' : 'eye'} />
            </button>
          </span>
        </li>
      ))}
    </ol>
  );
}
