// Lớp của tôi (mốc 11 đợt 4): giáo viên mở / kết thúc buổi tối giản bằng một chạm (T2, thay ở mốc 12 bằng
// đăng ký buổi) và đặt lại PIN cho học sinh lớp mình trong 2 lần bấm (K3).
import { ClassFiles } from './ClassFiles';
import { SessionList } from './ClassSchedule';
import { useCallback, useEffect, useState } from 'react';
import { api, type Me } from '../core/apiClient';
import { toast } from '../ui/overlay';
import { NeedLogin, Shell } from './AccountShell';
import { ConsentPanel } from './ConsentPanel';
import { StudentTable, type Student } from './SchoolAdmin';

interface MyClass {
  id: string;
  name: string;
  joinCode: string;
  live: { sessionId: string; startedAt: number } | null;
}

export function MyClasses() {
  return (
    <NeedLogin title="Lớp của tôi">
      {(me) => (
        <Shell title="Lớp của tôi">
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
      {list?.length === 0 && <p className="acc-muted">Chưa được gán lớp nào.</p>}
      {(list ?? []).map((c) => (
        <ClassCard key={c.id} sid={school.id} schoolName={school.name} c={c} reload={load} />
      ))}
    </section>
  );
}

function ClassCard({
  sid,
  schoolName,
  c,
  reload,
}: {
  sid: string;
  schoolName: string;
  c: MyClass;
  reload: () => void;
}) {
  const [students, setStudents] = useState<{
    classId: string;
    className: string;
    joinCode: string;
    students: Student[];
  } | null>(null);
  const [open, setOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const [files, setFiles] = useState(false);
  const [plan, setPlan] = useState(false);
  const loadStudents = useCallback(
    () =>
      void api<NonNullable<typeof students>>(
        'GET',
        `/schools/${sid}/classes/${c.id}/students`,
      ).then((r) => r.ok && setStudents(r.data)),
    [sid, c.id],
  );
  useEffect(() => {
    if (open) loadStudents();
  }, [open, loadStudents]);
  const live = async (on: boolean) => {
    const r = await api('POST', `/schools/${sid}/classes/${c.id}/live${on ? '' : '/end'}`);
    if (!r.ok) return toast(r.message, 'error');
    reload();
  };
  return (
    <div className="acc-card" data-testid="my-class">
      <div className="acc-row acc-row--between">
        <div>
          <b className="acc-class">Lớp {c.name}</b> · mã lớp{' '}
          <span className="acc-code" data-testid="my-class-code">
            {c.joinCode}
          </span>{' '}
          {c.live ? (
            <span className="acc-live" data-testid="live-badge">
              Đang có buổi (từ {new Date(c.live.startedAt).toLocaleTimeString('vi-VN')})
            </span>
          ) : (
            <span className="acc-muted">Chưa mở buổi</span>
          )}
        </div>
        <span className="acc-row">
          {c.live ? (
            <button type="button" className="ui-btn ui-btn--line" onClick={() => void live(false)}>
              Kết thúc buổi
            </button>
          ) : (
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              onClick={() => void live(true)}
            >
              Mở buổi
            </button>
          )}
          <button type="button" className="ui-btn ui-btn--line" onClick={() => setOpen(!open)}>
            {open ? 'Ẩn học sinh' : 'Học sinh'}
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => setConsent(!consent)}
          >
            {consent ? 'Ẩn đồng ý' : 'Đồng ý'}
          </button>
          <button type="button" className="ui-btn ui-btn--line" onClick={() => setFiles(!files)}>
            {files ? 'Ẩn của lớp' : 'Của lớp'}
          </button>
          <button type="button" className="ui-btn ui-btn--line" onClick={() => setPlan(!plan)}>
            {plan ? 'Ẩn buổi' : 'Buổi học'}
          </button>
        </span>
      </div>
      {c.live && (
        <p className="acc-muted">
          Học sinh mở <b>{location.origin}/#/hoc</b>, nhập mã lớp <b>{c.joinCode}</b> và PIN (hoặc
          quét QR trên thẻ).
        </p>
      )}
      {consent && <ConsentPanel sid={sid} cid={c.id} manage={false} />}
      {files && <ClassFiles sid={sid} cid={c.id} />}
      {plan && <SessionList sid={sid} cid={c.id} manage={false} teach />}
      {open && students && (
        <StudentTable
          sid={sid}
          schoolName={schoolName}
          manage={false}
          data={students}
          reload={loadStudents}
        />
      )}
    </div>
  );
}
