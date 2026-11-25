// Hàng chờ duyệt chung (mốc 12 đợt 2; SPEC §11.3 bản 3.0; bảng 12.4 hàng 2): Học vụ (Admin duyệt thay) xem
// trước mục đã trình, rồi "Duyệt vào thư viện" hoặc "Đề nghị sửa" kèm ghi chú (bắt buộc). Học vụ, Admin
// không thấy dữ liệu học sinh của lớp đang dùng bài (K4).
import { RunningCurricula } from './RunningCurricula';
import { useEffect, useState } from 'react';
import { KIND_NAME, type MyItem } from '../core/serverLib';
import { toast } from '../ui/overlay';
import { Denied, NeedLogin, Shell } from './AccountShell';
import { Badge, Empty, Stat, Stats } from './OpsKit';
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
          <Denied title="Chờ duyệt" message="Chỉ Học vụ (hoặc Admin) duyệt bài." />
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
  const [now] = useState(() => Date.now());
  const [kind, setKind] = useState('');
  const [owner, setOwner] = useState('');
  const [show, setShow] = useState(false);
  // Lịch sử duyệt trong phiên làm việc này (máy chủ chưa lưu lịch sử duyệt riêng).
  const [done, setDone] = useState<
    { title: string; decision: 'approve' | 'curriculum' | 'fix'; at: number; note: string }[]
  >([]);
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
  const owners = [...new Set((list ?? []).map((x) => x.ownerName))];
  const kinds = [...new Set((list ?? []).map((x) => x.kind))];
  const shown = (list ?? []).filter(
    (x) => (!kind || x.kind === kind) && (!owner || x.ownerName === owner),
  );
  const oldest = (list ?? []).reduce((m, x) => Math.min(m, x.submittedAt ?? Infinity), Infinity);
  const decide = async (decision: 'approve' | 'curriculum' | 'fix') => {
    if (!lib || !cur) return;
    if (decision === 'fix' && !note.trim())
      return toast('Đề nghị sửa cần ghi chú cho người soạn.', 'warn');
    try {
      await lib.review(cur.id, decision, note.trim());
      toast(
        decision === 'approve'
          ? `Đã duyệt "${cur.title}": Công khai.`
          : decision === 'curriculum'
            ? `Đã duyệt "${cur.title}": chỉ Theo giáo trình.`
            : `Đã gửi đề nghị sửa "${cur.title}".`,
      );
      setDone([{ title: cur.title, decision, at: Date.now(), note: note.trim() }, ...done]);
      setNote('');
      setShow(false);
      load();
    } catch (e) {
      toast(`Không thực hiện được: ${(e as Error).message}`, 'error');
    }
  };
  return (
    <Shell title="Chờ duyệt">
      <RunningCurricula />
      {err && (
        <p className="acc-warn" role="alert">
          {err}
        </p>
      )}
      {list === null && !err && <p className="acc-muted">Đang tải…</p>}
      {list && (
        <Stats>
          <Stat label="Đang chờ duyệt" value={list.length} testId="queue-count" />
          <Stat label="Bài giảng" value={list.filter((x) => x.kind === 'course').length} />
          <Stat label="Bản sửa của bài cũ" value={list.filter((x) => x.fromRev).length} />
          <Stat
            label="Chờ lâu nhất"
            value={
              Number.isFinite(oldest)
                ? `${Math.max(0, Math.floor((now - oldest) / 86_400_000))} ngày`
                : '—'
            }
          />
        </Stats>
      )}
      {list?.length === 0 && (
        <Empty title="Không có mục nào chờ duyệt" hint="Bài giáo viên trình duyệt sẽ hiện ở đây." />
      )}
      {!!list?.length && (
        <div className="acc-split">
          <div className="acc-card">
            <div className="acc-row">
              <select
                className="ui-input ops-table__filter"
                aria-label="Lọc theo loại"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
              >
                <option value="">Loại: tất cả</option>
                {kinds.map((k) => (
                  <option key={k} value={k}>
                    {KIND_NAME[k]}
                  </option>
                ))}
              </select>
              <select
                className="ui-input ops-table__filter"
                aria-label="Lọc theo người soạn"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
              >
                <option value="">Người soạn: tất cả</option>
                {owners.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <ul className="acc-list" data-testid="queue-list">
              {shown.map((it) => (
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
          </div>
          {cur && (
            <section className="acc-card acc-form" data-testid="queue-detail">
              <h2 className="acc-h2">
                {cur.title} <span className="acc-muted">· {KIND_NAME[cur.kind]}</span>
              </h2>
              <p className="acc-muted">
                Người soạn: {cur.ownerName}. Bản {cur.rev}.
              </p>
              <div className="acc-row">
                {cur.fromRev ? (
                  <Badge tone="info">Bản sửa của bản {cur.fromRev}</Badge>
                ) : (
                  <Badge>Bài mới</Badge>
                )}
                {cur.kind === 'course' && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    onClick={() => setShow(!show)}
                    data-testid="queue-inline"
                  >
                    {show ? 'Ẩn xem trước' : 'Xem trước ngay đây'}
                  </button>
                )}
                {cur.kind === 'course' || cur.kind === 'storyline' ? (
                  <button type="button" className="ui-btn ui-btn--line" onClick={() => teach(cur)}>
                    Xem trước toàn màn hình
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
              {show && cur.kind === 'course' && (
                <iframe
                  className="ops-preview"
                  title={`Xem trước ${cur.title}`}
                  src={`${location.pathname}#/play/${encodeURIComponent(cur.id)}`}
                />
              )}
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
                  className="ui-btn ui-btn--line"
                  data-testid="review-curriculum"
                  onClick={() => void decide('curriculum')}
                >
                  Duyệt chỉ Theo giáo trình
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--primary"
                  onClick={() => void decide('approve')}
                >
                  Duyệt, hiện Công khai
                </button>
              </div>
              <p className="acc-muted">
                Học vụ và Admin không xem dữ liệu học sinh của lớp đang dùng bài (K4).
              </p>
            </section>
          )}
        </div>
      )}
      {done.length > 0 && (
        <section className="acc-card" data-testid="review-history">
          <h2 className="acc-h2">Đã xử lý trong lần làm việc này</h2>
          <ul className="ops-list">
            {done.map((d, i) => (
              <li key={i}>
                <span>
                  <b>{d.title}</b>
                  {d.note && <span className="acc-muted"> · "{d.note}"</span>}
                </span>
                <span className="acc-row">
                  <Badge tone={d.decision === 'fix' ? 'warn' : 'ok'}>
                    {d.decision === 'approve'
                      ? 'Công khai'
                      : d.decision === 'curriculum'
                        ? 'Theo giáo trình'
                        : 'Đề nghị sửa'}
                  </Badge>
                  <span className="acc-muted">{new Date(d.at).toLocaleTimeString('vi-VN')}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Shell>
  );
}
