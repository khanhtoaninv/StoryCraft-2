// Hồ sơ học sinh và các bảng học sinh (phiên 47, đợt B; DE-XUAT-GIAO-DIEN-VAN-HANH §3.2). Hai cột: trái là
// thông tin cơ bản, liên hệ phụ huynh, PIN; phải là tab Tổng quan · Chuyên cần · Học tập · Ghi chú · Phụ đạo
// · Báo cáo · Lớp. Vận hành sửa hồ sơ (ProfileCard); giáo viên của lớp xem và thêm ghi chú (chỉ thêm, K15).
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { api, type Me } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { downloadCsv } from './rosterImport';
import { setCardJob } from './cardsState';
import { Denied, NeedLogin, Shell } from './AccountShell';
import { go } from './accountRoutes';
import {
  ATT_NAME,
  ATT_TONE,
  Avatar,
  Badge,
  Card,
  DataTable,
  dateText,
  dateTimeText,
  Empty,
  HW_NAME,
  HW_TONE,
  RateBadge,
  ScoreBadge,
  SoonList,
  Spark,
  Stat,
  Stats,
  Tabs,
  useGet,
  type AttState,
  type HwState,
} from './OpsKit';
import { ProfileCard, type Klass } from './SchoolPeople';
import { changeStatus, EnrollPanel, StudentDrawer, type EnrollStudent } from './StudentEnroll';

interface Profile {
  id: string;
  name: string;
  profile: { birth?: string; nickname?: string };
  parentContact: { name?: string; phone?: string; other?: string };
  locked: boolean;
  classes: { classId: string; className: string; from: number; to: number | null }[];
}
export interface StudentRecord {
  att: { present: number; late: number; excused: number; absent: number; total: number };
  attRate: number | null;
  hwDone: number;
  hwTotal: number;
  avg10: number | null;
  sessions: {
    id: string;
    classId: string;
    className: string;
    at: number | null;
    isExam: boolean;
    att: AttState | null;
    hw: HwState | null;
    score: { score: number; max: number } | null;
  }[];
  notes: { id: string; at: number; text: string; by: string; mine: boolean }[];
  canNote: boolean;
  /** Sản phẩm của em (S3): link theo buổi. */
  works?: {
    id: string;
    sessionId: string;
    classId: string | null;
    className: string;
    sessionAt: number | null;
    url: string;
    note: string | null;
    self: boolean;
    at: number;
  }[];
}
interface School {
  id: string;
  name: string;
  roles: string[];
}

export function StudentProfile({ sid, stid }: { sid: string; stid: string }) {
  return <NeedLogin title="Hồ sơ học sinh">{() => <ProfileIn sid={sid} stid={stid} />}</NeedLogin>;
}

const ATT_SHORT: Record<AttState, string> = { present: 'C', late: 'M', excused: 'P', absent: 'V' };

