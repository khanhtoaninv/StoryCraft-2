// Trang một giáo viên (S2a phiên 47; Điều hành): lịch tuần, số buổi tuần / tháng, lớp chủ nhiệm, buổi đang dạy
// thay, buổi chưa chốt; "Xếp dạy thay" theo khoảng ngày (liệt kê buổi bị ảnh hưởng, gợi ý người không trùng
// giờ, chọn người cho từng buổi hoặc một người cho tất cả).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { addDays, localDate } from '../core/schedule';
import { toast } from '../ui/overlay';
import { Denied, NeedLogin, Shell } from './AccountShell';
import { whenText } from './ClassSchedule';
import { Badge, Card, Drawer, Empty, Stat, Stats } from './OpsKit';

interface Ses {
  id: string;
  classId: string;
  className: string;
  scheduledAt: number;
  minutes: number;
  status: string;
  substitute: boolean;
  substituted: boolean;
  substituteId?: string | null;
}
interface Data {
  id: string;
  name: string;
  email: string;
  homeroom: { id: string; name: string }[];
  week: Ses[];
  coveredBy: Ses[];
  subbing: Ses[];
  stale: Ses[];
  counts: { week: number; month: number };
  monday: string;
}

export function TeacherPage({ sid, uid }: { sid: string; uid: string }) {
  return <NeedLogin title="Giáo viên">{() => <TeacherIn sid={sid} uid={uid} />}</NeedLogin>;
}

