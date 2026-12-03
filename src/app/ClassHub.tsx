// Trang một lớp (phiên 47, đợt C; DE-XUAT-GIAO-DIEN-VAN-HANH §3.1, §3.3): dùng chung cho Vận hành và giáo
// viên của lớp. Tab: Tổng quan (tiến độ nhánh, chuyên cần, học sinh cần chú ý, buổi kế) · Buổi học (theo
// tuần, bấm mở bảng điều khiển buổi) · Học sinh · Sổ điểm · Tệp của lớp · Đồng ý · Báo cáo (mốc 15) · Cài đặt
// (Vận hành: chủ nhiệm, giáo trình, lịch, lưu trữ). Giáo viên dạy thay chỉ thấy buổi mình được phân.
import { closeSessionPage } from './navBack';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { Denied, NeedLogin, Shell } from './AccountShell';
import { ClassBrief } from './ClassBrief';
import { ClassFiles } from './ClassFiles';
import { lessonText, whenText, type SessionView } from './ClassSchedule';
import { ConsentPanel } from './ConsentPanel';
import {
  ATT_NAME,
  ATT_TONE,
  Badge,
  Card,
  dateText,
  Empty,
  Progress,
  RateBadge,
  ScoreBadge,
  SoonList,
  Stat,
  Stats,
  Tabs,
  useGet,
  type AttState,
  type HwState,
} from './OpsKit';
import { ClassAdmin, StudentTable, type Student } from './SchoolAdmin';
import { SessionPanel } from './SessionPanel';
import type { SessionTab } from './sessionLinks';
import { ClassJourney } from './ClassJourney';
import type { Journey } from './journeyTypes';
import { StudentBookTable, type BookStudent } from './StudentProfile';

interface School {
  id: string;
  name: string;
  roles: string[];
}
export interface ClassBook {
  students: BookStudent[];
  sessions: {
    id: string;
    scheduledAt: number | null;
    status: string;
    isExam: boolean;
    lesson: SessionView['lesson'];
  }[];
  cells: {
    att: [string, string, AttState][];
    hw: [string, string, HwState][];
    scores: [string, string, number | null, number | null][];
  };
  progress: { id: string; name: string; done: number; left: number; empty: number }[];
  counts: { sessions: number; done: number; cancelled: number; planned: number };
  next: (SessionView & { joinCode?: string | null }) | null;
}
interface Member {
  id: string;
  name: string;
  roles: string[];
}

export function ClassPage({
  sid,
  cid,
  seid,
  tab,
}: {
  sid: string;
  cid: string;
  seid?: string;
  /** Tab mở sẵn của Trang buổi. */
  tab?: SessionTab;
}) {
  return (
    <NeedLogin title="Lớp">
      {(me) => <ClassHubIn sid={sid} cid={cid} seid={seid} startTab={tab} uid={me.user.id} />}
    </NeedLogin>
  );
}

