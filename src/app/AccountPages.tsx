// Các màn tài khoản (mốc 11): đăng nhập, nhận lời mời, trang tài khoản, quản trị hệ thống; quản trị
// trường (SchoolAdmin), lớp của tôi (MyClasses), in thẻ (PrintCards). Tải riêng (import động) nên
// trình soạn không nặng thêm. Giao diện theo hệ Soft Mono (SPEC §9), chỉ dùng token UI.
import { useEffect, useState, type FormEvent } from 'react';
import { api, ROLE_NAME, type Me, type SchoolRole } from '../core/apiClient';
import { Switch } from '../ui/fields';
import { confirmDialog, toast } from '../ui/overlay';
import { setMe } from './accountState';
import { Denied, NeedLogin, Shell, showInviteLinks } from './AccountShell';
import { Stat, Stats } from './OpsKit';
import { go, homeOf, type AccountRoute } from './accountRoutes';
import { Today } from './Today';
import { MyClasses } from './MyClasses';
import { SchoolAdmin } from './SchoolAdmin';
import { ClassPage } from './ClassHub';
import { MyStudents, StudentProfile } from './StudentProfile';
import { GiaoTrinh } from './GiaoTrinh';
import { ResourceDetail } from './ResourceDetail';
import { SessionAfterPage } from './SessionAfter';
import { KhoBai } from './KhoBai';
import { ChoDuyet } from './ChoDuyet';
import { StorylinePlay } from './StorylinePlay';
import { AccessLog } from './AccessLog';
import { ImportLocal } from './ImportLocal';
import { DemoPanel } from './DemoPanel';
import { TeacherPage } from './TeacherPage';
import { ResetPassword, SysPages } from './SysPages';

