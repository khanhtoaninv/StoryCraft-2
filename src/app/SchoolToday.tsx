// Khối "Hôm nay" của Điều hành (S2a phiên 47): đang dạy, sắp tới, quá giờ chưa bắt đầu (kèm "Nhắc giáo viên
// chốt"), dạy thay hôm nay. Nút xử lý cho cảnh báo lớp hết bài: "Báo Học vụ", "Đổi sang Ôn tập".
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { localTime } from '../core/schedule';
import { confirmDialog, toast } from '../ui/overlay';
import { whenText } from './ClassSchedule';
import { Badge, Card, Empty } from './OpsKit';

interface Row {
  id: string;
  classId: string;
  className: string;
  scheduledAt: number;
  minutes: number;
  status: string;
  teacherId: string | null;
  teacherName: string;
  substitute: boolean;
}
interface TodayData {
  now: number;
  live: Row[];
  upcoming: Row[];
  overdue: Row[];
  subs: Row[];
  done: number;
}

export function SchoolToday({ sid }: { sid: string }) {
  const [d, setD] = useState<TodayData | null>(null);
  const load = useCallback(
    () => void api<TodayData>('GET', `/schools/${sid}/today`).then((r) => r.ok && setD(r.data)),
    [sid],
  );
  useEffect(load, [load]);
  const remind = async (r: Row) => {
    const res = await api('POST', `/schools/${sid}/notices`, { kind: 'close', sessionId: r.id });
    if (!res.ok) return toast(res.message, 'error');
    toast(`Đã nhắc ${r.teacherName || 'giáo viên'} chốt buổi lớp ${r.className}.`);
  };
  const line = (r: Row, extra?: React.ReactNode) => (
    <li key={r.id} data-testid="today-ops-row">
      <span className="acc-row">
        <b>
          {r.status === 'planned' && r.scheduledAt < (d?.now ?? 0) - 86_400_000
            ? whenText(r.scheduledAt)
            : localTime(r.scheduledAt)}
        </b>
        <span>Lớp {r.className}</span>
        <span className="acc-muted">{r.teacherName || 'chưa có người dạy'}</span>
        {r.substitute && <Badge tone="warn">Dạy thay</Badge>}
      </span>
      <span className="acc-actions">
        {extra}
        <a className="ui-btn ui-btn--line" href={`#/truong/${sid}/lop/${r.classId}?buoi=${r.id}`}>
          Mở buổi
        </a>
      </span>
    </li>
  );
  return (
    <Card
      title="Hôm nay"
      testId="ops-today"
      actions={
        <button type="button" className="ui-btn ui-btn--line" onClick={load}>
          Tải lại
        </button>
      }
    >
      {!d && <p className="acc-muted">Đang tải…</p>}
      {d && (
        <div className="acc-split">
          <div className="acc-group">
            <h3 className="acc-h3">Đang dạy ({d.live.length})</h3>
            {d.live.length === 0 && <p className="acc-muted">Chưa lớp nào đang dạy.</p>}
            <ul className="ops-list">{d.live.map((r) => line(r))}</ul>
            <h3 className="acc-h3">Sắp tới ({d.upcoming.length})</h3>
            {d.upcoming.length === 0 && <p className="acc-muted">Hết buổi hôm nay.</p>}
            <ul className="ops-list">{d.upcoming.map((r) => line(r))}</ul>
          </div>
          <div className="acc-group">
            <h3 className="acc-h3">Quá giờ chưa bắt đầu ({d.overdue.length})</h3>
            {d.overdue.length === 0 && <Empty title="Không có buổi quá giờ" />}
            <ul className="ops-list" data-testid="ops-overdue">
              {d.overdue.map((r) =>
                line(
                  r,
                  <button
                    type="button"
                    className="ui-btn ui-btn--primary"
                    data-testid="remind-close"
                    onClick={() => void remind(r)}
                  >
                    Nhắc giáo viên chốt
                  </button>,
                ),
              )}
            </ul>
            <h3 className="acc-h3">Dạy thay hôm nay ({d.subs.length})</h3>
            {d.subs.length === 0 && <p className="acc-muted">Không có.</p>}
            <ul className="ops-list">{d.subs.map((r) => line(r))}</ul>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Nút xử lý cho cảnh báo "lớp hết bài": báo Học vụ, đổi các buổi hết bài sang Ôn tập. */
export function LessonWarnActions({
  sid,
  classId,
  onDone,
}: {
  sid: string;
  classId: string;
  onDone: () => void;
}) {
  const report = async () => {
    const r = await api('POST', `/schools/${sid}/notices`, { kind: 'academic', classId });
    if (!r.ok) return toast(r.message, 'error');
    toast('Đã báo Học vụ. Lời báo hiện ở trang đầu Học vụ.');
  };
  const review = async () => {
    const ok = await confirmDialog({
      title: 'Đổi các buổi hết bài sang Ôn tập?',
      body: 'Tối đa 4 buổi sắp tới đang hết bài của nhánh chuyển thành "Ôn tập". Đổi lại được ở từng buổi.',
      confirmLabel: 'Đổi sang Ôn tập',
    });
    if (!ok.ok) return;
    const r = await api<{ changed: number }>(
      'POST',
      `/schools/${sid}/classes/${classId}/review-fill`,
      {
        count: 4,
      },
    );
    if (!r.ok) return toast(r.message, 'error');
    toast(`Đã đổi ${r.data.changed} buổi sang Ôn tập.`);
    onDone();
  };
  return (
    <>
      <button
        type="button"
        className="ui-btn ui-btn--line"
        data-testid="warn-academic"
        onClick={() => void report()}
      >
        Báo Học vụ
      </button>
      <button type="button" className="ui-btn ui-btn--line" onClick={() => void review()}>
        Đổi sang Ôn tập
      </button>
    </>
  );
}
