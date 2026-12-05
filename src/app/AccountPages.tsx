// Các màn tài khoản (mốc 11): đăng nhập, nhận lời mời, trang tài khoản, quản trị hệ thống; quản trị
// trường (SchoolAdmin), lớp của tôi (MyClasses), in thẻ (PrintCards). Tải riêng (import động) nên
// trình soạn không nặng thêm. Giao diện theo hệ Soft Mono (SPEC §9), chỉ dùng token UI.
import { useEffect, useState, type FormEvent } from 'react';
import { api, ROLE_NAME, type Me, type SchoolRole } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { setMe } from './accountState';
import { Denied, NeedLogin, Shell } from './AccountShell';
import { Stat, Stats } from './OpsKit';
import { go, homeOf, type AccountRoute } from './accountRoutes';
import { Today } from './Today';
import { MyClasses } from './MyClasses';
import { SchoolAdmin } from './SchoolAdmin';
import { ClassPage } from './ClassHub';
import { MyStudents, StudentProfile } from './StudentProfile';
import { AdminPeople, type PendingInvite, type Person } from './AdminPeople';
import { ResourceDetail } from './ResourceDetail';
import { KhoBai } from './KhoBai';
import { CurriculaPage } from './CurriculaPage';
import { KiemDuyet } from './KiemDuyet';
import { MediaFull } from './MediaFull';
import { ReadingPlay } from './ReadingPlay';
import { ReadingPrint } from './ReadingPrint';
import { ResourceEdit } from './ResourceEdit';
import { HtmlPlay } from './HtmlPlay';
import { MapTourPlay } from './MapTourPlay';
import { PdfEdit } from './PdfEdit';
import { PdfPlay } from './PdfPlay';
import { AccessLog } from './AccessLog';
import { ImportLocal } from './ImportLocal';
import { DemoPanel } from './DemoPanel';
import { TeacherPage } from './TeacherPage';
import { ResetPassword, SysPages } from './SysPages';
import { ProfileBody, ProfilePage } from './ProfilePage';

