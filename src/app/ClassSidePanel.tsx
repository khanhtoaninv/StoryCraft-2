// Cột phải của Cài đặt lớp (màn 10 bản phác): danh sách học sinh chỉ để xem (kèm em bảo lưu, em chờ chuyển
// vào; "+ Thêm học sinh" mở bảng Gán lớp của mục Học sinh) và các buổi đã sinh từ lịch.
import { useState } from 'react';
import { whenText } from './ClassSchedule';
import type { Journey } from './journeyTypes';
import { Avatar, Badge, Card, useGet } from './OpsKit';
import { EnrollPanel, type EnrollStudent } from './StudentEnroll';

export function ClassSidePanel({
  sid,
  cid,
  className,
  classes,
  disabled,
  onChanged,
}: {
  sid: string;
  cid: string;
  className: string;
  classes: { id: string; name: string; status: string }[];
  disabled: boolean;
  onChanged: () => void;
}) {
  const pool = useGet<EnrollStudent[]>(`/schools/${sid}/students`);
  const journey = useGet<Journey>(`/schools/${sid}/classes/${cid}/journey`);
  const [adding, setAdding] = useState(false);
  const [all, setAll] = useState(false);
  const all_ = pool.data ?? [];
  const here = all_.filter((s) => s.classes.includes(cid));
  const coming = all_.flatMap((s) =>
    (s.pending ?? []).filter((p) => p.toClass === cid).map((p) => ({ s, date: p.date })),
  );
  const now = journey.data?.now ?? 0;
  const next = (journey.data?.sessions ?? []).filter(
    (s) => s.status === 'planned' && (s.scheduledAt ?? 0) >= now,
  );
  const shown = all ? next : next.slice(0, 8);
  return (
    <aside className="class-two__main" data-testid="class-side">
      <Card
        title={`Học sinh (${here.length})`}
        testId="class-side-students"
        actions={
          !disabled && (
            <button type="button" className="ui-btn ui-btn--line" onClick={() => setAdding(true)}>
              + Thêm học sinh
            </button>
          )
        }
      >
        <ul className="ops-list enroll-list">
          {here.map((s) => (
            <li key={s.id} className="gt-row">
              <span className="gt-row__name">
                <Avatar name={s.name} size={24} />
                {s.name}
                {s.classStatus?.[cid] === 'paused' && <Badge tone="warn">Bảo lưu</Badge>}
              </span>
            </li>
          ))}
          {coming.map(({ s, date }) => (
            <li key={`in-${s.id}`} className="gt-row">
              <span className="gt-row__name">
                <Avatar name={s.name} size={24} />
                {s.name}
                <Badge tone="info">
                  Chờ chuyển vào {date.split('-').reverse().slice(0, 2).join('/')}
                </Badge>
              </span>
            </li>
          ))}
          {pool.data && !here.length && !coming.length && (
            <li className="acc-muted">Lớp chưa có học sinh.</li>
          )}
        </ul>
        <p className="acc-muted">Chuyển lớp, bảo lưu, ngừng học làm ở mục Học sinh.</p>
      </Card>
      <Card title={`Buổi sắp tới theo lịch (${next.length})`} testId="class-side-sessions">
        <ol className="ops-list">
          {shown.map((s) => (
            <li key={s.id} className="gt-row">
              <span className="gt-row__name">{whenText(s.scheduledAt)}</span>
              <span className="acc-muted">
                {s.lesson.items
                  .map((i) => i.title)
                  .filter(Boolean)
                  .join(' · ') || 'chưa có bài'}
              </span>
            </li>
          ))}
          {journey.data && !next.length && (
            <li className="acc-muted">Chưa có buổi. Lưu lịch để sinh buổi.</li>
          )}
        </ol>
        {next.length > shown.length && (
          <button type="button" className="acc-link" onClick={() => setAll(true)}>
            Xem cả {next.length} buổi
          </button>
        )}
      </Card>
      {adding && (
        <EnrollPanel
          sid={sid}
          students={[]}
          all={all_}
          classes={[
            classes.find((c) => c.id === cid) ?? { id: cid, name: className, status: 'open' },
          ]}
          onClose={() => setAdding(false)}
          onDone={() => {
            pool.load();
            onChanged();
          }}
        />
      )}
    </aside>
  );
}