export function AccountPages({ route }: { route: AccountRoute }) {
  switch (route.k) {
    case 'login':
      return <Login />;
    case 'invite':
      return <Invite token={route.token} />;
    case 'hub':
      return <Hub />;
    case 'sys':
      return <SysAdmin />;
    case 'school':
      return <SchoolAdmin key={route.sid} sid={route.sid} tab={route.tab} />;
    case 'class':
      return (
        <ClassPage
          key={`${route.cid}-${route.seid ?? ''}`}
          sid={route.sid}
          cid={route.cid}
          seid={route.seid}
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
    case 'after':
      return <SessionAfterPage key={route.seid} {...route} />;
    case 'kho':
      return <KhoBai />;
    case 'resource':
      return <ResourceDetail key={route.id} id={route.id} />;
    case 'review':
      return <ChoDuyet />;
    case 'curricula':
      return <GiaoTrinh />;
    case 'storyline':
      return <StorylinePlay id={route.id} />;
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
    const r = await api<Me>('POST', '/auth/login', { email, password, shared });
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
          <span>Email</span>
          <input
            className="ui-input"
            type="email"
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
    <NeedLogin title="Tài khoản">
      {(me) => (
        <Shell title="Tài khoản">
          <section className="acc-card" data-testid="account-hub">
            <p>
              <b>{me.user.name}</b> · {me.user.email}
            </p>
            <ul className="acc-list">
              {me.user.sysAdmin && (
                <li>
                  <a href="#/he-thong">Hệ thống (Admin): trường, Học vụ, Vận hành</a>
                  {' · '}
                  <a href="#/cho-duyet">Chờ duyệt (duyệt thay)</a>
                </li>
              )}
              {me.user.academic && (
                <li data-testid="hub-academic">
                  <b>Học vụ</b> <span className="acc-muted">(toàn hệ thống)</span>
                  {' · '}
                  <a href="#/cho-duyet">Chờ duyệt</a>
                  {' · '}
                  <a href="#/kho">Thư viện chung</a>
                  {' · '}
                  <a href="#/giao-trinh">Giáo trình</a>
                </li>
              )}
              {me.schools.map((s) => (
                <li key={s.id} data-testid="hub-school">
                  <b>{s.name}</b>{' '}
                  <span className="acc-muted">({s.roles.map((r) => ROLE_NAME[r]).join(', ')})</span>
                  {s.roles.includes('ops') && (
                    <>
                      {' · '}
                      <a href={`#/truong/${s.id}`}>Vận hành trường</a>
                    </>
                  )}
                  {s.roles.includes('teacher') && (
                    <>
                      {' · '}
                      <a href="#/hom-nay">Hôm nay</a>
                      {' · '}
                      <a href="#/lop">Lớp của tôi</a>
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
                <a href="#/soan">Course trên máy này</a>
                {me.schools.length > 0 && (
                  <>
                    {' · '}
                    <a href="#/dua-len" data-testid="hub-import">
                      Đưa dữ liệu trên máy lên tài khoản
                    </a>{' '}
                    <span className="acc-muted">(vào trường đang chọn ở "Nơi lưu")</span>
                  </>
                )}
              </li>
            </ul>
          </section>
          <PasswordForm />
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
interface Person {
  id: string;
  email: string;
  name: string;
  status: string;
  admin: boolean;
  academic: boolean;
  opsSchools: string[];
  teacherSchools?: string[];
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

interface PendingInvite {
  email: string;
  name: string;
  academic: boolean;
  opsSchools: string[];
  expiresAt: number;
}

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
  const schoolName = (id: string) => list?.find((s) => s.id === id)?.name ?? id;
  const create = async (e: FormEvent) => {
    e.preventDefault();
    const r = await api<SchoolRow>('POST', '/schools', { name });
    if (!r.ok) return toast(r.message, 'error');
    setName('');
    toast(`Đã tạo trường "${r.data.name}".`);
    load();
  };
  /** Chọn trường làm Vận hành: hộp thoại có ô tick theo tên trường. */
  const pickSchools = async (
    title: string,
    have: string[],
    extra: { label: string; value: string }[],
  ) => {
    const schools = list ?? [];
    const d = await confirmDialog({
      title,
      body: `Trường: ${schools.map((s, i) => `${i + 1}. ${s.name}`).join(' · ') || 'chưa có trường'}. Ghi số thứ tự các trường làm Vận hành, cách nhau bằng dấu phẩy.`,
      fields: [
        ...extra,
        {
          label: 'Vận hành các trường (số thứ tự)',
          value: have
            .map((id) => schools.findIndex((s) => s.id === id) + 1)
            .filter((n) => n > 0)
            .join(', '),
        },
      ],
      confirmLabel: 'Lưu',
    });
    if (!d.ok) return null;
    const vals = d.values ?? [];
    const nums = (vals.at(-1) ?? '')
      .split(/[,\s]+/)
      .map((x) => Number(x))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= schools.length);
    return { values: vals, ids: [...new Set(nums.map((n) => schools[n - 1].id))] };
  };
  const setAcademic = async (p: Person, on: boolean) => {
    if (!on) {
      // S0: gỡ vai phải hỏi lại.
      const ok = await confirmDialog({
        title: `Gỡ vai Học vụ của ${p.name}?`,
        body: 'Người này mất quyền duyệt bài, sửa giáo trình, gỡ mục thư viện ngay. Gán lại được bất cứ lúc nào.',
        confirmLabel: 'Gỡ vai Học vụ',
        danger: true,
      });
      if (!ok.ok) return;
    }
    const r = await api('PATCH', `/sys/users/${p.id}`, { academic: on });
    if (!r.ok) return toast(r.message, 'error');
    toast(on ? `${p.name} giữ vai Học vụ.` : `${p.name} thôi vai Học vụ.`);
    load();
  };
  /** Bản 3.2 D10: "Cũng là giáo viên": có thêm Hôm nay, lớp chủ nhiệm ở các trường mình Vận hành. */
  const setTeacher = async (p: Person, on: boolean) => {
    const r = await api('PATCH', `/sys/users/${p.id}`, { teacher: on });
    if (!r.ok) return toast(r.message, 'error');
    toast(on ? `${p.name} cũng là giáo viên.` : `${p.name} thôi vai giáo viên.`);
    load();
  };
  const editSchools = async (p: Person) => {
    const got = await pickSchools(`Trường ${p.name} làm Vận hành`, p.opsSchools, []);
    if (!got) return;
    const r = await api('PATCH', `/sys/users/${p.id}`, { opsSchools: got.ids });
    if (!r.ok) return toast(r.message, 'error');
    toast(`Đã lưu trường của ${p.name}.`);
    load();
  };
  const invite = async () => {
    const got = await pickSchools(
      'Mời người quản',
      [],
      [
        { label: 'Họ tên', value: '' },
        { label: 'Email', value: '' },
        { label: 'Giữ vai Học vụ? (có / không)', value: 'không' },
      ],
    );
    if (!got) return;
    const [n, email, ac] = got.values;
    const r = await api<{
      existing: boolean;
      invites: { name: string; email: string; token: string }[];
    }>('POST', '/sys/invites', {
      name: n,
      email,
      academic: /^(c|có|co|yes|y)$/i.test((ac ?? '').trim()),
      opsSchools: got.ids,
    });
    if (!r.ok) return toast(r.message, 'error');
    if (r.data.existing) toast(`${email} đã có tài khoản: đã gán vai ngay.`);
    else await showInviteLinks(r.data.invites);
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
            <section className="acc-card">
              <div className="acc-row">
                <h2 className="acc-h2">Người quản</h2>
                <span className="acc-muted">
                  Học vụ: toàn hệ thống. Vận hành: theo trường. Một người giữ được cả hai vai.
                </span>
                <button
                  type="button"
                  className="ui-btn ui-btn--primary"
                  onClick={() => void invite()}
                >
                  Mời người quản
                </button>
              </div>
              <table className="acc-table" data-testid="sys-people">
                <thead>
                  <tr>
                    <th>Người</th>
                    <th>Học vụ</th>
                    <th>Vận hành các trường</th>
                    <th>Cũng là giáo viên</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(people?.people ?? []).map((p) => (
                    <tr key={p.id} data-testid="sys-person">
                      <td>
                        {p.name} <span className="acc-muted">{p.email}</span>
                        {p.admin && <span className="acc-chip">Admin</span>}
                      </td>
                      <td>
                        <Switch
                          label={`Học vụ: ${p.name}`}
                          checked={p.academic}
                          onChange={(v) => void setAcademic(p, v)}
                        />
                      </td>
                      <td>{p.opsSchools.map(schoolName).join(', ') || '—'}</td>
                      <td>
                        <Switch
                          label={`Cũng là giáo viên: ${p.name}`}
                          checked={(p.teacherSchools ?? []).length > 0}
                          onChange={(v) => void setTeacher(p, v)}
                        />
                      </td>
                      <td className="acc-actions">
                        <button
                          type="button"
                          className="ui-btn ui-btn--line"
                          onClick={() => void editSchools(p)}
                        >
                          Sửa trường
                        </button>
                      </td>
                    </tr>
                  ))}
                  {(people?.invites ?? []).map((i) => (
                    <tr key={i.email} className="acc-muted">
                      <td>
                        {i.name} <span className="acc-muted">{i.email}</span>
                      </td>
                      <td>{i.academic ? 'Có' : '—'}</td>
                      <td>{i.opsSchools.map(schoolName).join(', ') || '—'}</td>
                      <td>Chờ nhận lời mời</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="acc-muted">
                Giáo viên do Vận hành mời vào từng trường; một tài khoản dùng được ở mọi trường.
                Admin và Học vụ không xem dữ liệu học sinh (K4).
              </p>
            </section>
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
