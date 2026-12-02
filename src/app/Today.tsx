// Trang Lịch dạy của giáo viên (mốc 12 đợt 7; kế hoạch "Lịch dạy và Trang buổi"): trang đầu khi giáo viên đăng
// nhập. Từ trên xuống: Buổi tới → Việc tồn (lời nhắc của Vận hành, bài cần sửa, báo cáo chưa viết, buổi chưa
// chốt) → lịch tuần / tháng của mọi trường, mọi lớp (chủ nhiệm, dạy thay). Mỗi ca một thẻ cao bằng nhau, nút
// "Chuẩn bị" (chưa dạy, chưa chuẩn bị) hoặc "Xem"; bấm mở Trang buổi.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import {
  addDays,
  atLocal,
  localDate,
  localTime,
  localWeekday,
  mondayOf,
  MODE_NAME,
  WEEKDAY_NAME,
} from '../core/schedule';
import { Icon } from '../ui/Icon';
import { toast } from '../ui/overlay';
import { NeedLogin, Shell } from './AccountShell';
import { lessonText, whenText, type SessionView } from './ClassSchedule';
import { ClassWeek, classHash, StatusMark } from './ClassWeek';
import { Badge, SoonList } from './OpsKit';
import { SessionCreate } from './SessionCreate';
import { SessionPanel } from './SessionPanel';
import { sessionHash } from './sessionLinks';
import { startAndTeach } from './TeachShell';

export interface WeekSession extends SessionView {
  schoolId: string;
  schoolName: string;
  className: string;
  role: 'homeroom' | 'substitute';
  joinCode: string | null;
  /** Đã có Lesson Plan, nội dung, mục hoặc sản phẩm. */
  prepared?: boolean;
}
interface Week {
  from: string;
  days: number;
  now: number;
  sessions: (WeekSession & { teacherId?: string | null })[];
  pending: WeekSession[];
  /** Buổi đã dạy chưa viết báo cáo. */
  unreported?: WeekSession[];
  needsFix: { id: string; title: string; kind: string; note: string | null }[];
  /** Nhắc nhở của Vận hành (S2a). */
  notices?: {
    id: string;
    schoolId: string;
    text: string;
    at: number;
    sessionId: string | null;
    classId: string | null;
  }[];
}

const full = (d: string) => d.split('-').reverse().join('/');
const dayText = (date: string) =>
  `${WEEKDAY_NAME[localWeekday(atLocal(date, '12:00'))]} ${full(date)}`;
const hashOf = (s: WeekSession) => sessionHash(s.schoolId, s.classId!, s.id);
/** Nút của ca: chưa dạy và chưa chuẩn bị thì "Chuẩn bị", còn lại "Xem". */
const toPrepare = (s: WeekSession) => s.status === 'planned' && !s.prepared;
const stateText = (s: WeekSession) =>
  s.status === 'cancelled'
    ? 'Nghỉ'
    : s.status === 'live'
      ? 'Đang dạy'
      : s.status === 'done'
        ? 'Đã dạy'
        : s.prepared
          ? 'Đã chuẩn bị'
          : 'Chưa chuẩn bị';
const stateKey = (s: WeekSession) =>
  s.status === 'planned' ? (s.prepared ? 'ready' : 'todo') : s.status;

export function Today() {
  return <NeedLogin title="Lịch dạy">{() => <Schedule />}</NeedLogin>;
}

