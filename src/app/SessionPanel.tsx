// Trang buổi (ngăn rộng ở trang lớp; kế hoạch "Lịch dạy và Trang buổi"; 0.13.9): đầu trang là tên buổi (đậm), dấu
// Xong / Chưa xong và nút "Giảng bài" (mờ khi tab Bài giảng chưa có tài nguyên; mở màn dạy ở Trình chiếu, không cấp
// mã, không đổi trạng thái buổi). Năm tab Thông tin · Bài giảng · BTVN · Hoạt động (Điểm danh, Gamify, Báo cáo +
// Chốt / Mở buổi) · Live. Nhập tự do ở mọi thời điểm; Chốt buổi là khóa (Xong), "Mở buổi" để sửa. Vận hành: dạy
// thay, nghỉ (cuối tab Thông tin).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { DONE_NAME, hasResources, sessionState, type DoneState } from '../core/schedule';
import { confirmDialog, toast } from '../ui/overlay';
import { lessonText, whenText, type SessionView } from './ClassSchedule';
import type { JourneySession } from './journeyTypes';
import type { Person } from './MentionArea';
import { Badge, Drawer, SoonList, Tabs, type Tone } from './OpsKit';
import { SessionActivity } from './SessionActivity';
import { classLines, type BookRow, type Report } from './sessionBook';
import { SessionContent } from './SessionContent';
import { SessionHomework } from './SessionHomework';
import { SessionInfo, type PrevReport } from './SessionInfo';
import { liveBlock, SessionLive } from './SessionLive';
import type { SessionTab } from './sessionLinks';
import { SessionReport } from './SessionReport';
import { openTeach } from './TeachShell';
import { ScreenHead } from './ScreenHead';

export const STATE_TONE: Record<DoneState, Tone> = {
  open: 'muted',
  done: 'ok',
  overdue: 'warn',
  cancelled: 'bad',
};

