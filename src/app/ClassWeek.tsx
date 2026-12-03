// Lịch tuần theo lớp của trang Lịch dạy (Giáo viên, Vận hành) và biểu tượng trạng thái của buổi. Cùng bố cục
// bảng với "Dùng cho buổi": hàng là lớp, cột là Thứ 2 … Chủ nhật; bấm tên lớp đi tới lớp, bấm buổi mở khung
// nổi của buổi (nơi gọi lo phần khung nổi).
import { useMemo, type ReactNode } from 'react';
import { WEEKDAY_NAME, type SessionStatus } from '../core/schedule';
import { buildWeek, weekDates, type GridClass } from './weekGrid';

/** Phần tối thiểu của một buổi để xếp vào bảng. */
export interface CalItem {
  id: string;
  scheduledAt: number | null;
  status: SessionStatus;
  schoolId: string;
  classId: string;
  className: string;
  schoolName: string;
}

const dm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

/** Đã dạy: dấu tích xanh; đang dạy (dạy dở): gạch ngang cam. Buổi khác không có dấu. */
export function StatusMark({ status }: { status: SessionStatus }) {
  if (status !== 'done' && status !== 'live') return null;
  return (
    <span
      className={`sess-mark sess-mark--${status}`}
      data-testid="sess-mark"
      data-status={status}
      role="img"
      aria-label={status === 'done' ? 'Đã dạy' : 'Đang dạy'}
      title={status === 'done' ? 'Đã dạy' : 'Đang dạy'}
    >
      {status === 'done' ? '✓' : '–'}
    </span>
  );
}

/** Ký hiệu trong hàng lesson (hộp Chọn từ giáo trình): đã dạy xong, dạy dở; cùng dạng với ký hiệu ở Lịch. */
export function LessonMark({ done, label }: { done: boolean; label: string }) {
  return (
    <span
      className={`sess-mark sess-mark--inline sess-mark--${done ? 'done' : 'live'}`}
      data-testid="lesson-mark"
      data-status={done ? 'done' : 'partial'}
      role="img"
      aria-label={label}
      title={label}
    >
      {done ? '✓' : '–'}
    </span>
  );
}

export const classHash = (sid: string, cid: string) => `#/truong/${sid}/lop/${cid}`;

export function ClassWeek<T extends CalItem>({
  monday,
  today,
  items,
  cell,
}: {
  monday: string;
  today: string;
  items: T[];
  /** Nội dung một ô buổi (đã gồm nút bấm mở khung nổi). */
  cell: (s: T) => ReactNode;
}) {
  const dates = weekDates(monday);
  const { rows, byId, many } = useMemo(() => {
    const byId = new Map(items.map((s) => [s.id, s]));
    const classes = new Map<string, GridClass>();
    for (const s of items) {
      if (s.scheduledAt === null) continue;
      const key = `${s.schoolId}|${s.classId}`;
      const c = classes.get(key) ?? {
        sid: s.schoolId,
        cid: s.classId,
        name: s.className,
        school: s.schoolName,
        sessions: [],
      };
      c.sessions.push({
        id: s.id,
        at: s.scheduledAt,
        status: s.status,
        titles: [],
        had: false,
        locked: false,
      });
      classes.set(key, c);
    }
    return {
      rows: buildWeek([...classes.values()], monday),
      byId,
      many: new Set(items.map((s) => s.schoolId)).size > 1,
    };
  }, [items, monday]);
  return (
    <div className="wk-card" data-testid="week-table">
      <div className="wk-scroll">
        <table className="wk">
          <thead>
            <tr>
              <th className="wk__cls">Lớp</th>
              {dates.map((d, i) => (
                <th key={d} className={d === today ? 'wk__today' : undefined}>
                  {WEEKDAY_NAME[i + 1]}
                  <small>{dm(d)}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className={row.line === 0 ? 'wk__first' : 'wk__sub'}>
                <th scope="row" className="wk__cls">
                  {row.line === 0 ? (
                    <>
                      <a
                        className="wk__link"
                        href={classHash(row.cls.sid, row.cls.cid)}
                        data-testid="week-class"
                      >
                        Lớp {row.cls.name}
                      </a>
                      {many && row.cls.school && <small>{row.cls.school}</small>}
                    </>
                  ) : (
                    <small>Buổi {row.line + 1}</small>
                  )}
                </th>
                {row.cells.map((g, i) => (
                  <td
                    key={dates[i]}
                    className={dates[i] === today ? 'wk__today' : undefined}
                    data-testid="week-day"
                    data-date={dates[i]}
                  >
                    {g && byId.get(g.id) ? cell(byId.get(g.id)!) : <span className="wk__none" />}
                  </td>
                ))}
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td className="wk__empty" colSpan={8}>
                  Tuần này chưa có buổi nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
