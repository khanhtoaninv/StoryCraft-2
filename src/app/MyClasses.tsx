// Lớp của tôi (mốc 11 đợt 4, mốc 12 đợt 5–6): lớp chủ nhiệm; mở / kết thúc buổi một chạm (bắt đầu buổi theo
// kế hoạch hôm nay, hoặc buổi ngoài lịch), mã buổi 6 số + QR cho học sinh vào (K13); đặt lại PIN 2 lần bấm (K3);
// buổi học theo lộ trình.
import { ClassFiles } from './ClassFiles';
import { SessionList } from './ClassSchedule';
import { useCallback, useEffect, useState } from 'react';
import { api, type Me } from '../core/apiClient';
import { sessionLink } from '../core/rosterRules';
import { Qr } from './PrintCards';
import { toast } from '../ui/overlay';
import { NeedLogin, Shell } from './AccountShell';
import { ConsentPanel } from './ConsentPanel';
import { StudentTable, type Student } from './SchoolAdmin';

interface MyClass {
  id: string;
  name: string;
  live: { sessionId: string; startedAt: number; joinCode: string | null } | null;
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
          <b className="acc-class">Lớp {c.name}</b>{' '}
          {c.live ? (
            <span className="acc-live" data-testid="live-badge">
              Đang dạy (từ {new Date(c.live.startedAt).toLocaleTimeString('vi-VN')}) · mã buổi{' '}
              <span className="acc-code" data-testid="session-code">
                {c.live.joinCode}
              </span>
            </span>
          ) : (
            <span className="acc-muted">Chưa mở buổi</span>
          )}
        </div>
        <span className="acc-row">
          <a
            className="ui-btn ui-btn--primary"
            href={`#/truong/${sid}/lop/${c.id}`}
            data-testid="open-class"
          >
            Trang lớp
          </a>
          {c.live ? (
            <button type="button" className="ui-btn ui-btn--line" onClick={() => void live(false)}>
              Kết thúc buổi
            </button>
          ) : (
            <button type="button" className="ui-btn ui-btn--line" onClick={() => void live(true)}>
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
      {c.live?.joinCode && (
        <div className="acc-row" data-testid="session-join">
          <Qr
            text={sessionLink(location.origin, c.live.joinCode)}
            width={160}
            testId="session-qr"
          />
          <p className="acc-muted">
            Học sinh mở <b>{location.origin}/#/hoc</b>, nhập mã buổi <b>{c.live.joinCode}</b> (hoặc
            quét QR này), chọn tên hoặc quét thẻ, rồi nhập PIN. Mã hết khi kết thúc buổi.
          </p>
        </div>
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
