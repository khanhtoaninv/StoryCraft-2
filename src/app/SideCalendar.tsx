// Lịch tháng ở cuối thanh bên (bản phác `chuan-ux/thanh-ben-tao-lich-thang.html`), trước mắt cho người dạy:
// ngày có buổi nền nhạt kèm chấm (đen: còn buổi chưa có bài; xám: mọi buổi đã có bài), hôm nay có vòng.
// Bấm ngày một buổi thì tới buổi đó; nhiều buổi thì hiện danh sách trong ngày để chọn.
import { useEffect, useMemo, useState } from 'react';
import { api } from '../core/apiClient';
import { addDays, localDate, localTime, localWeekday, mondayOf } from '../core/schedule';
import { go } from './accountRoutes';
import { sessionHash } from './sessionLinks';

interface Cell {
  id: string;
  schoolId: string;
  classId: string;
  className: string;
  scheduledAt: number | null;
  status: 'planned' | 'live' | 'done' | 'cancelled';
  prepared?: boolean;
  lesson?: { items?: { title?: string | null; ref?: string | null }[] };
}

const HEAD = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const DAY_NAME = ['', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
const dm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
const monthOf = (d: string) => d.slice(0, 7);
const shiftMonth = (m: string, n: number) => {
  const [y, mo] = m.split('-').map(Number);
  const t = y * 12 + (mo - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
};

export function SideCalendar() {
  const [today] = useState(() => localDate(Date.now()));
  const [month, setMonth] = useState(() => monthOf(localDate(Date.now())));
  const [list, setList] = useState<Cell[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  // Lưới 6 hàng từ Thứ 2 của tuần chứa mùng 1.
  const start = mondayOf(`${month}-01`);
  const days = useMemo(() => Array.from({ length: 42 }, (_, i) => addDays(start, i)), [start]);
  useEffect(() => {
    let live = true;
    void api<{ sessions: Cell[] }>('GET', `/me/week?from=${start}&days=42`).then((r) => {
      if (live && r.ok) setList(r.data.sessions);
    });
    return () => {
      live = false;
    };
  }, [start]);
  const byDay = useMemo(() => {
    const m = new Map<string, Cell[]>();
    for (const s of list ?? []) {
      if (s.scheduledAt === null || s.status === 'cancelled') continue;
      const d = localDate(s.scheduledAt);
      m.set(
        d,
        [...(m.get(d) ?? []), s].sort((a, b) => a.scheduledAt! - b.scheduledAt!),
      );
    }
    return m;
  }, [list]);
  const goTo = (s: Cell) => go(sessionHash(s.schoolId, s.classId, s.id));
  const pick = (d: string) => {
    const got = byDay.get(d);
    if (!got?.length) return;
    if (got.length === 1) return goTo(got[0]);
    setOpen(open === d ? null : d);
  };
  const [y, mo] = month.split('-');
  const openList = open ? (byDay.get(open) ?? []) : [];
  return (
    <section className="sidecal" aria-label="Lịch tháng" data-testid="side-calendar">
      <div className="sidecal__head">
        <button
          type="button"
          className="sidecal__nav"
          aria-label="Tháng trước"
          data-testid="cal-prev"
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          ‹
        </button>
        <b data-testid="cal-month">
          Tháng {Number(mo)}/{y}
        </b>
        <button
          type="button"
          className="sidecal__nav"
          aria-label="Tháng sau"
          data-testid="cal-next"
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          ›
        </button>
      </div>
      <div className="sidecal__grid" role="grid">
        {HEAD.map((h) => (
          <span key={h} className="sidecal__dow">
            {h}
          </span>
        ))}
        {days.map((d) => {
          const got = byDay.get(d) ?? [];
          const todo = got.some((s) => s.status !== 'done' && !s.prepared);
          const cls = [
            'sidecal__day',
            monthOf(d) !== month && 'sidecal__day--out',
            d === today && 'sidecal__day--today',
            got.length > 0 && 'sidecal__day--has',
          ]
            .filter(Boolean)
            .join(' ');
          return got.length ? (
            <button
              key={d}
              type="button"
              className={cls}
              data-testid="cal-day"
              data-date={d}
              aria-label={`${DAY_NAME[localWeekday(got[0].scheduledAt!)]} ${dm(d)}: ${got.length} buổi`}
              onClick={() => pick(d)}
            >
              {Number(d.slice(8))}
              <i className={todo ? 'sidecal__dot sidecal__dot--todo' : 'sidecal__dot'} />
            </button>
          ) : (
            <span key={d} className={cls}>
              {Number(d.slice(8))}
            </span>
          );
        })}
      </div>
      <div className="sidecal__legend">
        <span>
          <i className="sidecal__dot sidecal__dot--todo" /> chưa có bài
        </span>
        <span>
          <i className="sidecal__dot" /> đã có bài
        </span>
      </div>
      {open && openList.length > 1 && (
        <div className="sidecal__pop" data-testid="cal-pop">
          <b>
            {DAY_NAME[localWeekday(openList[0].scheduledAt!)]}, {dm(open)} · {openList.length} buổi
          </b>
          {openList.map((s) => (
            <button
              key={s.id}
              type="button"
              className="sidecal__row"
              data-testid="cal-session"
              onClick={() => goTo(s)}
            >
              <b>
                {localTime(s.scheduledAt!)} · Lớp {s.className}
              </b>
              <small>{s.prepared ? 'Đã có bài' : 'Chưa có bài'}</small>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
