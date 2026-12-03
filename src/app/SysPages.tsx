// Admin chi tiết (S4 phiên 47): Trường (số đếm, đổi tên, khóa, lưu trữ, tạo trường kèm mời Vận hành), Tài khoản
// người dùng (tìm theo email / tên, trường, vai, lần đăng nhập cuối, đặt lại mật khẩu, khóa / mở khóa), Nhật ký
// hệ thống. Đặt lại mật khẩu bằng liên kết (màn công khai). Chỉ số đếm, không dữ liệu học sinh (K4).
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ROLE_NAME, type SchoolRole } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { Denied, NeedLogin, Shell } from './AccountShell';
import { go, type SysTab } from './accountRoutes';
import { Avatar, Badge, Card, Empty, Stat, Stats } from './OpsKit';
import { Settings } from './SysSettings';

const TITLE: Record<SysTab, string> = {
  truong: 'Trường',
  'tai-khoan': 'Tài khoản người dùng',
  'nhat-ky': 'Nhật ký hệ thống',
  'cai-dat': 'Cài đặt',
};
const STATUS_NAME: Record<string, string> = {
  active: 'Đang hoạt động',
  locked: 'Đang khóa',
  archived: 'Đã lưu trữ',
  maintenance: 'Đang khôi phục',
};
const dt = (t: number | null) => (t ? new Date(t).toLocaleString('vi-VN') : '—');

export function SysPages({ tab }: { tab: SysTab }) {
  return (
    <NeedLogin title={TITLE[tab]}>
      {(me) =>
        !me.user.sysAdmin ? (
          <Denied title={TITLE[tab]} />
        ) : (
          <Shell title={TITLE[tab]} crumbs={[{ label: 'Hệ thống', href: '#/he-thong' }]}>
            {tab === 'truong' && <Schools />}
            {tab === 'tai-khoan' && <Users />}
            {tab === 'nhat-ky' && <SysLog />}
            {tab === 'cai-dat' && <Settings />}
          </Shell>
        )
      }
    </NeedLogin>
  );
}

interface SchoolRow {
  id: string;
  name: string;
  status: string;
  classes: number;
  students: number;
  week: number;
  teachers: number;
  ops: string[];
  invites: number;
}

/** Hiện link để Admin gửi tay (chưa gửi email, K9). */
export async function showLink(title: string, body: string, link: string) {
  const r = await confirmDialog({
    title,
    body,
    input: { label: 'Liên kết', value: link },
    confirmLabel: 'Đóng',
    cancelLabel: 'Sao chép',
  });
  if (!r.ok) {
    await navigator.clipboard?.writeText(link).catch(() => undefined);
    toast('Đã sao chép liên kết.');
  }
}