function TeacherIn({ sid, uid }: { sid: string; uid: string }) {
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sub, setSub] = useState(false);
  const load = useCallback(
    () =>
      void api<Data>('GET', `/schools/${sid}/teachers/${uid}`).then((r) =>
        r.ok ? setD(r.data) : setErr(r.message),
      ),
    [sid, uid],
  );
  useEffect(load, [load]);
  if (err) return <Denied title="Giáo viên" message={err} />;
  if (!d) return <Shell title="Giáo viên">Đang tải…</Shell>;
  const row = (s: Ses) => (
    <li key={s.id} data-testid="tp-session">
      <span className="acc-row">
        <b>{whenText(s.scheduledAt)}</b> <span>Lớp {s.className}</span>
        {s.substitute && <Badge tone="warn">Dạy thay</Badge>}
        {s.substituted && <Badge>Người khác dạy thay</Badge>}
      </span>
      <a className="ui-btn ui-btn--line" href={`#/truong/${sid}/lop/${s.classId}?buoi=${s.id}`}>
        Mở buổi
      </a>
    </li>
  );
  return (
    <Shell
      title={d.name}
      sub={d.email}
      crumbs={[{ label: 'Giáo viên', href: `#/truong/${sid}/giao-vien` }]}
      actions={
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          onClick={() => setSub(true)}
          data-testid="tp-sub"
        >
          Xếp dạy thay…
        </button>
      }
    >
      <Stats>
        <Stat label="Buổi tuần này" value={d.counts.week} />
        <Stat label="Đã dạy 30 ngày" value={d.counts.month} />
        <Stat label="Lớp chủ nhiệm" value={d.homeroom.length} />
        <Stat
          label="Buổi chưa chốt"
          value={d.stale.length}
          tone={d.stale.length ? 'warn' : undefined}
        />
      </Stats>
      <div className="acc-split">
        <Card title="Lịch tuần này" testId="tp-week">
          {d.week.length ? (
            <ul className="ops-list">{d.week.map(row)}</ul>
          ) : (
            <Empty title="Tuần này không có buổi" />
          )}
        </Card>
        <Card title="Lớp chủ nhiệm">
          {d.homeroom.length ? (
            <ul className="ops-list">
              {d.homeroom.map((k) => (
                <li key={k.id}>
                  <a href={`#/truong/${sid}/lop/${k.id}`}>Lớp {k.name}</a>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="Chưa chủ nhiệm lớp nào" />
          )}
        </Card>
      </div>
      <div className="acc-split">
        <Card title={`Đang dạy thay (${d.subbing.length})`}>
          {d.subbing.length ? (
            <ul className="ops-list">{d.subbing.map(row)}</ul>
          ) : (
            <Empty title="Không dạy thay buổi nào" />
          )}
        </Card>
        <Card title={`Buổi chưa chốt (${d.stale.length})`}>
          {d.stale.length ? (
            <ul className="ops-list">{d.stale.map(row)}</ul>
          ) : (
            <Empty title="Không có" />
          )}
        </Card>
      </div>
      {d.coveredBy.length > 0 && (
        <Card title={`Buổi của lớp chủ nhiệm có người dạy thay (${d.coveredBy.length})`}>
          <ul className="ops-list">{d.coveredBy.map(row)}</ul>
        </Card>
      )}
      {sub && (
        <SubRange
          sid={sid}
          teacherId={uid}
          name={d.name}
          onClose={() => setSub(false)}
          onSaved={() => {
            setSub(false);
            load();
          }}
        />
      )}
    </Shell>
  );
}

interface Preview {
  sessions: {
    id: string;
    className: string;
    scheduledAt: number;
    minutes: number;
    substituteId: string | null;
    free: string[];
  }[];
  teachers: { id: string; name: string }[];
}

/** Xếp dạy thay theo khoảng ngày. */
function SubRange({
  sid,
  teacherId,
  name,
  onClose,
  onSaved,
}: {
  sid: string;
  teacherId: string;
  name: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [today] = useState(() => localDate(Date.now()));
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(() => addDays(today, 4));
  const [p, setP] = useState<Preview | null>(null);
  const [pick, setPick] = useState<Record<string, string>>({});
  const look = async () => {
    const r = await api<Preview>('POST', `/schools/${sid}/substitutions/range`, {
      teacherId,
      from,
      to,
    });
    if (!r.ok) return toast(r.message, 'error');
    setP(r.data);
    // Gợi ý: người rảnh đầu tiên cho từng buổi.
    setPick(
      Object.fromEntries(r.data.sessions.map((s) => [s.id, s.substituteId ?? s.free[0] ?? ''])),
    );
  };
  const all = (uid: string) =>
    p &&
    setPick(
      Object.fromEntries(
        p.sessions.map((s) => [s.id, s.free.includes(uid) ? uid : (pick[s.id] ?? '')]),
      ),
    );
  const save = async () => {
    if (!p) return;
    const r = await api<{ saved: number }>('POST', `/schools/${sid}/substitutions/range`, {
      teacherId,
      from,
      to,
      assign: p.sessions.map((s) => ({ sessionId: s.id, userId: pick[s.id] || null })),
    });
    if (!r.ok) return toast(r.message, 'error');
    toast(`Đã lưu dạy thay cho ${r.data.saved} buổi.`);
    onSaved();
  };
  const nameOf = (id: string) => p?.teachers.find((t) => t.id === id)?.name ?? '';
  return (
    <Drawer title={`Xếp dạy thay cho ${name}`} onClose={onClose} testId="sub-range" wide>
      <div className="acc-inline">
        <label className="ops-field">
          <span className="ops-field__label">Từ ngày</span>
          <input
            className="ui-input"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label className="ops-field">
          <span className="ops-field__label">Tới ngày</span>
          <input
            className="ui-input"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => void look()}
          data-testid="sub-look"
        >
          Xem buổi bị ảnh hưởng
        </button>
      </div>
      {p && p.sessions.length === 0 && <Empty title="Không có buổi chưa dạy trong khoảng này" />}
      {p && p.sessions.length > 0 && (
        <>
          <label className="acc-inline">
            <span className="acc-muted">Một người cho tất cả (buổi người đó rảnh)</span>
            <select
              className="ui-input"
              aria-label="Một người cho tất cả"
              value=""
              onChange={(e) => e.target.value && all(e.target.value)}
            >
              <option value="">Chọn…</option>
              {p.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <table className="acc-table" data-testid="sub-sessions">
            <tbody>
              {p.sessions.map((s) => (
                <tr key={s.id}>
                  <td>
                    <b>{whenText(s.scheduledAt)}</b> · lớp {s.className}
                  </td>
                  <td>
                    <select
                      className="ui-input"
                      aria-label={`Dạy thay buổi ${whenText(s.scheduledAt)}`}
                      value={pick[s.id] ?? ''}
                      onChange={(e) => setPick({ ...pick, [s.id]: e.target.value })}
                    >
                      <option value="">— Không (bỏ dạy thay)</option>
                      {p.teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                          {s.free.includes(t.id) ? '' : ' (trùng giờ)'}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="acc-muted">
                    {s.free.length ? `Rảnh: ${s.free.map(nameOf).join(', ')}` : 'Không ai rảnh'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <span className="acc-row">
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              onClick={() => void save()}
              data-testid="sub-save"
            >
              Lưu dạy thay ({p.sessions.length} buổi)
            </button>
          </span>
          <p className="acc-muted">
            Người dạy thay có quyền với buổi từ bây giờ tới 3 ngày sau buổi.
          </p>
        </>
      )}
    </Drawer>
  );
}
