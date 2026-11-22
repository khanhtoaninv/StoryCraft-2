// Các màn tài khoản (mốc 11): đăng nhập, nhận lời mời, trang tài khoản, quản trị hệ thống; quản trị
// trường (SchoolAdmin), lớp của tôi (MyClasses), in thẻ (PrintCards). Tải riêng (import động) nên
// trình soạn không nặng thêm. Giao diện theo hệ Soft Mono (SPEC §9), chỉ dùng token UI.
import { useEffect, useState, type FormEvent } from 'react';
import { api, ROLE_NAME, type Me } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { setMe } from './accountState';
import { NeedLogin, Shell, showInviteLinks } from './AccountShell';
import { go, type AccountRoute } from './accountRoutes';
import { MyClasses } from './MyClasses';
import { PrintCards } from './PrintCards';
import { ClassPage, SchoolAdmin } from './SchoolAdmin';
import { GiaoTrinh } from './GiaoTrinh';
import { KhoBai } from './KhoBai';
import { StorylinePlay } from './StorylinePlay';
import { AccessLog } from './AccessLog';
import { ImportLocal } from './ImportLocal';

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
      return <SchoolAdmin sid={route.sid} />;
    case 'class':
      return <ClassPage sid={route.sid} cid={route.cid} />;
    case 'teach':
      return <MyClasses />;
    case 'cards':
      return <PrintCards />;
    case 'kho':
      return <KhoBai />;
    case 'curricula':
      return <GiaoTrinh />;
    case 'storyline':
      return <StorylinePlay id={route.id} />;
    case 'import':
      return <ImportLocal />;
    case 'accessLog':
      return <AccessLog sid={route.sid} />;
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
    go('#/tai-khoan');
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
    </Shell>
  );
}

interface InviteInfo {
  schoolName: string;
  role: keyof typeof ROLE_NAME;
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
    toast(`Đã vào ${info!.schoolName}.`);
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
          <b>{info.schoolName}</b> mời <b>{info.email}</b> làm <b>{ROLE_NAME[info.role]}</b>.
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
                  <a href="#/he-thong">Quản trị hệ thống: các trường</a>
                </li>
              )}
              {me.schools.map((s) => (
                <li key={s.id} data-testid="hub-school">
                  <b>{s.name}</b>{' '}
                  <span className="acc-muted">({s.roles.map((r) => ROLE_NAME[r]).join(', ')})</span>
                  {s.roles.includes('school_admin') && (
                    <>
                      {' · '}
                      <a href={`#/truong/${s.id}`}>Quản trị trường</a>
                    </>
                  )}
                  {s.roles.includes('teacher') && (
                    <>
                      {' · '}
                      <a href="#/lop">Lớp của tôi</a>
                    </>
                  )}
                  {(s.roles.includes('school_admin') || s.roles.includes('teacher')) && (
                    <>
                      {' · '}
                      <a href={`#/truong/${s.id}/nhat-ky`}>Nhật ký truy cập</a>
                    </>
                  )}
                </li>
              ))}
              {!me.schools.length && !me.user.sysAdmin && (
                <li className="acc-muted">Tài khoản chưa thuộc trường nào.</li>
              )}
              <li>
                <a href="#">Course trên máy này</a>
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

function SysAdmin() {
  const [list, setList] = useState<SchoolRow[] | null>(null);
  const [name, setName] = useState('');
  const load = () =>
    void api<SchoolRow[]>('GET', '/schools').then((r) => setList(r.ok ? r.data : []));
  useEffect(load, []);
  const create = async (e: FormEvent) => {
    e.preventDefault();
    const r = await api<SchoolRow>('POST', '/schools', { name });
    if (!r.ok) return toast(r.message, 'error');
    setName('');
    toast(`Đã tạo trường "${r.data.name}".`);
    load();
  };
  const invite = async (s: SchoolRow) => {
    const d = await confirmDialog({
      title: `Mời quản trị trường cho "${s.name}"`,
      fields: [
        { label: 'Họ tên', value: '' },
        { label: 'Email', value: '' },
      ],
      confirmLabel: 'Tạo link mời',
    });
    if (!d.ok) return;
    const [n, email] = d.values ?? [];
    const r = await api<{ invites: { name: string; email: string; token: string }[] }>(
      'POST',
      `/schools/${s.id}/invites`,
      { name: n, email, role: 'school_admin' },
    );
    if (!r.ok) {
      const errs = (r.extra.errors as { message: string }[] | undefined)?.map((x) => x.message);
      return toast(errs?.[0] ?? r.message, 'error');
    }
    await showInviteLinks(r.data.invites);
  };
  return (
    <NeedLogin title="Quản trị hệ thống">
      {(me) =>
        !me.user.sysAdmin ? (
          <Shell title="Quản trị hệ thống">
            <p className="acc-msg">Bạn không có quyền mở trang này.</p>
          </Shell>
        ) : (
          <Shell title="Quản trị hệ thống: các trường">
            <form className="acc-card acc-inline" onSubmit={(e) => void create(e)}>
              <input
                className="ui-input"
                aria-label="Tên trường mới"
                placeholder="Tên trường mới"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <button type="submit" className="ui-btn ui-btn--primary">
                Tạo trường
              </button>
            </form>
            <section className="acc-card">
              <table className="acc-table" data-testid="sys-schools">
                <thead>
                  <tr>
                    <th>Trường</th>
                    <th>Mã</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(list ?? []).map((s) => (
                    <tr key={s.id}>
                      <td>{s.name}</td>
                      <td className="acc-muted">{s.id}</td>
                      <td className="acc-actions">
                        <button
                          type="button"
                          className="ui-btn ui-btn--line"
                          onClick={() => void invite(s)}
                        >
                          Mời quản trị trường
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="acc-muted">
                Quản trị hệ thống không xem được dữ liệu học sinh của trường (K4).
              </p>
            </section>
          </Shell>
        )
      }
    </NeedLogin>
  );
}