function Schools() {
  const [list, setList] = useState<SchoolRow[] | null>(null);
  const [all, setAll] = useState(false);
  const [f, setF] = useState({ name: '', opsName: '', opsEmail: '' });
  const load = useCallback(
    () => void api<SchoolRow[]>('GET', '/sys/schools').then((r) => setList(r.ok ? r.data : [])),
    [],
  );
  useEffect(load, [load]);
  const create = async (e: FormEvent) => {
    e.preventDefault();
    const r = await api<{
      school: { id: string; name: string };
      invite: { existing: boolean; token?: string; email?: string } | null;
    }>('POST', '/sys/schools', f);
    if (!r.ok) return toast(r.message, 'error');
    setF({ name: '', opsName: '', opsEmail: '' });
    toast(`Đã tạo trường "${r.data.school.name}".`);
    if (r.data.invite?.token)
      await showLink(
        'Lời mời Vận hành',
        `Gửi link cho ${r.data.invite.email} (hết hạn sau 7 ngày, dùng một lần).`,
        `${location.origin}/#/moi/${r.data.invite.token}`,
      );
    else if (r.data.invite?.existing) toast(`${f.opsEmail} đã có tài khoản: đã giao Vận hành.`);
    load();
  };
  const rename = async (s: SchoolRow) => {
    const d = await confirmDialog({
      title: 'Đổi tên trường',
      input: { label: 'Tên trường', value: s.name },
      confirmLabel: 'Lưu',
    });
    if (!d.ok || !d.value?.trim()) return;
    const r = await api('PATCH', `/sys/schools/${s.id}`, { name: d.value });
    if (!r.ok) return toast(r.message, 'error');
    load();
  };
  const setStatus = async (s: SchoolRow, status: 'active' | 'locked' | 'archived') => {
    if (status !== 'active') {
      const ok = await confirmDialog({
        title: status === 'locked' ? `Khóa trường "${s.name}"?` : `Lưu trữ trường "${s.name}"?`,
        body:
          status === 'locked'
            ? 'Không ai trong trường (Vận hành, giáo viên) vào được dữ liệu trường cho tới khi mở lại. Dữ liệu giữ nguyên.'
            : 'Trường ẩn khỏi danh sách thường, không ai trong trường vào được. Dữ liệu giữ nguyên, mở lại được.',
        confirmLabel: status === 'locked' ? 'Khóa trường' : 'Lưu trữ',
        danger: true,
      });
      if (!ok.ok) return;
    }
    const r = await api('PATCH', `/sys/schools/${s.id}`, { status });
    if (!r.ok) return toast(r.message, 'error');
    load();
  };
  const shown = (list ?? []).filter((s) => all || s.status !== 'archived');
  return (
    <>
      <Stats>
        <Stat label="Trường" value={list?.filter((s) => s.status === 'active').length ?? '…'} />
        <Stat label="Lớp đang mở" value={list?.reduce((t, s) => t + s.classes, 0) ?? '…'} />
        <Stat label="Học sinh" value={list?.reduce((t, s) => t + s.students, 0) ?? '…'} />
        <Stat label="Buổi tuần này" value={list?.reduce((t, s) => t + s.week, 0) ?? '…'} />
      </Stats>
      <Card
        title={`Trường (${shown.length})`}
        testId="sys-school-table"
        actions={
          <label className="ui-check acc-check">
            <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />
            <span>Hiện cả trường đã lưu trữ</span>
          </label>
        }
      >
        {list === null && <p className="acc-muted">Đang tải…</p>}
        {list && shown.length === 0 && <Empty title="Chưa có trường" />}
        {shown.length > 0 && (
          <div className="acc-scroll">
            <table className="acc-table">
              <thead>
                <tr>
                  <th>Trường</th>
                  <th>Lớp</th>
                  <th>Giáo viên</th>
                  <th>Học sinh</th>
                  <th>Buổi tuần này</th>
                  <th>Vận hành</th>
                  <th>Trạng thái</th>
                  <th aria-label="Thao tác" />
                </tr>
              </thead>
              <tbody>
                {shown.map((s) => (
                  <tr key={s.id} data-testid="sys-school">
                    <td>
                      <b>{s.name}</b>
                    </td>
                    <td className="acc-nums">{s.classes}</td>
                    <td className="acc-nums">{s.teachers}</td>
                    <td className="acc-nums">{s.students}</td>
                    <td className="acc-nums">{s.week}</td>
                    <td>
                      {s.ops.join(', ') || <Badge tone="warn">Chưa có</Badge>}
                      {s.invites > 0 && (
                        <span className="acc-muted"> · {s.invites} lời mời chờ</span>
                      )}
                    </td>
                    <td>
                      <Badge tone={s.status === 'active' ? 'ok' : 'warn'}>
                        {STATUS_NAME[s.status] ?? s.status}
                      </Badge>
                    </td>
                    <td className="acc-actions">
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        onClick={() => void rename(s)}
                      >
                        Đổi tên
                      </button>
                      {s.status === 'active' ? (
                        <>
                          <button
                            type="button"
                            className="ui-btn ui-btn--danger-line"
                            onClick={() => void setStatus(s, 'locked')}
                          >
                            Khóa…
                          </button>
                          <button
                            type="button"
                            className="ui-btn ui-btn--line"
                            onClick={() => void setStatus(s, 'archived')}
                          >
                            Lưu trữ…
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="ui-btn ui-btn--line"
                          onClick={() => void setStatus(s, 'active')}
                        >
                          Mở lại
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="acc-muted">Chỉ số đếm. Admin không mở dữ liệu học sinh của trường (K4).</p>
      </Card>
      <Card title="Tạo trường (kèm mời Vận hành)" testId="sys-school-new">
        <form className="ops-form-grid" onSubmit={(e) => void create(e)}>
          <label className="ops-field">
            <span className="ops-field__label">Tên trường</span>
            <input
              className="ui-input"
              value={f.name}
              required
              onChange={(e) => setF({ ...f, name: e.target.value })}
              data-testid="new-school-name"
            />
          </label>
          <label className="ops-field">
            <span className="ops-field__label">Họ tên người Vận hành (tùy chọn)</span>
            <input
              className="ui-input"
              value={f.opsName}
              onChange={(e) => setF({ ...f, opsName: e.target.value })}
            />
          </label>
          <label className="ops-field">
            <span className="ops-field__label">Email người Vận hành (tùy chọn)</span>
            <input
              className="ui-input"
              type="email"
              value={f.opsEmail}
              onChange={(e) => setF({ ...f, opsEmail: e.target.value })}
              data-testid="new-school-ops"
            />
          </label>
          <span className="acc-row">
            <button type="submit" className="ui-btn ui-btn--primary">
              Tạo trường
            </button>
          </span>
        </form>
      </Card>
    </>
  );
}

interface UserRow {
  id: string;
  email: string;
  name: string;
  status: string;
  admin: boolean;
  academic: boolean;
  lastLoginAt: number | null;
  schools: { id: string; name: string; role: SchoolRole }[];
}

const USER_PAGE = 25;

function Users() {
  const [q, setQ] = useState('');
  const [list, setList] = useState<UserRow[] | null>(null);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  // 0.12.171: vào trang là thấy cả danh sách (theo trang); ô tìm lọc theo email hoặc tên.
  const load = async (to: number, query: string) => {
    const r = await api<{ rows: UserRow[]; total: number }>(
      'GET',
      `/sys/users?q=${encodeURIComponent(query.trim())}&page=${to}&size=${USER_PAGE}`,
    );
    if (!r.ok) return toast(r.message, 'error');
    setList(r.data.rows);
    setTotal(r.data.total);
    setPage(to);
  };
  const search = async (e?: FormEvent) => {
    e?.preventDefault();
    await load(e ? 0 : page, q);
  };
  useEffect(() => {
    void api<{ rows: UserRow[]; total: number }>(
      'GET',
      `/sys/users?q=&page=0&size=${USER_PAGE}`,
    ).then((r) => {
      if (!r.ok) return toast(r.message, 'error');
      setList(r.data.rows);
      setTotal(r.data.total);
    });
  }, []);
  const reset = async (u: UserRow) => {
    const ok = await confirmDialog({
      title: `Đặt lại mật khẩu cho ${u.name}?`,
      body: 'Tạo một liên kết dùng một lần (hết hạn sau 3 ngày). Gửi liên kết cho người này; mật khẩu cũ vẫn dùng được tới khi họ đặt mật khẩu mới.',
      confirmLabel: 'Tạo liên kết',
    });
    if (!ok.ok) return;
    const r = await api<{ token: string }>('POST', `/sys/users/${u.id}/reset`);
    if (!r.ok) return toast(r.message, 'error');
    await showLink(
      'Liên kết đặt lại mật khẩu',
      `Gửi cho ${u.name} <${u.email}>. App chưa gửi email.`,
      `${location.origin}/#/dat-lai/${r.data.token}`,
    );
  };
  const lock = async (u: UserRow, on: boolean) => {
    if (on) {
      const ok = await confirmDialog({
        title: `Khóa tài khoản ${u.name}?`,
        body: 'Người này bị đăng xuất ngay và không đăng nhập được cho tới khi mở khóa. Dữ liệu giữ nguyên.',
        confirmLabel: 'Khóa tài khoản',
        danger: true,
      });
      if (!ok.ok) return;
    }
    const r = await api('POST', `/sys/users/${u.id}/lock`, { locked: on });
    if (!r.ok) return toast(r.message, 'error');
    void search();
  };
  return (
    <Card title="Tài khoản" testId="sys-users">
      <form className="acc-inline" onSubmit={(e) => void search(e)}>
        <input
          className="ui-input"
          type="search"
          placeholder="Tìm theo email hoặc tên"
          aria-label="Email hoặc tên"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          data-testid="sys-user-q"
        />
        <button type="submit" className="ui-btn ui-btn--primary">
          Tìm
        </button>
      </form>
      {list && list.length === 0 && <Empty title="Không thấy tài khoản nào" />}
      {list && list.length > 0 && (
        <div className="acc-scroll">
          <table className="acc-table">
            <thead>
              <tr>
                <th>Người</th>
                <th>Trường, vai</th>
                <th>Đăng nhập cuối</th>
                <th>Trạng thái</th>
                <th aria-label="Thao tác" />
              </tr>
            </thead>
            <tbody>
              {list.map((u) => (
                <tr
                  key={u.id}
                  data-testid="sys-user"
                  className="sys-user-row"
                  onClick={() => go(`#/ho-so/${u.id}`)}
                >
                  <td>
                    <Avatar name={u.name} size={28} userId={u.id} />{' '}
                    <a
                      href={`#/ho-so/${u.id}`}
                      data-testid="sys-user-open"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <b>{u.name}</b>
                    </a>{' '}
                    <span className="acc-muted">{u.email}</span>
                    {u.admin && <span className="acc-chip">Admin</span>}
                    {u.academic && <span className="acc-chip">Học vụ</span>}
                  </td>
                  <td>
                    {u.schools.map((s) => `${s.name} (${ROLE_NAME[s.role]})`).join(', ') || '—'}
                  </td>
                  <td>{dt(u.lastLoginAt)}</td>
                  <td>
                    <Badge tone={u.status === 'active' ? 'ok' : 'bad'}>
                      {u.status === 'active' ? 'Dùng được' : 'Đang khóa'}
                    </Badge>
                  </td>
                  <td className="acc-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      data-testid="sys-user-reset"
                      onClick={() => void reset(u)}
                    >
                      Đặt lại mật khẩu
                    </button>
                    {u.status === 'active' ? (
                      <button
                        type="button"
                        className="ui-btn ui-btn--danger-line"
                        onClick={() => void lock(u, true)}
                      >
                        Khóa…
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        onClick={() => void lock(u, false)}
                      >
                        Mở khóa
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {total > USER_PAGE && (
        <div className="acc-row lib-more" data-testid="sys-user-pager">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={page <= 0}
            onClick={() => void load(page - 1, q)}
          >
            Trước
          </button>
          <span className="acc-muted">
            Trang {page + 1} / {Math.ceil(total / USER_PAGE)} · {total} tài khoản
          </span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={(page + 1) * USER_PAGE >= total}
            onClick={() => void load(page + 1, q)}
          >
            Sau
          </button>
        </div>
      )}
    </Card>
  );
}

const LOG_VERB: Record<string, string> = {
  'school.create': 'tạo trường',
  'school.rename': 'đổi tên trường',
  'school.locked': 'khóa trường',
  'school.archived': 'lưu trữ trường',
  'school.active': 'mở lại trường',
  'role.academic.add': 'giao vai Học vụ cho',
  'role.academic.remove': 'gỡ vai Học vụ của',
  'role.ops.set': 'đổi trường Vận hành của',
  'role.ops.add': 'giao Vận hành cho',
  'invite.ops': 'mời Vận hành cho trường',
  'user.reset': 'tạo liên kết đặt lại mật khẩu cho',
  'user.lock': 'khóa tài khoản',
  'user.unlock': 'mở khóa tài khoản',
  'user.profile': 'sửa hồ sơ của',
  'settings.openai.save': 'lưu khóa dịch vụ',
  'settings.openai.remove': 'gỡ khóa dịch vụ',
  'settings.theme.save': 'đổi theme chung thành',
  'settings.map.save': 'đổi nguồn bản đồ',
  'settings.reading.save': 'lưu tiêu chí soạn bài đọc',
  'settings.reading.default': 'đưa tiêu chí soạn bài đọc về mặc định',
};

function SysLog() {
  const [rows, setRows] = useState<
    | {
        id: string;
        at: number;
        userName: string;
        action: string;
        targetName: string | null;
        target: { id: string };
      }[]
    | null
  >(null);
  useEffect(() => {
    void api<NonNullable<typeof rows>>('GET', '/sys/log').then((r) => setRows(r.ok ? r.data : []));
  }, []);
  return (
    <Card title="Nhật ký hệ thống" testId="sys-log">
      {rows === null && <p className="acc-muted">Đang tải…</p>}
      {rows?.length === 0 && <Empty title="Chưa có dòng nào" />}
      {!!rows?.length && (
        <ul className="ops-list">
          {rows.map((r) => (
            <li key={r.id} data-testid="sys-log-line" data-action={r.action}>
              <span>
                {r.userName || 'Hệ thống'} {LOG_VERB[r.action] ?? r.action}{' '}
                {r.targetName ?? r.target.id}
              </span>
              <span className="acc-muted">{dt(r.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Màn công khai: đặt mật khẩu mới bằng liên kết Admin gửi. */
export function ResetPassword({ token }: { token: string }) {
  const [who, setWho] = useState<{ name: string; email: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pw, setPw] = useState('');
  const [done, setDone] = useState(false);
  useEffect(() => {
    void api<{ name: string; email: string }>('GET', `/reset/${token}`).then((r) =>
      r.ok ? setWho(r.data) : setErr(r.message),
    );
  }, [token]);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const r = await api('POST', `/reset/${token}`, { password: pw });
    if (!r.ok) return setErr(r.message);
    setDone(true);
  };
  return (
    <Shell title="Đặt lại mật khẩu">
      <section className="acc-card acc-form" data-testid="reset-page">
        {err && <p className="acc-warn">{err}</p>}
        {done && (
          <p className="acc-msg" role="status">
            Đã đặt mật khẩu mới. <a href="#/dang-nhap">Đăng nhập</a>
          </p>
        )}
        {who && !done && (
          <form className="acc-form" onSubmit={(e) => void submit(e)}>
            <p>
              Tài khoản <b>{who.name}</b> ({who.email})
            </p>
            <label className="acc-field">
              <span>Mật khẩu mới</span>
              <input
                className="ui-input"
                type="password"
                autoComplete="new-password"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                required
              />
            </label>
            <div className="acc-row">
              <button type="submit" className="ui-btn ui-btn--primary">
                Đặt mật khẩu
              </button>
            </div>
          </form>
        )}
      </section>
    </Shell>
  );
}
