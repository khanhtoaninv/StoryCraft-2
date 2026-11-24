// Màn Điều hành (phiên 47, đợt D; DE-XUAT-GIAO-DIEN-VAN-HANH §3.3): tổng quan trường (ô số, cảnh báo vận
// hành, bảng lớp), lưới lớp × tuần "Lịch và giao bài" (bấm một buổi mở bảng điều khiển buổi: đổi lesson, nghỉ
// để dời lộ trình, dạy thay), trình lập lớp 4 bước (thông tin → giáo trình → lịch → học sinh).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../core/apiClient';
import type { Curriculum } from '../core/serverLib';
import {
  addDays,
  atLocal,
  localDate,
  localTime,
  localWeekday,
  mondayOf,
  MODE_NAME,
  MODES,
  WEEKDAY_NAME,
  type SessionMode,
} from '../core/schedule';
import { confirmDialog, toast } from '../ui/overlay';
import { go } from './accountRoutes';
import { setCardJob } from './cardsState';
import { lessonText, type SessionView } from './ClassSchedule';
import { libApi } from './ctx';
import {
  Badge,
  Card,
  DataTable,
  dateTimeText,
  Empty,
  Field,
  Progress,
  RateBadge,
  Stat,
  Stats,
  useGet,
} from './OpsKit';
import { SessionPanel, STATUS_TONE } from './SessionPanel';
import { LessonWarnActions, SchoolToday } from './SchoolToday';

/** S2a: cảnh báo gom theo loại (việc gấp trước). */
const WARN_ORDER: Record<string, number> = {
  stale: 0,
  lessons: 1,
  homeroom: 2,
  curriculum: 3,
  schedule: 4,
  lonely: 5,
  locked: 6,
};

interface Overview {
  today: string;
  counts: { classes: number; students: number; teachers: number; week: number };
  classes: {
    id: string;
    name: string;
    homeroomId: string | null;
    students: number;
    done: number;
    total: number;
    attRate: number | null;
    week: number;
    next: number | null;
    live: boolean;
  }[];
  warnings: { kind: string; text: string; classId?: string }[];
}
interface Member {
  id: string;
  name: string;
  roles: string[];
}

