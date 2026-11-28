// Tư liệu của Reading (SPEC §11.7, bước 1): tối đa 5 nguồn, mỗi nguồn một hàng thu gọn được. Hàng thêm nhận chữ
// dán, link báo, link tệp âm / video; "PDF…" lấy một trang, "Bản chép lời video…" mở ô dán. Nguồn lỗi hiện lý do và
// ô dán tay.
import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { newId } from '../core/ids';
import {
  countWords,
  MATERIAL_NAME,
  MATERIAL_TOTAL,
  MATERIALS_MAX,
  materialsLength,
  TEXT_MAX,
  type Material,
} from '../core/readingKit';
import { linkKind, linkLines, PDF_MAX_BYTES, stripTimes } from '../core/readingSources';
import { toast } from '../ui/overlay';
import { ask, Running } from './partsEdit';
import { guard } from './resourceActions';
import type { ReadingStep } from './readingDraft';
import { articleFrom, openPdf, type PdfFile } from './readingExtract';

/** Số có dấu cách hàng nghìn: "7 190". */
const grouped = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
interface Failed {
  url: string;
  why: string;
  text: string;
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};
const fileName = (url: string) => decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '');

export function ReadingMaterials({
  lib,
  id,
  draft,
  setDraft,
  service,
  ready,
  off,
  setOff,
  onUse,
}: ReadingStep & {
  /** Nguồn bỏ chọn khi soạn. */
  off: string[];
  setOff: Dispatch<SetStateAction<string[]>>;
  onUse: (m: Material) => void;
}) {
  const { busy, setBusy, call, cancel } = service;
  const idle = busy === null;
  const list = draft.materials;
  const total = materialsLength(list);
  const over = total - MATERIAL_TOTAL;
  /** Hàng nguồn người dùng đã mở / thu; chưa bấm thì mở nguồn đầu. */
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  /** Ô phụ đang mở dưới hàng thêm. */
  const [panel, setPanel] = useState<'pdf' | 'video' | null>(null);
  const pdfInput = useRef<HTMLInputElement>(null);
  const [links, setLinks] = useState('');
  const [failed, setFailed] = useState<Failed[]>([]);
  const [video, setVideo] = useState({ url: '', text: '' });
  const [pdf, setPdf] = useState<{ name: string; file: PdfFile; page: string } | null>(null);
  const [progress, setProgress] = useState('');
  const stop = useRef<AbortController | null>(null);

  /** Còn chỗ thêm nguồn không (tính cả các nguồn vừa thêm trong cùng một lượt). */
  const count = useRef(list.length);
  const room = () => list.length < MATERIALS_MAX;
  const full = () => toast(`Tối đa ${MATERIALS_MAX} nguồn. Bỏ bớt rồi thêm.`, 'warn');

  const add = (m: Omit<Material, 'id'>) => {
    const made = { ...m, id: newId('m') };
    setDraft((d) =>
      d.materials.length >= MATERIALS_MAX ? d : { ...d, materials: [...d.materials, made] },
    );
    setToggled((s) => ({ ...s, [made.id]: true }));
    return made;
  };
  const patch = (mid: string, v: Partial<Material>) =>
    setDraft((d) => ({
      ...d,
      materials: d.materials.map((m) => (m.id === mid ? { ...m, ...v } : m)),
    }));
  /** Sửa chữ thì bỏ cấp ước lượng. */
  const setText = (mid: string, text: string) => patch(mid, { text, level: undefined });
  /** Ô chữ duy nhất khi chỉ có một nguồn: gõ vào ô trống thì thành một nguồn "Dán chữ". */
  const typeSingle = (text: string) => {
    const m = list[0];
    if (!m) {
      add({ type: 'paste', name: 'Dán chữ', text });
    } else if (!text && m.type === 'paste' && !m.url) {
      setDraft((d) => ({ ...d, materials: [] }));
    } else setText(m.id, text);
  };

  const drop = async (m: Material) => {
    if (m.text.trim() && !(await ask(`Bỏ nguồn "${m.name}"?`, 'Chữ của nguồn này bị xóa.', 'Bỏ')))
      return;
    setDraft((d) => ({ ...d, materials: d.materials.filter((x) => x.id !== m.id) }));
  };

  // ----- Lấy từ link -----

  const readArticle = async (url: string, signal: AbortSignal): Promise<Omit<Material, 'id'>> => {
    const page = await lib.readingFetch(id, url, signal);
    const a = await articleFrom(page.html, page.url, page.plain);
    return { type: 'article', name: a.name, text: a.text, url, cite: a.cite };
  };
  const readMedia = async (url: string, signal: AbortSignal): Promise<Omit<Material, 'id'>> => {
    const r = await lib.readingMedia(id, url, signal);
    return { type: 'media', name: fileName(url) || hostOf(url), text: r.text, url, cite: url };
  };

  const fetchLinks = () => {
    const urls = linkLines(links);
    if (!urls.length) return toast('Nhập ít nhất một link.', 'warn');
    // Link YouTube không tự lấy: link đầu mở ô dán bản chép lời, các link sau báo ở danh sách lỗi.
    const [tube, ...others] = urls.filter((u) => linkKind(u) === 'youtube');
    const work = urls.filter((u) => linkKind(u) !== 'youtube');
    setFailed([]);
    count.current = list.length;
    const run = async (signal: AbortSignal) => {
      const bad: Failed[] = others.map((url) => ({
        url,
        why: 'Link YouTube: dán bản chép lời của video.',
        text: '',
      }));
      for (const [i, url] of work.entries()) {
        const kind = linkKind(url);
        if (!kind) {
          bad.push({ url, why: 'Link không hợp lệ.', text: '' });
          continue;
        }
        if (count.current >= MATERIALS_MAX) {
          bad.push({ url, why: `Đã đủ ${MATERIALS_MAX} nguồn.`, text: '' });
          continue;
        }
        setProgress(`Đang lấy nguồn ${i + 1} / ${work.length}…`);
        try {
          const m = await (kind === 'media' ? readMedia : readArticle)(url, signal);
          if (signal.aborted) break;
          count.current++;
          add(m);
        } catch (e) {
          if (signal.aborted) break;
          bad.push({ url, why: (e as Error).message, text: '' });
        }
      }
      return bad;
    };
    const done = (bad: Failed[]) => {
      setFailed(bad);
      setLinks('');
      if (tube) {
        setPanel('video');
        setVideo({ url: tube, text: '' });
        toast('Link YouTube: dán bản chép lời của video vào ô bên dưới.', 'warn');
      }
    };
    // Chỉ chép lời tệp âm mới gửi ra dịch vụ ngoài nên mới cần hỏi trước.
    if (work.some((u) => linkKind(u) === 'media')) {
      if (!ready) return toast('Admin chưa nhập khóa dịch vụ nên chưa chép lời được.', 'warn');
      call('source', run, done);
    } else
      void guard(async () => {
        const ctl = new AbortController();
        stop.current = ctl;
        setBusy('source');
        try {
          const bad = await run(ctl.signal);
          if (!ctl.signal.aborted) done(bad);
        } finally {
          setBusy(null);
        }
      });
  };
  /** "Thêm": toàn link thì lấy từ link, còn lại là một nguồn chữ dán. */
  const addTyped = () => {
    const text = links.trim();
    if (!text) return;
    if (linkLines(text).every((x) => /^https?:\/\/\S+$/i.test(x))) return fetchLinks();
    if (!room()) return full();
    add({ type: 'paste', name: 'Dán chữ', text });
    setLinks('');
  };
  const halt = () => {
    stop.current?.abort();
    cancel();
  };

  const refetch = async (m: Material) => {
    const url = m.url!;
    const media = m.type === 'media';
    if (!(await ask('Lấy lại nguồn này?', 'Chữ đang có được thay bằng chữ mới lấy.', 'Lấy lại')))
      return;
    const run = (signal: AbortSignal) => (media ? readMedia : readArticle)(url, signal);
    const done = (v: Omit<Material, 'id'>) => patch(m.id, { ...v, level: undefined });
    setProgress('Đang lấy lại…');
    if (media) return call('source', run, done);
    void guard(async () => {
      const ctl = new AbortController();
      stop.current = ctl;
      setBusy('source');
      try {
        const v = await run(ctl.signal);
        if (!ctl.signal.aborted) done(v);
      } finally {
        setBusy(null);
      }
    });
  };

  // ----- PDF, bản chép lời -----

  const choosePdf = (f: File) =>
    void guard(async () => {
      if (f.size > PDF_MAX_BYTES) throw new Error('Tệp PDF tối đa 20 MB.');
      setPdf({ name: f.name, file: await openPdf(f), page: '1' });
      setPanel('pdf');
    });
  const takePage = () => {
    if (!pdf) return;
    if (!room()) return full();
    const n = Number(pdf.page);
    if (!Number.isInteger(n) || n < 1 || n > pdf.file.pages)
      return toast(`Chọn trang từ 1 đến ${pdf.file.pages}.`, 'warn');
    setProgress('Đang chép chữ trang PDF…');
    call(
      'source',
      async (signal) => lib.readingPdf(id, await pdf.file.page(n), signal),
      (r) => {
        const name = `${pdf.name}, trang ${n}`;
        add({
          type: 'pdf',
          name,
          text: r.text,
          cite: `${pdf.name.replace(/\.pdf$/i, '')}, p. ${n}`,
        });
        setPanel(null);
      },
    );
  };
  const takeVideo = () => {
    if (!room()) return full();
    const text = stripTimes(video.text);
    if (!text) return toast('Dán bản chép lời trước.', 'warn');
    const url = video.url.trim();
    if (url && !linkKind(url)) return toast('Link video không hợp lệ.', 'warn');
    add({
      type: 'video',
      name: url ? `Video ${hostOf(url)}` : 'Bản chép lời',
      text,
      ...(url ? { cite: `Video: ${url}` } : {}),
    });
    setVideo({ url: '', text: '' });
    setPanel(null);
  };
  const punctuate = (m: Material) => {
    setProgress('Đang chia câu, đoạn…');
    call(
      'source',
      (signal) => lib.readingPunctuate(id, m.text, signal),
      (r) => setText(m.id, r.text),
    );
  };
  const estimate = (m: Material) =>
    call(
      'level',
      (signal) => lib.readingLevel(id, m.text.slice(0, TEXT_MAX), signal),
      (r) => patch(m.id, { level: r.level }),
    );

  const isOpen = (m: Material, i: number) => toggled[m.id] ?? i === 0;
  /** Hàng của một nguồn: ô chọn dùng, tên, loại, số ký tự, cảnh báo, các nút. */
  const row = (m: Material, i: number) => {
    const open = isOpen(m, i);
    // Tên nguồn PDF kèm ", trang N": trên hàng ghi số trang cạnh loại.
    const page = m.type === 'pdf' ? /^(.*), trang (\d+)$/.exec(m.name) : null;
    return (
      <div className="rd-src">
        <input
          type="checkbox"
          checked={!off.includes(m.id)}
          aria-label={`Dùng nguồn ${i + 1} để soạn`}
          data-testid="reading-pick-source"
          onChange={(e) =>
            setOff((v) => (e.target.checked ? v.filter((x) => x !== m.id) : [...v, m.id]))
          }
        />
        <b className="rd-src__name">
          {i + 1}. {page ? page[1] : m.name}
        </b>
        <span className="acc-muted rd-num">
          {MATERIAL_NAME[m.type]}
          {page ? ` trang ${page[2]}` : ''} · {grouped(m.text.length)} ký tự
        </span>
        {m.type === 'pdf' && <span className="rd-alert">AI chép, cần soát</span>}
        {m.level && (
          <span className="rd-level" data-testid="reading-level">
            {m.level} · ước lượng
          </span>
        )}
        <span className="aud-grow" />
        <button
          type="button"
          className="ui-btn rd-flat"
          aria-expanded={open}
          data-testid="reading-open"
          onClick={() => setToggled((s) => ({ ...s, [m.id]: !open }))}
        >
          {open ? 'Thu gọn' : 'Xem'}
        </button>
        <button
          type="button"
          className="ui-btn rd-flat"
          disabled={!idle || !ready || !m.text.trim()}
          data-testid="reading-estimate"
          onClick={() => estimate(m)}
        >
          {m.level ? 'Đánh giá lại' : 'Đánh giá'}
        </button>
        {m.url && (m.type === 'article' || m.type === 'media') && (
          <button
            type="button"
            className="ui-btn rd-flat"
            disabled={!idle || (m.type === 'media' && !ready)}
            data-testid="reading-refetch"
            onClick={() => void refetch(m)}
          >
            Lấy lại
          </button>
        )}
        <button
          type="button"
          className="ui-btn rd-flat"
          disabled={!idle || !m.text.trim() || m.text.length > TEXT_MAX}
          title={
            m.text.length > TEXT_MAX
              ? `Chỉ nguồn không quá ${TEXT_MAX} ký tự mới làm thẳng bài đọc`
              : undefined
          }
          data-testid="reading-use-original"
          onClick={() => onUse(m)}
        >
          Dùng nguyên
        </button>
        {m.type === 'video' && (
          <button
            type="button"
            className="ui-btn rd-flat"
            disabled={!idle || !ready || !m.text.trim()}
            data-testid="reading-punctuate"
            onClick={() => punctuate(m)}
          >
            Chia câu, đoạn
          </button>
        )}
        <button
          type="button"
          className="ui-btn rd-flat rd-flat--danger"
          disabled={!idle}
          data-testid="reading-drop"
          onClick={() => void drop(m)}
        >
          Bỏ…
        </button>
      </div>
    );
  };

  return (
    <>
      <p className="acc-row">
        <b className="rd-title">Tư liệu</b>
        <span
          className="acc-muted rd-num"
          title={`${countWords(list.map((m) => m.text).join(' '))} từ`}
          data-testid="reading-total"
        >
          {list.length} / {MATERIALS_MAX} nguồn · {grouped(total)} / {grouped(MATERIAL_TOTAL)} ký tự
        </span>
      </p>
      {over > 0 && (
        <p className="aud-error" role="alert" data-testid="reading-over">
          Tư liệu dư {over} ký tự. Bớt chữ rồi mới lưu và soạn bài được.
        </p>
      )}
      <div className="rd-addbar">
        <textarea
          className="ui-input rd-addbar__input"
          rows={1}
          aria-label="Dán link hoặc chữ (mỗi link một dòng)"
          placeholder="Dán link báo, link tệp, hoặc đoạn chữ vào đây…"
          value={links}
          data-testid="reading-links"
          data-own-undo
          onChange={(e) => setLinks(e.target.value)}
        />
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          disabled={!idle || !links.trim() || !room()}
          title={room() ? undefined : `Tối đa ${MATERIALS_MAX} nguồn`}
          data-testid="reading-get"
          onClick={addTyped}
        >
          Thêm
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!room()}
          title="Tệp PDF tối đa 20 MB; tệp không được lưu lại"
          data-testid="reading-mode-pdf"
          onClick={() => pdfInput.current?.click()}
        >
          PDF…
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          aria-expanded={panel === 'video'}
          disabled={!room()}
          data-testid="reading-mode-video"
          onClick={() => setPanel(panel === 'video' ? null : 'video')}
        >
          Bản chép lời video…
        </button>
        <input
          ref={pdfInput}
          type="file"
          hidden
          accept="application/pdf,.pdf"
          data-testid="reading-pdf"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) choosePdf(f);
          }}
        />
      </div>
      {(busy === 'source' || busy === 'level') && (
        <p className="acc-row">
          {busy === 'source' ? (
            <Running tid="reading" text={progress} onCancel={halt} />
          ) : (
            <Running tid="reading" text="Đang đánh giá…" onCancel={cancel} />
          )}
        </p>
      )}
      {panel === 'pdf' && pdf && (
        <div className="rd-add">
          <p className="acc-row">
            <span>
              {pdf.name}: {pdf.file.pages} trang
            </span>
            <label className="acc-row">
              Trang
              <input
                className="ui-input rd-page"
                type="number"
                min={1}
                max={pdf.file.pages}
                value={pdf.page}
                data-testid="reading-pdf-page"
                data-own-undo
                onChange={(e) => setPdf({ ...pdf, page: e.target.value })}
              />
            </label>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!idle || !ready}
              data-testid="reading-pdf-take"
              onClick={takePage}
            >
              Lấy trang này
            </button>
            <button type="button" className="ui-btn rd-flat" onClick={() => setPanel(null)}>
              Đóng
            </button>
          </p>
        </div>
      )}
      {panel === 'video' && (
        <div className="rd-add">
          <label className="rd-field">
            <span className="rd-field__label">Link video</span>
            <input
              className="ui-input"
              value={video.url}
              data-testid="reading-video-url"
              data-own-undo
              onChange={(e) => setVideo({ ...video, url: e.target.value })}
            />
          </label>
          <label className="rd-field">
            <span className="rd-field__label">Bản chép lời (app tự bỏ mốc giờ)</span>
            <textarea
              className="ui-input rd-links"
              rows={6}
              value={video.text}
              data-testid="reading-video-text"
              data-own-undo
              onChange={(e) => setVideo({ ...video, text: e.target.value })}
            />
          </label>
          <p className="acc-row">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!video.text.trim()}
              data-testid="reading-video-take"
              onClick={takeVideo}
            >
              Thêm bản chép lời
            </button>
            <button type="button" className="ui-btn rd-flat" onClick={() => setPanel(null)}>
              Đóng
            </button>
          </p>
        </div>
      )}
      {failed.map((f, i) => (
        <div key={f.url} className="rd-warn" data-testid="reading-failed">
          <span>
            <b>{f.url}</b>: {f.why}
          </span>
          <textarea
            className="ui-input rd-links"
            rows={3}
            aria-label={`Dán chữ của ${f.url}`}
            placeholder="Dán chữ của nguồn này"
            value={f.text}
            data-own-undo
            onChange={(e) =>
              setFailed((all) => all.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)))
            }
          />
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!f.text.trim() || !room()}
            data-testid="reading-failed-add"
            onClick={() => {
              add({
                type: 'paste',
                name: hostOf(f.url),
                text: f.text,
                ...(linkKind(f.url) ? { cite: f.url } : {}),
              });
              setFailed((all) => all.filter((_, k) => k !== i));
            }}
          >
            Thêm nguồn đã dán
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => setFailed((all) => all.filter((_, k) => k !== i))}
          >
            Đóng
          </button>
        </div>
      ))}
      {list.length <= 1 ? (
        <>
          {list[0] ? row(list[0], 0) : null}
          {(!list[0] || isOpen(list[0], 0)) && (
            <textarea
              className="ui-input rd-original rd-source-text"
              aria-label="Chữ tư liệu"
              placeholder="Chưa có nguồn nào. Gõ hoặc dán tư liệu tiếng Anh vào đây."
              value={list[0]?.text ?? ''}
              data-testid="reading-original"
              onChange={(e) => typeSingle(e.target.value)}
            />
          )}
        </>
      ) : (
        <ol className="rd-materials">
          {list.map((m, i) => (
            <li key={m.id} data-open={isOpen(m, i)} data-testid="reading-material">
              {row(m, i)}
              {isOpen(m, i) && (
                <textarea
                  className="ui-input rd-original rd-source-text"
                  aria-label={`Chữ của nguồn ${i + 1}`}
                  value={m.text}
                  data-testid="reading-material-text"
                  onChange={(e) => setText(m.id, e.target.value)}
                />
              )}
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
