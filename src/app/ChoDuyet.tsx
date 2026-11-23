// Hàng chờ duyệt chung (mốc 12 đợt 2; SPEC §11.3 bản 3.0; bảng 12.4 hàng 2): Học vụ (Admin duyệt thay) xem
// trước mục đã trình, rồi "Duyệt vào thư viện" hoặc "Đề nghị sửa" kèm ghi chú (bắt buộc). Học vụ, Admin
// không thấy dữ liệu học sinh của lớp đang dùng bài (K4).
import { useEffect, useState } from 'react';
import { KIND_NAME, type MyItem } from '../core/serverLib';
import { toast } from '../ui/overlay';
import { NeedLogin, Shell } from './AccountShell';
import { libApi } from './ctx';
import { teach, viewItem } from './KhoBai';

const day = (t: number | null | undefined) => (t ? new Date(t).toLocaleDateString('vi-VN') : '');

export function ChoDuyet() {
  return (
    <NeedLogin title="Chờ duyệt">
      {(me) =>
        me.user.academic || me.user.sysAdmin ? (
          <Queue />
        ) : (
          <Shell title="Chờ duyệt">
            <p className="acc-msg" data-testid="denied">
              Chỉ Học vụ (hoặc Admin) duyệt bài.
            </p>
          </Shell>
        )
      }
    </NeedLogin>
  );
}

function Queue() {
  const lib = libApi();
  const [list, setList] = useState<MyItem[] | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const load = () => {
    if (!lib) return;
    void lib.queue().then(
      (r) => {
        setList(r);
        setErr(null);
        if (!r.some((x) => x.id === pick)) setPick(r[0]?.id ?? null);
      },
      (e: Error) => setErr(e.message),
    );
  };
  useEffect(load, [lib]);
  const cur = list?.find((x) => x.id === pick) ?? null;
  const decide = async (decision: 'approve' | 'fix') => {
    if (!lib || !cur) return;
    if (decision === 'fix' && !note.trim())
      return toast('Đề nghị sửa cần ghi chú cho người soạn.', 'warn');
    try {
      await lib.review(cur.id, decision, note.trim());
      toast(
        decision === 'approve'
          ? `Đã duyệt "${cur.title}" vào thư viện chung.`
          : `Đã gửi đề nghị sửa "${cur.title}".`,
      );
      setNote('');
      load();
    } catch (e) {
      toast(`Không thực hiện được: ${(e as Error).message}`, 'error');
    }
  };
  return (
    <Shell title="Chờ duyệt">
      {err && (
        <p className="acc-warn" role="alert">
          {err}
        </p>
      )}
      {list === null && !err && <p className="acc-muted">Đang tải…</p>}
      {list?.length === 0 && <p className="acc-muted">Không có mục nào chờ duyệt.</p>}
      {!!list?.length && (
        <div className="acc-split">
          <ul className="acc-list" data-testid="queue-list">
            {list.map((it) => (
              <li key={it.id}>
                <button
                  type="button"
                  className="acc-tab"
                  aria-selected={it.id === pick}
                  data-testid="queue-item"
                  data-id={it.id}
                  onClick={() => setPick(it.id)}
                >
                  <b>{it.title}</b>{' '}
                  <span className="acc-muted">
                    {KIND_NAME[it.kind]} · {it.ownerName} · {day(it.submittedAt)}
                    {it.fromRev ? ` · bản sửa của bản ${it.fromRev}` : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {cur && (
            <section className="acc-card acc-form" data-testid="queue-detail">
              <h2 className="acc-h2">
                {cur.title} <span className="acc-muted">· {KIND_NAME[cur.kind]}</span>
              </h2>
              <p className="acc-muted">
                Người soạn: {cur.ownerName}. Bản {cur.rev}.
              </p>
              <div className="acc-row">
                {cur.kind === 'course' || cur.kind === 'storyline' ? (
                  <button type="button" className="ui-btn ui-btn--line" onClick={() => teach(cur)}>
                    Xem trước
                  </button>
                ) : (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    onClick={() => void viewItem(cur.id)}
                  >
                    Xem trước
                  </button>
                )}
              </div>
              <label className="acc-field">
                <span>Ghi chú cho người soạn (bắt buộc khi đề nghị sửa)</span>
                <textarea
                  className="ui-input"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  data-testid="review-note"
                />
              </label>
              <div className="acc-row">
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => void decide('fix')}
                >
                  Đề nghị sửa
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--primary"
                  onClick={() => void decide('approve')}
                >
                  Duyệt vào thư viện
                </button>
              </div>
              <p className="acc-muted">
                Học vụ và Admin không xem dữ liệu học sinh của lớp đang dùng bài (K4).
              </p>
            </section>
          )}
        </div>
      )}
    </Shell>
  );
}
