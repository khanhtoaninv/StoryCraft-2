// Trang buổi (ngăn rộng ở trang lớp; kế hoạch "Lịch dạy và Trang buổi"): đầu trang là tên buổi (đậm) cùng một nút
// theo giờ: "Xem bài" (xa giờ; mờ khi Bài giảng chưa có tài nguyên) hoặc "Giảng bài" (trong khung giờ; bấm là buổi
// sang Đang dạy). Buổi quá giờ chưa dạy: không có nút riêng; mở tab Hoạt động / BTVN / Báo cáo thì hỏi ghi sổ bù
// (0.13.3), việc tồn ở Lịch dạy dẫn tới đó. Năm tab Thông tin · Bài giảng · BTVN · Hoạt động · Báo cáo. Vận hành: dạy thay, nghỉ (cuối tab Thông tin). Gộp trang "Sau buổi" cũ vào hai tab sau.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import type { ItemKind } from '../core/serverLib';
import { STATUS_NAME, teachPhase } from '../core/schedule';
import { confirmDialog, toast } from '../ui/overlay';
import { lessonText, whenText, type SessionView } from './ClassSchedule';
import type { JourneySession } from './journeyTypes';
import { usesView } from '../core/draftKit';
import { go } from './accountRoutes';
import { teach } from './KhoBai';
import type { Person } from './MentionArea';
import { Badge, Drawer, SoonList, Tabs, type Tone } from './OpsKit';
import { SessionActivity } from './SessionActivity';
import { classLines, type BookRow, type Report } from './sessionBook';
import { SessionContent } from './SessionContent';
import { SessionHomework } from './SessionHomework';
import { SessionInfo, type LiveMode, type PrevReport } from './SessionInfo';
import type { SessionTab } from './sessionLinks';
import { SessionReport } from './SessionReport';
import { startAndTeach } from './TeachShell';
import { ScreenHead } from './ScreenHead';