export function AccountPages({ route }: { route: AccountRoute }) {
  switch (route.k) {
    case 'login':
      return <Login />;
    case 'invite':
      return <Invite token={route.token} />;
    case 'hub':
      return <Hub />;
    case 'profile':
      return <ProfilePage key={route.uid} uid={route.uid} />;
    case 'sys':
      return <SysAdmin />;
    case 'school':
      return <SchoolAdmin key={route.sid} sid={route.sid} tab={route.tab} />;
    case 'class':
      return (
        <ClassPage
          key={`${route.cid}-${route.seid ?? ''}-${route.tab ?? ''}`}
          sid={route.sid}
          cid={route.cid}
          seid={route.seid}
          tab={route.tab}
        />
      );
    case 'student':
      return <StudentProfile key={route.stid} sid={route.sid} stid={route.stid} />;
    case 'myStudents':
      return <MyStudents />;
    case 'teach':
      return <MyClasses />;
    case 'today':
      return <Today />;
    case 'cards':
      return (
        <Shell title="In thẻ đăng nhập">
          <p className="acc-msg" role="status">
            Bản 3.2: học sinh không có tài khoản, không có PIN, không in thẻ đăng nhập. Học sinh vào
            buổi Live bằng mã buổi và chọn tên.
          </p>
        </Shell>
      );
    case 'kho':
      return <KhoBai tab={route.system ? 'system' : route.mine ? 'mine' : 'sys'} />;
    case 'resource':
      return <ResourceDetail key={route.id} id={route.id} />;
    case 'review':
      return <KiemDuyet />;
    case 'curricula':
      return <CurriculaPage running={route.running} />;
    case 'storyline':
      return <HtmlPlay id={route.id} />;
    case 'resourceEdit':
      return <ResourceEdit key={route.id} id={route.id} />;
    case 'audio':
      return <MediaFull key={route.id} id={route.id} kind="audio" />;
    case 'video':
      return <MediaFull key={route.id} id={route.id} kind="video" />;
    case 'image':
      return <MediaFull key={route.id} id={route.id} kind="image" />;
    case 'maptour':
      return <MapTourPlay key={route.id} id={route.id} />;
    case 'pdf':
      return <PdfPlay key={route.id} id={route.id} />;
    case 'pdfEdit':
      return <PdfEdit key={route.id} id={route.id} />;
    case 'reading':
      return <ReadingPlay key={route.id} id={route.id} />;
    case 'readingPrint':
      return <ReadingPrint key={route.id} id={route.id} />;
    case 'import':
      return <ImportLocal />;
    case 'accessLog':
      return <AccessLog sid={route.sid} />;
    case 'teacher':
      return <TeacherPage key={route.uid} sid={route.sid} uid={route.uid} />;
    case 'sysTab':
      return <SysPages tab={route.tab} />;
    case 'reset':
      return <ResetPassword token={route.token} />;
  }
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [shared, setShared] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await api<Me>('POST', '/auth/login', { login: email, password, shared });
    setBusy(false);
    if (!r.ok) return setMsg(r.message);
    setMe(r.data);
    go(homeOf(r.data));
  };
  // Khung demo: bấm tài khoản là vào luôn, không qua ô nhập. Trả thông báo lỗi nếu không vào được.
  const enterDemo = async (em: string, pw: string): Promise<string | null> => {
    const r = await api<Me>('POST', '/auth/login', { email: em, password: pw, shared });
    if (!r.ok) return r.message;
    setMe(r.data);
    go(homeOf(r.data));
    return null;
  };
  return (
    <Shell title="Đăng nhập">
      <form className="acc-card acc-form" onSubmit={(e) => void submit(e)} data-testid="login-form">
        <label className="acc-field">
          <span>Email hoặc username</span>
          <input
            className="ui-input"
            type="text"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="acc-field">
          <span>Mật khẩu</span>
          <input
            className="ui-input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        <label className="ui-check acc-check">
          <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
          <span>Máy dùng chung (tự đăng xuất khi đóng trình duyệt, tối đa 8 giờ)</span>
        </label>
        {msg && (
          <p className="acc-msg" role="alert">
            {msg}
          </p>
        )}
        <div className="acc-row">
          <button type="submit" className="ui-btn ui-btn--primary" disabled={busy}>
            Đăng nhập
          </button>
          <a className="acc-link" href="#" data-testid="use-local">
            Dùng trên máy (không đăng nhập)
          </a>
        </div>
      </form>
      <DemoPanel onLogin={enterDemo} />
    </Shell>
  );
}

interface InviteInfo {
  schoolName: string;
  /** `ops` / `teacher` (lời mời của Vận hành), `academic` / `ops` (lời mời của Admin). */
  role: string;
  academic: boolean;
  schoolNames: string[];
  email: string;
  name: string;
  expired: boolean;
  used: boolean;
  userExists: boolean;
}

