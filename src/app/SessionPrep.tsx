// Chuẩn bị buổi (S1a, S1b phiên 47): các mục của buổi ngoài bài theo lộ trình (bài, tài nguyên, tệp của lớp,
// link), sắp thứ tự, bỏ mục (có hỏi); ghi chú chuẩn bị. Thêm mục qua bộ chọn chung.
import { useState } from 'react';
import { api } from '../core/apiClient';
import type { ItemKind } from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import { teach, viewItem } from './KhoBai';
import type { SessionItem } from './journeyTypes';
import { ITEM_KIND_NAME } from './journeyTypes';
import { Badge } from './OpsKit';
import { ResourcePicker, type Picked } from './ResourcePicker';

/** Mở một mục của buổi: bài app → chạy bài; tài nguyên → xem; tệp của lớp, link → thẻ mới. */
export function openItem(sid: string, cid: string, it: Pick<SessionItem, 'kind' | 'ref'>) {
  if (it.kind === 'lesson') return teach({ kind: 'course' as ItemKind, id: it.ref });
  if (it.kind === 'item') return void viewItem(it.ref);
  if (it.kind === 'link') return void window.open(it.ref, '_blank', 'noopener');
  window.open(`/api/v1/schools/${sid}/classes/${cid}/files/${it.ref}/raw`, '_blank', 'noopener');
}

/** Thêm các mục đã chọn vào buổi. */
export async function addItems(base: string, list: Picked[]) {
  let n = 0;
  for (const p of list) {
    const r = await api('POST', `${base}/items`, { kind: p.kind, ref: p.ref, title: p.title });
    if (!r.ok) toast(`${p.title}: ${r.message}`, 'error');
    else n++;
  }
  if (n) toast(`Đã thêm ${n} mục vào buổi.`);
}

export function SessionPrep({
  sid,
  cid,
  base,
  items,
  prep,
  editable,
  onChange,
}: {
  sid: string;
  cid: string;
  /** Đường API của buổi. */
  base: string;
  items: SessionItem[];
  prep: string;
  editable: boolean;
  onChange: () => void;
}) {
  const [picking, setPicking] = useState(false);
  const [note, setNote] = useState(prep);
  const move = async (i: number, d: -1 | 1) => {
    const ids = items.map((x) => x.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const r = await api('PUT', `${base}/items`, { order: ids });
    if (!r.ok) return toast(r.message, 'error');
    onChange();
  };
  const remove = async (it: SessionItem) => {
    const ok = await confirmDialog({
      title: `Bỏ "${it.title}" khỏi buổi?`,
      body: 'Chỉ bỏ khỏi buổi này; bài, tệp gốc vẫn còn.',
      confirmLabel: 'Bỏ khỏi buổi',
      danger: true,
    });
    if (!ok.ok) return;
    const r = await api('DELETE', `${base}/items/${it.id}`);
    if (!r.ok) return toast(r.message, 'error');
    onChange();
  };
  const saveNote = async () => {
    if (note.trim() === prep.trim()) return;
    const r = await api('PUT', `${base}/prep`, { text: note });
    if (!r.ok) return toast(r.message, 'error');
    toast('Đã lưu ghi chú chuẩn bị.');
    onChange();
  };
  return (
    <section className="acc-card" data-testid="panel-items">
      <div className="acc-row acc-row--between">
        <h3 className="acc-h3">Mục thêm của buổi ({items.length})</h3>
        {editable && (
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => setPicking(true)}
            data-testid="items-add"
          >
            Thêm tài nguyên, link…
          </button>
        )}
      </div>
      {items.length === 0 && (
        <p className="acc-muted">Chưa có. Thêm bài, tài nguyên thư viện, tệp của lớp hoặc link.</p>
      )}
      <ul className="ops-list">
        {items.map((it, i) => (
          <li key={it.id} data-testid="item-row">
            <span className="acc-row">
              <Badge>{ITEM_KIND_NAME[it.kind]}</Badge>
              <span>{it.title}</span>
            </span>
            <span className="acc-actions">
              <button
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => openItem(sid, cid, it)}
              >
                Mở
              </button>
              {editable && (
                <>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    aria-label={`Đưa ${it.title} lên`}
                    disabled={i === 0}
                    onClick={() => void move(i, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    aria-label={`Đưa ${it.title} xuống`}
                    disabled={i === items.length - 1}
                    onClick={() => void move(i, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    onClick={() => void remove(it)}
                  >
                    Bỏ
                  </button>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
      <label className="ops-field">
        <span className="ops-field__label">Ghi chú chuẩn bị</span>
        <textarea
          className="ui-input ops-note-input"
          value={note}
          disabled={!editable}
          placeholder="Ví dụ: in 10 phiếu, chuẩn bị loa, chia nhóm 4 em"
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => void saveNote()}
          data-testid="prep-note"
        />
      </label>
      {picking && (
        <ResourcePicker
          sources={['library', 'mine', 'class', 'link']}
          sid={sid}
          cid={cid}
          onClose={() => setPicking(false)}
          onPick={async (list) => {
            await addItems(base, list);
            onChange();
          }}
        />
      )}
    </section>
  );
}
