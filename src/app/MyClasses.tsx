// Lớp của tôi (mốc 11 đợt 4, mốc 12 đợt 5–6; S0 phiên 47): mỗi lớp chủ nhiệm một thẻ tóm tắt (buổi kế, tiến
// độ "buổi 8/20", buổi qua giờ chưa ghi sổ, số em cần chú ý) dẫn vào Trang lớp. Mọi việc của lớp (dạy, ghi
// sổ, học sinh, tệp, đồng ý) làm ở Trang lớp; ở đây không còn nút rời.
import { useCallback, useEffect, useState } from 'react';
import { api, type Me } from '../core/apiClient';
import { NeedLogin, Shell } from './AccountShell';

interface MyClass {
  id: string;
  name: string;
  live: { sessionId: string; startedAt: number; joinCode: string | null } | null;
  done?: number;
  total?: number;
  next?: { id: string; at: number | null; title: string | null } | null;
  stale?: number;
  attention?: number;
}

const when = (t: number) =>
  new Date(t).toLocaleString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

export function MyClasses() {
  return (
    <NeedLogin title="Lớp của tôi">
      {(me) => (
        <Shell title="Lớp của tôi" sub="Bấm một lớp để mở Trang lớp: hành trình, ghi sổ, học sinh.">
          {me.schools.filter((s) => s.roles.includes('teacher')).length === 0 && (
            <p className="acc-msg">Bạn chưa là giáo viên của trường nào.</p>
          )}
          {me.schools
            .filter((s) => s.roles.includes('teacher'))
            .map((s) => (
              <SchoolClasses key={s.id} school={s} />
            ))}
        </Shell>
      )}
    </NeedLogin>
  );
}

function SchoolClasses({ school }: { school: Me['schools'][number] }) {
  const [list, setList] = useState<MyClass[] | null>(null);
  const load = useCallback(
    () =>
      void api<MyClass[]>('GET', `/schools/${school.id}/my-classes`).then((r) =>
        setList(r.ok ? r.data : []),
      ),
    [school.id],
  );
  useEffect(load, [load]);
  return (
    <section className="acc-group">
      <h2 className="acc-h2">{school.name}</h2>
      {list === null && <p className="acc-muted">Đang tải…</p>}
      {list?.length === 0 && (
        <p className="acc-muted">
          Bạn chưa chủ nhiệm lớp nào. Buổi dạy thay hiện ở <a href="#/hom-nay">Lịch dạy</a>.
        </p>
      )}
      <div className="acc-cards">
        {(list ?? []).map((c) => (
          <ClassCard key={c.id} sid={school.id} c={c} />
        ))}
      </div>
    </section>
  );
}

function ClassCard({ sid, c }: { sid: string; c: MyClass }) {
  const href = `#/truong/${sid}/lop/${c.id}`;
  return (
    <a className="acc-card acc-sumcard" href={href} data-testid="my-class">
      <span className="acc-row acc-row--between">
        <b className="acc-class">Lớp {c.name}</b>
        {c.live ? (
          <span className="acc-live" data-testid="live-badge">
            Đang dạy · mã{' '}
            <span className="acc-code" data-testid="session-code">
              {c.live.joinCode}
            </span>
          </span>
        ) : null}
      </span>
      <span className="acc-muted" data-testid="class-progress">
        {c.total ? `Buổi ${c.done ?? 0}/${c.total}` : 'Chưa có lịch'}
      </span>
      <span>
        {c.next?.at
          ? `Buổi kế: ${when(c.next.at)}${c.next.title ? ` · ${c.next.title}` : ''}`
          : 'Chưa có buổi sắp tới'}
      </span>
      {(c.stale ?? 0) > 0 && (
        <span className="acc-warn" data-testid="class-stale">
          {c.stale} buổi đã qua chưa ghi sổ
        </span>
      )}
      {(c.attention ?? 0) > 0 && (
        <span className="acc-warn">{c.attention} em vắng nhiều gần đây</span>
      )}
      <span className="ui-btn ui-btn--primary acc-sumcard__go" data-testid="open-class">
        Trang lớp
      </span>
    </a>
  );
}