function ClassHubIn({
  sid,
  cid,
  seid,
  startTab,
  uid,
}: {
  sid: string;
  cid: string;
  seid?: string;
  startTab?: SessionTab;
  uid: string;
}) {
  const school = useGet<School>(`/schools/${sid}`);
  const roster = useGet<{ classId: string; className: string; students: Student[] }>(
    `/schools/${sid}/classes/${cid}/students`,
  );
  const book = useGet<ClassBook>(`/schools/${sid}/classes/${cid}/book`);
  const ops = !!school.data?.roles.includes('ops');
  const members = useGet<Member[]>(ops ? `/schools/${sid}/members` : null);
  const klass = useGet<{ id: string; status: string; homeroomId: string | null }[]>(
    ops ? `/schools/${sid}/classes` : null,
  );
  const [tab, setTab] = useState('journey');
  // S1a: Hành trình lớp thay tab "Buổi học" (mọi buổi kèm mục, ghi chú chuẩn bị, kết quả).
  const [journey, setJourney] = useState<Journey | null>(null);
  const loadSessions = useCallback(
    () =>
      void api<Journey>('GET', `/schools/${sid}/classes/${cid}/journey`).then((r) =>
        setJourney(r.ok ? r.data : { now: Date.now(), students: 0, sessions: [] }),
      ),
    [sid, cid],
  );
  const sessions = journey?.sessions ?? null;
  useEffect(loadSessions, [loadSessions]);
  const [openId, setOpenId] = useState<string | null>(seid ?? null);
  const reload = () => {
    loadSessions();
    book.load();
    roster.load();
  };
  const err = school.err ?? roster.err;
  if (err) return <Denied title="Lớp" message={err.message} />;
  if (!school.data || !roster.data) return <Shell title="Lớp">Đang tải…</Shell>;
  const cls = klass.data?.find((k) => k.id === cid);
  const archived = cls?.status === 'archived';
  // Sổ cả lớp: Vận hành, chủ nhiệm. Giáo viên dạy thay (403): chỉ buổi được phân.
  const whole = !book.err;
  const homeroom = !ops && whole;
  const canTeach = (s: SessionView) => !archived && (homeroom || s.substituteId === uid);
  const teachers = (members.data ?? [])
    .filter((m) => m.roles.includes('teacher'))
    .map((m) => ({ id: m.id, name: m.name }));
  const open = sessions?.find((s) => s.id === openId) ?? null;
  const name = roster.data.className;
  const b = book.data;
  const tabs = [
    {
      id: 'journey',
      label: 'Hành trình',
      count: sessions?.filter((s) => s.status !== 'cancelled').length,
    },
    ...(whole ? [{ id: 'overview', label: 'Tổng quan' }] : []),
    { id: 'students', label: 'Học sinh', count: roster.data.students.length },
    ...(whole ? [{ id: 'grades', label: 'Sổ điểm' }] : []),
    { id: 'files', label: 'Tệp của lớp' },
    { id: 'consent', label: 'Đồng ý' },
    ...(ops ? [{ id: 'settings', label: 'Cài đặt lớp' }] : []),
  ];
  const cur = tabs.some((t) => t.id === tab) ? tab : tabs[0].id;
  return (
    <Shell
      title={`Lớp ${name}`}
      crumbs={
        ops
          ? [{ label: 'Lớp', href: `#/truong/${sid}/lop` }]
          : [{ label: 'Lớp của tôi', href: '#/lop' }]
      }
      sub={
        <>
          {school.data.name} · {roster.data.students.length} học sinh
          {b ? ` · ${b.counts.done}/${b.counts.sessions} buổi đã dạy` : ''}
          {!whole && ' · bạn dạy thay một số buổi'}
        </>
      }
      actions={archived ? <Badge>Lưu trữ: chỉ xem</Badge> : undefined}
    >
      <div data-testid="class-page">
        <Tabs label="Trang lớp" value={cur} onChange={setTab} items={tabs} />
      </div>
      {cur === 'overview' && b && (
        <Overview
          book={b}
          sid={sid}
          onOpen={(id) => {
            setOpenId(id);
          }}
        />
      )}
      {cur === 'overview' && !b && <p className="acc-muted">Đang tải…</p>}
      {cur === 'journey' && (
        <ClassBrief
          sid={sid}
          cid={cid}
          onOpen={setOpenId}
          canTeach={!archived && (homeroom || ops)}
          upcoming={(journey?.sessions ?? [])
            .filter(
              (s) =>
                s.status === 'planned' &&
                (s.scheduledAt ?? 0) + s.minutes * 60_000 >= (journey?.now ?? 0),
            )
            .slice(0, 4)}
        />
      )}
      {cur === 'journey' && <ClassJourney journey={journey} onOpen={setOpenId} />}
      {cur === 'students' && (
        <>
          {whole && b && (
            <Card title="Học sinh của lớp">
              <StudentBookTable sid={sid} rows={b.students} testId="class-students" />
            </Card>
          )}
          {ops ? (
            <ClassAdmin sid={sid} cid={cid} part="students" onChange={reload} />
          ) : (
            <StudentTable
              sid={sid}
              schoolName={school.data.name}
              manage={false}
              data={roster.data}
              reload={roster.load}
            />
          )}
        </>
      )}
      {cur === 'grades' && b && <GradeBook book={b} sid={sid} />}
      {cur === 'files' && <ClassFiles sid={sid} cid={cid} />}
      {cur === 'consent' && (
        <Card title="Đồng ý của phụ huynh">
          <ConsentPanel sid={sid} cid={cid} manage={ops} />
        </Card>
      )}
      {cur === 'settings' && ops && (
        <ClassAdmin sid={sid} cid={cid} part="settings" onChange={reload} />
      )}
      <SoonList
        items={[
          ['Báo cáo của lớp (buổi, giữa kỳ, cuối kỳ), gửi phụ huynh', 'Mốc 15'],
          ['Cảnh báo sớm tự tính', 'Mốc 15'],
          ['Phụ đạo', 'Mốc 16'],
        ]}
      />
      {open && (
        <SessionPanel
          sid={sid}
          cid={cid}
          className={name}
          s={open}
          tab={open.id === seid ? startTab : undefined}
          canTeach={canTeach(open)}
          manage={ops && !archived}
          teachers={teachers}
          onClose={() => {
            setOpenId(null);
            closeSessionPage(`#/truong/${sid}/lop/${cid}`, !!seid);
          }}
          onChange={reload}
        />
      )}
    </Shell>
  );
}