function Schedule() {
  const [today] = useState(() => localDate(Date.now()));
  const [soon, setSoon] = useState<Week | null>(null);
  const load = useCallback(
    () =>
      void api<Week>('GET', `/me/week?from=${today}&days=14`).then((r) => {
        if (r.ok) setSoon(r.data);
        else toast(r.message, 'error');
      }),
    [today],
  );
  useEffect(load, [load]);
  // Buổi tới: buổi đang dạy; không có thì buổi chưa dạy gần nhất chưa qua giờ.
  const next = soon
    ? (soon.sessions.find((s) => s.status === 'live') ??
      soon.sessions.find(
        (s) => s.status === 'planned' && (s.scheduledAt ?? 0) + s.minutes * 60_000 >= soon.now,
      ) ??
      null)
    : undefined;

  return (
    <Shell title="Lịch dạy" sub={<span data-testid="today-date">{dayText(today)}</span>}>
      <section className="acc-card today-near" data-testid="today-near">
        <h2 className="acc-h2">{next?.status === 'live' ? 'Đang dạy' : 'Buổi tới'}</h2>
        {next === undefined && <p className="acc-muted">Đang tải…</p>}
        {next === null && <p className="acc-muted">Chưa có buổi nào trong 14 ngày tới.</p>}
        {next && (
          <div className="acc-row acc-row--between" data-testid="today-session" data-id={next.id}>
            <span data-testid="today-lesson">
              <b>{whenText(next.scheduledAt)}</b> · Lớp {next.className}
              <span className="acc-muted">
                {' '}
                · {next.schoolName} · {lessonText(next)}
              </span>{' '}
              {next.role === 'substitute' && <span className="acc-chip">Dạy thay</span>}
            </span>
            <span className="acc-actions">
              {next.status === 'live' && (
                <button
                  type="button"
                  className="ui-btn ui-btn--primary"
                  onClick={() => void startAndTeach(next.schoolId, next.classId!, next.id, true)}
                >
                  Vào dạy
                </button>
              )}
              <a
                className={
                  next.status === 'live' ? 'ui-btn ui-btn--line' : 'ui-btn ui-btn--primary'
                }
                href={hashOf(next)}
                data-testid="today-next-open"
              >
                {toPrepare(next) ? 'Chuẩn bị' : 'Xem'}
              </a>
            </span>
          </div>
        )}
      </section>
      {soon && <Backlog week={soon} onChange={load} />}
      <Calendar today={today} />
      <SoonList
        items={[
          ['Cảnh báo sớm (vắng liền, bỏ bài, điểm giảm) và báo cáo đến hạn', 'Mốc 15'],
          ['Đề cử phụ đạo', 'Mốc 16'],
        ]}
      />
    </Shell>
  );
}