function Invite({ token }: { token: string }) {
  const [info, setInfo] = useState<InviteInfo | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    void api<InviteInfo>('GET', `/invites/${token}`).then((r) => {
      if (!r.ok) return setErr(r.message);
      setInfo(r.data);
      setName(r.data.name);
    });
  }, [token]);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!info!.userExists && password !== again) return setMsg('Hai lần nhập mật khẩu không khớp.');
    const r = await api<Me>('POST', `/invites/${token}/accept`, { name, password });
    if (!r.ok) return setMsg(r.message);
    setMe(r.data);
    toast(info!.schoolName ? `Đã vào ${info!.schoolName}.` : 'Đã nhận lời mời.');
    go('#/tai-khoan');
  };
  if (err || !info)
    return (
      <Shell title="Lời mời">
        <p className="acc-msg">{err ?? 'Đang tải…'}</p>
      </Shell>
    );
  const closed = info.used
    ? 'Link mời đã được dùng.'
    : info.expired
      ? 'Link mời đã hết hạn.'
      : null;
  return (
    <Shell title="Lời mời vào trường">
      <form
        className="acc-card acc-form"
        onSubmit={(e) => void submit(e)}
        data-testid="invite-form"
      >
        <p>
          {info.schoolName ? (
            <>
              <b>{info.schoolName}</b> mời <b>{info.email}</b> làm{' '}
              <b>{ROLE_NAME[info.role as SchoolRole] ?? info.role}</b>.
            </>
          ) : (
            <>
              Admin mời <b>{info.email}</b> làm{' '}
              <b>
                {[
                  ...(info.academic ? ['Học vụ'] : []),
                  ...(info.schoolNames.length ? [`Vận hành ${info.schoolNames.join(', ')}`] : []),
                ].join(' và ')}
              </b>
              .
            </>
          )}
        </p>
        {closed ? (
          <p className="acc-msg">{closed} Xin người mời tạo link mới.</p>
        ) : info.userExists ? (
          <label className="acc-field">
            <span>Mật khẩu tài khoản của bạn</span>
            <input
              className="ui-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
        ) : (
          <>
            <label className="acc-field">
              <span>Họ tên</span>
              <input
                className="ui-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
            <label className="acc-field">
              <span>Đặt mật khẩu (ít nhất 8 ký tự)</span>
              <input
                className="ui-input"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <label className="acc-field">
              <span>Nhập lại mật khẩu</span>
              <input
                className="ui-input"
                type="password"
                autoComplete="new-password"
                value={again}
                onChange={(e) => setAgain(e.target.value)}
                required
              />
            </label>
          </>
        )}
        {msg && (
          <p className="acc-msg" role="alert">
            {msg}
          </p>
        )}
        {!closed && (
          <div className="acc-row">
            <button type="submit" className="ui-btn ui-btn--primary">
              Nhận lời mời
            </button>
          </div>
        )}
      </form>
    </Shell>
  );
}

function Hub() {
  return (
    <NeedLogin title="Hồ sơ của tôi">
      {(me) => (
        <Shell title="Hồ sơ của tôi">
          <ProfileBody
            uid="me"
            aside={
              <section className="acc-card" data-testid="account-hub">
                <p>
                  <b>{me.user.name}</b> · {me.user.email}
                </p>
                <ul className="acc-list">
                  {me.user.sysAdmin && (
                    <li>
                      <a href="#/he-thong">Hệ thống (Admin): trường, Học vụ, Vận hành</a>
                      {' · '}
                      <a href="#/giao-trinh/dang-chay">Giáo trình đang chạy</a>
                    </li>
                  )}
                  {me.user.academic && (
                    <li data-testid="hub-academic">
                      <b>Học vụ</b> <span className="acc-muted">(toàn hệ thống)</span>
                      {' · '}
                      <a href="#/giao-trinh/dang-chay">Giáo trình đang chạy</a>
                      {' · '}
                      <a href="#/kho">Thư viện</a>
                      {' · '}
                      <a href="#/giao-trinh">Giáo trình</a>
                    </li>
                  )}
                  {me.schools.map((s) => (
                    <li key={s.id} data-testid="hub-school">
                      <b>{s.name}</b>{' '}
                      <span className="acc-muted">
                        ({s.roles.map((r) => ROLE_NAME[r]).join(', ')})
                      </span>
                      {s.roles.includes('ops') && (
                        <>
                          {' · '}
                          <a href={`#/truong/${s.id}`}>Vận hành trường</a>
                        </>
                      )}
                      {s.roles.includes('teacher') && (
                        <>
                          {' · '}
                          <a href="#/hom-nay">Lịch dạy</a>
                          {' · '}
                          <a href="#/lop">Lớp học</a>
                        </>
                      )}
                      {(s.roles.includes('ops') || s.roles.includes('teacher')) && (
                        <>
                          {' · '}
                          <a href={`#/truong/${s.id}/nhat-ky`}>Nhật ký truy cập</a>
                        </>
                      )}
                    </li>
                  ))}
                  {!me.schools.length && !me.user.sysAdmin && !me.user.academic && (
                    <li className="acc-muted">Tài khoản chưa thuộc trường nào.</li>
                  )}
                  <li>
                    <a href="#/soan">Course trên máy</a>
                    {me.schools.length > 0 && (
                      <>
                        {' · '}
                        <a href="#/dua-len" data-testid="hub-import">
                          Đưa dữ liệu trên máy lên tài khoản
                        </a>{' '}
                      </>
                    )}
                  </li>
                </ul>
              </section>
            }
            below={<PasswordForm />}
          />
        </Shell>
      )}
    </NeedLogin>
  );
}