export const STATUS_TONE: Record<SessionView['status'], Tone> = {
  planned: 'muted',
  live: 'info',
  done: 'ok',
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
  const taught = s.status === 'live' || s.status === 'done';
  const cancelled = s.status === 'cancelled';
  const [tab, setTab] = useState<string>(startTab ?? (live ? 'hoat-dong' : 'thong-tin'));
  const [rows, setRows] = useState<BookRow[] | null>(null);
  const [isExam, setExam] = useState(s.isExam);
  const [picking, setPicking] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [roster, setRoster] = useState<Person[]>([]);
  const [previous, setPrevious] = useState<PrevReport | null | undefined>(undefined);
  const [code, setCode] = useState<string | null>(
    (s as SessionView & { joinCode?: string | null }).joinCode ?? null,
  );

  const load = useCallback(() => {
    if (!taught) return;
    void api<{ session: { isExam: boolean; rows: BookRow[] } | null }>(
      'GET',
      `/schools/${sid}/classes/${cid}/book?session=${s.id}`,
    ).then((r) => {
      if (!r.ok || !r.data.session) return;
      setRows(r.data.session.rows);
      setExam(r.data.session.isExam);
    });
  }, [sid, cid, s.id, taught]);
  useEffect(load, [load]);
  useEffect(() => {
    if (!taught) return;
    void api<Report>('GET', `${base}/summary`).then((r) => r.ok && setReport(r.data));
  }, [base, taught]);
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
  // Đang dạy: học sinh vào buổi là có mặt; đọc lại 5 giây một lần.
  useEffect(() => {
    if (!live) return;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [live, load]);
  useEffect(() => {
    if (!live || code) return;
    void api<{ live: { joinCode: string | null } | null }>(
      'GET',
      `/schools/${sid}/classes/${cid}/live`,
    ).then((r) => r.ok && setCode(r.data.live?.joinCode ?? null));
  }, [live, code, sid, cid]);

  const call = async (method: 'POST' | 'PUT' | 'PATCH', path: string, body?: unknown) => {
    const r = await api<{ joinCode?: string }>(method, path, body);
    if (!r.ok) {
      toast(r.message, 'error');
      return null;
    }
    onChange();
    return r.data;
  };
  // S1c: một lối dạy: bắt đầu là mở thẳng màn dạy (mục đầu của buổi, mã + QR, thanh buổi).
  // S0: buổi đã qua giờ mà chưa bắt đầu: ghi sổ bù (chuyển thẳng sang Đã dạy, có dấu "ghi bù").
  // Giờ hiện tại, cập nhật mỗi 30 giây để nút đổi theo khung giờ.
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const phase = teachPhase(s, clock);
  const overdue = s.status === 'planned' && phase === 'over';
  /** Mở tab ghi sổ của buổi quá giờ chưa dạy: hỏi ghi sổ bù trước (buổi sang "Đã dạy (ghi bù)", không cấp mã). */
  const goTab = async (next: string) => {
    if (overdue && canTeach && ['hoat-dong', 'btvn', 'bao-cao'].includes(next)) {
      const ok = await confirmDialog({
        title: 'Ghi sổ bù buổi này?',
        body: 'Buổi chuyển sang "Đã dạy (ghi bù)" để ghi điểm danh, điểm, báo cáo. Học sinh không vào buổi bằng mã được.',
        confirmLabel: 'Ghi sổ buổi này',
      });
      if (!ok.ok) return false;
      if (!(await call('POST', `${base}/late`))) return false;
    }
    setTab(next);
    return true;
  };
  // Mở thẳng tab ghi sổ (từ việc tồn) của buổi quá giờ: cũng hỏi ghi sổ bù.
  useEffect(() => {
    if (overdue && canTeach && ['hoat-dong', 'btvn', 'bao-cao'].includes(tab)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hỏi ghi sổ bù một lần khi mở thẳng tab ghi sổ
      void goTab(tab).then((ok) => ok || setTab('thong-tin'));
    }
    // Chỉ khi mở trang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const cancel = async (on: boolean) => {
    if (on) {
      const ok = await confirmDialog({
        title: `Cho lớp nghỉ buổi ${whenText(s.scheduledAt)}?`,
        body: 'Buổi giữ trong lịch, ghi là nghỉ. Bài không dời: buổi sau gợi ý lesson chưa xong.',
        confirmLabel: 'Nghỉ buổi này',
        danger: true,
      });
      if (!ok.ok) return;
    }
    await call('POST', `${base}/cancel`, { cancelled: on });
  };
  const editable = canTeach && taught;
  const items = (s as JourneySession).items ?? [];
  const teacherName = s.substituteId
    ? `Dạy thay: ${teachers.find((t) => t.id === s.substituteId)?.name ?? 'có'}`
    : 'Chủ nhiệm lớp';
  // "Xem bài" mở tài nguyên đầu của tab Bài giảng; chưa có tài nguyên thì mờ.
  const viewItem = items.find((i) => i.kind === 'item' && !i.disabled);
  const title =
    s.title || (s.lesson.items.length || s.lesson.kind !== 'auto' ? lessonText(s) : 'Chưa có bài');
  const lessons = s.lesson.items
    .filter((i) => i.ref)
    .map((i) => i.title ?? '')
    .filter(Boolean)
    .join(', ');
  const notYet = (
    <section className="acc-card" data-testid="sb-not-taught">
      <p className="acc-muted">Buổi chưa dạy: chưa có gì để ghi.</p>
    </section>
  );
  const ops = manage && s.status !== 'done' && (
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
        {s.status !== 'planned' && (
          <Badge tone={STATUS_TONE[s.status]}>
            {STATUS_NAME[s.status]}
            {s.late ? ' (ghi bù)' : ''}
          </Badge>
        )}
        {s.isExam && <Badge tone="muted">Có kiểm tra</Badge>}
        {s.substituteId && <Badge tone="warn">{teacherName}</Badge>}
      </div>
      <div className="session-actions ses-head" data-testid="session-actions">
        <span className="ses-head__plan" data-testid="panel-lesson">
          <b className="ses-head__title">{title}</b>
        </span>
        <span className="acc-row">
          {canTeach && (live || (s.status === 'planned' && phase === 'now')) && (
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              onClick={() =>
                void startAndTeach(sid, cid, s.id, live).then((ok) => ok && onChange())
              }
              data-testid="panel-start"
            >
              Giảng bài
            </button>
          )}
          {s.status !== 'cancelled' && !(live || phase === 'now') && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!viewItem}
              title={viewItem ? undefined : 'Bài giảng chưa có tài nguyên'}
              onClick={() => {
                if (!viewItem) return;
                const it = { kind: viewItem.itemKind as ItemKind, id: viewItem.ref };
                // 0.13.4: "Xem bài" là Dạy thử của tài nguyên (đủ công cụ Trình chiếu, Quản lớp); Thoát về trang buổi.
                if (usesView(it.kind))
                  go(
                    `#/day-thu/${encodeURIComponent(it.id)}?ve=${encodeURIComponent(location.hash)}`,
                  );
                else teach(it);
              }}
              data-testid="panel-view"
            >
              Xem bài
            </button>
          )}
        </span>
      </div>
      <Tabs
        label="Phần của buổi"
        value={tab}
        onChange={(t) => void goTab(t)}
        items={[
          { id: 'thong-tin', label: 'Thông tin' },
          { id: 'bai-giang', label: 'Bài giảng' },
          { id: 'btvn', label: 'BTVN' },
          { id: 'hoat-dong', label: 'Hoạt động' },
          { id: 'bao-cao', label: 'Báo cáo' },
        ]}
      />
      {tab === 'thong-tin' && (
        <SessionInfo
          key={s.id}
          sid={sid}
          cid={cid}
          base={base}
          s={s as SessionView & { liveMode?: LiveMode }}
          canTeach={canTeach}
          teacherName={teacherName}
          teachers={teachers}
          joinCode={code}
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
        <SessionHomework rows={rows} homework={previous?.homeworkText ?? null} taught={taught} />
      )}
      {tab === 'hoat-dong' &&
        (taught ? (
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
        ) : (
          notYet
        ))}
      {tab === 'bao-cao' &&
        (!taught ? (
          notYet
        ) : report ? (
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
            onSaved={(next, closed) => {
              setReport(next);
              if (closed) onChange();
            }}
          />
        ) : (
          <p className="acc-muted">Đang tải…</p>
        ))}
      <SoonList
        items={[
          ['Thanh công cụ trình chiếu, chiếu PDF trong khung', 'Mốc 13'],
          ['Máy học sinh theo giáo viên, hỏi nhanh', 'Mốc 14'],
        ]}
      />
    </Drawer>
  );
}
