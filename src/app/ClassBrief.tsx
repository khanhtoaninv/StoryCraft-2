// "Cần biết trước khi dạy" (mốc 12 bản 3.2 đợt 5; SPEC §15 bản 3.2, bản phác màn Trang lớp): câu nhắc hành động
// ở đầu, 3 thẻ buổi gần nhất hiện sẵn, thẻ "Còn dang dở" (lesson dạy dở, em chưa nộp sản phẩm, báo cáo chưa
// chốt), gợi ý lesson buổi tới. "Xem thêm" mở ghi chú chuẩn bị và nhận xét. "Chuẩn bị buổi này" mở buổi gần
// nhất chưa dạy.
import { useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { whenText } from './ClassSchedule';
import type { JourneySession } from './journeyTypes';
import { Badge, Card, dateText } from './OpsKit';

interface Brief {
  next: {
    id: string;
    scheduledAt: number | null;
    minutes: number;
    items: { branch: string; ref: string | null; title: string | null }[];
  } | null;
  suggest: {
    branch: string;
    branchName: string;
    next: { ref: string; title: string; partial: boolean; newUnit: boolean; shown: string[] }[];
    partial: { ref: string; title: string; lastSession: string | null }[];
  }[];
  recent: {
    id: string;
    at: number | null;
    lessons: { ref: string; title: string; role: string; done: boolean }[];
    prep: string | null;
    absent: number;
    late: number;
    absentNames: string[];
    lateNames: string[];
    homework: { done: number; total: number; notDone: string[] };
    summary: string | null;
    closed: boolean;
  }[];
  noWork: string[];
  absentStreak: { id: string; name: string }[];
}

export function ClassBrief({
  sid,
  cid,
  onOpen,
  canTeach,
  upcoming = [],
}: {
  sid: string;
  cid: string;
  onOpen: (sessionId: string) => void;
  canTeach: boolean;
  /** 0.12.46: các buổi sắp tới (sau buổi kế tiếp) hiện ngay dưới, mỗi buổi một nút Chuẩn bị. */
  upcoming?: JourneySession[];
}) {
  const [b, setB] = useState<Brief | null>(null);
  const [more, setMore] = useState(false);
  const load = () =>
    void api<Brief>('GET', `/schools/${sid}/classes/${cid}/brief`).then(
      (r) => r.ok && setB(r.data),
    );
  useEffect(load, [sid, cid]);
  if (!b) return null;
  const partial = b.suggest.flatMap((s) =>
    s.partial.map((p) => ({ ...p, branchName: s.branchName })),
  );
  const unclosed = b.recent.filter((r) => !r.closed);
  const newUnit = b.suggest.flatMap((s) =>
    s.next.filter((n) => n.newUnit).map((n) => ({ ...n, branch: s.branch })),
  );
  /** "Sang Unit tiếp": giáo viên xác nhận thì buổi tới đặt đúng lesson đầu Unit mới. */
  const confirmUnit = async (n: { ref: string; title: string; branch: string }) => {
    if (!b.next) return;
    const ok = await confirmDialog({
      title: 'Sang Unit tiếp?',
      body: `Đã xong mọi lesson của Unit trước. Buổi tới dạy "${n.title}".`,
      confirmLabel: 'Sang Unit tiếp',
    });
    if (!ok.ok) return;
    const r = await api('PATCH', `/schools/${sid}/classes/${cid}/sessions/${b.next.id}`, {
      lesson: { items: [{ branch: n.branch, ref: n.ref }] },
    });
    if (!r.ok) return toast(r.message, 'error');
    load();
  };
  return (
    <Card title="Cần biết trước khi dạy" testId="class-brief">
      {b.absentStreak.length > 0 && (
        <p className="acc-warn" data-testid="brief-absent">
          Vắng 2 buổi liên tiếp: {b.absentStreak.map((x) => x.name).join(', ')}. Nên liên hệ phụ
          huynh.
        </p>
      )}
      {b.next ? (
        <p className="brief-next" data-testid="brief-next">
          <span>
            Buổi tới: <b>{whenText(b.next.scheduledAt)}</b> ·{' '}
            {b.suggest
              .flatMap((s) => s.next)
              .map((n) => (n.partial ? `Tiếp tục: ${n.title}` : n.title))
              .join(' · ') || 'Hết lesson của giáo trình'}
          </span>
          {canTeach && (
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              data-testid="brief-prepare"
              onClick={() => onOpen(b.next!.id)}
            >
              Chuẩn bị buổi này
            </button>
          )}
        </p>
      ) : (
        <p className="acc-muted">Chưa có buổi sắp tới.</p>
      )}
      {b.next && upcoming.filter((s) => s.id !== b.next!.id).length > 0 && (
        <ul className="ops-uses brief-upcoming" data-testid="brief-upcoming">
          {upcoming
            .filter((s) => s.id !== b.next!.id)
            .slice(0, 3)
            .map((s) => (
              <li key={s.id} data-testid="brief-upcoming-row">
                <span>
                  {whenText(s.scheduledAt)}
                  <span className="acc-muted">
                    {' · '}
                    {s.lesson.items
                      .map((x) => x.title)
                      .filter(Boolean)
                      .join(' · ') || 'chưa có lesson'}
                  </span>
                </span>
                {s.items.length > 0 && <Badge tone="ok">{s.items.length} mục</Badge>}
                {canTeach && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="brief-upcoming-prepare"
                    onClick={() => onOpen(s.id)}
                  >
                    Chuẩn bị
                  </button>
                )}
              </li>
            ))}
        </ul>
      )}
      {newUnit.map((n) => (
        <p key={n.ref} className="acc-row" data-testid="brief-new-unit">
          <Badge tone="warn">Hết Unit</Badge> Gợi ý sang Unit tiếp: {n.title}
          {canTeach && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => void confirmUnit(n)}
            >
              Sang Unit tiếp
            </button>
          )}
        </p>
      ))}
      <div className="brief-cards">
        <ol className="brief-recent" data-testid="brief-recent">
          {b.recent.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                className="brief-card"
                data-testid="brief-card"
                onClick={() => onOpen(r.id)}
              >
                <span className="acc-row acc-row--between">
                  <b>{dateText(r.at)}</b>
                  {!r.closed && <Badge tone="warn">Chưa chốt</Badge>}
                </span>
                <span>
                  {r.lessons
                    .map((l) => `${l.title}${l.done ? ' (xong)' : ' (dạy dở)'}`)
                    .join(' · ') || 'Không ghi lesson'}
                </span>
                <span className={r.absent ? 'acc-warn' : 'acc-muted'}>
                  Vắng: {r.absentNames.join(', ') || 'không'}
                  {r.late > 0 ? ` · muộn: ${r.lateNames.join(', ')}` : ''}
                  {' · '}BTVN{' '}
                  {r.homework.total ? `${r.homework.done}/${r.homework.total}` : 'chưa ghi'}
                </span>
                {more && r.homework.notDone.length > 0 && (
                  <span className="acc-muted">Chưa làm đủ: {r.homework.notDone.join(', ')}</span>
                )}
                {more && r.summary && <span>Nhận xét: {r.summary}</span>}
                {r.prep && <span className={more ? '' : 'brief-clip'}>Ghi chú: {r.prep}</span>}
              </button>
            </li>
          ))}
          {!b.recent.length && <li className="acc-muted">Lớp chưa dạy buổi nào.</li>}
        </ol>
        <div className="brief-card brief-card--left" data-testid="brief-partial">
          <b>Còn dang dở</b>
          <ul className="ops-uses brief-todo">
            {partial.map((p) => (
              <li key={p.ref}>
                <Badge tone="warn">Dạy dở</Badge>
                <span>
                  {p.title} <span className="acc-muted">· {p.branchName}</span>
                </span>
              </li>
            ))}
            {b.noWork.length > 0 && (
              <li>
                <Badge tone="warn">Chưa nộp</Badge>
                <span>{b.noWork.join(', ')}</span>
              </li>
            )}
            {unclosed.map((r) => (
              <li key={r.id}>
                <Badge tone="bad">Chưa chốt</Badge>
                <button type="button" className="acc-link" onClick={() => onOpen(r.id)}>
                  Báo cáo buổi {dateText(r.at)} chưa chốt
                </button>
              </li>
            ))}
            {!partial.length && !b.noWork.length && !unclosed.length && (
              <li className="acc-muted">Không còn việc dang dở.</li>
            )}
          </ul>
        </div>
      </div>
      {b.recent.length > 0 && (
        <button
          type="button"
          className="acc-link"
          data-testid="brief-more"
          aria-expanded={more}
          onClick={() => setMore((v) => !v)}
        >
          {more ? 'Thu gọn' : 'Xem thêm'}
        </button>
      )}
    </Card>
  );
}
