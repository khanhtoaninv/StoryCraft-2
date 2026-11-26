// Hành trình lớp (S1a phiên 47; SPEC 3.1): tab đầu của Trang lớp. Dòng thời gian theo tuần trong khung cuộn
// riêng, mở ra ở tuần này (trang không tự cuộn); buổi đã qua hiện sẵn (cuộn lên xem); lọc "chỉ buổi chưa ghi sổ". Mỗi buổi một thẻ (SessionCard).
import { useEffect, useMemo, useRef, useState } from 'react';
import { localDate, mondayOf } from '../core/schedule';
import type { Journey } from './journeyTypes';
import { Card, Empty } from './OpsKit';
import { SessionCard } from './SessionCard';

export function ClassJourney({
  journey,
  onOpen,
}: {
  journey: Journey | null;
  onOpen: (id: string) => void;
}) {
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [today] = useState(() => localDate(Date.now()));
  const thisWeek = mondayOf(today);
  const now = journey?.now ?? 0;
  const weeks = useMemo(() => {
    const m = new Map<string, Journey['sessions']>();
    for (const s of journey?.sessions ?? []) {
      const overdue =
        s.status === 'planned' && (s.scheduledAt ?? Infinity) + s.minutes * 60_000 < now;
      if (onlyOpen && !overdue && s.status !== 'live') continue;
      const k = s.scheduledAt === null ? '' : mondayOf(localDate(s.scheduledAt));
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [journey, onlyOpen, now]);
  const here = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const scrolled = useRef(false);
  useEffect(() => {
    if (!journey || scrolled.current || !list.current || !here.current) return;
    scrolled.current = true;
    list.current.scrollTop = here.current.offsetTop - list.current.offsetTop;
  }, [journey]);
  const openCount = (journey?.sessions ?? []).filter(
    (s) => s.status === 'planned' && (s.scheduledAt ?? Infinity) + s.minutes * 60_000 < now,
  ).length;
  // Buổi kế tiếp chưa dạy: tô sáng, có nút chuẩn bị ngay tại chỗ.
  const nextId = (journey?.sessions ?? []).find(
    (s) => s.status === 'planned' && (s.scheduledAt ?? 0) + s.minutes * 60_000 >= now,
  )?.id;
  // Mốc cuộn: tuần này, không có thì tuần gần nhất sau đó.
  const anchor = weeks.find(([w]) => w >= thisWeek)?.[0] ?? weeks.at(-1)?.[0];
  return (
    <Card
      title="Hành trình lớp"
      testId="class-journey"
      actions={
        <label className="ui-check acc-check">
          <input
            type="checkbox"
            checked={onlyOpen}
            onChange={(e) => setOnlyOpen(e.target.checked)}
            data-testid="journey-only-open"
          />
          <span>Chỉ buổi chưa ghi sổ{openCount ? ` (${openCount})` : ''}</span>
        </label>
      }
    >
      {journey === null && <p className="acc-muted">Đang tải…</p>}
      {journey && weeks.length === 0 && (
        <Empty
          title={onlyOpen ? 'Không còn buổi chưa ghi sổ' : 'Chưa có buổi'}
          hint={onlyOpen ? undefined : 'Vận hành lập lịch tuần ở Cài đặt lớp để sinh buổi.'}
        />
      )}
      <div className="journey-scroll" ref={list} data-testid="journey-scroll">
        {weeks.map(([w, ss]) => (
          <div
            key={w}
            className={w === thisWeek ? 'ops-week ops-week--now' : 'ops-week'}
            ref={w === anchor ? here : undefined}
            data-testid="journey-week"
            data-week={w}
          >
            <h3 className="ops-week__title">
              {w ? `Tuần từ ${w.split('-').reverse().join('/')}` : 'Buổi ngoài lịch'}
              {w === thisWeek ? ' (tuần này)' : w && w < thisWeek ? ' · đã qua' : ''}
            </h3>
            {ss.map((s) =>
              s.id === nextId ? (
                <div key={s.id} className="journey-next" data-testid="journey-next">
                  <SessionCard s={s} now={now} onOpen={onOpen} />
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="journey-prepare"
                    onClick={() => onOpen(s.id)}
                  >
                    Chuẩn bị buổi này
                  </button>
                </div>
              ) : (
                <SessionCard key={s.id} s={s} now={now} onOpen={onOpen} />
              ),
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
