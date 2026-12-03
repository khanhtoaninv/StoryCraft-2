// Hộp "Thêm bài HTML" (SPEC §16c; bản phác docs/ban-phac/html/ban-phac-html.html mục 1): một loại HTML, ba nguồn:
// zip (cả thư mục của bài), một tệp .html lẻ, hoặc link dán vào. Gói nhiều tệp HTML không có tên chuẩn thì
// người tải chọn tệp khởi chạy. Rộng 400 px như mọi hộp thoại (SPEC §9).
import { useState } from 'react';
import { standardEntry } from '../core/storyline';
import { FilePick } from '../ui/FilePick';
import { readHtmlPack, type HtmlPack } from './storylineUpload';
import './account.css';

/** Kết quả bấm "Thêm": nguồn link (`url`) hoặc gói đã đọc kèm tệp khởi chạy đã chọn. */
export type HtmlAdd =
  { title: string; url: string } | { title: string; pack: HtmlPack & { entry: string } };

const baseName = (n: string) => n.replace(/\.(zip|html?)$/i, '');
const OK_FILE = /\.(zip|html?)$/i;

export function HtmlAddDialog({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (v: HtmlAdd) => void;
}) {
  const [source, setSource] = useState<'file' | 'link'>('file');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [pack, setPack] = useState<HtmlPack | null>(null);
  const [entry, setEntry] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  /** Đang kéo tệp qua hộp. */
  const [over, setOver] = useState(false);
  const [fileName, setFileName] = useState('');

  const pick = async (f: File | undefined) => {
    setPack(null);
    setEntry(null);
    setError('');
    setFileName(f?.name ?? '');
    if (!f) return;
    setReading(true);
    try {
      const p = await readHtmlPack(f);
      setPack(p);
      setEntry(p.entry);
      if (!title.trim()) setTitle(baseName(f.name));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setReading(false);
    }
  };

  /** Tệp kéo thả vào hộp: chỉ nhận một tệp .zip / .html, rồi đọc như khi bấm chọn tệp. */
  const drop = (list: FileList) => {
    setSource('file');
    if (list.length !== 1) {
      setPack(null);
      setEntry(null);
      setError('Chỉ thả một tệp mỗi lần.');
      return;
    }
    const f = list[0];
    if (!OK_FILE.test(f.name)) {
      setPack(null);
      setEntry(null);
      setError('Chỉ nhận tệp .zip hoặc .html.');
      return;
    }
    void pick(f);
  };

  const linkOk = /^https?:\/\/[^\s]+$/i.test(url.trim());
  const ready =
    title.trim() && (source === 'link' ? linkOk : !!pack && !!entry && !reading && !error);
  const submit = () => {
    if (!ready) return;
    if (source === 'link') onAdd({ title: title.trim(), url: url.trim() });
    else if (pack && entry) onAdd({ title: title.trim(), pack: { ...pack, entry } });
  };
  const needPick =
    !!pack && !standardEntry(pack.files.map((f) => f.path)) && pack.candidates.length > 1;

  return (
    <div
      className="ui-backdrop"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') onClose();
      }}
    >
      <div
        className="ui-dialog html-dlg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="html-dlg-title"
        data-testid="html-add"
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes('Files')) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
        }}
        onDrop={(e) => {
          if (!e.dataTransfer.types.includes('Files')) return;
          e.preventDefault();
          setOver(false);
          drop(e.dataTransfer.files);
        }}
      >
        <h2 id="html-dlg-title" className="ui-dialog__title">
          Thêm bài HTML
        </h2>
        <div className="html-dlg__src" role="group" aria-label="Nguồn bài">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            aria-pressed={source === 'file'}
            onClick={() => setSource('file')}
          >
            Tệp zip hoặc .html
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            aria-pressed={source === 'link'}
            onClick={() => setSource('link')}
            data-testid="html-src-link"
          >
            Link
          </button>
        </div>

        {source === 'file' ? (
          <div
            className={`ui-dialog__field html-dlg__drop${over ? ' is-over' : ''}`}
            data-testid="html-drop"
          >
            <span>Tệp</span>
            <p className="html-dlg__hint">Kéo tệp zip hoặc .html thả vào đây, hoặc bấm chọn tệp.</p>
            <FilePick
              accept=".zip,.html,.htm"
              testId="html-file"
              name={fileName}
              onFile={(f) => void pick(f ?? undefined)}
            />
            <small className="acc-muted">
              Zip: nén cả thư mục của bài, đường dẫn tương đối, tên tệp không dấu, không cách.
            </small>
          </div>
        ) : (
          <label className="ui-dialog__field">
            <span>Địa chỉ trang (https://…)</span>
            <input
              className="ui-input"
              type="text"
              autoComplete="off"
              placeholder="https://"
              value={url}
              data-testid="html-url"
              onChange={(e) => setUrl(e.target.value)}
            />
            <small className="acc-muted">
              Trang không cho nhúng vào khung sẽ không hiện được; khi đó dùng "Mở ở tab mới".
            </small>
          </label>
        )}

        {reading && <p className="acc-muted">Đang đọc tệp…</p>}
        {error && (
          <p className="acc-warn" role="alert">
            {error}
          </p>
        )}

        {source === 'file' && pack && (
          <div className="html-dlg__pack" data-testid="html-pack">
            <p className="acc-muted">
              {pack.files.length} tệp.{' '}
              {needPick
                ? `Có ${pack.candidates.length} tệp HTML, chọn tệp mở bài:`
                : `Tệp mở bài: ${entry ?? ''}`}
            </p>
            {needPick && (
              <ul className="html-dlg__list" role="radiogroup" aria-label="Tệp mở bài">
                {pack.candidates.map((c) => (
                  <li key={c}>
                    <label className={entry === c ? 'is-on' : ''}>
                      <input
                        type="radio"
                        name="html-entry"
                        checked={entry === c}
                        onChange={() => setEntry(c)}
                      />
                      <span title={c}>{c}</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {pack.warnings.map((w) => (
              <p key={w} className="html-dlg__warn">
                {w}
              </p>
            ))}
          </div>
        )}

        <label className="ui-dialog__field">
          <span>Tên bài</span>
          <input
            className="ui-input"
            type="text"
            autoComplete="off"
            value={title}
            data-testid="html-title"
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </label>

        <div className="ui-dialog__actions">
          <button type="button" className="ui-btn ui-btn--soft" onClick={onClose}>
            Thôi
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!ready}
            onClick={submit}
            data-testid="html-add-ok"
          >
            Thêm bài
          </button>
        </div>
      </div>
    </div>
  );
}
