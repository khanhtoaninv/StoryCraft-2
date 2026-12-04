// Trang buổi, tab BTVN (bản phác `docs/ban-phac/mo-13a/tab-btvn.html`): thẻ thống kê của bài về nhà đã giao ở buổi
// trước (đã nộp, đã chấm, điểm trung bình, cột phân bố điểm), bên dưới mỗi em một hàng. Chỉ xem; ghi trạng thái và
// điểm ở tab Hoạt động. Chấm bài làm trên ảnh là mốc 13b.
import { useState } from 'react';
import { fmtScore, hwStats, hwText, submitted, type Stu } from '../teach/teachLogic';
import type { BookRow } from './sessionBook';

const BIN = ['0–1', '2–3', '4–5', '6–7', '8–9', '10'];

export function SessionHomework({
  rows,
  homework,
  taught,
}: {
  rows: BookRow[] | null;
  /** Bài về nhà giao ở buổi trước (chữ), nếu có. */
  homework: string | null;
  taught: boolean;
}) {
  const [open, setOpen] = useState(true);
  if (!taught)
    return (
      <section className="acc-card" data-testid="hw-not-taught">
        <p className="acc-muted">Buổi chưa dạy: chưa có BTVN để xem.</p>
      </section>
    );
  if (!rows) return <p className="acc-muted">Đang tải…</p>;
  const stu: Stu[] = rows.map((r) => ({
    id: r.studentId,
    name: r.name,
    birth: '',
    att: r.att,
    hw: r.hw?.state ?? null,
    hwScore: r.homeworkScore ?? r.hw?.score ?? null,
  }));
  const given = stu.some((s) => s.hw !== null);
  if (!homework?.trim() && !given)
    return (
      <section className="acc-card" data-testid="hw-empty">
        <p className="acc-muted">Buổi này chưa có BTVN. Bài về nhà ghi ở tab Hoạt động.</p>
      </section>
    );
  const st = hwStats(stu);
  const title = homework?.split('\n')[0]?.slice(0, 80) || 'Bài về nhà buổi trước';
  const top = Math.max(1, ...st.bins);
  return (
    <div className="hw-tab" data-testid="tab-btvn">
      <section className="hw-card acc-card" data-testid="hw-card">
        <button
          type="button"
          className="hw-card__head"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="hw-card__title">
            <b>{title}</b>
            <span className="acc-muted">
              Giao ở buổi trước · {st.sub}/{stu.length} đã nộp
            </span>
          </span>
          <span aria-hidden="true">{open ? '⌃' : '⌄'}</span>
        </button>
        {open && (
          <>
            <div className="hw-stats">
              <div className="hw-stat">
                <b>
                  {st.sub}/{stu.length}
                </b>
                <span className="acc-muted">đã nộp</span>
              </div>
              <div className="hw-stat">
                <b>{st.graded}</b>
                <span className="acc-muted">đã chấm</span>
              </div>
              <div className="hw-stat">
                <b>{st.avg == null ? '–' : fmtScore(st.avg)}</b>
                <span className="acc-muted">điểm TB</span>
              </div>
            </div>
            <div className="hw-hist" aria-hidden="true">
              {st.bins.map((n, i) => (
                <i
                  key={BIN[i]}
                  style={{ height: `${Math.max(4, Math.round((n / top) * 48))}px` }}
                />
              ))}
            </div>
            <div className="hw-hist__lb acc-muted" aria-hidden="true">
              {BIN.map((b) => (
                <span key={b}>{b}</span>
              ))}
            </div>
          </>
        )}
      </section>
      <h3 className="acc-h3">
        Học sinh{' '}
        <span className="hw-pill">
          {st.sub}/{stu.length} đã nộp
        </span>
      </h3>
      <ul className="hw-list">
        {stu.map((s) => (
          <li
            key={s.id}
            className={submitted(s) ? 'hw-row' : 'hw-row hw-row--no'}
            data-testid="hw-row"
          >
            <span className="hw-row__name">{s.name}</span>
            <b>{submitted(s) && s.hwScore != null ? fmtScore(s.hwScore) : ''}</b>
            <span className="acc-muted">{submitted(s) && s.hwScore != null ? '' : hwText(s)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
