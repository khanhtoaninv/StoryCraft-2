// Hành trình lớp (S1a phiên 47; SPEC 3.1): tab đầu của Trang lớp. Dòng thời gian theo tuần trong khung cuộn
// riêng, mới nhất ở trên (cũ dần xuống dưới), mở ra ở tuần của buổi kế tiếp (trang không tự cuộn); cuộn xuống
// xem buổi đã qua; lọc "chỉ buổi chưa ghi sổ". Mỗi buổi một thẻ (SessionCard).
// 0.12.46: tiêu đề tuần dính đầu khung (không bị cắt khi cuộn), khung chừa đệm cuối; bỏ nút "Chuẩn bị buổi này"
// lặp (đã có ở "Cần biết trước khi dạy"); buổi kế tiếp vẫn tô sáng.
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
      // Mới nhất ở trên: trong tuần, buổi muộn hơn đứng trước.
      m.set(k, [s, ...(m.get(k) ?? [])]);
    }
    return [...m.entries()].sort(([a], [b]) => b.localeCompare(a));
  }, [journey, onlyOpen, now]);
  const here = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const scrolled = useRef(false);
  useEffect(() => {
    if (!journey || scrolled.current || !list.current || !here.current) return;
    scrolled.current = true;
    list.current.scrollTop = Math.max(0, here.current.offsetTop - list.current.offsetTop - 4);
  }, [journey]);
  const openCount = (journey?.sessions ?? []).filter(
    (s) => s.status === 'planned' && (s.scheduledAt ?? Infinity) + s.minutes * 60_000 < now,
  ).length;
  // Buổi kế tiếp chưa dạy: tô sáng, có nút chuẩn bị ngay tại chỗ.
  const nextId = (journey?.sessions ?? []).find(
    (s) => s.status === 'planned' && (s.scheduledAt ?? 0) + s.minutes * 60_000 >= now,
  )?.id;
  // Mốc cuộn: tuần có buổi kế tiếp, không có thì tuần này hoặc tuần gần nhất trước đó.
  const anchor =
    weeks.find(([, ss]) => ss.some((s) => s.id === nextId))?.[0] ??
    weeks.find(([w]) => w <= thisWeek)?.[0] ??
    weeks[0]?.[0];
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
                  <span className="journey-next__tag">Buổi kế tiếp</span>
                  <SessionCard s={s} now={now} onOpen={onOpen} />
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