export function SchoolOverview({ sid }: { sid: string }) {
  const ov = useGet<Overview>(`/schools/${sid}/overview`);
  const members = useGet<Member[]>(`/schools/${sid}/members`);
  const names = new Map((members.data ?? []).map((m) => [m.id, m.name]));
  if (ov.err) return <p className="acc-msg">{ov.err.message}</p>;
  if (!ov.data) return <p className="acc-muted">Đang tải…</p>;
  const d = ov.data;
  const live = d.classes.filter((c) => c.live);
  return (
    <>
      <Stats>
        <Stat label="Lớp đang mở" value={d.counts.classes} testId="ov-classes" />
        <Stat label="Học sinh" value={d.counts.students} testId="ov-students" />
        <Stat label="Giáo viên" value={d.counts.teachers} />
        <Stat
          label="Buổi tuần này"
          value={d.counts.week}
          sub={live.length ? `${live.length} lớp đang dạy` : undefined}
        />
      </Stats>
      <SchoolToday sid={sid} />
      <Card
        title={`Cảnh báo vận hành (${d.warnings.length})`}
        testId="ov-warnings"
        actions={
          <button type="button" className="ui-btn ui-btn--line" onClick={ov.load}>
            Tải lại
          </button>
        }
      >
        {d.warnings.length === 0 ? (
          <Empty
            title="Không có cảnh báo"
            hint="Mọi lớp có chủ nhiệm, giáo trình, lịch; buổi sắp tới đều có bài."
          />
        ) : (
          <ul className="ops-list">
            {[...d.warnings]
              .sort((a, b) => (WARN_ORDER[a.kind] ?? 9) - (WARN_ORDER[b.kind] ?? 9))
              .map((w, i) => (
                <li key={i} data-testid="ov-warning" data-kind={w.kind}>
                  <span className="acc-row">
                    <Badge tone={w.kind === 'lessons' || w.kind === 'stale' ? 'bad' : 'warn'}>
                      {WARN_NAME[w.kind] ?? 'Lưu ý'}
                    </Badge>
                    {w.text}
                  </span>
                  {w.classId ? (
                    <span className="acc-actions">
                      {w.kind === 'lessons' && (
                        <LessonWarnActions sid={sid} classId={w.classId} onDone={ov.load} />
                      )}
                      <a className="ui-btn ui-btn--line" href={`#/truong/${sid}/lop/${w.classId}`}>
                        Mở lớp
                      </a>
                    </span>
                  ) : (
                    <a className="ui-btn ui-btn--line" href={`#/truong/${sid}/hoc-sinh`}>
                      Xem học sinh
                    </a>
                  )}
                </li>
              ))}
          </ul>
        )}
      </Card>
      <Card title="Các lớp">
        <DataTable
          testId="ov-class-table"
          rows={d.classes}
          rowKey={(c) => c.id}
          onRow={(c) => go(`#/truong/${sid}/lop/${c.id}`)}
          initialSort={{ id: 'name', dir: 1 }}
          cols={[
            {
              id: 'name',
              label: 'Lớp',
              sort: (c) => c.name,
              render: (c) => (
                <a href={`#/truong/${sid}/lop/${c.id}`}>
                  <b>{c.name}</b>
                </a>
              ),
            },
            {
              id: 'size',
              label: 'Sĩ số',
              sort: (c) => c.students,
              align: 'right',
              render: (c) => c.students,
            },
            {
              id: 'home',
              label: 'Chủ nhiệm',
              render: (c) =>
                c.homeroomId ? (
                  (names.get(c.homeroomId) ?? '?')
                ) : (
                  <Badge tone="warn">Chưa có</Badge>
                ),
            },
            {
              id: 'prog',
              label: 'Buổi đã dạy',
              sort: (c) => (c.total ? c.done / c.total : null),
              render: (c) =>
                c.total ? (
                  <Progress value={c.done} max={c.total} />
                ) : (
                  <span className="acc-muted">Chưa có lịch</span>
                ),
            },
            {
              id: 'att',
              label: 'Chuyên cần 4 tuần',
              sort: (c) => c.attRate,
              render: (c) => <RateBadge value={c.attRate} />,
            },
            {
              id: 'week',
              label: 'Buổi tuần này',
              sort: (c) => c.week,
              align: 'right',
              render: (c) => c.week,
            },
            {
              id: 'next',
              label: 'Buổi kế',
              sort: (c) => c.next,
              render: (c) => (c.live ? <Badge tone="info">Đang dạy</Badge> : dateTimeText(c.next)),
            },
          ]}
        />
      </Card>
    </>
  );
}

const WARN_NAME: Record<string, string> = {
  homeroom: 'Chủ nhiệm',
  curriculum: 'Giáo trình',
  schedule: 'Lịch',
  lessons: 'Hết bài',
  stale: 'Chưa chốt',
  lonely: 'Chưa xếp lớp',
  locked: 'PIN khóa',
};

interface KlassLite {
  id: string;
  name: string;
  status: string;
}

/**
 * Lưới lớp × tuần (4 tuần từ tuần đang xem): mỗi ô là các buổi của lớp trong tuần, kèm lesson; ô có buổi hết
 * bài tô cam. Bấm một buổi mở bảng điều khiển buổi (Điều hành: nghỉ để dời lộ trình, dạy thay; xem lesson).
 */