function PasswordForm() {
  const [old, setOld] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const r = await api('POST', '/auth/password', { old, new: next });
    if (!r.ok) return setMsg(r.message);
    setOld('');
    setNext('');
    setMsg(null);
    toast('Đã đổi mật khẩu. Các máy khác đã bị đăng xuất.');
  };
  return (
    <form
      className="acc-card acc-form"
      onSubmit={(e) => void submit(e)}
      data-testid="password-form"
    >
      <h2 className="acc-h2">Đổi mật khẩu</h2>
      <label className="acc-field">
        <span>Mật khẩu hiện tại</span>
        <input
          className="ui-input"
          type="password"
          autoComplete="current-password"
          value={old}
          onChange={(e) => setOld(e.target.value)}
          required
        />
      </label>
      <label className="acc-field">
        <span>Mật khẩu mới (ít nhất 8 ký tự)</span>
        <input
          className="ui-input"
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          required
        />
      </label>
      {msg && (
        <p className="acc-msg" role="alert">
          {msg}
        </p>
      )}
      <div className="acc-row">
        <button type="submit" className="ui-btn ui-btn--line">
          Đổi mật khẩu
        </button>
      </div>
    </form>
  );
}

interface SchoolRow {
  id: string;
  name: string;
  status: string;
}
/** Báo cáo chuyển dữ liệu mốc 11 của một trường (`server/src/v1/convert.ts`). */
interface ConvertReport {
  school: string;
  name: string;
  at?: number;
  tables: Record<string, { before: number; after: number; moved: number; failed: number }>;
  lessonsMissing: number;
  errors: string[];
}
const CONVERT_COLS: [string, string][] = [
  ['courses', 'Bài'],
  ['storylines', 'Storyline'],
  ['curricula', 'Giáo trình'],
  ['templates', 'Mẫu'],
  ['notes', 'Take note'],
];

/**
 * Màn Hệ thống của Admin (mốc 12 đợt 1, bảng 12.4 hàng 1): lập trường; gán vai Học vụ (toàn hệ thống) và
 * Vận hành (theo trường). Một người giữ được cả hai vai. Admin không xem dữ liệu học sinh (K4).
 */
