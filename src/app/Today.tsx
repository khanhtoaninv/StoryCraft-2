// Màn hình Hôm nay và lịch tuần của giáo viên (mốc 12 đợt 7; SPEC §15 bản 3.0, ảnh phác "Hôm nay"): trang đầu
// khi giáo viên đăng nhập. Buổi hôm nay ở mọi trường, mọi lớp (chủ nhiệm, dạy thay), sắp theo giờ, buổi gần
// nhất ở đầu kèm lesson gợi ý và nút Bắt đầu / Kết thúc một chạm (mã buổi + QR cho học sinh). Việc tồn: bài bị
// Đề nghị sửa, buổi đã qua chưa chốt. Lịch tuần; lối vào lớp chủ nhiệm, "Của tôi", Thư viện chung.
// 0.12.46: hai cột như bản phác (trái buổi hôm nay + lịch tuần, phải việc tồn + lối vào nhanh); ngày không có buổi
// thì hiện "Buổi tới" kèm nút Chuẩn bị; bỏ hai ô số "Buổi chưa chốt", "Tuần này" (lặp với việc tồn, lịch tuần).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import type { ItemKind } from '../core/serverLib';
import { sessionLink } from '../core/rosterRules';
import {
  addDays,
  atLocal,
  localDate,
  localTime,
  localWeekday,
  mondayOf,
  MODE_NAME,
  nearestSession,
  STATUS_NAME,
  WEEKDAY_NAME,
} from '../core/schedule';
import { toast } from '../ui/overlay';
import { NeedLogin, Shell } from './AccountShell';
import { lessonText, whenText, type SessionView } from './ClassSchedule';
import { teach } from './KhoBai';
import { Qr } from './QrCode';
import { startAndTeach } from './TeachShell';
import { Badge, SoonList, Stat, Stats } from './OpsKit';

