// Nhật ký truy cập của trường (mốc 11 đợt 8; KIEN-TRUC 4.2, 7.1; S0 phiên 47): Điều hành xem cả trường, giáo
// viên xem phần nói về mình. Chỉ đọc (nhật ký chỉ ghi thêm). Viết bằng lời, gộp lượt trùng trong 10 phút, lọc
// theo người / ngày / học sinh.
import { useEffect, useMemo, useState } from 'react';
import { api } from '../core/apiClient';
import { localDate } from '../core/schedule';
import { filterLog, groupLog, type LogEntry } from './accessLogText';
import { NeedLogin, Shell } from './AccountShell';

export function AccessLog({ sid }: { sid: string }) {
  return <NeedLogin title="Nhật ký truy cập">{() => <AccessLogIn sid={sid} />}</NeedLogin>;
}

function AccessLogIn({ sid }: { sid: string }) {
  const [rows, setRows] = useState<LogEntry[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [user, setUser] = useState('');
  const [date, setDate] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    void api<LogEntry[]>('GET', `/schools/${sid}/access-log?limit=1000`).then((r) =>
      r.ok ? setRows(r.data) : setErr(r.message),
    );
  }, [sid]);
  const lines = useMemo(() => groupLog(rows ?? []), [rows]);
  const people = useMemo(() => [...new Set(lines.map((l) => l.userName))].sort(), [lines]);
  const shown = filterLog(lines, { user, date, q }, localDate);
  return (
    <Shell
      title="Nhật ký truy cập"
      crumbs={[{ label: 'Trường', href: `#/truong/${sid}` }]}
      sub="Ai đã xem, in, xóa gì. Lượt trùng trong 10 phút được gộp."
    >
      {err && <p className="acc-warn">{err}</p>}
      {!err && !rows && <p className="acc-muted">Đang tải…</p>}
      {rows && (
        <section className="acc-card">
          <div className="acc-inline" data-testid="log-filters">
            <select
              className="ui-input"
              aria-label="Lọc theo người"
              value={user}
              onChange={(e) => setUser(e.target.value)}
            >
              <option value="">Mọi người</option>
              {people.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              className="ui-input"
              type="date"
              aria-label="Lọc theo ngày"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <input
              className="ui-input"
              type="search"
              aria-label="Lọc theo học sinh"
              placeholder="Tên học sinh, lớp…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              data-testid="log-search"
            />
          </div>
          {shown.length ? (
            <ul className="ops-list" data-testid="access-log">
              {shown.map((r) => (
                <li key={r.id} data-action={r.action} data-testid="log-line">
                  <span>
                    {r.text}
                    {r.times > 1 && <span className="acc-muted"> ({r.times} lượt)</span>}
                  </span>
                  <span className="acc-muted">{new Date(r.at).toLocaleString('vi-VN')}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="acc-muted">Không có dòng nào.</p>
          )}
        </section>
      )}
    </Shell>
  );
}