function ProfileIn({ sid, stid }: { sid: string; stid: string }) {
  const school = useGet<School>(`/schools/${sid}`);
  const prof = useGet<Profile>(`/schools/${sid}/students/${stid}`);
  const rec = useGet<StudentRecord>(`/schools/${sid}/students/${stid}/record`);
  const ops = !!school.data?.roles.includes('ops');
  const classes = useGet<Klass[]>(ops ? `/schools/${sid}/classes` : null);
  const [tab, setTab] = useState('overview');
  const err = school.err ?? prof.err;
  if (err) return <Denied title="Hồ sơ học sinh" message={err.message} />;
  if (!school.data || !prof.data) return <Shell title="Hồ sơ học sinh">Đang tải…</Shell>;
  const p = prof.data;
  const r = rec.data;
  const crumbs = ops
    ? [
        { label: school.data.name, href: `#/truong/${sid}` },
        { label: 'Học sinh', href: `#/truong/${sid}/hoc-sinh` },
      ]
    : [{ label: 'Học sinh', href: '#/hoc-sinh' }];
  const active = p.classes.filter((c) => c.to === null);
  const scores = (r?.sessions ?? []).filter((s) => s.score);
  return (
    <Shell
      title={p.name}
      crumbs={crumbs}
      sub={
        <>
          {active.length ? active.map((c) => `Lớp ${c.className}`).join(' · ') : 'Chưa xếp lớp'}
          {p.profile.nickname ? ` · gọi là "${p.profile.nickname}"` : ''}
        </>
      }
    >
      <div className="ops-two" data-testid="student-page">
        <div className="acc-group">
          {ops ? (
            <ProfileCard
              sid={sid}
              stid={stid}
              schoolName={school.data.name}
              classes={(classes.data ?? []).filter((c) => c.status === 'open')}
              changed={prof.load}
            />
          ) : (
            <Card testId="student-info">
              <div className="ops-person">
                <Avatar name={p.name} size={48} />
                <div>
                  <b>{p.name}</b>
                  <div className="acc-muted">{p.profile.birth || 'Chưa có ngày sinh'}</div>
                </div>
              </div>
              <dl className="ops-kv">
                <dt>Tên gọi</dt>
                <dd>{p.profile.nickname || '—'}</dd>
                <dt>Phụ huynh</dt>
                <dd>{p.parentContact.name || '—'}</dd>
                <dt>Điện thoại</dt>
                <dd>
                  {p.parentContact.phone ? (
                    <a href={`tel:${p.parentContact.phone}`}>{p.parentContact.phone}</a>
                  ) : (
                    '—'
                  )}
                </dd>
                <dt>Zalo / email</dt>
                <dd>{p.parentContact.other || '—'}</dd>
                <dt>PIN</dt>
                <dd>
                  {p.locked ? (
                    <Badge tone="bad">Đang khóa</Badge>
                  ) : (
                    <Badge tone="ok">Dùng được</Badge>
                  )}
                </dd>
              </dl>
              <p className="acc-muted">Đặt lại PIN ở trang lớp, thẻ "Học sinh".</p>
            </Card>
          )}
        </div>
        <div className="acc-group">
          <Tabs
            label="Hồ sơ"
            value={tab}
            onChange={setTab}
            items={[
              { id: 'overview', label: 'Tổng quan' },
              { id: 'att', label: 'Chuyên cần', count: r?.att.total },
              { id: 'study', label: 'Học tập' },
              { id: 'notes', label: 'Ghi chú', count: r?.notes.length },
              { id: 'classes', label: 'Lớp', count: p.classes.length },
            ]}
          />
          {!r && !rec.err && <p className="acc-muted">Đang tải…</p>}
          {rec.err && <p className="acc-msg">{rec.err.message}</p>}
          {r && tab === 'overview' && (
            <>
              <Stats>
                <Stat
                  label="Chuyên cần"
                  value={r.attRate === null ? '—' : `${r.attRate}%`}
                  sub={`${r.att.total} buổi đã điểm danh`}
                  tone={
                    r.attRate === null
                      ? undefined
                      : r.attRate >= 90
                        ? 'ok'
                        : r.attRate >= 75
                          ? 'warn'
                          : 'bad'
                  }
                  testId="stat-att"
                />
                <Stat
                  label="Điểm TB (thang 10)"
                  value={r.avg10 ?? '—'}
                  sub={`${scores.length} bài kiểm tra`}
                  testId="stat-avg"
                />
                <Stat
                  label="Bài về nhà đã làm"
                  value={r.hwTotal ? `${Math.round((r.hwDone / r.hwTotal) * 100)}%` : '—'}
                  sub={`${r.hwDone}/${r.hwTotal} lần giao`}
                />
                <Stat
                  label="Ghi chú"
                  value={r.notes.length}
                  sub={r.notes[0] ? `gần nhất ${dateText(r.notes[0].at)}` : 'chưa có'}
                />
              </Stats>
              <Card title="Gần đây">
                {r.sessions.length === 0 ? (
                  <Empty title="Chưa có buổi đã dạy" hint="Số liệu hiện khi lớp có buổi đã dạy." />
                ) : (
                  <ul className="ops-list">
                    {r.sessions
                      .slice(-5)
                      .reverse()
                      .map((s) => (
                        <li key={s.id}>
                          <span>
                            {dateText(s.at)} · Lớp {s.className}
                            {s.isExam ? ' · kiểm tra' : ''}
                          </span>
                          <span className="acc-row">
                            {s.att ? (
                              <Badge tone={ATT_TONE[s.att]}>{ATT_NAME[s.att]}</Badge>
                            ) : (
                              <Badge>Chưa điểm danh</Badge>
                            )}
                            {s.hw && <Badge tone={HW_TONE[s.hw]}>BTVN: {HW_NAME[s.hw]}</Badge>}
                            {s.score && (
                              <Badge tone="info">
                                {s.score.score}/{s.score.max}
                              </Badge>
                            )}
                          </span>
                        </li>
                      ))}
                  </ul>
                )}
              </Card>
            </>
          )}
          {r && tab === 'att' && (
            <Card title="Chuyên cần theo buổi" testId="student-att">
              <p className="acc-muted">
                Có mặt {r.att.present} · Muộn {r.att.late} · Có phép {r.att.excused} · Vắng{' '}
                {r.att.absent}
              </p>
              <div className="ops-heat" aria-label="Chuyên cần từng buổi">
                {r.sessions.map((s) => (
                  <span
                    key={s.id}
                    className={`ops-heat__cell${s.att ? ` ops-heat__cell--${s.att}` : ''}`}
                    title={`${dateText(s.at)} · Lớp ${s.className}: ${s.att ? ATT_NAME[s.att] : 'chưa điểm danh'}`}
                  >
                    {s.att ? ATT_SHORT[s.att] : '·'}
                  </span>
                ))}
              </div>
              <p className="acc-muted">
                C có mặt · M muộn · P có phép · V vắng · chấm: chưa điểm danh.
              </p>
              <MonthTable sessions={r.sessions} />
            </Card>
          )}
          {r && tab === 'study' && (
            <>
              <Card
                title="Điểm kiểm tra"
                actions={<Spark values={scores.map((s) => (s.score!.score / s.score!.max) * 10)} />}
              >
                {scores.length === 0 ? (
                  <Empty title="Chưa có điểm kiểm tra" />
                ) : (
                  <table className="acc-table">
                    <thead>
                      <tr>
                        <th>Ngày</th>
                        <th>Lớp</th>
                        <th>Điểm</th>
                        <th>Thang 10</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scores.map((s) => (
                        <tr key={s.id}>
                          <td>{dateText(s.at)}</td>
                          <td>{s.className}</td>
                          <td className="acc-nums">
                            {s.score!.score}/{s.score!.max}
                          </td>
                          <td>
                            <ScoreBadge
                              value={Math.round((s.score!.score / s.score!.max) * 100) / 10}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Card>
              <Card title="Bài về nhà">
                <div className="ops-heat">
                  {r.sessions
                    .filter((s) => s.hw)
                    .map((s) => (
                      <Badge key={s.id} tone={HW_TONE[s.hw!]}>
                        {dateText(s.at)}: {HW_NAME[s.hw!]}
                      </Badge>
                    ))}
                </div>
                {!r.sessions.some((s) => s.hw) && <Empty title="Chưa ghi bài về nhà" />}
              </Card>
              <Card title={`Sản phẩm (${r.works?.length ?? 0})`} testId="student-works">
                {r.works?.length ? (
                  <ul className="ops-list">
                    {r.works.map((w) => (
                      <li key={w.id} data-testid="student-work">
                        <span className="acc-row">
                          <span className="acc-muted">
                            {dateText(w.sessionAt ?? w.at)} · lớp {w.className}
                          </span>
                          <a href={w.url} target="_blank" rel="noopener noreferrer">
                            {w.url}
                          </a>
                          {w.self && <Badge>em tự gửi</Badge>}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty
                    title="Chưa có sản phẩm"
                    hint="Giáo viên dán link ở Sau buổi, hoặc em tự gửi khi vào buổi."
                  />
                )}
              </Card>
            </>
          )}
          {r && tab === 'notes' && <Notes sid={sid} stid={stid} rec={r} reload={rec.load} />}
          {tab === 'classes' && (
            <Card title="Lớp đã và đang học" testId="student-classes">
              <ul className="ops-list">
                {p.classes.map((c) => (
                  <li key={`${c.classId}-${c.from}`}>
                    <a href={`#/truong/${sid}/lop/${c.classId}`}>Lớp {c.className}</a>
                    <span className="acc-row">
                      <span className="acc-muted">từ {c.from ? dateText(c.from) : 'đầu năm'}</span>
                      {c.to === null ? (
                        <Badge tone="ok">Đang học</Badge>
                      ) : (
                        <Badge>Đã xong {dateText(c.to)}</Badge>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              {ops && <p className="acc-muted">Chuyển lớp, thêm vào lớp: ở khối hồ sơ bên trái.</p>}
            </Card>
          )}
        </div>
      </div>
      <SoonList
        items={[
          ['Kết quả hoạt động trong bài', 'Mốc 15'],
          ['Cảnh báo sớm tự tính', 'Mốc 15'],
          ['Báo cáo của em', 'Mốc 15'],
          ['Phụ đạo', 'Mốc 16'],
        ]}
      />
    </Shell>
  );
}

/** Tỉ lệ chuyên cần từng tháng. */
function MonthTable({ sessions }: { sessions: StudentRecord['sessions'] }) {
  const rows = useMemo(() => {
    const m = new Map<string, { came: number; n: number }>();
    for (const s of sessions) {
      if (!s.att || s.at === null) continue;
      const d = new Date(s.at);
      const k = `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
      const v = m.get(k) ?? { came: 0, n: 0 };
      v.n++;
      if (s.att === 'present' || s.att === 'late') v.came++;
      m.set(k, v);
    }
    return [...m.entries()];
  }, [sessions]);
  if (!rows.length) return null;
  return (
    <table className="acc-table">
      <thead>
        <tr>
          <th>Tháng</th>
          <th>Buổi</th>
          <th>Có mặt</th>
          <th>Tỉ lệ</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <td>{k}</td>
            <td className="acc-nums">{v.n}</td>
            <td className="acc-nums">{v.came}</td>
            <td>
              <RateBadge value={Math.round((v.came / v.n) * 100)} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Notes({
  sid,
  stid,
  rec,
  reload,
}: {
  sid: string;
  stid: string;
  rec: StudentRecord;
  reload: () => void;
}) {
  const [text, setText] = useState('');
  const add = async (e: FormEvent) => {
    e.preventDefault();
    const r = await api('POST', `/schools/${sid}/students/${stid}/notes`, { text });
    if (!r.ok) return toast(r.message, 'error');
    setText('');
    toast('Đã thêm ghi chú.');
    reload();
  };
  return (
    <Card title="Ghi chú" testId="student-notes">
      {rec.canNote ? (
        <form className="acc-group" onSubmit={(e) => void add(e)}>
          <textarea
            className="ui-input ops-note-input"
            rows={3}
            placeholder="Nhận xét, việc cần theo dõi, trao đổi với phụ huynh…"
            aria-label="Ghi chú mới"
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
          />
          <span className="acc-row">
            <button type="submit" className="ui-btn ui-btn--primary">
              Thêm ghi chú
            </button>
            <span className="acc-muted">Ghi chú chỉ thêm, không sửa, không xóa.</span>
          </span>
        </form>
      ) : (
        <p className="acc-muted">Chỉ giáo viên đang dạy em thêm ghi chú. Vận hành xem.</p>
      )}
      {rec.notes.length === 0 ? (
        <Empty title="Chưa có ghi chú" />
      ) : (
        <ol className="ops-timeline">
          {rec.notes.map((n) => (
            <li key={n.id} data-testid="note-item">
              <span className="ops-timeline__meta">
                {dateTimeText(n.at)} · {n.by || 'Không rõ'}
              </span>
              <span>{n.text}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

/** Hàng của bảng học sinh của trường (Vận hành). */
interface SchoolStudentRow {
  id: string;
  name: string;
  birth: string;
  classes: string[];
  locked: boolean;
  attRate: number | null;
  sessions: number;
  avg10: number | null;
  notes: number;
  parent: string;
  phone: string;
  /** Bản 3.2 D3: trạng thái từng lớp lúc này, hồ sơ đã ngừng học, yêu cầu chuyển đang chờ. */
  classStatus?: Record<string, string>;
  status?: string;
  pending?: { toClass: string; date: string }[];
}

/** Bảng học sinh của trường: tìm, lọc theo lớp / khối / chuyên cần, chọn nhiều để thêm vào lớp. */
export function SchoolStudentList({ sid }: { sid: string }) {
  const list = useGet<SchoolStudentRow[]>(`/schools/${sid}/students`);
  const classes = useGet<(Klass & { gradeId: string | null })[]>(`/schools/${sid}/classes`);
  const grades = useGet<{ id: string; name: string }[]>(`/schools/${sid}/grades`);
  // Bản 3.2 đợt 4: xếp lớp chỉ ở đây (bảng phụ hai bảng, ngày hiệu lực; không xóa học sinh).
  const [panel, setPanel] = useState<{ ids: string[]; from?: string } | null>(null);
  const [drawer, setDrawer] = useState<string | null>(null);
  const cname = new Map((classes.data ?? []).map((c) => [c.id, c.name]));
  const gradeOf = new Map((classes.data ?? []).map((c) => [c.id, c.gradeId]));
  const rows = list.data ?? [];
  const pick = (ids: string[]) => rows.filter((r) => ids.includes(r.id)) as EnrollStudent[];
  const kl = classes.data ?? [];
  /** Chuyển lớp: em chỉ có một lớp thì chuyển từ lớp đó; nhiều lớp thì mở ngăn chi tiết để chọn lớp. */
  const moveOne = (r: SchoolStudentRow) => {
    if (r.classes.length === 1) setPanel({ ids: [r.id], from: r.classes[0] });
    else if (!r.classes.length) toast('Em chưa có lớp: dùng "Gán lớp".', 'warn');
    else setDrawer(r.id);
  };
  const exportCsv = (ids: string[]) => {
    const q = (x: string | number | null) => `"${String(x ?? '').replace(/"/g, '""')}"`;
    const lines = [
      'Họ tên,Ngày sinh,Lớp,Phụ huynh,Điện thoại,Chuyên cần %,Điểm TB',
      ...rows
        .filter((r) => ids.includes(r.id))
        .map((r) =>
          [
            r.name,
            r.birth,
            r.classes.map((c) => cname.get(c) ?? '').join(' '),
            r.parent,
            r.phone,
            r.attRate,
            r.avg10,
          ]
            .map(q)
            .join(','),
        ),
    ];
    downloadCsv('hoc-sinh.csv', lines.join('\n'));
  };
  const cards = async (ids: string[]) => {
    const ok = await confirmDialog({
      title: `In thẻ cho ${ids.length} em?`,
      body: 'Mỗi em được PIN mới (PIN cũ hết dùng). PIN chỉ hiện trên thẻ in lúc này.',
      confirmLabel: 'Cấp PIN mới và in',
    });
    if (!ok.ok) return;
    const made: { id: string; name: string; pin: string }[] = [];
    for (const id of ids) {
      const r = await api<{ id: string; name: string; pin: string }>(
        'POST',
        `/schools/${sid}/students/${id}/pin`,
      );
      if (r.ok) made.push(r.data);
    }
    setCardJob({ schoolId: sid, schoolName: '', className: '', students: made });
    go('#/the');
  };
  return (
    <Card title={`Học sinh của trường (${rows.length})`}>
      <DataTable
        testId="school-students"
        rowTestId="school-student-row"
        rows={rows}
        rowKey={(r) => r.id}
        search={(r) => `${r.name} ${r.parent} ${r.phone}`}
        onRow={(r) => setDrawer(r.id)}
        initialSort={{ id: 'name', dir: 1 }}
        filters={[
          {
            id: 'class',
            label: 'Lớp',
            options: [
              ...(classes.data ?? [])
                .filter((c) => c.status === 'open')
                .map((c) => ({ value: c.id, label: c.name })),
              { value: '-', label: 'Chưa có lớp' },
            ],
            test: (r, v) =>
              v === '-' ? r.classes.length === 0 && r.status !== 'stopped' : r.classes.includes(v),
          },
          {
            id: 'grade',
            label: 'Khối',
            options: (grades.data ?? []).map((g) => ({ value: g.id, label: g.name })),
            test: (r, v) => r.classes.some((c) => gradeOf.get(c) === v),
          },
          {
            id: 'state',
            label: 'Tình trạng',
            options: [
              { value: 'att', label: 'Chuyên cần dưới 80%' },
              { value: 'score', label: 'Điểm TB dưới 5' },
              { value: 'locked', label: 'PIN đang khóa' },
            ],
            test: (r, v) =>
              v === 'att'
                ? r.attRate !== null && r.attRate < 80
                : v === 'score'
                  ? r.avg10 !== null && r.avg10 < 5
                  : r.locked,
          },
        ]}
        bulk={(ids, clear) => (
          <>
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              data-testid="bulk-enroll"
              onClick={() => {
                setPanel({ ids });
                clear();
              }}
            >
              Gán lớp
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="bulk-pause"
              onClick={() => void changeStatus(sid, pick(ids), kl, 'paused', list.load)}
            >
              Bảo lưu
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="bulk-stop"
              onClick={() => void changeStatus(sid, pick(ids), kl, 'stopped', list.load)}
            >
              Ngừng học
            </button>
            <button type="button" className="ui-btn ui-btn--line" onClick={() => void cards(ids)}>
              In thẻ
            </button>
            <button type="button" className="ui-btn ui-btn--line" onClick={() => exportCsv(ids)}>
              Xuất Excel (CSV)
            </button>
          </>
        )}
        cols={[
          {
            id: 'name',
            label: 'Học sinh',
            sort: (r) => r.name,
            render: (r) => (
              <a
                className="ops-person"
                href={`#/truong/${sid}/hs/${r.id}`}
                data-testid="school-student"
                onClick={(e) => {
                  e.preventDefault();
                  setDrawer(r.id);
                }}
              >
                <Avatar name={r.name} />
                <span>
                  <b>{r.name}</b>
                  <br />
                  <span className="acc-muted">{r.birth || '—'}</span>
                </span>
              </a>
            ),
          },
          {
            id: 'class',
            label: 'Lớp',
            sort: (r) => r.classes.map((c) => cname.get(c) ?? '').join(','),
            render: (r) =>
              r.status === 'stopped' ? (
                <Badge tone="bad">Đã ngừng học</Badge>
              ) : r.classes.length || r.pending?.length ? (
                <span className="acc-chips">
                  {r.classes.map((c) => (
                    <span key={c} className="acc-chip" data-testid="class-chip">
                      {cname.get(c) ?? '?'}
                      {r.classStatus?.[c] === 'paused' ? ' · bảo lưu' : ''}
                    </span>
                  ))}
                  {(r.pending ?? []).map((p, i) => (
                    <span key={`p${i}`} className="acc-chip">
                      → {cname.get(p.toClass) ?? '?'} (chờ duyệt)
                    </span>
                  ))}
                </span>
              ) : (
                <Badge tone="warn">Chưa có lớp</Badge>
              ),
          },
          {
            id: 'act',
            label: '',
            render: (r) => (
              <span className="acc-actions" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  data-testid="row-enroll"
                  onClick={() => setPanel({ ids: [r.id] })}
                >
                  Gán lớp
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  data-testid="row-move"
                  onClick={() => moveOne(r)}
                >
                  Chuyển lớp
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  data-testid="row-pause"
                  onClick={() =>
                    void changeStatus(sid, [r as EnrollStudent], kl, 'paused', list.load)
                  }
                >
                  Bảo lưu
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--danger-line"
                  data-testid="row-stop"
                  onClick={() =>
                    void changeStatus(sid, [r as EnrollStudent], kl, 'stopped', list.load)
                  }
                >
                  Ngừng học
                </button>
              </span>
            ),
          },
          {
            id: 'att',
            label: 'Chuyên cần',
            sort: (r) => r.attRate,
            render: (r) => <RateBadge value={r.attRate} />,
          },
          {
            id: 'avg',
            label: 'Điểm TB',
            sort: (r) => r.avg10,
            render: (r) => <ScoreBadge value={r.avg10} />,
          },
          {
            id: 'notes',
            label: 'Ghi chú',
            sort: (r) => r.notes,
            align: 'right',
            render: (r) => r.notes || '—',
          },
          {
            id: 'parent',
            label: 'Phụ huynh',
            render: (r) => (
              <span>
                {r.parent || '—'}
                {r.phone && <span className="acc-muted"> · {r.phone}</span>}
              </span>
            ),
          },
          {
            id: 'pin',
            label: 'PIN',
            render: (r) =>
              r.locked ? <Badge tone="bad">Khóa</Badge> : <Badge tone="ok">Được</Badge>,
          },
        ]}
      />
      {panel && (
        <EnrollPanel
          sid={sid}
          students={pick(panel.ids)}
          classes={kl}
          from={panel.from}
          onClose={() => setPanel(null)}
          onDone={list.load}
        />
      )}
      {drawer && rows.find((r) => r.id === drawer) && (
        <StudentDrawer
          sid={sid}
          student={rows.find((r) => r.id === drawer) as EnrollStudent}
          classes={kl}
          onClose={() => setDrawer(null)}
          onChanged={list.load}
          onMove={(from) => {
            setPanel({ ids: [drawer], from });
            setDrawer(null);
          }}
        />
      )}
    </Card>
  );
}

/** Học sinh của các lớp giáo viên chủ nhiệm (mọi trường): số liệu từ sổ lớp. */
export function MyStudents() {
  return (
    <NeedLogin title="Học sinh">
      {(me) => (
        <Shell
          title="Học sinh của tôi"
          sub="Học sinh các lớp bạn chủ nhiệm. Bấm một em để mở hồ sơ."
        >
          {me.schools
            .filter((s) => s.roles.includes('teacher'))
            .map((s) => (
              <SchoolMine key={s.id} school={s} />
            ))}
        </Shell>
      )}
    </NeedLogin>
  );
}

interface BookStudent {
  id: string;
  name: string;
  locked: boolean;
  attRate: number | null;
  att: { absent: number; total: number };
  hwDone: number;
  hwTotal: number;
  avg10: number | null;
  notes: number;
  lastNote: { at: number; text: string } | null;
}

function SchoolMine({ school }: { school: Me['schools'][number] }) {
  const mine = useGet<{ id: string; name: string }[]>(`/schools/${school.id}/my-classes`);
  const [rows, setRows] = useState<(BookStudent & { classId: string; className: string })[] | null>(
    null,
  );
  const key = (mine.data ?? []).map((c) => c.id).join(',');
  useEffect(() => {
    if (!mine.data) return;
    void Promise.all(
      mine.data.map((c) =>
        api<{ students: BookStudent[] }>('GET', `/schools/${school.id}/classes/${c.id}/book`).then(
          (r) =>
            r.ok ? r.data.students.map((s) => ({ ...s, classId: c.id, className: c.name })) : [],
        ),
      ),
    ).then((all) => setRows(all.flat()));
  }, [key, school.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card title={school.name}>
      {rows === null ? (
        <p className="acc-muted">Đang tải…</p>
      ) : (
        <StudentBookTable sid={school.id} rows={rows} showClass testId="my-students" />
      )}
    </Card>
  );
}

/** Bảng học sinh theo sổ lớp (trang lớp, Học sinh của tôi). */
export function StudentBookTable({
  sid,
  rows,
  showClass,
  testId,
}: {
  sid: string;
  rows: (BookStudent & { className?: string })[];
  showClass?: boolean;
  testId?: string;
}) {
  return (
    <DataTable
      testId={testId}
      rowTestId="book-student"
      rows={rows}
      rowKey={(r) => r.id}
      search={(r) => r.name}
      onRow={(r) => go(`#/truong/${sid}/hs/${r.id}`)}
      initialSort={{ id: 'name', dir: 1 }}
      filters={[
        {
          id: 'state',
          label: 'Cần chú ý',
          options: [
            { value: 'att', label: 'Chuyên cần dưới 80%' },
            { value: 'hw', label: 'Bài về nhà dưới 60%' },
            { value: 'score', label: 'Điểm TB dưới 5' },
          ],
          test: (r, v) =>
            v === 'att'
              ? r.attRate !== null && r.attRate < 80
              : v === 'hw'
                ? r.hwTotal > 0 && r.hwDone / r.hwTotal < 0.6
                : r.avg10 !== null && r.avg10 < 5,
        },
      ]}
      cols={[
        {
          id: 'name',
          label: 'Học sinh',
          sort: (r) => r.name,
          render: (r) => (
            <a className="ops-person" href={`#/truong/${sid}/hs/${r.id}`}>
              <Avatar name={r.name} />
              <b>{r.name}</b>
            </a>
          ),
        },
        ...(showClass
          ? [
              {
                id: 'class',
                label: 'Lớp',
                sort: (r: BookStudent & { className?: string }) => r.className ?? '',
                render: (r: BookStudent & { className?: string }) => r.className,
              },
            ]
          : []),
        {
          id: 'att',
          label: 'Chuyên cần',
          sort: (r) => r.attRate,
          render: (r) => <RateBadge value={r.attRate} />,
        },
        {
          id: 'absent',
          label: 'Vắng',
          sort: (r) => r.att.absent,
          align: 'right',
          render: (r) => `${r.att.absent}/${r.att.total}`,
        },
        {
          id: 'hw',
          label: 'Bài về nhà',
          sort: (r) => (r.hwTotal ? r.hwDone / r.hwTotal : null),
          render: (r) => (
            <RateBadge
              value={r.hwTotal ? Math.round((r.hwDone / r.hwTotal) * 100) : null}
              good={80}
              ok={60}
            />
          ),
        },
        {
          id: 'avg',
          label: 'Điểm TB',
          sort: (r) => r.avg10,
          render: (r) => <ScoreBadge value={r.avg10} />,
        },
        {
          id: 'note',
          label: 'Ghi chú gần nhất',
          sort: (r) => r.lastNote?.at ?? null,
          render: (r) =>
            r.lastNote ? (
              <span title={r.lastNote.text}>
                <span className="acc-muted">{dateText(r.lastNote.at)}</span>{' '}
                {r.lastNote.text.slice(0, 40)}
                {r.lastNote.text.length > 40 ? '…' : ''}
              </span>
            ) : (
              '—'
            ),
        },
        {
          id: 'pin',
          label: 'PIN',
          render: (r) => (r.locked ? <Badge tone="bad">Khóa</Badge> : null),
        },
      ]}
    />
  );
}
export type { BookStudent };