export function SessionPanel({
  sid,
  cid,
  className,
  s,
  tab: startTab,
  canTeach,
  manage,
  teachers = [],
  onClose,
  onChange,
}: {
  sid: string;
  cid: string;
  className: string;
  s: SessionView;
  /** Tab mở sẵn (theo địa chỉ); trống: đang dạy mở Hoạt động, còn lại mở Thông tin. */
  tab?: SessionTab;
  /** Chủ nhiệm / người dạy thay buổi này: bắt đầu, điểm danh, ghi sổ. */
  canTeach: boolean;
  /** Vận hành: nghỉ / khôi phục, phân công dạy thay. */
  manage: boolean;
  teachers?: { id: string; name: string }[];
  onClose: () => void;
  onChange: () => void;
}) {
  const base = `/schools/${sid}/classes/${cid}/sessions/${s.id}`;
  const live = s.status === 'live';
  const cancelled = s.status === 'cancelled';
  const closed = !!s.closedAt;
  // Nhập tự do ở mọi thời điểm (kể cả dạy chay, trước giờ); chỉ buổi nghỉ không có gì để ghi.
  const active = !cancelled;
  // Địa chỉ `tab=bao-cao` mở tab Hoạt động rồi cuộn tới phần Báo cáo.
  const [tab, setTab] = useState<string>(
    startTab === 'bao-cao' ? 'hoat-dong' : (startTab ?? 'thong-tin'),
  );
  const [toReport, setToReport] = useState(startTab === 'bao-cao');
  const [rows, setRows] = useState<BookRow[] | null>(null);
  const [isExam, setExam] = useState(s.isExam);
  const [picking, setPicking] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [roster, setRoster] = useState<Person[]>([]);
  const [previous, setPrevious] = useState<PrevReport | null | undefined>(undefined);

  const load = useCallback(() => {
    if (!active) return;
    void api<{ session: { isExam: boolean; rows: BookRow[] } | null }>(
      'GET',
      `/schools/${sid}/classes/${cid}/book?session=${s.id}`,
    ).then((r) => {
      if (!r.ok || !r.data.session) return;
      setRows(r.data.session.rows);
      setExam(r.data.session.isExam);
    });
  }, [sid, cid, s.id, active]);
  useEffect(load, [load]);
  useEffect(() => {
    if (!active) return;
    void api<Report>('GET', `${base}/summary`).then((r) => r.ok && setReport(r.data));
  }, [base, active, s.closedAt]);
  useEffect(() => {
    void api<{ students: Person[] }>('GET', `/schools/${sid}/classes/${cid}/students`).then(
      (r) => r.ok && setRoster(r.data.students),
    );
  }, [sid, cid]);
  // Buổi trước = buổi đã dạy gần nhất đứng trước buổi này.
  useEffect(() => {
    void api<{ recent: PrevReport[] }>('GET', `/schools/${sid}/classes/${cid}/brief`).then((r) => {
      if (!r.ok) return setPrevious(null);
      setPrevious(
        r.data.recent.find(
          (x) => x.id !== s.id && (x.at ?? 0) < (s.scheduledAt ?? Number.MAX_SAFE_INTEGER),
        ) ?? null,
      );
    });
  }, [sid, cid, s.id, s.scheduledAt]);
  // Đang Live: học sinh vào buổi là có mặt; đọc lại 5 giây một lần.
  useEffect(() => {
    if (!live) return;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [live, load]);
  // Cuộn tới phần Báo cáo khi mở bằng địa chỉ `tab=bao-cao`.
  useEffect(() => {
    if (!toReport || tab !== 'hoat-dong' || !report) return;
    document.getElementById('sec-bao-cao')?.scrollIntoView({ block: 'start' });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- cuộn một lần
    setToReport(false);
  }, [toReport, tab, report]);

  const call = async (method: 'POST' | 'PUT' | 'PATCH', path: string, body?: unknown) => {
    const r = await api(method, path, body);
    if (!r.ok) {
      toast(r.message, 'error');
      return null;
    }
    onChange();
    return r.data;
  };
  // Giờ hiện tại, cập nhật mỗi 30 giây để dấu và tab Live đổi theo giờ.
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const state = sessionState(s, clock);
  const cancel = async (on: boolean) => {
    if (on) {
      const ok = await confirmDialog({
        title: `Cho lớp nghỉ buổi ${whenText(s.scheduledAt)}?`,
        body: 'Buổi giữ trong lịch, ghi là nghỉ.',
        confirmLabel: 'Nghỉ buổi này',
        danger: true,
      });
      if (!ok.ok) return;
    }
    await call('POST', `${base}/cancel`, { cancelled: on });
  };
  const editable = canTeach && active && !closed;
  const items = (s as JourneySession).items ?? [];
  const teacherName = s.substituteId
    ? `Dạy thay: ${teachers.find((t) => t.id === s.substituteId)?.name ?? 'có'}`
    : 'Chủ nhiệm lớp';
  const resources = hasResources(s as JourneySession);
  const title =
    s.title || (s.lesson.items.length || s.lesson.kind !== 'auto' ? lessonText(s) : 'Chưa có bài');
  const lessons = s.lesson.items
    .filter((i) => i.ref)
    .map((i) => i.title ?? '')
    .filter(Boolean)
    .join(', ');
  const noLive = liveBlock(s as JourneySession, canTeach, clock);
  const ops = manage && !closed && s.status !== 'done' && (
    <section className="acc-card">
      <h3 className="acc-h3">Vận hành</h3>
      {(s.status === 'planned' || live) && (
        <label className="ops-field">
          <span className="ops-field__label">Giáo viên dạy thay buổi này</span>
          <select
            className="ui-input"
            aria-label="Dạy thay"
            value={s.substituteId ?? ''}
            onChange={(e) =>
              void call('PUT', `${base}/substitute`, { userId: e.target.value || null })
            }
          >
            <option value="">— Không (chủ nhiệm dạy)</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <span className="acc-row">
        {s.status === 'planned' && (
          <button
            type="button"
            className="ui-btn ui-btn--danger-line"
            onClick={() => void cancel(true)}
          >
            Cho nghỉ buổi này…
          </button>
        )}
        {cancelled && (
          <button type="button" className="ui-btn ui-btn--line" onClick={() => void cancel(false)}>
            Khôi phục buổi
          </button>
        )}
      </span>
    </section>
  );

  return (
    <Drawer
      title={`Lớp ${className} · ${whenText(s.scheduledAt)}`}
      onClose={onClose}
      testId="session-panel"
      wide
      head={
        <ScreenHead
          back={onClose}
          backTest="panel-exit"
          esc={false}
          testId="panel-head"
          crumbs={[{ label: `Lớp ${className}`, onGo: onClose }]}
          leaf={whenText(s.scheduledAt)}
        ></ScreenHead>
      }
    >
      <div className="acc-row">
        {state !== 'open' && (
          <Badge tone={STATE_TONE[state]}>
            {DONE_NAME[state]}
            {closed ? ' · đã khóa' : ''}
          </Badge>
        )}
        {live && <Badge tone="info">Đang Live</Badge>}
        {s.isExam && <Badge tone="muted">Có kiểm tra</Badge>}
        {s.substituteId && <Badge tone="warn">{teacherName}</Badge>}
      </div>
      <div className="session-actions ses-head" data-testid="session-actions">
        <span className="ses-head__plan" data-testid="panel-lesson">
          <b className="ses-head__title">{title}</b>
        </span>
        <span className="acc-row">
          {!cancelled && (
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              disabled={!resources}
              title={resources ? undefined : 'Bài giảng chưa có tài nguyên'}
              onClick={() => openTeach(sid, cid, s.id)}
              data-testid="panel-start"
            >
              Giảng bài
            </button>
          )}
        </span>
      </div>
      <Tabs
        label="Phần của buổi"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'thong-tin', label: 'Thông tin' },
          { id: 'bai-giang', label: 'Bài giảng' },
          { id: 'btvn', label: 'BTVN' },
          { id: 'hoat-dong', label: 'Hoạt động' },
          { id: 'live', label: 'Live', disabled: !!noLive, title: noLive ?? undefined },
        ]}
      />
      {tab === 'thong-tin' && (
        <SessionInfo
          key={s.id}
          sid={sid}
          cid={cid}
          base={base}
          s={s}
          canTeach={canTeach}
          teacherName={teacherName}
          teachers={teachers}
          roster={roster}
          previous={previous}
          call={(method, path, body) => call(method, path, body)}
          onChanged={onChange}
        >
          {ops}
        </SessionInfo>
      )}
      {tab === 'bai-giang' && (
        <SessionContent
          key={s.id}
          sid={sid}
          cid={cid}
          base={base}
          s={s}
          items={items}
          lessons={(s as JourneySession).lessons ?? []}
          roster={roster}
          editable={canTeach && !cancelled}
          onChange={onChange}
          picking={picking}
          onPicking={setPicking}
          link={{
            base,
            back: `#/truong/${sid}/lop/${cid}?buoi=${encodeURIComponent(s.id)}&tab=bai-giang`,
            klass: `Lớp ${className}`,
            session: whenText(s.scheduledAt),
          }}
        />
      )}
      {tab === 'btvn' && (
        <SessionHomework rows={rows} homework={previous?.homeworkText ?? null} taught={active} />
      )}
      {tab === 'hoat-dong' &&
        (!active ? (
          <section className="acc-card" data-testid="sb-not-taught">
            <p className="acc-muted">Buổi nghỉ: không có gì để ghi.</p>
          </section>
        ) : (
          <>
            <nav className="ses-index" aria-label="Các phần của Hoạt động" data-testid="act-index">
              {[
                ['sec-diem-danh', 'Điểm danh'],
                ['sec-gamify', 'Gamify'],
                ['sec-bao-cao', 'Báo cáo'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => document.getElementById(id)?.scrollIntoView({ block: 'start' })}
                >
                  {label}
                </button>
              ))}
            </nav>
            <SessionActivity
              sid={sid}
              base={base}
              className={className}
              scheduledAt={s.scheduledAt}
              live={live}
              isExam={isExam}
              editable={editable}
              rows={rows}
              setRows={(f) => setRows((list) => list && f(list))}
              reload={load}
              shared={report ? classLines(report, lessons, roster) : []}
              previousHomework={previous?.homeworkText ?? null}
            />
            <section id="sec-bao-cao" className="ses-section">
              <h2 className="acc-h3 ses-section__head">Báo cáo</h2>
              {report ? (
                <SessionReport
                  key={s.id}
                  base={base}
                  className={className}
                  s={s}
                  items={items}
                  roster={roster}
                  rows={rows}
                  report={report}
                  editable={editable}
                  canTeach={canTeach}
                  onSaved={(next, changed) => {
                    setReport(next);
                    if (changed) onChange();
                  }}
                />
              ) : (
                <p className="acc-muted">Đang tải…</p>
              )}
            </section>
          </>
        ))}
      {tab === 'live' && (
        <SessionLive base={base} s={s as JourneySession} canTeach={canTeach} onChange={onChange} />
      )}
      <SoonList
        items={[
          ['Thanh công cụ trình chiếu, chiếu PDF trong khung', 'Mốc 13'],
          ['Máy học sinh theo giáo viên, hỏi nhanh', 'Mốc 14'],
        ]}
      />
    </Drawer>
  );
}
