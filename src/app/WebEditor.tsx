// Vùng sửa của Link, HTML (SPEC §11.8, §11.6 bảng "Sửa"): chỉ tên (ở thanh đầu), địa chỉ hoặc "Đổi tệp", và thông
// tin (mô tả, tag). Không có vùng sửa trên khung.
import { useEffect, useRef, useState } from 'react';
import { standardEntry } from '../core/storyline';
import type { ItemInfo, WebDraftView } from '../core/serverLib';
import { guard } from './resourceActions';
import type { DraftEditorProps } from './DraftEdit';
import { Card } from './OpsKit';
import { ResourceInfoForm } from './ResourceInfo';
import { readHtmlPack, uploadFiles, type HtmlPack } from './storylineUpload';
import { URL_MSG, withPack, type WebDraft } from './webDraft';
import { isWebUrl } from '../core/draftKit';
import { size } from './resourceText';
import './account.css';
import './ops.css';

type Props = DraftEditorProps<WebDraftView, WebDraft>;

/** Gói vừa đọc, chờ người dùng chọn tệp mở bài (nếu gói không có tên chuẩn) rồi dùng. */
interface Reading {
  name: string;
  pack: HtmlPack;
  entry: string | null;
}

export function WebEditor({ lib, id, view, draft, setDraft, locked }: Props) {
  const [item, setItem] = useState<ItemInfo | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let off = false;
    void lib.item(id).then(
      (it) => !off && setItem(it),
      () => undefined,
    );
    return () => {
      off = true;
    };
  }, [lib, id, round]);

  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  const pick = (f: File) =>
    void guard(async () => {
      setError('');
      setBusy('Đang đọc…');
      try {
        const pack = await readHtmlPack(f);
        setReading({ name: f.name, pack, entry: pack.entry });
      } catch (e) {
        setReading(null);
        setError((e as Error).message);
      } finally {
        setBusy(null);
      }
    });

  const use = () =>
    void guard(async () => {
      if (!reading?.entry) return;
      const { pack, entry } = reading;
      setError('');
      try {
        await uploadFiles(lib, pack.files, (d, n) =>
          setBusy(n ? `Đang tải lên ${d}/${n} tệp…` : 'Đang ghi…'),
        );
        setDraft((d) =>
          withPack(d, {
            entry,
            files: pack.files.map(({ path, hash, size: s, mime }) => ({
              path,
              hash,
              size: s,
              mime,
            })),
          }),
        );
        setReading(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(null);
      }
    });

  const needPick =
    !!reading &&
    !standardEntry(reading.pack.files.map((f) => f.path)) &&
    reading.pack.candidates.length > 1;
  const bad = !draft.packed && !!draft.url.trim() && !isWebUrl(draft.url);

  return (
    <div className="res-main edit-page" data-testid="web-edit">
      <fieldset className="edit-lock" disabled={locked} data-testid="edit-fields">
        {draft.packed ? (
          <Card title="Tệp" testId="edit-file-card">
            <p data-testid="web-pack">
              {draft.shown
                ? `${draft.shown.count} tệp · ${size(draft.shown.size)} · mở bài: ${draft.shown.entry}`
                : 'Chưa có tệp.'}
            </p>
            {draft.pack && (
              <p className="acc-muted" data-testid="web-pack-new">
                Gói mới, chưa áp dụng. Bài đang dùng giữ gói cũ đến khi bạn "Thoát".
              </p>
            )}
            <p className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!!busy}
                data-testid="edit-replace"
                onClick={() => input.current?.click()}
              >
                Đổi tệp…
              </button>
              <input
                ref={input}
                type="file"
                hidden
                accept=".zip,.html,.htm"
                data-testid="edit-replace-file"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) pick(f);
                }}
              />
            </p>
            {busy && (
              <p className="acc-muted" role="status" data-testid="web-busy">
                {busy}
              </p>
            )}
            {error && (
              <p className="acc-warn" role="alert" data-testid="web-error">
                {error}
              </p>
            )}
            {reading && (
              <div data-testid="web-reading">
                <p className="acc-muted">
                  {reading.name}: {reading.pack.files.length} tệp.{' '}
                  {needPick
                    ? `Có ${reading.pack.candidates.length} tệp HTML, chọn tệp mở bài:`
                    : `Tệp mở bài: ${reading.entry ?? ''}`}
                </p>
                {needPick && (
                  <ul className="html-dlg__list" role="radiogroup" aria-label="Tệp mở bài">
                    {reading.pack.candidates.map((c) => (
                      <li key={c}>
                        <label className={reading.entry === c ? 'is-on' : ''}>
                          <input
                            type="radio"
                            name="web-entry"
                            checked={reading.entry === c}
                            onChange={() => setReading({ ...reading, entry: c })}
                          />
                          <span title={c}>{c}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
                {reading.pack.warnings.map((w) => (
                  <p key={w} className="html-dlg__warn">
                    {w}
                  </p>
                ))}
                <p className="acc-row">
                  <button
                    type="button"
                    className="ui-btn ui-btn--primary"
                    disabled={!reading.entry || !!busy}
                    data-testid="web-pack-use"
                    onClick={use}
                  >
                    Dùng gói này
                  </button>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    disabled={!!busy}
                    onClick={() => setReading(null)}
                  >
                    Thôi
                  </button>
                </p>
              </div>
            )}
          </Card>
        ) : (
          <Card title="Địa chỉ" testId="web-url-card">
            <label className="ops-field">
              <span className="ops-field__label">
                {view.kind === 'link' ? 'Địa chỉ link (https://…)' : 'Địa chỉ trang (https://…)'}
              </span>
              <input
                className="ui-input"
                type="text"
                autoComplete="off"
                placeholder="https://"
                maxLength={2000}
                aria-invalid={bad}
                value={draft.url}
                data-testid="web-url"
                onChange={(e) => {
                  const url = e.target.value;
                  setDraft((d) => ({ ...d, url }));
                }}
              />
            </label>
            {bad && (
              <p className="acc-warn" role="alert" data-testid="web-url-bad">
                {URL_MSG}
              </p>
            )}
            {view.kind === 'storyline' && (
              <p className="acc-muted">
                Trang không cho nhúng vào khung sẽ không hiện được; khi đó dùng "Mở ở tab mới".
              </p>
            )}
          </Card>
        )}
        <Card title="Thông tin" testId="web-info-card">
          {/* Mô tả, tag lưu thẳng bằng nút "Lưu" của thẻ; Ctrl+Z trong thẻ này là của ô đang gõ. */}
          <div data-own-undo>
            {item ? (
              <ResourceInfoForm
                key={`${item.id}:${round}:${JSON.stringify([item.description, item.grade, item.topic, item.minutes, item.tags])}`}
                lib={lib}
                item={item}
                noTitle
                onSaved={() => setRound((n) => n + 1)}
              />
            ) : (
              <p className="acc-muted">Đang tải…</p>
            )}
          </div>
        </Card>
      </fieldset>
    </div>
  );
}