function SysAdmin() {
  const [list, setList] = useState<SchoolRow[] | null>(null);
  const [people, setPeople] = useState<{ people: Person[]; invites: PendingInvite[] } | null>(null);
  const [name, setName] = useState('');
  const [moves, setMoves] = useState<ConvertReport[]>([]);
  const [moving, setMoving] = useState(false);
  const load = () => {
    void api<SchoolRow[]>('GET', '/schools').then((r) => setList(r.ok ? r.data : []));
    void api<ConvertReport[]>('GET', '/sys/convert').then((r) => setMoves(r.ok ? r.data : []));
    void api<{ people: Person[]; invites: PendingInvite[] }>('GET', '/sys/people').then((r) =>
      setPeople(r.ok ? r.data : { people: [], invites: [] }),
    );
  };
  useEffect(load, []);
  const create = async (e: FormEvent) => {
    e.preventDefault();
    const r = await api<SchoolRow>('POST', '/schools', { name });
    if (!r.ok) return toast(r.message, 'error');
    setName('');
    toast(`Đã tạo trường "${r.data.name}".`);
    load();
  };
  /** Chuyển dữ liệu mốc 11 (mốc 12 đợt 8): sao lưu trước, chạy lại không chép lần hai. */
  const convert = async () => {
    const d = await confirmDialog({
      title: 'Chuyển dữ liệu mốc 11?',
      body: 'Sao lưu mọi trường trước, rồi chép bài, Storyline, giáo trình, mẫu, Take note của kho từng trường lên thư viện chung và "Của tôi". Bài Hoàn thành vào thư viện chung, bài nháp vào "Của tôi" của chủ bài. Chạy lại không chép lần hai.',
      confirmLabel: 'Chuyển',
    });
    if (!d.ok) return;
    setMoving(true);
    const r = await api<{ ok: boolean; backup: string | null; schools: ConvertReport[] }>(
      'POST',
      '/sys/convert',
    );
    setMoving(false);
    if (!r.ok) return toast(r.message, 'error');
    toast(
      r.data.ok
        ? `Đã chuyển xong${r.data.backup ? ` (sao lưu ${r.data.backup})` : ''}: số dòng khớp.`
        : 'Có dòng chưa chuyển được: xem bảng.',
      r.data.ok ? 'info' : 'error',
    );
    load();
  };
  return (
    <NeedLogin title="Hệ thống">
      {(me) =>
        !me.user.sysAdmin ? (
          <Denied title="Hệ thống" />
        ) : (
          <Shell title="Hệ thống (Admin)">
            <Stats>
              <Stat label="Trường" value={list?.length ?? '…'} testId="sys-stat-schools" />
              <Stat label="Người quản" value={people?.people.length ?? '…'} />
              <Stat
                label="Học vụ"
                value={people ? people.people.filter((p) => p.academic).length : '…'}
              />
              <Stat
                label="Lời mời đang chờ"
                value={people?.invites.length ?? '…'}
                tone={people?.invites.length ? 'warn' : undefined}
              />
            </Stats>
            <AdminPeople
              people={people?.people ?? []}
              invites={people?.invites ?? []}
              schools={list ?? []}
              me={me.user.id}
              reload={load}
            />
            <form className="acc-card acc-inline" onSubmit={(e) => void create(e)}>
              <input
                className="ui-input"
                aria-label="Tên trường mới"
                placeholder="Tên trường mới"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <button type="submit" className="ui-btn ui-btn--line">
                Tạo trường
              </button>
            </form>
            <details className="acc-card" data-testid="sys-tools">
              <summary className="acc-h2">Công cụ</summary>
              <section data-testid="sys-convert">
                <div className="acc-row">
                  <h2 className="acc-h3">Chuyển dữ liệu mốc 11 (dùng một lần)</h2>
                  <span className="acc-muted">
                    Số dòng ở kho trường → số dòng đã có ở thư viện chung, Của tôi.
                  </span>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    disabled={moving}
                    onClick={() => void convert()}
                  >
                    {moving ? 'Đang chuyển…' : 'Chuyển dữ liệu…'}
                  </button>
                </div>
                {moves.length > 0 ? (
                  <table className="acc-table">
                    <thead>
                      <tr>
                        <th>Trường</th>
                        {CONVERT_COLS.map(([k, l]) => (
                          <th key={k}>{l}</th>
                        ))}
                        <th>Kết quả</th>
                      </tr>
                    </thead>
                    <tbody>
                      {moves.map((m) => {
                        const ok =
                          !m.errors.length &&
                          Object.values(m.tables).every((t) => t.before === t.after);
                        return (
                          <tr key={m.school} data-testid="sys-convert-row">
                            <td>{m.name}</td>
                            {CONVERT_COLS.map(([k]) => (
                              <td key={k} className="acc-nums">
                                {m.tables[k]?.before ?? 0} → {m.tables[k]?.after ?? 0}
                              </td>
                            ))}
                            <td title={m.errors.join('\n')}>
                              {ok ? 'Khớp' : `Lỗi ${m.errors.length}`}
                              {m.lessonsMissing > 0 && (
                                <span className="acc-muted">
                                  {' '}
                                  · {m.lessonsMissing} lesson thiếu bài
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <p className="acc-muted">Chưa chuyển lần nào.</p>
                )}
              </section>
            </details>
            <section className="acc-card">
              <table className="acc-table" data-testid="sys-schools">
                <thead>
                  <tr>
                    <th>Trường</th>
                    <th>Mã</th>
                  </tr>
                </thead>
                <tbody>
                  {(list ?? []).map((s) => (
                    <tr key={s.id}>
                      <td>{s.name}</td>
                      <td className="acc-muted">{s.id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </Shell>
        )
      }
    </NeedLogin>
  );
}
