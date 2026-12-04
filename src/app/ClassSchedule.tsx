// Lịch lớp và buổi (mốc 12 đợt 5; SPEC §11.4 bản 3.0). Vận hành: lập lịch tuần lặp, nhập lịch từ Excel, nghỉ
// / khôi phục buổi, phân công dạy thay. Chủ nhiệm: xem buổi kèm lesson theo lộ trình, đổi lesson (ôn tập,
// kiểm tra, tự do), hình thức, link. Giáo viên dạy thay: chỉ buổi mình được phân.
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../core/apiClient';
import type { RowError } from '../core/rosterRules';
import {
  addDays,
  atLocal,
  checkScheduleRows,
  LESSON_KIND_NAME,
  localDate,
  localTime,
  localWeekday,
  MODE_NAME,
  MODES,
  STATUS_NAME,
  WEEKDAY_NAME,
  type ScheduleFileRow,
  type ScheduleSpec,
  type SessionMode,
  type SessionStatus,
} from '../core/schedule';
import { confirmDialog, toast } from '../ui/overlay';
import { downloadCsv, readTable, SCHEDULE_TEMPLATE, scheduleRowsFrom } from './rosterImport';

export interface BranchInfo {
  id: string;
  curriculumId: string;
  name: string;
  isDefault: boolean;
  lessons: number;
}
export interface SessionView {
  id: string;
  classId: string;
  status: SessionStatus;
  scheduledAt: number | null;
  minutes: number;
  fromSchedule: boolean;
  branchIds: string[];
  mode: SessionMode;
  meetLink: string | null;
  substituteId: string | null;
  editUntil: number | null;
  isExam: boolean;
  /** Buổi ghi sổ bù (S0). */
  late?: boolean;
  /** Tên buổi học do giáo viên đặt. */
  title?: string | null;
  lesson: {
    kind: 'auto' | 'review' | 'test' | 'free' | 'lesson';
    items: {
      branch: string;
      branchName: string;
      ref: string | null;
      code?: string | null;
      itemId: string | null;
      title: string | null;
      kind: string | null;
      /** Bản 3.2 đợt 5: buổi thứ mấy của Unit so với định mức; lesson đã tick xong (buổi đã dạy). */
      unit?: { unitName: string; n: number; quota: number | null; over: boolean } | null;
      done?: boolean | null;
    }[];
  };
}

/** Chữ tả lesson của buổi: tên bài từng nhánh, hoặc ôn tập / kiểm tra / tự do. */
export function lessonText(s: Pick<SessionView, 'status' | 'lesson'>): string {
  if (s.status === 'cancelled') return '—';
  if (s.lesson.kind !== 'auto' && s.lesson.kind !== 'lesson')
    return LESSON_KIND_NAME[s.lesson.kind];
  if (!s.lesson.items.length) return 'Lớp chưa có giáo trình';
  return s.lesson.items
    .map((i) => (i.ref ? (i.title ?? 'Thiếu bài (chưa duyệt)') : 'Hết bài của nhánh'))
    .join(' · ');
}
export const whenText = (at: number | null) =>
  at === null
    ? '—'
    : `${WEEKDAY_NAME[localWeekday(at)]} ${localDate(at).split('-').reverse().join('/')} ${localTime(at)}`;

type Draft = Omit<ScheduleSpec, 'id'>;
const blank = (): Draft => {
  const today = localDate(Date.now());
  const y = Number(today.slice(0, 4));
  return {
    weekday: 1,
    start: '08:00',
    minutes: 90,
    branchIds: [],
    mode: 'onsite',
    fromDate: today,
    toDate: `${Number(today.slice(5, 7)) >= 8 ? y + 1 : y}-05-31`,
    phase: 1,
  };
};

const shortDate = (d: string) => d.split('-').reverse().slice(0, 2).join('/');
/** Số ngày đúng thứ (1 = Thứ 2 … 7 = Chủ nhật) trong khoảng, tức số buổi mà dòng lịch sinh ra. */
function countDays(from: string, to: string, weekday: number) {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return 0;
  const first = a + ((weekday - (new Date(a).getUTCDay() || 7) + 7) % 7) * 86_400_000;
  return first > b ? 0 : Math.floor((b - first) / (7 * 86_400_000)) + 1;
}

