// Lớp học (mốc 11 đợt 4, mốc 12 đợt 5–6; S0 phiên 47): mỗi lớp chủ nhiệm một thẻ tóm tắt dẫn vào Trang lớp.
// Thẻ (từ trên xuống): tên trường (chữ nhỏ xám), tên lớp, lịch học hằng tuần, bài tới, chân thẻ gồm nút
// "Trang lớp" (lề trái) và ảnh đại diện giáo viên chủ nhiệm (lề phải). Mọi việc của lớp làm ở Trang lớp.
import { useCallback, useEffect, useState } from 'react';
import { api, type Me } from '../core/apiClient';
import { WEEKDAY_NAME } from '../core/schedule';
import { NeedLogin, Shell } from './AccountShell';
import { Avatar } from './OpsKit';

interface MyClass {
  id: string;
  name: string;
  teacher?: { id: string; name: string };
  slots?: { weekday: number; start: string }[];
  live: { sessionId: string; startedAt: number; joinCode: string | null } | null;
  done?: number;
  total?: number;
  next?: { id: string; at: number | null; title: string | null } | null;
  stale?: number;
  attention?: number;
}

/** "07:30" → "7h30". */
const hm = (t: string) => {
  const [h, m] = t.split(':');
  return `${Number(h)}h${m ?? '00'}`;
};

/** Tên chia dòng, mỗi dòng tối đa 3 chữ ("Nguyễn Thị Lan Anh" → "Nguyễn Thị Lan" / "Anh"). */
const threeWords = (name: string) => {
  const w = name.trim().split(/\s+/).filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < w.length; i += 3) out.push(w.slice(i, i + 3).join(' '));
  return out;
};

export function MyClasses() {
  return (
    <NeedLogin title="Lớp học">
      {(me) => (
        <Shell title="Lớp học">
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
      {list === null && <p className="acc-muted">Đang tải…</p>}
      {list?.length === 0 && (
        <p className="acc-muted">
          Bạn chưa chủ nhiệm lớp nào ở {school.name}. Buổi dạy thay hiện ở{' '}
          <a href="#/hom-nay">Lịch dạy</a>.
        </p>
      )}
      <div className="acc-cards">
        {(list ?? []).map((c) => (
          <ClassCard key={c.id} sid={school.id} school={school.name} c={c} />
        ))}
      </div>
    </section>
  );
}

function ClassCard({ sid, school, c }: { sid: string; school: string; c: MyClass }) {
  const href = `#/truong/${sid}/lop/${c.id}`;
  const slots = c.slots ?? [];
  return (
    <a className="acc-card acc-sumcard" href={href} data-testid="my-class">
      <span className="acc-muted acc-sumcard__school" data-testid="class-school">
        {school}
      </span>
      <span className="acc-row acc-row--between">
        <b className="acc-class">Lớp {c.name}</b>
        {c.live ? (
          <span className="acc-live" data-testid="live-badge">
            Đang dạy · mã{' '}
            <span className="acc-code" data-testid="session-code">
              {c.live.joinCode}
            </span>
          </span>
        ) : (
          <span className="acc-muted" data-testid="class-progress">
            {c.total ? `Buổi ${c.done ?? 0}/${c.total}` : 'Chưa có lịch'}
          </span>
        )}
      </span>
      {c.live && c.total ? (
        <span className="acc-muted" data-testid="class-progress">
          {`Buổi ${c.done ?? 0}/${c.total}`}
        </span>
      ) : null}
      {slots.length ? (
        <ul className="acc-muted acc-sumcard__slots" data-testid="class-slots">
          {slots.map((s) => (
            <li key={`${s.weekday}-${s.start}`}>
              {WEEKDAY_NAME[s.weekday] ?? ''}, {hm(s.start)}
            </li>
          ))}
        </ul>
      ) : (
        <span className="acc-muted" data-testid="class-slots">
          Chưa có lịch học
        </span>
      )}
      <span className="acc-sumcard__next" data-testid="class-next">
        <span className="acc-muted">Bài tới: </span>
        {c.next?.at ? <b>{c.next.title ?? 'Chưa có bài'}</b> : 'Chưa có buổi sắp tới'}
      </span>
      {(c.stale ?? 0) > 0 && (
        <span className="acc-warn" data-testid="class-stale">
          {c.stale} buổi đã qua chưa ghi sổ
        </span>
      )}
      {(c.attention ?? 0) > 0 && (
        <span className="acc-warn">{c.attention} em vắng nhiều gần đây</span>
      )}
      <span className="acc-sumcard__foot">
        <span className="ui-btn ui-btn--line" data-testid="open-class">
          Trang lớp
        </span>
        {c.teacher && (
          <span
            className="acc-sumcard__teacher"
            title={`Giáo viên chủ nhiệm: ${c.teacher.name}`}
            data-testid="class-teacher"
          >
            <span className="acc-muted acc-sumcard__tname">
              {threeWords(c.teacher.name).map((line) => (
                <span key={line}>{line}</span>
              ))}
            </span>
            <Avatar name={c.teacher.name} size={48} userId={c.teacher.id} />
          </span>
        )}
      </span>
    </a>
  );
}