/** Việc tồn: lời nhắc, bài cần sửa, báo cáo chưa viết, buổi đã qua chưa chốt. */
function Backlog({ week, onChange }: { week: Week; onChange: () => void }) {
  const notices = week.notices ?? [];
  const unreported = week.unreported ?? [];
  // Luồng duyệt tạm bỏ: không còn "Bài cần sửa".
  // Bài bị trả lại hiện ở "Của tôi" của Thư viện, chưa vào Việc tồn.
  const needsFix: typeof week.needsFix = [];
  const count = needsFix.length + week.pending.length + notices.length + unreported.length;
  if (!count)
    return (
      <section className="acc-card" data-testid="today-backlog-empty">
        <h2 className="acc-h2">Việc tồn</h2>
        <p className="acc-muted">Không còn việc tồn.</p>
      </section>
    );
  const done = async (n: (typeof notices)[number]) => {
    const r = await api('POST', `/schools/${n.schoolId}/notices/${n.id}/done`);
    if (!r.ok) return toast(r.message, 'error');
    onChange();
  };
  return (
    <section className="acc-card" data-testid="today-backlog">
      <h2 className="acc-h2">Việc tồn ({count})</h2>
      <ul className="ops-list today-backlog">
        {notices.map((n) => (
          <li key={n.id} data-testid="backlog-notice">
            <span className="acc-row">
              <Badge tone="warn">Vận hành nhắc</Badge>
              <span>{n.text}</span>
            </span>
            <span className="acc-actions">
              {n.sessionId && n.classId && (
                <a
                  className="ui-btn ui-btn--line"
                  href={sessionHash(n.schoolId, n.classId, n.sessionId)}
                >
                  Xử lý
                </a>
              )}
              <button type="button" className="ui-btn ui-btn--line" onClick={() => void done(n)}>
                Đã xong
              </button>
            </span>
          </li>
        ))}
        {needsFix.map((f) => (
          <li key={f.id} data-testid="backlog-fix">
            <span className="acc-row">
              <Badge tone="warn">Bài cần sửa</Badge>
              <span>
                "<b>{f.title}</b>"
                {f.note ? <span className="acc-muted"> · Học vụ: "{f.note}"</span> : ''}
              </span>
            </span>
            <a className="ui-btn ui-btn--line" href="#/kho/cua-toi">
              Sửa ở Của tôi
            </a>
          </li>
        ))}
        {unreported.map((s) => (
          <li key={s.id} data-testid="backlog-report">
            <span className="acc-row">
              <Badge tone="warn">Chưa viết báo cáo</Badge>
              <span>
                Buổi {whenText(s.scheduledAt)} · lớp {s.className}
                <span className="acc-muted"> · {s.schoolName}</span>
              </span>
            </span>
            <a
              className="ui-btn ui-btn--line"
              href={sessionHash(s.schoolId, s.classId!, s.id, 'bao-cao')}
            >
              Viết
            </a>
          </li>
        ))}
        {week.pending.map((s) => (
          <li key={s.id} data-testid="backlog-session">
            <span className="acc-row">
              <Badge tone={s.status === 'live' ? 'bad' : 'warn'}>
                {s.status === 'live' ? 'Chưa kết thúc' : 'Chưa chốt'}
              </Badge>
              <span>
                Buổi {whenText(s.scheduledAt)} · lớp {s.className}
                <span className="acc-muted"> · {s.schoolName}</span>
              </span>
            </span>
            <a className="ui-btn ui-btn--line" href={hashOf(s)}>
              {s.status === 'live' ? 'Xử lý' : 'Ghi sổ bù'}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Thứ 2 đầu lưới tháng và tên tháng chứa `month` (`YYYY-MM-01`). */
const monthStart = (date: string) => `${date.slice(0, 7)}-01`;
const shiftMonth = (first: string, by: number) => monthStart(addDays(first, by > 0 ? 32 : -1));

/** Lịch dạy: mặc định theo tuần, chuyển được sang tháng. */
function Calendar({ today }: { today: string }) {
  const [view, setView] = useState<'week' | 'month'>('week');
  const [monday, setMonday] = useState(() => mondayOf(today));
  const [month, setMonth] = useState(() => monthStart(today));
  const [data, setData] = useState<Week | null>(null);
  const [making, setMaking] = useState<WeekSession | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const from = view === 'week' ? monday : mondayOf(month);
  const count = view === 'week' ? 7 : 42;
  useEffect(() => {
    let stale = false;
    void api<Week>('GET', `/me/week?from=${from}&days=${count}`).then(
      (r) => !stale && r.ok && setData(r.data),
    );
    return () => {
      stale = true;
    };
  }, [from, count, nonce]);
  const sessions = data?.from === from && data.days === count ? data.sessions : [];
  const open = sessions.find((s) => s.id === openId) ?? null;
  const schools = new Set(sessions.map((s) => s.schoolId)).size;
  const days = Array.from({ length: count }, (_, i) => addDays(from, i));
  const on = (d: string) => sessions.filter((s) => localDate(s.scheduledAt!) === d);
  const step = (by: -1 | 1) =>
    view === 'week' ? setMonday(addDays(monday, by * 7)) : setMonth(shiftMonth(month, by));
  const unit = view === 'week' ? 'Tuần' : 'Tháng';
  return (
    <section className="acc-card" data-testid="week">
      {making && (
        <SessionCreate
          link={{
            base: `/schools/${making.schoolId}/classes/${making.classId}/sessions/${making.id}`,
            back: sessionHash(making.schoolId, making.classId!, making.id, 'bai-giang'),
            klass: `Lớp ${making.className}`,
            session: whenText(making.scheduledAt),
          }}
          onClose={() => setMaking(null)}
        />
      )}
      {open && (
        <SessionPanel
          sid={open.schoolId}
          cid={open.classId}
          className={open.className}
          s={open}
          canTeach
          manage={false}
          onClose={() => setOpenId(null)}
          onChange={() => setNonce((n) => n + 1)}
        />
      )}
      <div className="acc-row acc-row--between">
        <h2 className="acc-h2" data-testid="cal-title">
          {view === 'week'
            ? `Lịch tuần ${full(monday)} – ${full(addDays(monday, 6))}`
            : `Lịch tháng ${month.slice(5, 7)}/${month.slice(0, 4)}`}
        </h2>
        <span className="acc-actions">
          <span className="cal-view" role="group" aria-label="Kiểu lịch">
            {(
              [
                ['week', 'Tuần'],
                ['month', 'Tháng'],
              ] as const
            ).map(([v, name]) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
                {name}
              </button>
            ))}
          </span>
          <button
            type="button"
            className="ui-btn ui-btn--line cal-nav"
            aria-label={`${unit} trước`}
            title={`${unit} trước`}
            data-testid="cal-prev"
            onClick={() => step(-1)}
          >
            <Icon name="chevronLeft" />
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => {
              setMonday(mondayOf(today));
              setMonth(monthStart(today));
            }}
          >
            {unit} này
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line cal-nav"
            aria-label={`${unit} sau`}
            title={`${unit} sau`}
            data-testid="cal-next"
            onClick={() => step(1)}
          >
            <Icon name="chevronRight" />
          </button>
        </span>
      </div>
      {view === 'week' ? (
        <ClassWeek
          monday={monday}
          today={today}
          items={sessions}
          cell={(s) => (
            <div className="wk-sess" data-testid="week-item" data-state={stateKey(s)}>
              <StatusMark status={s.status} />
              <button
                type="button"
                className="wk-sess__open"
                data-testid="week-open"
                title={lessonText(s)}
                onClick={() => setOpenId(s.id)}
              >
                <b>{localTime(s.scheduledAt!)}</b>
                <span className="wk-sess__lesson">
                  {lessonText(s)}
                  {schools > 1 ? ` · ${s.schoolName}` : ''}
                </span>
                <span className="wk-sess__state">
                  {stateText(s)}
                  {s.role === 'substitute' ? ' · dạy thay' : ''}
                </span>
              </button>
              {(s.status === 'planned' || s.status === 'live') && (
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  data-testid="week-create"
                  onClick={() => setMaking(s)}
                >
                  + Tạo
                </button>
              )}
            </div>
          )}
        />
      ) : (
        <div className="cal-month" data-testid="cal-month">
          {[1, 2, 3, 4, 5, 6, 7].map((w) => (
            <b key={w} className="cal-month__head">
              {WEEKDAY_NAME[w]}
            </b>
          ))}
          {days.map((d) => (
            <div
              key={d}
              className={[
                'cal-cell',
                d.slice(0, 7) !== month.slice(0, 7) ? 'cal-cell--out' : '',
                d === today ? 'cal-cell--today' : '',
              ].join(' ')}
              data-testid="month-day"
              data-date={d}
            >
              <span className="cal-cell__n">{Number(d.slice(8))}</span>
              {on(d).map((s) => (
                <span
                  key={s.id}
                  className="cal-chip"
                  data-testid="month-item"
                  data-state={stateKey(s)}
                  title={`${lessonText(s)} · ${stateText(s)}`}
                >
                  <a className="cal-chip__cls" href={classHash(s.schoolId, s.classId)}>
                    {s.className}
                  </a>
                  <button
                    type="button"
                    className="cal-chip__open"
                    aria-label={`Mở buổi ${localTime(s.scheduledAt!)} lớp ${s.className}`}
                    onClick={() => setOpenId(s.id)}
                  >
                    {localTime(s.scheduledAt!)}
                  </button>
                  <StatusMark status={s.status} />
                </span>
              ))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * Lịch tuần của cả trường (Vận hành, mốc 12 đợt 7; S2b): mọi buổi mọi lớp đang mở, ô có tên giáo viên; lọc theo
 * giáo viên; đánh dấu nghỉ, dạy thay, trùng giờ (một người hai buổi chồng giờ).
 */
export function SchoolWeek({ sid }: { sid: string }) {
  const [monday, setMonday] = useState(() => mondayOf(localDate(Date.now())));
  const [week, setWeek] = useState<Week | null>(null);
  const [teachers, setTeachers] = useState<{ id: string; name: string }[]>([]);
  const [who, setWho] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    void api<{ id: string; name: string; roles: string[] }[]>(
      'GET',
      `/schools/${sid}/members`,
    ).then((r) => r.ok && setTeachers(r.data.filter((m) => m.roles.includes('teacher'))));
  }, [sid]);
  useEffect(() => {
    void api<{ sessions: (SessionView & { className: string; teacherId: string | null })[] }>(
      'GET',
      `/schools/${sid}/week?from=${monday}&days=7`,
    ).then(
      (r) =>
        r.ok &&
        setWeek({
          from: monday,
          days: 7,
          now: Date.now(),
          pending: [],
          needsFix: [],
          sessions: r.data.sessions.map((s) => ({
            ...s,
            schoolId: sid,
            schoolName: '',
            role: 'homeroom' as const,
            joinCode: null,
          })),
        }),
    );
  }, [sid, monday, nonce]);
  const open = week?.sessions.find((s) => s.id === openId) ?? null;
  const names = new Map(teachers.map((t) => [t.id, t.name]));
  const shown = week
    ? { ...week, sessions: week.sessions.filter((s) => !who || s.teacherId === who) }
    : null;
  return (
    <>
      <label className="acc-inline">
        <span className="acc-muted">Giáo viên</span>
        <select
          className="ui-input"
          aria-label="Lọc theo giáo viên"
          value={who}
          onChange={(e) => setWho(e.target.value)}
          data-testid="week-teacher"
        >
          <option value="">Mọi giáo viên</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <WeekGrid
        monday={monday}
        week={shown}
        names={names}
        onPrev={() => setMonday(addDays(monday, -7))}
        onNext={() => setMonday(addDays(monday, 7))}
        onToday={() => setMonday(mondayOf(localDate(Date.now())))}
        onOpen={setOpenId}
      />
      {open && (
        <SessionPanel
          sid={sid}
          cid={open.classId}
          className={open.className}
          s={open}
          canTeach={false}
          manage
          teachers={teachers}
          onClose={() => setOpenId(null)}
          onChange={() => setNonce((n) => n + 1)}
        />
      )}
    </>
  );
}

/** Buổi trùng giờ: cùng người dạy, hai buổi chồng thời gian (không tính buổi nghỉ). */
export function clashIds(
  list: {
    id: string;
    teacherId?: string | null;
    scheduledAt: number | null;
    minutes: number;
    status: string;
  }[],
) {
  const out = new Set<string>();
  const live = list.filter(
    (s) => s.teacherId && s.scheduledAt !== null && s.status !== 'cancelled',
  );
  for (const a of live)
    for (const b of live)
      if (
        a.id !== b.id &&
        a.teacherId === b.teacherId &&
        a.scheduledAt! < b.scheduledAt! + b.minutes * 60_000 &&
        b.scheduledAt! < a.scheduledAt! + a.minutes * 60_000
      )
        out.add(a.id);
  return out;
}

/** Lịch tuần: 7 cột Thứ 2 → Chủ nhật, mỗi buổi một ô (giờ, lớp, trường). */
function WeekGrid({
  monday,
  week,
  names,
  onPrev,
  onNext,
  onToday,
  onOpen,
}: {
  monday: string;
  week: Week | null;
  /** Tên giáo viên (lịch trường, S2b). */
  names?: Map<string, string>;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onOpen?: (id: string) => void;
}) {
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(monday, i));
  const [today] = useState(() => localDate(Date.now()));
  const clash = names ? clashIds(week?.sessions ?? []) : new Set<string>();
  return (
    <section className="acc-card" data-testid="week">
      <div className="acc-row acc-row--between">
        <h2 className="acc-h2">
          Lịch tuần {monday.split('-').reverse().join('/')} –{' '}
          {days[6].split('-').reverse().join('/')}
        </h2>
        <span className="acc-actions">
          <button type="button" className="ui-btn ui-btn--line" onClick={onPrev}>
            Tuần trước
          </button>
          <button type="button" className="ui-btn ui-btn--line" onClick={onToday}>
            Tuần này
          </button>
          <button type="button" className="ui-btn ui-btn--line" onClick={onNext}>
            Tuần sau
          </button>
        </span>
      </div>
      <ClassWeek
        monday={monday}
        today={today}
        items={week?.sessions ?? []}
        cell={(s) => (
          <div
            className={
              s.status === 'cancelled'
                ? 'wk-sess week-item--off'
                : clash.has(s.id)
                  ? 'wk-sess week-item--clash'
                  : 'wk-sess'
            }
            data-testid="week-item"
            data-clash={clash.has(s.id) ? '1' : undefined}
          >
            <StatusMark status={s.status} />
            <button
              type="button"
              className="wk-sess__open"
              title={lessonText(s)}
              disabled={!onOpen}
              onClick={() => onOpen?.(s.id)}
            >
              <b>{localTime(s.scheduledAt!)}</b>
              {names && s.teacherId && (
                <span className="wk-sess__lesson">{names.get(s.teacherId) ?? ''}</span>
              )}
              {clash.has(s.id) && <span className="acc-warn">trùng giờ</span>}
              <span className="wk-sess__state">
                {s.schoolName || MODE_NAME[s.mode]}
                {s.role === 'substitute' || (!s.schoolName && s.substituteId) ? ' · dạy thay' : ''}
                {s.status === 'cancelled' ? ' · nghỉ' : ''}
              </span>
            </button>
          </div>
        )}
      />
    </section>
  );
}
