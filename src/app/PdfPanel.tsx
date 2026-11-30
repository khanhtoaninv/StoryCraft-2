// Panel bên phải của màn sửa PDF (SPEC §11.7 "PDF"): bốn nhóm có số lượng: Đáp án, Vùng chọn, Media, Trang.
import { useRef, useState } from 'react';
import {
  autoViews,
  emptyFills,
  moveStep,
  newId,
  reorderByPosition,
  stepCount,
  type PdfMedia,
  type PdfPage,
  type PdfRegion,
} from '../core/pdfKit';
import { readingFileUrl } from '../core/serverLib';
import { Icon } from '../ui/Icon';
import { confirmDialog, toast } from '../ui/overlay';
import { findItem, mapItem, type EditCtx, type Tab } from './pdfEditCtx';
import { uploadBlob } from './libUpload';
import { PageCanvas } from './pdfView';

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

/** Thời lượng (giây) của một tệp âm tại `src`; 0 nếu không đọc được. */
const durationOf = (src: string) =>
  new Promise<number>((resolve) => {
    const a = document.createElement('audio');
    const done = (n: number) => {
      a.removeAttribute('src');
      resolve(n);
    };
    a.preload = 'metadata';
    a.onloadedmetadata = () => done(Number.isFinite(a.duration) ? a.duration : 0);
    a.onerror = () => done(0);
    setTimeout(() => done(0), 8000);
    a.src = src;
  });