/** Lịch tuần lặp của lớp (Vận hành). Lưu thì sinh lại buổi chưa dạy. */
export function ScheduleEditor({
  sid,
  cid,
  disabled,
  onSaved,
}: {
  sid: string;
  cid: string;
  disabled: boolean;
  onSaved: () => void;
}) {
  const [rows, setRows] = useState<Draft[] | null>(null);
  const [branches, setBranches] = useState<BranchInfo[]>([]);
  /** Dòng lịch đang mở sửa (còn lại chỉ hiện tóm tắt). */
  const [openRows, setOpenRows] = useState<Set<number>>(() => new Set());
  const load = useCallback(() => {
    void api<{ schedules: ScheduleSpec[]; branches: BranchInfo[] }>(
      'GET',
      `/schools/${sid}/classes/${cid}/schedules`,
    ).then((r) => {
      if (!r.ok) return;
      setRows(
        r.data.schedules.map((x) => ({
          weekday: x.weekday,
          start: x.start,
          minutes: x.minutes,
          branchIds: x.branchIds,
          mode: x.mode,
          fromDate: x.fromDate,
          toDate: x.toDate,
          phase: x.phase ?? 1,
        })),
      );
      setBranches(r.data.branches);
      setOpenRows(new Set());
    });
  }, [sid, cid]);
  useEffect(load, [load]);
  if (!rows) return null;
  const set = (i: number, patch: Partial<Draft>) =>
    setRows(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const save = async () => {
    const r = await api<{ removed: number; added: number }>(
      'PUT',
      `/schools/${sid}/classes/${cid}/schedules`,
      { schedules: rows },
    );
    if (!r.ok) return toast(r.message, 'error');
    toast(`Đã lưu lịch: thêm ${r.data.added} buổi, bỏ ${r.data.removed} buổi chưa dạy.`);
    load();
    onSaved();
  };
  return (
    <section className="acc-card" data-testid="class-schedule">
      <h2 className="acc-h2">Lịch theo giai đoạn</h2>
      <p className="acc-muted">
        Mỗi giai đoạn một mẫu tuần (ví dụ 1 buổi/tuần rồi 2 buổi/tuần), mỗi buổi một nhánh giáo
        trình. Lưu lịch thì sinh buổi theo kế hoạch; đổi mẫu chỉ sinh lại buổi chưa dạy, chưa chuẩn
        bị.
      </p>
      {rows.length > 0 && (
        // 0.12.47: gộp theo giai đoạn: một hàng = giai đoạn, ngày, các thứ trong tuần, giờ, nhánh.
        <table className="acc-table sched-phases" data-testid="schedule-phases">
          <thead>
            <tr>
              <th>Giai đoạn</th>
              <th>Từ ngày → đến ngày</th>
              <th>Các thứ</th>
              <th>Giờ</th>
              <th>Nhánh</th>
            </tr>
          </thead>
          <tbody>
            {[...new Set(rows.map((r) => r.phase ?? 1))]
              .sort((a, b) => a - b)
              .map((ph) => {
                const rs = rows.filter((r) => (r.phase ?? 1) === ph);
                const from = rs.map((r) => r.fromDate).sort()[0];
                const to = rs
                  .map((r) => r.toDate)
                  .sort()
                  .at(-1);
                const uniq = (xs: string[]) => [...new Set(xs)].join(', ');
                return (
                  <tr key={ph} data-testid="schedule-phase">
                    <td>
                      <b>Giai đoạn {ph}</b>
                    </td>
                    <td>
                      {shortDate(from)} → {shortDate(to ?? '')}
                    </td>
                    <td>
                      {[...rs]
                        .sort((a, b) => a.weekday - b.weekday)
                        .map((r) => WEEKDAY_NAME[r.weekday])
                        .join(', ')}
                    </td>
                    <td>{uniq(rs.map((r) => `${r.start} · ${r.minutes} phút`))}</td>
                    <td>
                      {uniq(
                        rs.map(
                          (r) =>
                            branches.find((x) => x.id === r.branchIds[0])?.name ?? 'Nhánh mặc định',
                        ),
                      )}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      )}
      {rows.length > 0 && <h3 className="acc-h3">Từng buổi trong tuần (bấm để sửa)</h3>}
      {rows.length > 0 && (
        <ul className="sched-list">
          {rows.map((r, i) => {
            const open = openRows.has(i);
            const branch = branches.find((x) => x.id === r.branchIds[0])?.name;
            const n = countDays(r.fromDate, r.toDate, r.weekday);
            return (
              <li key={i} className="sched-item" data-testid="schedule-row">
                <button
                  type="button"
                  className="sched-sum"
                  aria-expanded={open}
                  data-testid="schedule-summary"
                  onClick={() => {
                    const next = new Set(openRows);
                    if (open) next.delete(i);
                    else next.add(i);
                    setOpenRows(next);
                  }}
                >
                  <b>Giai đoạn {r.phase ?? 1}</b>
                  <span>
                    {WEEKDAY_NAME[r.weekday]} · {r.start} · {r.minutes} phút · {MODE_NAME[r.mode]} ·{' '}
                    {n} buổi · {branch ?? 'Nhánh mặc định'} · {shortDate(r.fromDate)} →{' '}
                    {shortDate(r.toDate)}
                  </span>
                  <span className="acc-muted">{open ? 'Thu gọn' : disabled ? 'Xem' : 'Sửa'}</span>
                </button>
                {open && (
                  <div className="sched-form">
                    <label className="ops-field">
                      <span className="ops-field__label">Giai đoạn</span>
                      <input
                        className="ui-input gt-count"
                        type="number"
                        min={1}
                        max={20}
                        aria-label="Giai đoạn"
                        value={r.phase ?? 1}
                        disabled={disabled}
                        onChange={(e) => set(i, { phase: Number(e.target.value) || 1 })}
                      />
                    </label>
                    <label className="ops-field">
                      <span className="ops-field__label">Thứ</span>
                      <select
                        className="ui-input"
                        aria-label="Thứ"
                        value={r.weekday}
                        disabled={disabled}
                        onChange={(e) => set(i, { weekday: Number(e.target.value) })}
                      >
                        {[1, 2, 3, 4, 5, 6, 7].map((w) => (
                          <option key={w} value={w}>
                            {WEEKDAY_NAME[w]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="ops-field">
                      <span className="ops-field__label">Giờ</span>
                      <input
                        className="ui-input"
                        type="time"
                        aria-label="Giờ"
                        value={r.start}
                        disabled={disabled}
                        onChange={(e) => set(i, { start: e.target.value })}
                      />
                    </label>
                    <label className="ops-field">
                      <span className="ops-field__label">Số phút</span>
                      <input
                        className="ui-input"
                        type="number"
                        min={10}
                        max={600}
                        aria-label="Số phút"
                        value={r.minutes}
                        disabled={disabled}
                        onChange={(e) => set(i, { minutes: Number(e.target.value) })}
                      />
                    </label>
                    <label className="ops-field">
                      <span className="ops-field__label">Nhánh</span>
                      <select
                        className="ui-input"
                        aria-label="Nhánh"
                        value={r.branchIds[0] ?? ''}
                        disabled={disabled}
                        onChange={(e) =>
                          set(i, { branchIds: e.target.value ? [e.target.value] : [] })
                        }
                      >
                        <option value="">Mặc định</option>
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="ops-field">
                      <span className="ops-field__label">Hình thức</span>
                      <select
                        className="ui-input"
                        aria-label="Hình thức"
                        value={r.mode}
                        disabled={disabled}
                        onChange={(e) => set(i, { mode: e.target.value as SessionMode })}
                      >
                        {MODES.map((m) => (
                          <option key={m} value={m}>
                            {MODE_NAME[m]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="ops-field">
                      <span className="ops-field__label">Từ ngày</span>
                      <input
                        className="ui-input"
                        type="date"
                        aria-label="Từ ngày"
                        value={r.fromDate}
                        disabled={disabled}
                        onChange={(e) => set(i, { fromDate: e.target.value })}
                      />
                    </label>
                    <label className="ops-field">
                      <span className="ops-field__label">Đến ngày</span>
                      <input
                        className="ui-input"
                        type="date"
                        aria-label="Đến ngày"
                        value={r.toDate}
                        disabled={disabled}
                        onChange={(e) => set(i, { toDate: e.target.value })}
                      />
                    </label>
                    {!disabled && (
                      <button
                        type="button"
                        className="ui-btn ui-btn--danger-line"
                        onClick={() => {
                          setRows(rows.filter((_, k) => k !== i));
                          setOpenRows(new Set());
                        }}
                      >
                        Bỏ dòng
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {!disabled && (
        <div className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => {
              setRows([...rows, rows.length ? { ...rows[rows.length - 1] } : blank()]);
              setOpenRows(new Set([...openRows, rows.length]));
            }}
          >
            Thêm dòng lịch
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="schedule-phase"
            onClick={() => {
              const last = rows[rows.length - 1] ?? blank();
              const from = rows.length ? addDays(last.toDate, 1) : last.fromDate;
              setOpenRows(new Set([...openRows, rows.length]));
              setRows([
                ...rows,
                {
                  ...last,
                  phase: (last.phase ?? 1) + (rows.length ? 1 : 0),
                  fromDate: from,
                  toDate: addDays(from, 90),
                },
              ]);
            }}
          >
            Thêm giai đoạn
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            onClick={() => void save()}
            data-testid="schedule-save"
          >
            Lưu lịch
          </button>
        </div>
      )}
    </section>
  );
}

interface Teacher {
  id: string;
  name: string;
}

/**
 * Buổi của lớp. `manage` (Vận hành): nghỉ / khôi phục, dạy thay. `teach` (chủ nhiệm, dạy thay): đổi lesson
 * của buổi chưa dạy. Mặc định hiện từ hôm nay; "Xem cả buổi đã qua" hiện hết.
 */
export function SessionList({
  sid,
  cid,
  manage,
  teach,
  teachers = [],
  reloadKey = 0,
}: {
  sid: string;
  cid: string;
  manage: boolean;
  teach: boolean;
  teachers?: Teacher[];
  reloadKey?: number;
}) {
  const [list, setList] = useState<SessionView[] | null>(null);
  const [past, setPast] = useState(false);
  const load = useCallback(() => {
    const q = past ? '' : `?from=${localDate(Date.now())}`;
    void api<SessionView[]>('GET', `/schools/${sid}/classes/${cid}/sessions${q}`).then((r) =>
      setList(r.ok ? r.data : []),
    );
  }, [sid, cid, past]);
  useEffect(load, [load, reloadKey]);
  const base = `/schools/${sid}/classes/${cid}/sessions`;
  const call = async (method: 'POST' | 'PUT' | 'PATCH', path: string, body: unknown) => {
    const r = await api(method, path, body);
    if (!r.ok) return toast(r.message, 'error');
    load();
  };
  const cancel = async (s: SessionView, on: boolean) => {
    if (on) {
      const ok = await confirmDialog({
        title: `Cho lớp nghỉ buổi ${whenText(s.scheduledAt)}?`,
        body: 'Buổi giữ trong lịch, ghi là nghỉ. Bài không dời: buổi sau gợi ý lesson chưa xong.',
        confirmLabel: 'Nghỉ buổi này',
        danger: true,
      });
      if (!ok.ok) return;
    }
    await call('POST', `${base}/${s.id}/cancel`, { cancelled: on });
  };
  /** Bản 3.2 đợt 5: "Dời buổi": đổi ngày giờ của buổi chưa dạy (giữ nội dung đã chuẩn bị). */
  const move = async (s: SessionView) => {
    const at = s.scheduledAt ?? Date.now();
    const d = await confirmDialog({
      title: `Dời buổi ${whenText(s.scheduledAt)}`,
      fields: [
        { label: 'Ngày (yyyy-mm-dd)', value: localDate(at) },
        { label: 'Giờ (HH:MM)', value: localTime(at) },
      ],
      confirmLabel: 'Dời buổi',
    });
    if (!d.ok) return;
    const [date, time] = d.values ?? [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || !/^\d{1,2}:\d{2}$/.test(time ?? ''))
      return toast('Ngày hoặc giờ không đúng.', 'warn');
    await call('PATCH', `${base}/${s.id}`, { scheduledAt: atLocal(date!, time!) });
  };
  return (
    <section className="acc-card" data-testid="class-sessions">
      <div className="acc-row acc-row--between">
        <h2 className="acc-h2">Buổi học</h2>
        <label className="ui-check acc-check">
          <input type="checkbox" checked={past} onChange={(e) => setPast(e.target.checked)} />
          <span>Xem cả buổi đã qua</span>
        </label>
      </div>
      {list?.length === 0 && (
        <p className="acc-muted">Chưa có buổi. Vận hành lập lịch tuần để sinh buổi.</p>
      )}
      {!!list?.length && (
        <div className="acc-scroll">
          <table className="acc-table">
            <thead>
              <tr>
                <th>Buổi</th>
                <th>Lesson</th>
                <th>Hình thức</th>
                <th>Trạng thái</th>
                <th>Dạy thay</th>
                <th aria-label="Thao tác" />
              </tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr
                  key={s.id}
                  data-testid="session-row"
                  data-id={s.id}
                  data-status={s.status}
                  className={s.status === 'cancelled' ? 'acc-off' : undefined}
                >
                  <td>
                    {whenText(s.scheduledAt)} · {s.minutes} phút
                  </td>
                  <td data-testid="session-lesson">
                    {teach && s.status === 'planned' ? (
                      <LessonPick
                        s={s}
                        onPick={(lesson) => void call('PATCH', `${base}/${s.id}`, { lesson })}
                      />
                    ) : null}{' '}
                    <span>{lessonText(s)}</span>
                    {s.lesson.items
                      .filter((i) => i.unit)
                      .map((i) => (
                        <span
                          key={`u-${i.branch}`}
                          className={i.unit!.over ? 'acc-warn' : 'acc-muted'}
                          data-testid="session-unit"
                          title={
                            i.unit!.over ? 'Vượt định mức buổi của Unit (không chặn)' : undefined
                          }
                        >
                          {' '}
                          · {i.unit!.unitName} · buổi {i.unit!.n}
                          {i.unit!.quota ? `/${i.unit!.quota}` : ''}
                        </span>
                      ))}
                    {s.status === 'done' && s.lesson.items.some((i) => i.done === false) && (
                      <span className="acc-warn" data-testid="session-partial">
                        {' '}
                        · dạy dở
                      </span>
                    )}
                  </td>
                  <td>{MODE_NAME[s.mode]}</td>
                  <td>{STATUS_NAME[s.status]}</td>
                  <td>
                    {manage && (s.status === 'planned' || s.status === 'live') ? (
                      <select
                        className="ui-input"
                        aria-label="Dạy thay"
                        value={s.substituteId ?? ''}
                        onChange={(e) =>
                          void call('PUT', `${base}/${s.id}/substitute`, {
                            userId: e.target.value || null,
                          })
                        }
                      >
                        <option value="">—</option>
                        {teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      (teachers.find((t) => t.id === s.substituteId)?.name ??
                      (s.substituteId ? 'Có' : '—'))
                    )}
                  </td>
                  <td>
                    {manage && s.status === 'planned' && (
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        data-testid="session-move"
                        onClick={() => void move(s)}
                      >
                        Dời buổi…
                      </button>
                    )}
                    {manage && s.status === 'planned' && (
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        onClick={() => void cancel(s, true)}
                      >
                        Nghỉ…
                      </button>
                    )}
                    {manage && s.status === 'cancelled' && (
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        onClick={() => void cancel(s, false)}
                      >
                        Khôi phục
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function LessonPick({
  s,
  onPick,
}: {
  s: SessionView;
  onPick: (v: 'auto' | 'review' | 'test' | 'free') => void;
}) {
  const value = s.lesson.kind === 'lesson' ? 'auto' : s.lesson.kind;
  return (
    <select
      className="ui-input"
      aria-label="Lesson của buổi"
      value={value}
      onChange={(e) => onPick(e.target.value as 'auto')}
    >
      {(['auto', 'review', 'test', 'free'] as const).map((k) => (
        <option key={k} value={k}>
          {LESSON_KIND_NAME[k]}
        </option>
      ))}
    </select>
  );
}

/** Nhập lịch lớp từ Excel (Vận hành): xem trước, lỗi theo dòng, lưu một lần. */
export function ScheduleImport({ sid }: { sid: string }) {
  const [preview, setPreview] = useState<{
    rows: ScheduleFileRow[];
    lines: number[];
    errors: RowError[];
  } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const pick = async (f: File) => {
    try {
      const t = scheduleRowsFrom(await readTable(f));
      if (t.missing.length)
        return toast(`Tệp thiếu cột: ${t.missing.join(', ')} (dòng tiêu đề).`, 'error');
      if (!t.rows.length) return toast('Tệp không có dòng nào.', 'error');
      const errors: RowError[] = [];
      t.rows.forEach((r, i) => errors.push(...checkScheduleRows([r], t.lines[i]).errors));
      setPreview({ ...t, errors });
    } catch (err) {
      toast((err as Error).message || 'Không đọc được tệp.', 'error');
    }
  };
  const save = async () => {
    if (!preview) return;
    const r = await api<{ classes: number; added: number }>(
      'POST',
      `/schools/${sid}/schedules/import`,
      {
        rows: preview.rows.map((x, i) => ({ ...x, line: preview.lines[i] })),
      },
    );
    if (!r.ok) {
      const errs = (r.extra.errors as RowError[] | undefined) ?? [];
      if (errs.length) setPreview({ ...preview, errors: errs });
      return toast(errs[0]?.message ?? r.message, 'error');
    }
    setPreview(null);
    toast(`Đã nhập lịch ${r.data.classes} lớp, sinh ${r.data.added} buổi.`);
  };
  const bad = new Map((preview?.errors ?? []).map((e) => [e.row, e.message]));
  return (
    <section className="acc-card" data-testid="schedule-import">
      <h2 className="acc-h2">Nhập lịch lớp từ Excel</h2>
      <p className="acc-muted">
        Cột: Lớp, Thứ (2…7, CN), Giờ, Số phút, Nhánh (tên giáo trình của lớp, trống = mặc định),
        Hình thức (Tại lớp / Trực tuyến / Kết hợp), Từ ngày, Đến ngày. Lịch của các lớp có trong tệp
        được thay bằng lịch trong tệp.
      </p>
      <div className="acc-row">
        <button type="button" className="ui-btn ui-btn--line" onClick={() => file.current?.click()}>
          Chọn tệp lịch (.xlsx, .csv)
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => downloadCsv('mau-lich-lop.csv', SCHEDULE_TEMPLATE)}
        >
          Tải tệp mẫu
        </button>
        <input
          ref={file}
          type="file"
          hidden
          accept=".xlsx,.csv,.txt"
          data-testid="schedule-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void pick(f);
            e.target.value = '';
          }}
        />
      </div>
      {preview && (
        <div className="acc-preview" data-testid="schedule-preview">
          {preview.errors.length > 0 && (
            <p className="acc-msg" role="alert">
              {preview.errors.length} dòng lỗi. Sửa tệp rồi chọn lại; chưa ghi dòng nào.
            </p>
          )}
          <table className="acc-table">
            <thead>
              <tr>
                <th>Dòng</th>
                <th>Lớp</th>
                <th>Thứ</th>
                <th>Giờ</th>
                <th>Số phút</th>
                <th>Nhánh</th>
                <th>Hình thức</th>
                <th>Từ</th>
                <th>Đến</th>
                <th>Lỗi</th>
              </tr>
            </thead>
            <tbody>
              {preview.rows.map((r, i) => (
                <tr key={i} className={bad.has(preview.lines[i]) ? 'acc-bad' : undefined}>
                  <td>{preview.lines[i]}</td>
                  <td>{r.className}</td>
                  <td>{r.weekday}</td>
                  <td>{r.start}</td>
                  <td>{r.minutes}</td>
                  <td>{r.branch}</td>
                  <td>{r.mode}</td>
                  <td>{r.fromDate}</td>
                  <td>{r.toDate}</td>
                  <td>{bad.get(preview.lines[i]) ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="acc-row">
            <button type="button" className="ui-btn ui-btn--line" onClick={() => setPreview(null)}>
              Hủy
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              disabled={preview.errors.length > 0}
              onClick={() => void save()}
              data-testid="schedule-import-save"
            >
              Lưu lịch {preview.rows.length} dòng
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