export interface WeekSession extends SessionView {
  schoolId: string;
  schoolName: string;
  className: string;
  role: 'homeroom' | 'substitute';
  joinCode: string | null;
}
interface Week {
  from: string;
  days: number;
  now: number;
  sessions: (WeekSession & { teacherId?: string | null })[];
  pending: WeekSession[];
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

const dayText = (date: string) =>
  `${WEEKDAY_NAME[localWeekday(atLocal(date, '12:00'))]} ${date.split('-').reverse().join('/')}`;

export function Today() {
  return <NeedLogin title="Hôm nay">{(me) => <TodayIn name={me.user.name} />}</NeedLogin>;
}

/** Lối vào nhanh của giáo viên. */
const QUICK: [string, string, string][] = [
  ['#/lop', 'Lớp của tôi', 'Trang lớp, buổi, học sinh'],
  ['#/kho', 'Thư viện', 'Tìm bài, tài nguyên'],
  ['#/giao-trinh', 'Giáo trình', 'Lesson và set của lớp'],
  ['#/hoc-sinh', 'Học sinh của tôi', 'Chuyên cần, ghi chú'],
];

function TodayIn({ name }: { name: string }) {
  const [today] = useState(() => localDate(Date.now()));
  const [week, setWeek] = useState<Week | null>(null);
  const [day, setDay] = useState<Week | null>(null);
  const [monday, setMonday] = useState(() => mondayOf(today));
  const loadDay = useCallback(
    () =>
      void api<Week>('GET', `/me/week?from=${today}&days=1`).then((r) => {
        if (r.ok) setDay(r.data);
        else toast(r.message, 'error');
      }),
    [today],
  );
  const loadWeek = useCallback(
    () =>
      void api<Week>('GET', `/me/week?from=${monday}&days=7`).then((r) => r.ok && setWeek(r.data)),
    [monday],
  );
  useEffect(loadDay, [loadDay]);
  useEffect(loadWeek, [loadWeek]);
  // Hôm nay không có buổi: tìm buổi tới trong 14 ngày.
  const [ahead, setAhead] = useState<WeekSession | null | undefined>(undefined);
  const empty = !!day && day.sessions.length === 0;
  useEffect(() => {
    if (!empty) return;
    void api<Week>('GET', `/me/week?from=${today}&days=14`).then((r) => {
      if (!r.ok) return setAhead(null);
      setAhead(
        r.data.sessions
          .filter((s) => s.status === 'planned' && (s.scheduledAt ?? 0) > r.data.now)
          .sort((a, b) => (a.scheduledAt ?? 0) - (b.scheduledAt ?? 0))[0] ?? null,
      );
    });
  }, [empty, today]);
  const reload = () => {
    loadDay();
    loadWeek();
  };
  const near = day ? nearestSession(day.sessions, day.now) : null;

  return (
    <Shell title="Hôm nay" sub={<span data-testid="today-date">{dayText(today)}</span>}>
      <p className="today-hello" data-testid="today-hello">
        Chào <b>{name}</b>.{' '}
        {day &&
          (day.sessions.length
            ? `Hôm nay có ${day.sessions.length} buổi.`
            : 'Hôm nay không có buổi.')}
      </p>
      {!day && <p className="acc-muted">Đang tải…</p>}
      <div className="today-two" data-testid="today-two">
        <div className="today-two__main">
          {day && (
            <>
              {empty && ahead !== undefined && (
                <section className="acc-card today-near" data-testid="today-ahead">
                  <h2 className="acc-h2">Buổi tới</h2>
                  {ahead ? (
                    <div className="acc-row acc-row--between">
                      <span>
                        <b>{whenText(ahead.scheduledAt)}</b> · Lớp {ahead.className}
                        <span className="acc-muted">
                          {' '}
                          · {ahead.schoolName} · {lessonText(ahead)}
                        </span>
                      </span>
                      <a
                        className="ui-btn ui-btn--primary"
                        href={`#/truong/${ahead.schoolId}/lop/${ahead.classId}?buoi=${ahead.id}`}
                        data-testid="today-ahead-prepare"
                      >
                        Chuẩn bị
                      </a>
                    </div>
                  ) : (
                    <p className="acc-muted">Chưa có buổi nào trong 14 ngày tới.</p>
                  )}
                </section>
              )}
              {near && (
                <section className="acc-card today-near" data-testid="today-near">
                  <h2 className="acc-h2">
                    {near.status === 'live' ? 'Đang dạy' : 'Buổi gần nhất'}
                  </h2>
                  <SessionCard s={near} big onChange={reload} />
                </section>
              )}
              {day.sessions.length > 0 && (
                <section className="acc-card" data-testid="today-list">
                  <h2 className="acc-h2">Buổi hôm nay ({day.sessions.length})</h2>
                  <ul className="ops-uses today-sessions">
                    {day.sessions.map((s) => (
                      <li key={s.id}>
                        <SessionCard s={s} onChange={reload} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <TodayStats day={day} />
            </>
          )}
          <WeekGrid
            monday={monday}
            week={week}
            onPrev={() => setMonday(addDays(monday, -7))}
            onNext={() => setMonday(addDays(monday, 7))}
            onToday={() => setMonday(mondayOf(today))}
          />
        </div>
        <aside className="today-two__side">
          {day && <Backlog week={day} onChange={reload} />}
          {day && !day.needsFix.length && !day.pending.length && !(day.notices ?? []).length && (
            <section className="acc-card" data-testid="today-backlog-empty">
              <h2 className="acc-h2">Việc tồn</h2>
              <p className="acc-muted">Không còn việc tồn.</p>
            </section>
          )}
          <nav className="today-quick" aria-label="Lối vào nhanh" data-testid="today-quick">
            {QUICK.map(([href, label, hint]) => (
              <a key={href} className="acc-card today-quick__item" href={href}>
                <b>{label}</b>
                <span className="acc-muted">{hint}</span>
              </a>
            ))}
          </nav>
        </aside>
      </div>
      <SoonList
        items={[
          ['Cảnh báo sớm (vắng liền, bỏ bài, điểm giảm) và báo cáo đến hạn', 'Mốc 15'],
          ['Đề cử phụ đạo', 'Mốc 16'],
        ]}
      />
    </Shell>
  );
}

/** Ô số liệu: chỉ hiện số khác 0 (đã bỏ "Buổi chưa chốt", "Tuần này": lặp với việc tồn và lịch tuần). */
function TodayStats({ day }: { day: Week }) {
  const live = day.sessions.filter((s) => s.status === 'live').length;
  const all = [
    { label: 'Buổi hôm nay', n: day.sessions.length, testId: 'today-stat-sessions' },
    { label: 'Đang dạy', n: live, tone: 'ok' as const },
  ].filter((x) => x.n > 0);
  if (!all.length) return null;
  return (
    <Stats>
      {all.map((x) => (
        <Stat
          key={x.label}
          label={x.label}
          value={x.n}
          tone={x.tone}
          testId={x.testId}
        />
      ))}
    </Stats>
  );
}

/** Một buổi: giờ, trường, lớp, lesson gợi ý, hình thức; Bắt đầu / Kết thúc một chạm; mã buổi + QR khi dạy. */
function SessionCard({
  s,
  big = false,
  onChange,
}: {
  s: WeekSession;
  big?: boolean;
  onChange: () => void;
}) {
  const base = `/schools/${s.schoolId}/classes/${s.classId}/sessions/${s.id}`;
  const act = async (what: 'end') => {
    const r = await api('POST', `${base}/${what}`);
    if (!r.ok) return toast(r.message, 'error');
    onChange();
  };
  const first = s.lesson.items.find((i) => i.itemId);
  return (
    <div
      className={big ? 'today-session today-session--big' : 'today-session'}
      data-testid="today-session"
      data-id={s.id}
      data-status={s.status}
    >
      <div className="acc-row acc-row--between">
        <div>
          <b>{localTime(s.scheduledAt!)}</b> · {s.minutes} phút · <b>Lớp {s.className}</b> ·{' '}
          {s.schoolName} {s.role === 'substitute' && <span className="acc-chip">Dạy thay</span>}{' '}
          <span className="acc-muted">
            {MODE_NAME[s.mode]} · {STATUS_NAME[s.status]}
          </span>
        </div>
        <span className="acc-actions">
          <a
            className="ui-btn ui-btn--line"
            href={`#/truong/${s.schoolId}/lop/${s.classId}?buoi=${s.id}`}
            data-testid="today-panel"
          >
            {s.status === 'planned' ? 'Chuẩn bị' : 'Bảng điều khiển'}
          </a>
          {first && s.status !== 'cancelled' && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => teach({ kind: first.kind as ItemKind, id: first.itemId! })}
            >
              Mở bài
            </button>
          )}
          {s.status === 'planned' && (
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              data-testid="today-start"
              onClick={() => void startAndTeach(s.schoolId, s.classId, s.id)}
            >
              Bắt đầu buổi
            </button>
          )}
          {s.status === 'live' && (
            <>
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                onClick={() => void startAndTeach(s.schoolId, s.classId, s.id, true)}
              >
                Vào dạy
              </button>
              <button type="button" className="ui-btn ui-btn--line" onClick={() => void act('end')}>
                Kết thúc
              </button>
            </>
          )}
        </span>
      </div>
      <p className="acc-muted" data-testid="today-lesson">
        Lesson: {lessonText(s)}
      </p>
      {s.meetLink && (
        <p>
          <a href={s.meetLink} target="_blank" rel="noopener noreferrer">
            Link học trực tuyến
          </a>
        </p>
      )}
      {s.status === 'live' && s.joinCode && (
        <div className="acc-row" data-testid="today-join">
          <Qr
            text={sessionLink(location.origin, s.joinCode)}
            width={big ? 180 : 120}
            testId="session-qr"
          />
          <p>
            Mã buổi{' '}
            <b className="acc-code" data-testid="session-code">
              {s.joinCode}
            </b>
            <br />
            <span className="acc-muted">
              Học sinh mở {location.origin}/#/hoc, nhập mã hoặc quét QR.
            </span>
          </p>
        </div>
      )}
    </div>
  );
}

/** Việc tồn: loại, hạn, nút xử lý. Bài bị Đề nghị sửa; buổi đã qua chưa chốt (báo cáo đến hạn ở mốc 15). */
function Backlog({ week, onChange }: { week: Week; onChange: () => void }) {
  const notices = week.notices ?? [];
  if (!week.needsFix.length && !week.pending.length && !notices.length) return null;
  const done = async (n: (typeof notices)[number]) => {
    const r = await api('POST', `/schools/${n.schoolId}/notices/${n.id}/done`);
    if (!r.ok) return toast(r.message, 'error');
    onChange();
  };
  return (
    <section className="acc-card" data-testid="today-backlog">
      <h2 className="acc-h2">
        Việc tồn ({week.needsFix.length + week.pending.length + notices.length})
      </h2>
      <ul className="ops-list">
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
                  href={`#/truong/${n.schoolId}/lop/${n.classId}?buoi=${n.sessionId}`}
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
        {week.needsFix.map((f) => (
          <li key={f.id} data-testid="backlog-fix">
            <span className="acc-row">
              <Badge tone="warn">Bài cần sửa</Badge>
              <span>
                "<b>{f.title}</b>"
                {f.note ? <span className="acc-muted"> · Học vụ: "{f.note}"</span> : ''}
              </span>
            </span>
            <a className="ui-btn ui-btn--line" href="#/soan">
              Sửa ở Của tôi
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
            <a
              className="ui-btn ui-btn--line"
              href={`#/truong/${s.schoolId}/lop/${s.classId}?buoi=${s.id}`}
            >
              {s.status === 'live' ? 'Xử lý' : 'Ghi sổ bù'}
            </a>
          </li>
        ))}
      </ul>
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
  }, [sid, monday]);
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
      />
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
}: {
  monday: string;
  week: Week | null;
  /** Tên giáo viên (lịch trường, S2b). */
  names?: Map<string, string>;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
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
      <div className="week-grid">
        {days.map((d, i) => {
          const list = (week?.sessions ?? []).filter((s) => localDate(s.scheduledAt!) === d);
          return (
            <div
              key={d}
              className={d === today ? 'week-day week-day--today' : 'week-day'}
              data-testid="week-day"
              data-date={d}
            >
              <div className="week-day__head">
                {WEEKDAY_NAME[i + 1]} {d.slice(8)}/{d.slice(5, 7)}
              </div>
              {list.map((s) => (
                <div
                  key={s.id}
                  className={
                    s.status === 'cancelled'
                      ? 'week-item week-item--off'
                      : clash.has(s.id)
                        ? 'week-item week-item--clash'
                        : 'week-item'
                  }
                  data-testid="week-item"
                  data-clash={clash.has(s.id) ? '1' : undefined}
                  title={lessonText(s)}
                >
                  <b>{localTime(s.scheduledAt!)}</b> {s.className}
                  {names && s.teacherId && <div>{names.get(s.teacherId) ?? ''}</div>}
                  {clash.has(s.id) && <div className="acc-warn">trùng giờ</div>}
                  <div className="acc-muted">
                    {s.schoolName || MODE_NAME[s.mode]}
                    {s.role === 'substitute' || (!s.schoolName && s.substituteId)
                      ? ' · dạy thay'
                      : ''}
                    {s.status === 'cancelled' ? ' · nghỉ' : ''}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