export function PdfPanel({ ctx, empties }: { ctx: EditCtx; empties: number }) {
  const { page, data, tab } = ctx;
  const tabs: [Tab, string, number][] = [
    ['view', 'Vùng chọn', page.views.length],
    ['ans', 'Đáp án', page.regions.length],
    ['media', 'Media', page.media.length],
    ['pages', 'Trang', data.pages.length],
  ];
  return (
    <aside className="pe-panel" aria-label="Panel" data-testid="pdf-panel">
      <div className="pe-tabs" role="tablist">
        {tabs.map(([id, name, n]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'pe-tab is-on' : 'pe-tab'}
            data-testid={`tab-${id}`}
            onClick={() => ctx.setTab(id)}
          >
            {name} <span className="pe-tab__n">{n}</span>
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
        {sorted.map((r) => (
          <li
            key={r.id}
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
              <button
                type="button"
                className="ui-iconbtn"
                aria-label="Lên một bước"
                onClick={() =>
                  ctx.upPage((p) => ({ ...p, regions: moveStep(p.regions, r.step, -1) }))
                }
              >
                <Icon name="chevronUp" />
              </button>
              <button
                type="button"
                className="ui-iconbtn"
                aria-label="Xuống một bước"
                onClick={() =>
                  ctx.upPage((p) => ({ ...p, regions: moveStep(p.regions, r.step, 1) }))
                }
              >
                <Icon name="chevronDown" />
              </button>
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
            className={`pe-row${ctx.sel.includes(v.id) ? ' is-sel' : ''}${v.hide ? ' is-hide' : ''}`}
            data-testid="pdf-view-row"
            onClick={() => ctx.setSel([v.id])}
          >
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

function MediaTab({ ctx }: { ctx: EditCtx }) {
  const { page } = ctx;
  const cur = page.media.find((m) => ctx.sel.includes(m.id)) ?? null;
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const add = (kind: PdfMedia['kind']) => {
    const m: PdfMedia =
      kind === 'image'
        ? { id: newId('m'), kind, x: 0.3, y: 0.3, w: 0.3, h: 0.2 }
        : { id: newId('m'), kind, x: 0.46, y: 0.02, w: 0.06, h: 0.045 };
    ctx.upPage((p) => ({ ...p, media: [...p.media, m] }));
    ctx.setSel([m.id]);
  };
  const upload = async (f: File) => {
    if (!cur) return;
    setBusy(true);
    try {
      const file = await uploadBlob(ctx.lib, f);
      ctx.upPage((p) => mapItem(p, cur.id, (x) => ({ ...x, file }) as typeof x));
      toast(`Đã tải "${f.name}". Bấm Lưu để ghi vào phiếu.`);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };
  const makeScript = async () => {
    if (!cur?.file) return;
    const r = await confirmDialog({
      title: 'Tạo script',
      body: 'Dán chữ của bài nghe, mỗi dòng một câu. Thời gian chia đều theo độ dài tệp âm; bấm Lưu để ghi.',
      confirmLabel: 'Tạo',
      input: { label: 'Chữ của bài nghe', value: '', type: 'textarea', required: true },
    });
    if (!r.ok) return;
    const lines = r.value
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const dur = (await durationOf(readingFileUrl(ctx.itemId, cur.file.hash))) || lines.length * 4;
    const each = dur / lines.length;
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    ctx.upPage((p) =>
      mapItem(
        p,
        cur.id,
        (x) =>
          ({
            ...x,
            script: {
              lines: lines.map((l, i) => ({
                t0: +(i * each).toFixed(2),
                t1: +((i + 1) * each).toFixed(2),
                html: esc(l),
              })),
            },
          }) as typeof x,
      ),
    );
  };
  return (
    <div data-testid="pane-media">
      <div className="pe-actions">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="media-add-audio"
          onClick={() => add('audio')}
        >
          + Audio
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="media-add-video"
          onClick={() => add('video')}
        >
          + Video
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="media-add-image"
          onClick={() => add('image')}
        >
          + Ảnh
        </button>
      </div>
      <GroupFlags ctx={ctx} ids={page.media.map((m) => m.id)} />
      {!page.media.length && (
        <p className="acc-muted">
          Chưa có media. Thêm Audio, Video hoặc Ảnh rồi kéo tới chỗ cần đặt trên trang.
        </p>
      )}
      <ol className="pe-list">
        {page.media.map((m) => (
          <li
            key={m.id}
            className={`pe-row${ctx.sel.includes(m.id) ? ' is-sel' : ''}${m.hide ? ' is-hide' : ''}`}
            data-testid="pdf-media-row"
            onClick={() => ctx.setSel([m.id])}
          >
            <span className="pe-row__kind">{MEDIA_NAME[m.kind]}</span>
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
      {cur && (
        <section className="pe-card" data-testid="media-detail">
          <p className="pe-crumb">
            Trang {ctx.pi + 1} › {MEDIA_NAME[cur.kind]}
            {cur.file ? ` › ${cur.file.name}` : ''}
          </p>
          <input
            ref={input}
            type="file"
            hidden
            accept={
              cur.kind === 'audio'
                ? 'audio/*'
                : cur.kind === 'video'
                  ? 'video/*'
                  : 'image/png,image/jpeg,image/gif,image/webp'
            }
            data-testid="media-file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void upload(f);
            }}
          />
          <div className="pe-actions">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={busy}
              data-testid="media-upload"
              onClick={() => input.current?.click()}
            >
              <Icon name="upload" /> {cur.file ? 'Đổi tệp' : 'Tải lên'}
            </button>
            {cur.kind === 'audio' && cur.file && (
              <>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  data-testid="media-script"
                  onClick={() => void makeScript()}
                >
                  {cur.script ? 'Tạo lại script' : 'Tạo script'}
                </button>
                {cur.script && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--danger-line"
                    onClick={() =>
                      ctx.upPage((p) => mapItem(p, cur.id, (x) => ({ ...x, script: undefined })))
                    }
                  >
                    Xóa script
                  </button>
                )}
              </>
            )}
          </div>
          {cur.script && <p className="acc-muted">Script: {cur.script.lines.length} dòng.</p>}
        </section>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Trang */

function Pages({ ctx }: { ctx: EditCtx }) {
  const { data } = ctx;
  const swap = (i: number, j: number) =>
    ctx.change((d) => {
      const pages = [...d.pages];
      [pages[i], pages[j]] = [pages[j]!, pages[i]!];
      return { ...d, pages };
    });
  const follow = (to: number) => () => {
    ctx.setPi(to);
  };
  return (
    <ol className="pe-list pe-pages" data-testid="pane-pages">
      {data.pages.map((p: PdfPage, i) => (
        <li
          key={`${p.n}`}
          className={`pe-row pe-row--page${i === ctx.pi ? ' is-sel' : ''}${p.skip ? ' is-hide' : ''}`}
          data-testid="pdf-page-row"
          onClick={() => ctx.setPi(i)}
        >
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
            <button
              type="button"
              className="ui-iconbtn"
              aria-label="Lên"
              disabled={i === 0}
              data-testid="page-up"
              onClick={() => {
                swap(i, i - 1);
                follow(i - 1)();
              }}
            >
              <Icon name="chevronUp" />
            </button>
            <button
              type="button"
              className="ui-iconbtn"
              aria-label="Xuống"
              disabled={i === data.pages.length - 1}
              data-testid="page-down"
              onClick={() => {
                swap(i, i + 1);
                follow(i + 1)();
              }}
            >
              <Icon name="chevronDown" />
            </button>
          </span>
        </li>
      ))}
    </ol>
  );
}
