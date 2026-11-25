// "Cần biết trước khi dạy" (mốc 12 bản 3.2 đợt 5; SPEC §15 bản 3.2, bản phác màn Trang lớp): 2–3 buổi gần nhất,
// thẻ "Còn dang dở", em vắng 2 buổi liên tiếp, gợi ý lesson buổi tới; chỉ tóm điều cần hành động, "Xem thêm"
// mở chi tiết. Nút "Chuẩn bị buổi này" mở buổi gần nhất chưa dạy.
import { useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { whenText } from './ClassSchedule';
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
  }[];
  absentStreak: { id: string; name: string }[];
}

export function ClassBrief({
  sid,
  cid,
  onOpen,
  canTeach,
}: {
  sid: string;
  cid: string;
  onOpen: (sessionId: string) => void;
  canTeach: boolean;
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
      {b.next ? (
        <p data-testid="brief-next">
          Buổi tới: <b>{whenText(b.next.scheduledAt)}</b> ·{' '}
          {b.suggest
            .flatMap((s) => s.next)
            .map((n) => (n.partial ? `Tiếp tục: ${n.title}` : n.title))
            .join(' · ') || 'Hết lesson của giáo trình'}{' '}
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
      {partial.length > 0 && (
        <div className="acc-group" data-testid="brief-partial">
          <b>Còn dang dở</b>
          <ul className="acc-list">
            {partial.map((p) => (
              <li key={p.ref}>
                {p.title} <span className="acc-muted">· {p.branchName}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {b.absentStreak.length > 0 && (
        <p className="acc-warn" data-testid="brief-absent">
          Vắng 2 buổi liên tiếp: {b.absentStreak.map((x) => x.name).join(', ')}
        </p>
      )}
      <button
        type="button"
        className="acc-link"
        data-testid="brief-more"
        onClick={() => setMore((v) => !v)}
      >
        {more ? 'Thu gọn' : 'Xem thêm'}
      </button>
      {more && (
        <ol className="ops-timeline" data-testid="brief-recent">
          {b.recent.map((r) => (
            <li key={r.id}>
              <span className="ops-timeline__meta">{dateText(r.at)}</span>
              <span>
                {r.lessons.map((l) => `${l.title}${l.done ? '' : ' (dạy dở)'}`).join(' · ') ||
                  'Không ghi lesson'}
                {r.absent ? ` · vắng ${r.absent}` : ''}
                {r.late ? ` · muộn ${r.late}` : ''}
                {r.prep ? ` · Ghi chú: ${r.prep}` : ''}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
