// Thẻ buổi trên Hành trình lớp (S1a phiên 47; SPEC 3.1): ngày giờ, trạng thái (màu theo §9.2), bài theo lộ
// trình, mục đã gắn, ghi chú chuẩn bị; buổi đã dạy thêm kết quả. Bấm thẻ mở ngăn buổi (Trước / Trong / Sau).
import { STATUS_NAME } from '../core/schedule';
import { lessonText, whenText } from './ClassSchedule';
import type { JourneySession } from './journeyTypes';
import { ITEM_KIND_NAME } from './journeyTypes';
import { Badge } from './OpsKit';
import { STATUS_TONE } from './SessionPanel';

export function SessionCard({
  s,
  now,
  onOpen,
}: {
  s: JourneySession;
  now: number;
  onOpen: (id: string) => void;
}) {
  const overdue = s.status === 'planned' && (s.scheduledAt ?? Infinity) + s.minutes * 60_000 < now;
  const empty =
    s.status === 'planned' && s.lesson.kind === 'auto' && s.lesson.items.some((i) => !i.ref);
  const r = s.result;
  return (
    <button
      type="button"
      className={`ops-session ops-jcard${s.status === 'live' ? ' ops-session--live' : ''}${s.status === 'cancelled' ? ' ops-session--off' : ''}`}
      data-testid="session-row"
      data-id={s.id}
      data-status={s.status}
      data-overdue={overdue ? '1' : undefined}
      onClick={() => onOpen(s.id)}
    >
      <span className="ops-session__when">
        <b>{whenText(s.scheduledAt)}</b>
        <span className="acc-muted">{s.minutes} phút</span>
      </span>
      <span className="ops-jcard__body">
        <span data-testid="session-lesson">
          {lessonText(s)} {empty && <Badge tone="warn">Hết bài</Badge>}{' '}
          {s.isExam && <Badge tone="info">Kiểm tra</Badge>}
        </span>
        {s.items.length > 0 && (
          <span className="acc-muted" data-testid="session-items">
            + {s.items.map((i) => `${ITEM_KIND_NAME[i.kind]}: ${i.title}`).join(' · ')}
          </span>
        )}
        {s.prep && <span className="acc-muted">Chuẩn bị: {s.prep}</span>}
        {r && (
          <span className="acc-row" data-testid="session-result">
            <Badge tone={r.students && r.came / r.students < 0.8 ? 'warn' : 'ok'}>
              Có mặt {r.came}/{r.students}
            </Badge>
            {r.hwTotal > 0 && (
              <Badge>
                Bài về nhà {r.hwDone}/{r.hwTotal}
              </Badge>
            )}
            {r.avg10 !== null && <Badge tone="info">Điểm TB {r.avg10}</Badge>}
            {r.works > 0 && <Badge>{r.works} sản phẩm</Badge>}
            {r.marked === 0 && <Badge tone="warn">Chưa điểm danh</Badge>}
          </span>
        )}
      </span>
      <span className="acc-row">
        {s.substituteId && <Badge tone="warn">Dạy thay</Badge>}
        {overdue ? (
          <Badge tone="warn">Chưa ghi sổ</Badge>
        ) : (
          <Badge tone={STATUS_TONE[s.status]}>
            {STATUS_NAME[s.status]}
            {s.late ? ' (ghi bù)' : ''}
          </Badge>
        )}
      </span>
    </button>
  );
}