function Overview({
  book,
  sid,
  onOpen,
}: {
  book: ClassBook;
  sid: string;
  onOpen: (id: string) => void;
}) {
  const st = book.students;
  const rated = st.filter((s) => s.attRate !== null);
  const avgAtt = rated.length
    ? Math.round(rated.reduce((t, s) => t + s.attRate!, 0) / rated.length)
    : null;
  const scored = st.filter((s) => s.avg10 !== null);
  const avgScore = scored.length
    ? Math.round((scored.reduce((t, s) => t + s.avg10!, 0) / scored.length) * 10) / 10
    : null;
  const hwT = st.reduce((t, s) => t + s.hwTotal, 0);
  const hwD = st.reduce((t, s) => t + s.hwDone, 0);
  const watch = st
    .map((s) => ({
      s,
      why: [
        s.attRate !== null && s.attRate < 80 ? `chuyên cần ${s.attRate}%` : '',
        s.hwTotal > 0 && s.hwDone / s.hwTotal < 0.6 ? `bài về nhà ${s.hwDone}/${s.hwTotal}` : '',
        s.avg10 !== null && s.avg10 < 5 ? `điểm TB ${s.avg10}` : '',
      ].filter(Boolean),
    }))
    .filter((x) => x.why.length);
  const n = book.next;
  return (
    <>
      <Stats>
        <Stat label="Sĩ số" value={st.length} />
        <Stat
          label="Chuyên cần TB"
          value={avgAtt === null ? '—' : `${avgAtt}%`}
          tone={avgAtt === null ? undefined : avgAtt >= 90 ? 'ok' : avgAtt >= 75 ? 'warn' : 'bad'}
          testId="class-att"
        />
        <Stat label="Điểm TB lớp" value={avgScore ?? '—'} />
        <Stat label="Bài về nhà đã làm" value={hwT ? `${Math.round((hwD / hwT) * 100)}%` : '—'} />
        <Stat
          label="Buổi đã dạy"
          value={`${book.counts.done}/${book.counts.sessions}`}
          sub={book.counts.cancelled ? `${book.counts.cancelled} buổi nghỉ` : undefined}
        />
      </Stats>
      <div className="acc-split">
        <Card title="Buổi kế tiếp" testId="class-next">
          {n ? (
            <>
              <p>
                <b>{whenText(n.scheduledAt)}</b> · {n.minutes} phút
              </p>
              <p className="acc-muted">Lesson: {lessonText(n)}</p>
              <span className="acc-row">
                <button
                  type="button"
                  className="ui-btn ui-btn--primary"
                  onClick={() => onOpen(n.id)}
                >
                  Mở bảng điều khiển buổi
                </button>
              </span>
            </>
          ) : (
            <Empty title="Không còn buổi sắp tới" hint="Vận hành lập lịch tuần ở Cài đặt lớp." />
          )}
        </Card>
        <Card title="Tiến độ lộ trình" testId="class-progress">
          {book.progress.length === 0 ? (
            <Empty title="Lớp chưa có giáo trình" />
          ) : (
            <ul className="ops-list">
              {book.progress.map((p) => (
                <li key={p.id}>
                  <span>{p.name}</span>
                  <span className="acc-row">
                    <Progress
                      value={p.done}
                      max={p.done + p.left}
                      label={`${p.done}/${p.done + p.left} bài`}
                    />
                    {p.empty > 0 && <Badge tone="warn">{p.empty} buổi hết bài</Badge>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card title={`Học sinh cần chú ý (${watch.length})`} testId="class-watch">
        {watch.length === 0 ? (
          <Empty
            title="Chưa có em nào cần chú ý"
            hint="Tiêu chí: chuyên cần dưới 80%, bài về nhà dưới 60%, điểm TB dưới 5."
          />
        ) : (
          <ul className="ops-list">
            {watch.map(({ s, why }) => (
              <li key={s.id}>
                <a href={`#/truong/${sid}/hs/${s.id}`}>
                  <b>{s.name}</b>
                </a>
                <span className="acc-row">
                  {why.map((w) => (
                    <Badge key={w} tone="warn">
                      {w}
                    </Badge>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="acc-muted">
          Cảnh báo sớm tự tính (vắng liền, điểm giảm, lâu chưa nhận xét) làm ở mốc 15.
        </p>
      </Card>
    </>
  );
}

/** Buổi học gom theo tuần, mỗi buổi một thẻ: giờ, lesson, trạng thái, hình thức. */
const ATT_SHORT: Record<AttState, string> = { present: 'C', late: 'M', absent: 'V' };

/** Sổ điểm: học sinh × buổi đã dạy (điểm danh, điểm kiểm tra), cột tổng ở cuối. */
function GradeBook({ book, sid }: { book: ClassBook; sid: string }) {
  const att = new Map(book.cells.att.map(([s, st, v]) => [`${s}|${st}`, v]));
  const sc = new Map(
    book.cells.scores.map(([s, st, v, m]) => [`${s}|${st}`, v === null ? null : `${v}/${m ?? 10}`]),
  );
  if (!book.sessions.length)
    return (
      <Card title="Sổ điểm">
        <Empty title="Chưa có buổi đã dạy" />
      </Card>
    );
  return (
    <Card title="Sổ điểm" testId="grade-book">
      <p className="acc-muted">
        C có mặt · M muộn · P có phép · V vắng. Buổi kiểm tra hiện điểm. Sửa ở bảng điều khiển buổi,
        tab Hoạt động của buổi.
      </p>
      <div className="acc-scroll">
        <table className="acc-table">
          <thead>
            <tr>
              <th>Học sinh</th>
              {book.sessions.map((s) => (
                <th
                  key={s.id}
                  title={lessonText({ status: 'done', lesson: s.lesson } as SessionView)}
                >
                  {dateText(s.scheduledAt)}
                  {s.isExam ? ' ★' : ''}
                </th>
              ))}
              <th>Chuyên cần</th>
              <th>Điểm TB</th>
            </tr>
          </thead>
          <tbody>
            {book.students.map((st) => (
              <tr key={st.id}>
                <td>
                  <a href={`#/truong/${sid}/hs/${st.id}`}>{st.name}</a>
                </td>
                {book.sessions.map((s) => {
                  const a = att.get(`${s.id}|${st.id}`);
                  const p = sc.get(`${s.id}|${st.id}`);
                  return (
                    <td key={s.id}>
                      {p ? (
                        <Badge tone="info">{p}</Badge>
                      ) : a ? (
                        <span title={ATT_NAME[a]}>
                          <Badge tone={ATT_TONE[a]}>{ATT_SHORT[a]}</Badge>
                        </span>
                      ) : (
                        <span className="acc-muted">·</span>
                      )}
                    </td>
                  );
                })}
                <td>
                  <RateBadge value={st.attRate} />
                </td>
                <td>
                  <ScoreBadge value={st.avg10} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