export function LessonGrid({ sid }: { sid: string }) {
  const classes = useGet<KlassLite[]>(`/schools/${sid}/classes`);
  const members = useGet<Member[]>(`/schools/${sid}/members`);
  const [monday, setMonday] = useState(() => mondayOf(localDate(Date.now())));
  const [data, setData] = useState<Record<string, SessionView[]> | null>(null);
  const [open, setOpen] = useState<{ cls: KlassLite; s: SessionView } | null>(null);
  // S2b: chọn nhiều buổi để giao lesson / cho nghỉ một lần.
  const [multi, setMulti] = useState(false);
  const [sel, setSel] = useState<Map<string, string>>(new Map());
  const weeks = useMemo(() => [0, 1, 2, 3].map((i) => addDays(monday, i * 7)), [monday]);
  const open_ = (classes.data ?? []).filter((c) => c.status === 'open');
  const key = open_.map((c) => c.id).join(',');
  const load = useCallback(() => {
    const to = addDays(monday, 27);
    void Promise.all(
      open_.map((c) =>
        api<SessionView[]>(
          'GET',
          `/schools/${sid}/classes/${c.id}/sessions?from=${monday}&to=${to}`,
        ).then((r) => [c.id, r.ok ? r.data : []] as const),
      ),
    ).then((all) => setData(Object.fromEntries(all)));
  }, [sid, monday, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(load, [load]);
  const teachers = (members.data ?? []).filter((m) => m.roles.includes('teacher'));
  const bulk = async (fn: (cid: string, seid: string) => Promise<{ ok: boolean }>) => {
    let n = 0;
    for (const [seid, cid] of sel) if ((await fn(cid, seid)).ok) n++;
    toast(`Đã đổi ${n}/${sel.size} buổi.`);
    setSel(new Map());
    load();
  };
  const cancelMany = async () => {
    const ok = await confirmDialog({
      title: `Cho nghỉ ${sel.size} buổi?`,
      body: 'Buổi giữ trong lịch, ghi là nghỉ. Bài dời sang buổi kế tiếp, các buổi sau dời theo.',
      confirmLabel: 'Cho nghỉ',
      danger: true,
    });
    if (!ok.ok) return;
    await bulk((cid, seid) =>
      api('POST', `/schools/${sid}/classes/${cid}/sessions/${seid}/cancel`, { cancelled: true }),
    );
  };
  const weekOf = (at: number | null) => (at === null ? '' : mondayOf(localDate(at)));
  const empty = data
    ? Object.values(data)
        .flat()
        .filter(
          (s) =>
            s.status === 'planned' &&
            s.lesson.kind === 'auto' &&
            s.lesson.items.some((i) => !i.ref),
        ).length
    : 0;
  return (
    <Card
      title="Lớp × tuần"
      testId="lesson-grid"
      actions={
        <>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => setMonday(addDays(monday, -7))}
          >
            ← Tuần trước
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => setMonday(mondayOf(localDate(Date.now())))}
          >
            Tuần này
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => setMonday(addDays(monday, 7))}
          >
            Tuần sau →
          </button>
        </>
      }
    >
      <p className="acc-muted">
        Lesson của mỗi buổi khớp theo lộ trình. Cho nghỉ một buổi thì bài dời sang buổi kế, các buổi
        sau dời theo. Bấm một buổi để đổi lesson, cho nghỉ, phân công dạy thay.
      </p>
      {empty > 0 && (
        <p className="acc-warn" role="status">
          {empty} buổi trong 4 tuần này đã hết bài của nhánh (ô màu cam): cần Học vụ bổ sung giáo
          trình, hoặc đổi sang Ôn tập / Kiểm tra.
        </p>
      )}
      <div className="acc-row" data-testid="grid-bulk">
        <label className="ui-check acc-check">
          <input
            type="checkbox"
            checked={multi}
            onChange={(e) => {
              setMulti(e.target.checked);
              setSel(new Map());
            }}
          />
          <span>Chọn nhiều buổi (chưa dạy)</span>
        </label>
        {multi && (
          <>
            <span className="acc-muted">Đã chọn {sel.size}</span>
            {(
              [
                ['auto', 'Theo lộ trình'],
                ['review', 'Ôn tập'],
                ['test', 'Kiểm tra'],
                ['free', 'Tự do'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!sel.size}
                onClick={() =>
                  void bulk((cid, seid) =>
                    api('PATCH', `/schools/${sid}/classes/${cid}/sessions/${seid}`, { lesson: k }),
                  )
                }
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              className="ui-btn ui-btn--danger-line"
              disabled={!sel.size}
              onClick={() => void cancelMany()}
            >
              Cho nghỉ…
            </button>
          </>
        )}
      </div>
      {!data ? (
        <p className="acc-muted">Đang tải…</p>
      ) : open_.length === 0 ? (
        <Empty title="Chưa có lớp đang mở" />
      ) : (
        <div className="acc-scroll">
          <table className="acc-table ops-grid">
            <thead>
              <tr>
                <th>Lớp</th>
                {weeks.map((w) => (
                  <th key={w}>Tuần từ {w.split('-').reverse().slice(0, 2).join('/')}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {open_.map((c) => (
                <tr key={c.id} data-testid="grid-row">
                  <td>
                    <a href={`#/truong/${sid}/lop/${c.id}`}>
                      <b>{c.name}</b>
                    </a>
                  </td>
                  {weeks.map((w) => {
                    const list = (data[c.id] ?? []).filter((s) => weekOf(s.scheduledAt) === w);
                    return (
                      <td key={w}>
                        {list.length === 0 && <span className="acc-muted">—</span>}
                        {list.map((s) => {
                          const none =
                            s.status === 'planned' &&
                            s.lesson.kind === 'auto' &&
                            s.lesson.items.some((i) => !i.ref);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              className={`ops-cell${none ? ' ops-cell--empty' : ''}${s.status === 'cancelled' ? ' ops-cell--off' : ''}`}
                              data-testid="grid-session"
                              aria-pressed={multi ? sel.has(s.id) : undefined}
                              onClick={() => {
                                if (!multi) return setOpen({ cls: c, s });
                                if (s.status !== 'planned') return;
                                const m = new Map(sel);
                                if (m.has(s.id)) m.delete(s.id);
                                else m.set(s.id, c.id);
                                setSel(m);
                              }}
                            >
                              <b>
                                {WEEKDAY_NAME[localWeekday(s.scheduledAt!)]}{' '}
                                {localTime(s.scheduledAt!)}
                              </b>
                              <span>{lessonText(s)}</span>
                              {s.status !== 'planned' && (
                                <Badge tone={STATUS_TONE[s.status]}>
                                  {s.status === 'done'
                                    ? 'Đã dạy'
                                    : s.status === 'live'
                                      ? 'Đang dạy'
                                      : 'Nghỉ'}
                                </Badge>
                              )}
                            </button>
                          );
                        })}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && (
        <SessionPanel
          sid={sid}
          cid={open.cls.id}
          className={open.cls.name}
          s={open.s}
          canTeach={false}
          manage
          teachers={teachers.map((t) => ({ id: t.id, name: t.name }))}
          onClose={() => setOpen(null)}
          onChange={() => {
            setOpen(null);
            load();
          }}
        />
      )}
    </Card>
  );
}

interface Slot {
  weekday: number;
  start: string;
  minutes: number;
  mode: SessionMode;
}

const schoolYearEnd = (today: string) => {
  const y = Number(today.slice(0, 4));
  return `${Number(today.slice(5, 7)) >= 8 ? y + 1 : y}-05-31`;
};

/** Trình lập lớp 4 bước; lưu một lần ở bước cuối (lớp, giáo trình, lịch, học sinh). */
export function ClassWizard({ sid }: { sid: string }) {
  const grades = useGet<{ id: string; name: string }[]>(`/schools/${sid}/grades`);
  const members = useGet<Member[]>(`/schools/${sid}/members`);
  const pool = useGet<{ id: string; name: string; classes: string[] }[]>(
    `/schools/${sid}/students`,
  );
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  useEffect(() => {
    void libApi()
      ?.curricula()
      .then(setCurricula, () => setCurricula([]));
  }, []);
  const [today] = useState(() => localDate(Date.now()));
  const [step, setStep] = useState(0);
  const [info, setInfo] = useState({ name: '', gradeId: '', homeroomId: '' });
  const [cur, setCur] = useState<{ id: string; isDefault: boolean }[]>([]);
  const [slots, setSlots] = useState<Slot[]>([
    { weekday: 1, start: '08:00', minutes: 90, mode: 'onsite' },
  ]);
  const [range, setRange] = useState({ fromDate: today, toDate: schoolYearEnd(today) });
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [newNames, setNewNames] = useState('');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const teachers = (members.data ?? []).filter((m) => m.roles.includes('teacher'));
  const STEPS = ['Thông tin', 'Giáo trình', 'Lịch tuần', 'Học sinh'];
  const nameErr = step === 0 && info.name.trim() === '' ? 'Nhập tên lớp.' : null;
  const names = newNames
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
  const canNext = step === 0 ? !nameErr : true;

  const create = async () => {
    setBusy(true);
    try {
      const made = await api<{ id: string; name: string }>('POST', `/schools/${sid}/classes`, {
        name: info.name.trim(),
        gradeId: info.gradeId || null,
        homeroomId: info.homeroomId || null,
      });
      if (!made.ok) return toast(made.message, 'error');
      const cid = made.data.id;
      const base = `/schools/${sid}/classes/${cid}`;
      const warn: string[] = [];
      if (cur.length) {
        const r = await api('PUT', `${base}/curricula`, {
          curricula: cur.map((c, i) => ({
            curriculumId: c.id,
            isDefault: cur.some((x) => x.isDefault) ? c.isDefault : i === 0,
          })),
        });
        if (!r.ok) warn.push(`Giáo trình: ${r.message}`);
      }
      if (slots.length) {
        const b = await api<{ branches: { id: string }[] }>('GET', `${base}/schedules`);
        const branchIds = b.ok ? b.data.branches.map((x) => x.id) : [];
        const r = await api('PUT', `${base}/schedules`, {
          schedules: slots.map((s) => ({ ...s, branchIds, ...range })),
        });
        if (!r.ok) warn.push(`Lịch: ${r.message}`);
      }
      if (picked.size) {
        const r = await api('POST', `${base}/students`, { studentIds: [...picked] });
        if (!r.ok) warn.push(`Học sinh có sẵn: ${r.message}`);
      }
      let pins: { id: string; name: string; pin: string }[] = [];
      if (names.length) {
        const r = await api<{ students: { id: string; name: string; pin: string }[] }>(
          'POST',
          `${base}/students`,
          { names },
        );
        if (!r.ok) warn.push(`Học sinh mới: ${r.message}`);
        else pins = r.data.students;
      }
      if (warn.length) toast(`Đã tạo lớp ${made.data.name}, nhưng: ${warn.join(' · ')}`, 'warn');
      else toast(`Đã tạo lớp ${made.data.name}.`);
      if (pins.length) {
        const p = await confirmDialog({
          title: `Đã tạo ${pins.length} hồ sơ học sinh mới`,
          body: 'PIN chỉ hiện một lần lúc này. In thẻ đăng nhập ngay để phát cho học sinh.',
          confirmLabel: `In ${pins.length} thẻ`,
          cancelLabel: 'Để sau',
        });
        if (p.ok) {
          setCardJob({ schoolId: sid, schoolName: '', className: made.data.name, students: pins });
          return go('#/the');
        }
      }
      go(`#/truong/${sid}/lop/${cid}`);
    } finally {
      setBusy(false);
    }
  };

  const setSlot = (i: number, p: Partial<Slot>) =>
    setSlots(slots.map((s, k) => (k === i ? { ...s, ...p } : s)));
  const freePool = (pool.data ?? []).filter(
    (p) => !q.trim() || p.name.toLocaleLowerCase('vi').includes(q.trim().toLocaleLowerCase('vi')),
  );
  return (
    <Card testId="class-wizard">
      <ol className="ops-steps">
        {STEPS.map((t, i) => (
          <li key={t} aria-current={i === step ? 'step' : undefined} data-done={i < step}>
            <span className="ops-steps__n">{i + 1}</span>
            {t}
          </li>
        ))}
      </ol>
      {step === 0 && (
        <div className="ops-form-grid">
          <Field label="Tên lớp" hint="Ví dụ 3A, Starters 2" error={info.name ? null : nameErr}>
            <input
              className="ui-input"
              value={info.name}
              onChange={(e) => setInfo({ ...info, name: e.target.value })}
              data-testid="wizard-name"
              autoFocus
            />
          </Field>
          <Field label="Khối">
            <select
              className="ui-input"
              value={info.gradeId}
              onChange={(e) => setInfo({ ...info, gradeId: e.target.value })}
            >
              <option value="">(Không thuộc khối)</option>
              {(grades.data ?? []).map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Giáo viên chủ nhiệm" hint="Đúng 1 người; dạy thay phân công theo buổi.">
            <select
              className="ui-input"
              value={info.homeroomId}
              onChange={(e) => setInfo({ ...info, homeroomId: e.target.value })}
            >
              <option value="">(Chưa có chủ nhiệm)</option>
              {teachers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
      )}
      {step === 1 && (
        <div className="acc-group">
          <p className="acc-muted">
            Mỗi giáo trình là một nhánh lộ trình. Chọn một nhánh mặc định. Bỏ qua được, gán sau ở
            trang lớp.
          </p>
          {curricula.length === 0 && (
            <Empty title="Chưa có giáo trình" hint="Học vụ lập giáo trình ở mục Giáo trình." />
          )}
          <ul className="ops-list">
            {curricula.map((c) => {
              const on = cur.find((x) => x.id === c.id);
              return (
                <li key={c.id}>
                  <label className="ui-check acc-check">
                    <input
                      type="checkbox"
                      checked={!!on}
                      onChange={() =>
                        setCur(
                          on
                            ? cur.filter((x) => x.id !== c.id)
                            : [...cur, { id: c.id, isDefault: cur.length === 0 }],
                        )
                      }
                    />
                    <span>
                      <b>{c.name}</b>{' '}
                      <span className="acc-muted">
                        · {c.units.length} unit ·{' '}
                        {c.units.reduce((t, u) => t + u.lessons.length, 0)} lesson
                      </span>
                    </span>
                  </label>
                  {on && (
                    <label className="ui-check acc-check">
                      <input
                        type="radio"
                        name="wizard-default"
                        checked={on.isDefault}
                        onChange={() =>
                          setCur(cur.map((x) => ({ ...x, isDefault: x.id === c.id })))
                        }
                      />
                      <span>Mặc định</span>
                    </label>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {step === 2 && (
        <div className="acc-group">
          <div className="ops-form-grid">
            <Field label="Từ ngày">
              <input
                className="ui-input"
                type="date"
                value={range.fromDate}
                onChange={(e) => setRange({ ...range, fromDate: e.target.value })}
              />
            </Field>
            <Field label="Đến ngày">
              <input
                className="ui-input"
                type="date"
                value={range.toDate}
                onChange={(e) => setRange({ ...range, toDate: e.target.value })}
              />
            </Field>
          </div>
          <table className="acc-table">
            <thead>
              <tr>
                <th>Thứ</th>
                <th>Giờ bắt đầu</th>
                <th>Số phút</th>
                <th>Hình thức</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {slots.map((s, i) => (
                <tr key={i} data-testid="wizard-slot">
                  <td>
                    <select
                      className="ui-input"
                      aria-label="Thứ"
                      value={s.weekday}
                      onChange={(e) => setSlot(i, { weekday: Number(e.target.value) })}
                    >
                      {WEEKDAY_NAME.slice(1).map((w, k) => (
                        <option key={w} value={k + 1}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      className="ui-input"
                      type="time"
                      aria-label="Giờ bắt đầu"
                      value={s.start}
                      onChange={(e) => setSlot(i, { start: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="ui-input"
                      type="number"
                      min={15}
                      max={240}
                      aria-label="Số phút"
                      value={s.minutes}
                      onChange={(e) => setSlot(i, { minutes: Number(e.target.value) })}
                    />
                  </td>
                  <td>
                    <select
                      className="ui-input"
                      aria-label="Hình thức"
                      value={s.mode}
                      onChange={(e) => setSlot(i, { mode: e.target.value as SessionMode })}
                    >
                      {MODES.map((m) => (
                        <option key={m} value={m}>
                          {MODE_NAME[m]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="acc-actions">
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      onClick={() => setSlots(slots.filter((_, k) => k !== i))}
                    >
                      Bỏ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <span className="acc-row">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() =>
                setSlots([
                  ...slots,
                  {
                    ...(slots.at(-1) ?? {
                      weekday: 1,
                      start: '08:00',
                      minutes: 90,
                      mode: 'onsite',
                    }),
                    weekday: Math.min(7, (slots.at(-1)?.weekday ?? 0) + 2),
                  },
                ])
              }
            >
              Thêm buổi trong tuần
            </button>
            <span className="acc-muted">
              Khoảng {countSessions(slots, range.fromDate, range.toDate)} buổi sẽ được sinh. Không
              có lịch thì bỏ hết dòng.
            </span>
          </span>
        </div>
      )}
      {step === 3 && (
        <div className="ops-form-grid">
          <Field label={`Chọn từ hồ sơ của trường (đã chọn ${picked.size})`}>
            <input
              className="ui-input"
              type="search"
              placeholder="Tìm học sinh"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <div className="acc-preview">
              <ul className="ops-list" style={{ padding: '0 12px' }}>
                {freePool.map((p) => (
                  <li key={p.id}>
                    <label className="ui-check acc-check">
                      <input
                        type="checkbox"
                        checked={picked.has(p.id)}
                        onChange={() => {
                          const n = new Set(picked);
                          if (n.has(p.id)) n.delete(p.id);
                          else n.add(p.id);
                          setPicked(n);
                        }}
                      />
                      <span>{p.name}</span>
                    </label>
                    {p.classes.length === 0 && <Badge tone="warn">Chưa xếp lớp</Badge>}
                  </li>
                ))}
              </ul>
            </div>
          </Field>
          <Field
            label={`Học sinh mới (mỗi dòng một tên; ${names.length} em)`}
            hint="Tạo hồ sơ mới kèm PIN; in thẻ ngay sau khi tạo. Nhập Excel ở trang lớp."
          >
            <textarea
              className="ui-input ops-note-input"
              rows={10}
              value={newNames}
              onChange={(e) => setNewNames(e.target.value)}
              data-testid="wizard-names"
            />
          </Field>
        </div>
      )}
      <div className="acc-row acc-row--between">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => (step ? setStep(step - 1) : go(`#/truong/${sid}/lop`))}
        >
          {step ? '← Quay lại' : 'Hủy'}
        </button>
        <span className="acc-row">
          {step < 3 && step > 0 && (
            <button type="button" className="ui-btn ui-btn--line" onClick={() => setStep(step + 1)}>
              Bỏ qua bước này
            </button>
          )}
          {step < 3 ? (
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              disabled={!canNext}
              onClick={() => setStep(step + 1)}
              data-testid="wizard-next"
            >
              Tiếp →
            </button>
          ) : (
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              disabled={busy || !info.name.trim()}
              onClick={() => void create()}
              data-testid="wizard-create"
            >
              Tạo lớp {info.name.trim()}
            </button>
          )}
        </span>
      </div>
    </Card>
  );
}

/** Ước số buổi mà lịch tuần sinh ra trong khoảng ngày. */
function countSessions(slots: Slot[], from: string, to: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return 0;
  let n = 0;
  const end = atLocal(to, '12:00');
  for (let t = atLocal(from, '12:00'); t <= end; t += 86_400_000) {
    const wd = localWeekday(t);
    n += slots.filter((s) => s.weekday === wd).length;
  }
  return n;
}
