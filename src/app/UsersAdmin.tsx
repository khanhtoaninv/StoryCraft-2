// Admin › Tài khoản (bản phác `docs/ban-phac/admin-tai-khoan/tai-khoan.html`): danh sách có tìm khi gõ, lọc, sắp
// xếp, phân trang; bấm dòng mở hộp chi tiết (thông tin, trường và vai, mật khẩu, khóa); "+ Mời người dùng" mời
// Vận hành / Học vụ. Vai Giáo viên chỉ xem (do Vận hành của trường quản). Chỉ số đếm, không dữ liệu học sinh (K4).
import { useEffect, useMemo, useState } from 'react';
import { api, ROLE_NAME, type SchoolRole } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { Avatar, Badge, Card, Drawer, Empty, MoreMenu } from './OpsKit';
import { showLink, showTempPassword } from './linkDialog';
import { fold, inviteLink, kindOf, type SchoolRow } from './SchoolsAdmin';

interface UserSchool {
  id: string;
  name: string;
  role: SchoolRole;
  onlyOps: boolean;
}
export interface UserRow {
  id: string;
  email: string;
  username?: string;
  name: string;
  status: string;
  authKind: string;
  admin: boolean;
  academic: boolean;
  lastLoginAt: number | null;
  createdAt: number;
  mustChange: boolean;
  schools: UserSchool[];
}
interface Counts {
  all: number;
  active: number;
  locked: number;
  admin: number;
  never: number;
  google: number;
}
interface PageData {
  rows: UserRow[];
  total: number;
  counts: Counts;
}
type StatusF = 'active' | 'locked' | null;

const USER_PAGE = 25;
const ROLES = [
  { id: 'admin', label: 'Admin' },
  { id: 'academic', label: 'Học vụ' },
  { id: 'ops', label: 'Vận hành' },
  { id: 'teacher', label: 'Giáo viên' },
] as const;
const SORTS = [
  { id: 'name', label: 'Tên' },
  { id: 'new', label: 'Mới tạo' },
  { id: 'login', label: 'Đăng nhập gần nhất' },
] as const;
type SortId = (typeof SORTS)[number]['id'];

const full = (t: number | null) => (t ? new Date(t).toLocaleString('vi-VN') : '—');
/** "Hôm nay", "3 ngày trước", "2 tháng trước" (giờ đầy đủ ở thuộc tính title). */
function ago(t: number): string {
  const days = Math.floor((Date.now() - t) / 86_400_000);
  if (days <= 0) return 'Hôm nay';
  if (days === 1) return 'Hôm qua';
  if (days < 30) return `${days} ngày trước`;
  if (days < 365) return `${Math.floor(days / 30)} tháng trước`;
  return `${Math.floor(days / 365)} năm trước`;
}
interface SchoolGroup {
  id: string;
  name: string;
  roles: SchoolRole[];
  onlyOps: boolean;
}
function bySchool(u: UserRow): SchoolGroup[] {
  const m = new Map<string, SchoolGroup>();
  for (const s of u.schools) {
    const g = m.get(s.id) ?? { id: s.id, name: s.name, roles: [], onlyOps: false };
    g.roles.push(s.role);
    g.onlyOps ||= s.onlyOps;
    m.set(s.id, g);
  }
  return [...m.values()];
}

/* ---------- Hành động dùng chung (menu ⋯ và hộp chi tiết) ---------- */

async function resetPassword(u: UserRow) {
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
}

/** Cấp lại mật khẩu tạm cho tài khoản còn chờ đổi mật khẩu; hiện mật khẩu một lần. */
async function reissueTemp(u: UserRow): Promise<boolean> {
  const ok = await confirmDialog({
    title: `Cấp lại mật khẩu tạm cho ${u.name}?`,
    body: 'Tạo mật khẩu tạm mới (hiện một lần), mật khẩu tạm cũ hết dùng được và mọi phiên đăng nhập bị hủy. Người này vẫn phải đổi mật khẩu ở lần đăng nhập đầu.',
    confirmLabel: 'Cấp lại',
  });
  if (!ok.ok) return false;
  const r = await api<{ password: string }>('POST', `/sys/users/${u.id}/temp-password`);
  if (!r.ok) {
    toast(r.message, 'error');
    return false;
  }
  await showTempPassword(`Mật khẩu tạm mới của ${u.name}`, u.email, r.data.password);
  return true;
}

/** Khóa hoặc mở khóa; trả về true khi đã đổi. Khóa người có hậu quả (Admin, Vận hành duy nhất) bắt gõ lại tên. */
async function lockUser(u: UserRow, on: boolean): Promise<boolean> {
  if (on) {
    const sole = bySchool(u)
      .filter((g) => g.onlyOps)
      .map((g) => g.name);
    const risky = u.admin || sole.length > 0;
    const warn = sole.length
      ? `${u.name} là Vận hành duy nhất của ${sole.join(', ')}; khóa xong trường đó không còn ai quản. `
      : u.admin
        ? 'Đây là tài khoản Admin. '
        : '';
    const ok = await confirmDialog({
      title: `Khóa tài khoản ${u.name}?`,
      body: `${warn}Người này bị đăng xuất ngay và không đăng nhập được cho tới khi mở khóa. Dữ liệu giữ nguyên.`,
      confirmLabel: 'Khóa tài khoản',
      danger: true,
      ...(risky ? { input: { label: 'Gõ tên để xác nhận', value: '', required: true } } : {}),
    });
    if (!ok.ok) return false;
    if (risky && ok.value.trim() !== u.name) {
      toast('Tên gõ lại chưa khớp, chưa khóa.', 'error');
      return false;
    }
  }
  const r = await api('POST', `/sys/users/${u.id}/lock`, { locked: on });
  if (!r.ok) {
    toast(r.message, 'error');
    return false;
  }
  toast(on ? `Đã khóa ${u.name}.` : `Đã mở khóa ${u.name}.`);
  return true;
}

/* ---------- Hộp chi tiết một tài khoản ---------- */

function UserDetail({
  user,
  meId,
  onClose,
  reload,
  onStatus,
}: {
  user: UserRow;
  meId: string;
  onClose: () => void;
  reload: () => void;
  /** Hộp đang mở phải thấy trạng thái mới ngay, kể cả khi bộ lọc làm dòng này biến khỏi danh sách. */
  onStatus: (status: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const groups = bySchool(user);
  const self = user.id === meId;
  const locked = user.status !== 'active';
  const removeOps = async (g: SchoolGroup) => {
    const ok = await confirmDialog({
      title: `Gỡ ${user.name} khỏi ${g.name}?`,
      body: 'Chỉ bỏ vai Vận hành ở trường này. Tài khoản và các trường khác giữ nguyên.',
      confirmLabel: 'Gỡ',
      danger: true,
    });
    if (!ok.ok) return;
    const r = await api('DELETE', `/sys/schools/${g.id}/ops/${user.id}`);
    if (!r.ok) return toast(r.message, 'error');
    toast(`Đã gỡ Vận hành của ${user.name} ở ${g.name}.`);
    reload();
  };
  const lock = async (on: boolean) => {
    if (await lockUser(user, on)) {
      onStatus(on ? 'locked' : 'active');
      reload();
    }
  };
  return (
    <Drawer
      title={
        <span className="acc-row">
          <Avatar name={user.name} userId={user.id} size={28} /> {user.name}{' '}
          <Badge tone={locked ? 'warn' : 'ok'}>{locked ? 'Đang khóa' : 'Đang dùng'}</Badge>
          {user.mustChange && <Badge tone="warn">Chờ đổi mật khẩu</Badge>}
        </span>
      }
      label={`Tài khoản ${user.name}`}
      onClose={onClose}
      testId="sys-user-detail"
    >
      {locked && (
        <p className="acc-warn" data-testid="sys-user-locked">
          Tài khoản đang khóa: không đăng nhập được cho tới khi mở khóa.
        </p>
      )}
      <Card title="Thông tin">
        <dl className="usr-dl">
          <dt>Email đăng nhập</dt>
          <dd>{user.email}</dd>
          {user.username && (
            <>
              <dt>Username</dt>
              <dd data-testid="sys-user-username">{user.username}</dd>
            </>
          )}
          <dt>Loại</dt>
          <dd>
            <Badge>{kindOf(user.authKind)}</Badge>
          </dd>
          <dt>Vai toàn hệ</dt>
          <dd>
            {user.admin || user.academic ? (
              <>
                {user.admin && <Badge>Admin</Badge>} {user.academic && <Badge>Học vụ</Badge>}
              </>
            ) : (
              <span className="acc-muted">Không có</span>
            )}
          </dd>
          <dt>Tạo ngày</dt>
          <dd>{new Date(user.createdAt).toLocaleDateString('vi-VN')}</dd>
          <dt>Đăng nhập cuối</dt>
          <dd>{user.lastLoginAt ? full(user.lastLoginAt) : 'Chưa đăng nhập lần nào'}</dd>
        </dl>
        <a href={`#/ho-so/${user.id}`} data-testid="sys-user-profile">
          Mở hồ sơ ›
        </a>
      </Card>
      <Card
        title="Trường và vai"
        actions={
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="sys-user-add-school"
            onClick={() => setAdding(true)}
          >
            + Thêm vào trường
          </button>
        }
      >
        {groups.length === 0 && <p className="acc-muted">Chưa thuộc trường nào.</p>}
        <ul className="acc-list">
          {groups.map((g) => (
            <li key={g.id} className="acc-row" data-testid="sys-user-school">
              <b>{g.name}</b>
              {g.roles.map((r) => (
                <Badge key={r}>{ROLE_NAME[r] ?? r}</Badge>
              ))}
              {g.onlyOps && <Badge tone="warn">Vận hành duy nhất</Badge>}
              <span className="acc-actions">
                {g.roles.includes('ops') && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    disabled={g.onlyOps}
                    title={g.onlyOps ? 'Thêm người Vận hành khác cho trường này trước.' : undefined}
                    data-testid="sys-user-remove-ops"
                    onClick={() => void removeOps(g)}
                  >
                    Gỡ Vận hành
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
        <p className="acc-muted">
          Vai Giáo viên do Vận hành của trường quản; ở đây chỉ xem. Gỡ chỉ bỏ vai ở trường đó, không
          xóa tài khoản.
        </p>
      </Card>
      <Card title="Mật khẩu">
        {user.authKind === 'password' ? (
          <>
            {user.mustChange && (
              <p className="acc-row">
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  data-testid="sys-user-temp"
                  onClick={() => void reissueTemp(user).then((ok) => ok && reload())}
                >
                  Cấp lại mật khẩu tạm
                </button>
                <span className="acc-muted">
                  Sinh mật khẩu tạm mới (hiện một lần); người này phải đổi ở lần đăng nhập đầu.
                </span>
              </p>
            )}
            <p className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="sys-user-reset"
                onClick={() => void resetPassword(user)}
              >
                Đặt lại mật khẩu
              </button>
              <span className="acc-muted">
                Tạo liên kết dùng một lần (3 ngày); mật khẩu cũ dùng được tới khi người này đặt mới.
              </span>
            </p>
          </>
        ) : (
          <p className="acc-muted">Đăng nhập bằng Google, không có mật khẩu.</p>
        )}
      </Card>
      <Card title="Vùng nguy hiểm">
        <p className="acc-row">
          {locked ? (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="sys-user-unlock"
              onClick={() => void lock(false)}
            >
              Mở khóa
            </button>
          ) : (
            <button
              type="button"
              className="ui-btn ui-btn--danger-line"
              disabled={self}
              data-testid="sys-user-lock"
              onClick={() => void lock(true)}
            >
              Khóa tài khoản…
            </button>
          )}
          <span className="acc-muted">
            {self
              ? 'Không thể khóa chính bạn.'
              : 'Đăng xuất ngay, không đăng nhập được cho tới khi mở khóa. Dữ liệu giữ nguyên.'}
          </span>
        </p>
      </Card>
      {adding && (
        <AddToSchool
          user={user}
          have={groups.filter((g) => g.roles.includes('ops')).map((g) => g.id)}
          onClose={() => setAdding(false)}
          onDone={() => {
            setAdding(false);
            reload();
          }}
        />
      )}
    </Drawer>
  );
}

/** Thêm tài khoản vào một trường với vai Vận hành (vai Giáo viên do Vận hành của trường giao). */
function AddToSchool({
  user,
  have,
  onClose,
  onDone,
}: {
  user: UserRow;
  have: string[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [schools, setSchools] = useState<SchoolRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const ac = new AbortController();
    void api<SchoolRow[]>('GET', '/sys/schools', undefined, {}, ac.signal).then((r) => {
      if (ac.signal.aborted) return;
      setFailed(!r.ok);
      if (r.ok) setSchools(r.data);
    });
    return () => ac.abort();
  }, []);
  const shown = useMemo(() => {
    const needle = fold(q.trim());
    return (schools ?? []).filter(
      (s) =>
        s.status === 'active' && !have.includes(s.id) && (!needle || fold(s.name).includes(needle)),
    );
  }, [schools, have, q]);
  const submit = async () => {
    if (!pick || busy) return;
    setBusy(true);
    const r = await api('POST', `/sys/schools/${pick}/ops`, { userId: user.id });
    setBusy(false);
    if (!r.ok) return toast(r.message, 'error');
    toast(`Đã thêm ${user.name} làm Vận hành.`);
    onDone();
  };
  return (
    <Drawer
      title={`Thêm ${user.name} vào trường`}
      onClose={onClose}
      testId="sys-user-add-dialog"
      footer={
        <>
          <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
            Thôi
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!pick || busy}
            data-testid="sys-user-add-submit"
            onClick={() => void submit()}
          >
            Thêm
          </button>
        </>
      }
    >
      <input
        className="ui-input"
        placeholder="Tìm tên trường"
        aria-label="Tìm tên trường"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {failed && <p className="acc-warn">Không tải được danh sách trường.</p>}
      {!schools && !failed && <p className="acc-muted">Đang tải…</p>}
      {schools && shown.length === 0 && <Empty title="Không có trường để thêm" />}
      <ul className="acc-list">
        {shown.map((s) => (
          <li key={s.id} className="acc-row">
            <button
              type="button"
              className={pick === s.id ? 'ui-btn ui-btn--primary' : 'ui-btn ui-btn--line'}
              aria-pressed={pick === s.id}
              data-testid="sys-user-add-pick"
              onClick={() => setPick(s.id)}
            >
              {s.name}
            </button>
            {s.ops.length === 0 && <Badge tone="warn">Chưa có Vận hành</Badge>}
            <span className="acc-muted">{s.classes} lớp</span>
          </li>
        ))}
      </ul>
      <p className="acc-muted">
        Vai: <b>Vận hành</b>. Vai Giáo viên do Vận hành của trường giao; vai Admin và Học vụ là vai
        toàn hệ.
      </p>
    </Drawer>
  );
}

/* ---------- Mời người dùng ---------- */

function InviteUser({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [academic, setAcademic] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [schools, setSchools] = useState<SchoolRow[] | null>(null);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const ac = new AbortController();
    void api<SchoolRow[]>('GET', '/sys/schools?lite=1', undefined, {}, ac.signal).then((r) => {
      if (ac.signal.aborted) return;
      if (r.ok) setSchools(r.data.filter((s) => s.status === 'active'));
    });
    return () => ac.abort();
  }, []);
  const shown = useMemo(() => {
    const needle = fold(q.trim());
    return (schools ?? []).filter((s) => !needle || fold(s.name).includes(needle));
  }, [schools, q]);
  const ready =
    /^\S+@\S+\.\S+$/.test(email.trim()) && name.trim() !== '' && (academic || picked.length > 0);
  const submit = async () => {
    if (!ready || busy) return;
    setBusy(true);
    const r = await api<{ existing: boolean; invites: { token: string }[] }>(
      'POST',
      '/sys/invites',
      { email: email.trim(), name: name.trim(), academic, opsSchools: picked },
    );
    setBusy(false);
    if (!r.ok) return toast(r.message, 'error');
    if (r.data.invites[0])
      await showLink(
        `Đã tạo lời mời cho ${name.trim()}`,
        `Gửi liên kết cho ${email.trim()} (hết hạn sau 7 ngày, dùng một lần). App chưa gửi email.`,
        inviteLink(r.data.invites[0].token),
      );
    else toast(`${email.trim()} đã có tài khoản: đã giao vai.`);
    onDone();
  };
  return (
    <Drawer
      title="Mời người dùng"
      onClose={onClose}
      testId="sys-invite-dialog"
      footer={
        <>
          <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
            Thôi
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!ready || busy}
            data-testid="sys-invite-submit"
            onClick={() => void submit()}
          >
            Tạo liên kết
          </button>
        </>
      }
    >
      <label className="usr-field">
        Email
        <input
          className="ui-input"
          type="email"
          value={email}
          data-testid="sys-invite-email"
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label className="usr-field">
        Họ tên
        <input
          className="ui-input"
          value={name}
          data-testid="sys-invite-name"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <fieldset className="usr-field">
        <legend>Vai</legend>
        <label className="acc-row">
          <input
            type="checkbox"
            checked={academic}
            data-testid="sys-invite-academic"
            onChange={(e) => setAcademic(e.target.checked)}
          />
          Học vụ (toàn hệ)
        </label>
        <p className="acc-muted">Vận hành các trường:</p>
        <input
          className="ui-input"
          placeholder="Tìm tên trường"
          aria-label="Tìm tên trường"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <ul className="acc-list usr-pick">
          {shown.map((s) => (
            <li key={s.id}>
              <label className="acc-row">
                <input
                  type="checkbox"
                  checked={picked.includes(s.id)}
                  data-testid="sys-invite-school"
                  onChange={(e) =>
                    setPicked(
                      e.target.checked ? [...picked, s.id] : picked.filter((x) => x !== s.id),
                    )
                  }
                />
                {s.name}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <p className="acc-muted">
        Tạo liên kết mời (7 ngày, dùng một lần); người được mời tự đặt mật khẩu. Email đã có tài
        khoản thì giao vai ngay. Giáo viên do Vận hành của trường mời.
      </p>
    </Drawer>
  );
}

/* ---------- Tạo tài khoản (mật khẩu tạm) ---------- */

export function CreateUser({
  onClose,
  onDone,
  onOpenEmail,
  title = 'Tạo tài khoản',
}: {
  onClose: () => void;
  onDone: () => void;
  onOpenEmail: (email: string) => void;
  title?: string;
}) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [timezone, setTimezone] = useState('Asia/Ho_Chi_Minh');
  const [bio, setBio] = useState('');
  const [academic, setAcademic] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [teach, setTeach] = useState<string[]>([]);
  const [schools, setSchools] = useState<SchoolRow[] | null>(null);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ message: string; taken: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const ac = new AbortController();
    void api<SchoolRow[]>('GET', '/sys/schools?lite=1', undefined, {}, ac.signal).then((r) => {
      if (ac.signal.aborted) return;
      if (r.ok) setSchools(r.data.filter((s) => s.status === 'active'));
    });
    return () => ac.abort();
  }, []);
  const shown = useMemo(() => {
    const needle = fold(q.trim());
    return (schools ?? []).filter((s) => !needle || fold(s.name).includes(needle));
  }, [schools, q]);
  // Lỗi từng ô hiện ngay dưới ô, không chờ bấm tạo.
  const userBad = username !== '' && !USERNAME_OK.test(username.trim().toLowerCase());
  const passBad = password !== '' && password.length < 8;
  const phoneBad = phone.trim() !== '' && !/^[0-9+ ().-]{6,30}$/.test(phone.trim());
  const ready =
    /^\S+@\S+\.\S+$/.test(email.trim()) &&
    name.trim() !== '' &&
    (academic || picked.length > 0 || teach.length > 0) &&
    !userBad &&
    !passBad &&
    !phoneBad;
  const submit = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setErr(null);
    setFailed(false);
    const r = await api<{ password: string; username: string }>('POST', '/sys/users', {
      email: email.trim(),
      name: name.trim(),
      username: username.trim(),
      password,
      displayName: displayName.trim(),
      phone: phone.trim(),
      timezone: timezone.trim(),
      bio: bio.trim(),
      academic,
      opsSchools: picked,
      teacherSchools: teach,
    });
    setBusy(false);
    if (!r.ok) {
      if (r.status === 0 || r.status >= 500) setFailed(true);
      setErr({ message: r.message, taken: r.error === 'email-taken' });
      return;
    }
    await showTempPassword(
      `Đã tạo tài khoản cho ${name.trim()}`,
      email.trim(),
      r.data.password,
      r.data.username,
    );
    onDone();
  };
  return (
    <Drawer
      title={title}
      onClose={onClose}
      testId="sys-create-dialog"
      footer={
        <>
          <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
            Thôi
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!ready || busy}
            data-testid="sys-create-submit"
            onClick={() => void submit()}
          >
            {failed ? 'Thử lại' : 'Tạo tài khoản'}
          </button>
        </>
      }
    >
      <fieldset className="usr-field">
        <legend>Đăng nhập</legend>
        <label className="usr-field">
          Username (không bắt buộc)
          <input
            className="ui-input"
            value={username}
            autoComplete="off"
            aria-invalid={userBad}
            data-testid="sys-create-username"
            onChange={(e) => {
              setUsername(e.target.value);
              setErr(null);
            }}
          />
          <span className={userBad ? 'acc-warn' : 'acc-muted'}>
            Chữ thường, số, dấu chấm, gạch dưới; 4–30 ký tự, bắt đầu bằng chữ.
          </span>
        </label>
        <label className="usr-field">
          Email
          <input
            className="ui-input"
            type="email"
            value={email}
            data-testid="sys-create-email"
            onChange={(e) => {
              setEmail(e.target.value);
              setErr(null);
            }}
          />
        </label>
        <label className="usr-field">
          Mật khẩu
          <span className="acc-row">
            <input
              className="ui-input"
              type={show ? 'text' : 'password'}
              value={password}
              autoComplete="new-password"
              placeholder="Để trống: hệ thống sinh mật khẩu tạm"
              aria-invalid={passBad}
              data-testid="sys-create-password"
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => setShow((v) => !v)}
            >
              {show ? 'Ẩn' : 'Hiện'}
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="sys-create-gen"
              onClick={() => {
                setPassword(genPassword());
                setShow(true);
              }}
            >
              Sinh
            </button>
          </span>
          {passBad && <span className="acc-warn">Mật khẩu cần ít nhất 8 ký tự.</span>}
        </label>
      </fieldset>
      {err && (
        <p className="acc-warn" role="alert" data-testid="sys-create-error">
          {err.message}{' '}
          {err.taken && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="sys-create-open"
              onClick={() => onOpenEmail(email.trim())}
            >
              Mở tài khoản
            </button>
          )}
        </p>
      )}
      <fieldset className="usr-field">
        <legend>Thông tin</legend>
        <label className="usr-field">
          Họ tên
          <input
            className="ui-input"
            value={name}
            data-testid="sys-create-name"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="usr-field">
          Tên hiển thị
          <input
            className="ui-input"
            value={displayName}
            maxLength={40}
            data-testid="sys-create-display"
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </label>
        <label className="usr-field">
          Số điện thoại
          <input
            className="ui-input"
            value={phone}
            aria-invalid={phoneBad}
            data-testid="sys-create-phone"
            onChange={(e) => setPhone(e.target.value)}
          />
          {phoneBad && <span className="acc-warn">Chỉ gồm số, dấu cách và + ( ) . -</span>}
        </label>
        <label className="usr-field">
          Múi giờ
          <input
            className="ui-input"
            value={timezone}
            data-testid="sys-create-tz"
            onChange={(e) => setTimezone(e.target.value)}
          />
        </label>
        <label className="usr-field">
          Giới thiệu ngắn
          <textarea
            className="ui-input"
            rows={3}
            maxLength={300}
            value={bio}
            data-testid="sys-create-bio"
            onChange={(e) => setBio(e.target.value)}
          />
        </label>
      </fieldset>
      <fieldset className="usr-field">
        <legend>Vai</legend>
        <label className="acc-row">
          <input
            type="checkbox"
            checked={academic}
            data-testid="sys-create-academic"
            onChange={(e) => setAcademic(e.target.checked)}
          />
          Học vụ (toàn hệ)
        </label>
        <p className="acc-muted">Vận hành các trường:</p>
        <input
          className="ui-input"
          placeholder="Tìm tên trường"
          aria-label="Tìm tên trường"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <ul className="acc-list usr-pick">
          {shown.map((s) => (
            <li key={s.id}>
              <label className="acc-row">
                <input
                  type="checkbox"
                  checked={picked.includes(s.id)}
                  data-testid="sys-create-school"
                  onChange={(e) =>
                    setPicked(
                      e.target.checked ? [...picked, s.id] : picked.filter((x) => x !== s.id),
                    )
                  }
                />
                {s.name}
              </label>
            </li>
          ))}
        </ul>
        <p className="acc-muted">Giáo viên của các trường:</p>
        <ul className="acc-list usr-pick">
          {shown.map((sc) => (
            <li key={sc.id}>
              <label className="acc-row">
                <input
                  type="checkbox"
                  checked={teach.includes(sc.id)}
                  data-testid="sys-create-teach"
                  onChange={(e) =>
                    setTeach(
                      e.target.checked ? [...teach, sc.id] : teach.filter((x) => x !== sc.id),
                    )
                  }
                />
                {sc.name}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <p className="acc-muted">
        Người dùng phải đổi mật khẩu ở lần đăng nhập đầu. Mật khẩu hiện một lần sau khi tạo. Muốn họ
        tự đặt mật khẩu ngay từ đầu, dùng "Mời người dùng". Giáo viên do Vận hành của trường tạo.
      </p>
    </Drawer>
  );
}

const USERNAME_OK = /^[a-z][a-z0-9._]{3,29}$/;
const PASS_CHARS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** Mật khẩu ngẫu nhiên 12 ký tự (bỏ ký tự dễ nhầm), sinh trên máy Admin. */
function genPassword() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return [...b].map((x) => PASS_CHARS[x % PASS_CHARS.length]).join('');
}

/* ---------- Danh sách ---------- */

export function Users({ meId }: { meId: string }) {
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [status, setStatus] = useState<StatusF>('active');
  const [role, setRole] = useState('');
  const [kind, setKind] = useState('');
  const [never, setNever] = useState(false);
  const [sort, setSort] = useState<SortId>('name');
  const [page, setPage] = useState(0);
  const [tick, setTick] = useState(0);
  const [filterOpen, setFilterOpen] = useState(false);
  const [loaded, setLoaded] = useState<{ key: string; data: PageData } | null>(null);
  const [failKey, setFailKey] = useState<string | null>(null);
  const [openUser, setOpenUser] = useState<UserRow | null>(null);
  const [inviting, setInviting] = useState(false);
  const [creating, setCreating] = useState(false);

  const enc = encodeURIComponent;
  const url =
    `/sys/users?q=${enc(dq)}&page=${page}&size=${USER_PAGE}&sort=${sort}` +
    (status ? `&status=${status}` : '') +
    (role ? `&role=${role}` : '') +
    (kind ? `&kind=${kind}` : '') +
    (never ? '&never=1' : '');
  const key = `${url}#${tick}`;
  useEffect(() => {
    let off = false;
    void api<PageData>('GET', url).then((r) => {
      if (off) return;
      if (r.ok) {
        setLoaded({ key, data: r.data });
        setFailKey(null);
      } else setFailKey(key);
    });
    return () => {
      off = true;
    };
  }, [url, key]);
  // Tìm khi gõ: chờ 300 ms, từ 2 ký tự.
  useEffect(() => {
    const t = setTimeout(() => {
      setDq(q.trim().length >= 2 ? q.trim() : '');
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const data = loaded?.data ?? null;
  const loading = loaded?.key !== key && failKey !== key;
  const failed = failKey === key;
  const reload = () => setTick((t) => t + 1);
  const filters = (role ? 1 : 0) + (kind ? 1 : 0);
  const clearFilters = () => {
    setRole('');
    setKind('');
    setPage(0);
  };
  const cur = openUser
    ? { ...(data?.rows.find((r) => r.id === openUser.id) ?? openUser), status: openUser.status }
    : null;
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / USER_PAGE));
  const act = async (u: UserRow, on: boolean) => {
    if (await lockUser(u, on)) reload();
  };
  const c = data?.counts;
  const chip = (on: boolean, label: string, click: () => void, testId?: string) => (
    <button
      type="button"
      className={on ? 'ui-btn ui-btn--primary' : 'ui-btn ui-btn--line'}
      aria-pressed={on}
      data-testid={testId}
      onClick={() => {
        click();
        setPage(0);
      }}
    >
      {label}
    </button>
  );
  return (
    <>
      <div className="acc-row acc-row--between">
        <p className="acc-muted" data-testid="sys-user-sum">
          {c
            ? `${c.all} tài khoản · ${c.locked} đang khóa · ${c.admin} Admin · ${c.never} chưa đăng nhập lần nào`
            : ' '}
        </p>
        <span className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="sys-invite"
            onClick={() => setInviting(true)}
          >
            + Mời người dùng
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            data-testid="sys-create"
            onClick={() => setCreating(true)}
          >
            + Tạo tài khoản
          </button>
        </span>
      </div>
      <Card title="Tài khoản" testId="sys-users">
        <div className="acc-row usr-bar">
          <input
            className="ui-input"
            type="search"
            placeholder="Tìm tên hoặc email"
            aria-label="Tìm tên hoặc email"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            data-testid="sys-user-q"
          />
          {chip(status === 'active', `Đang dùng ${c?.active ?? ''}`, () => setStatus('active'))}
          {chip(status === 'locked', `Đang khóa ${c?.locked ?? ''}`, () => setStatus('locked'))}
          {chip(status === null, 'Tất cả', () => setStatus(null))}
          {chip(
            never,
            `Chưa đăng nhập ${c?.never ?? ''}`,
            () => setNever(!never),
            'sys-user-never',
          )}
          <button
            type="button"
            className="ui-btn ui-btn--line"
            aria-expanded={filterOpen}
            data-testid="sys-user-filter"
            onClick={() => setFilterOpen(!filterOpen)}
          >
            {filters ? `Lọc (${filters}) ▾` : 'Lọc ▾'}
          </button>
          <label className="acc-row">
            <span className="acc-muted">Sắp xếp</span>
            <select
              className="ui-input ops-table__filter"
              value={sort}
              aria-label="Sắp xếp"
              onChange={(e) => {
                setSort(e.target.value as SortId);
                setPage(0);
              }}
            >
              {SORTS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {filterOpen && (
          <div className="usr-filter" data-testid="sys-user-filter-panel">
            <b>Vai</b>
            <div className="acc-row usr-wrap">
              {chip(role === '', 'Mọi vai', () => setRole(''))}
              {ROLES.map((r) => chip(role === r.id, r.label, () => setRole(r.id)))}
            </div>
            <b>Loại tài khoản</b>
            <div className="acc-row usr-wrap">
              {chip(kind === '', 'Mọi loại', () => setKind(''))}
              {chip(kind === 'password', 'Mật khẩu', () => setKind('password'))}
              {(c?.google ?? 0) > 0 && chip(kind === 'google', 'Gmail', () => setKind('google'))}
            </div>
            <div className="acc-row">
              <button type="button" className="ui-btn ui-btn--line" onClick={clearFilters}>
                Xóa bộ lọc
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                onClick={() => setFilterOpen(false)}
              >
                Xong
              </button>
            </div>
          </div>
        )}
        {failed && (
          <p className="acc-warn" data-testid="sys-user-error">
            Không tải được danh sách tài khoản.{' '}
            <button type="button" className="ui-btn ui-btn--line" onClick={reload}>
              Thử lại
            </button>
          </p>
        )}
        {!data && !failed && (
          <div aria-busy="true" data-testid="sys-user-skeleton">
            <div className="usr-sk" />
            <div className="usr-sk usr-sk--s" />
            <div className="usr-sk" />
          </div>
        )}
        {data && data.rows.length === 0 && (
          <Empty
            title="Không có tài khoản khớp bộ lọc"
            action={
              <button
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => {
                  setQ('');
                  setDq('');
                  setStatus(null);
                  setNever(false);
                  clearFilters();
                }}
              >
                Xóa bộ lọc
              </button>
            }
          />
        )}
        {data && data.rows.length > 0 && (
          <div className={`acc-scroll${loading ? ' usr-loading' : ''}`} aria-busy={loading}>
            <table className="acc-table usr-table">
              <thead>
                <tr>
                  <th>Người</th>
                  <th>Trường</th>
                  <th>Đăng nhập cuối</th>
                  <th>Trạng thái</th>
                  <th aria-label="Thao tác" />
                </tr>
              </thead>
              <tbody>
                {data.rows.map((u) => {
                  const gs = bySchool(u);
                  return (
                    <tr
                      key={u.id}
                      data-testid="sys-user"
                      className="sys-user-row"
                      tabIndex={0}
                      aria-label={`Mở tài khoản ${u.name}`}
                      onClick={() => setOpenUser(u)}
                      onKeyDown={(e) => e.key === 'Enter' && setOpenUser(u)}
                    >
                      <td>
                        <span className="acc-row">
                          <Avatar name={u.name} size={28} userId={u.id} />
                          <span>
                            <b>{u.name}</b> <Badge>{kindOf(u.authKind)}</Badge>
                            {u.admin && <Badge>Admin</Badge>}
                            {u.academic && <Badge>Học vụ</Badge>}
                            {u.mustChange && <Badge tone="warn">Chờ đổi mật khẩu</Badge>}
                            <br />
                            <span className="acc-muted">{u.email}</span>
                          </span>
                        </span>
                      </td>
                      <td>
                        {gs.length === 0 ? (
                          '—'
                        ) : (
                          <span title={gs.map((g) => g.name).join(', ')}>
                            {gs[0].name}
                            {gs.length > 1 ? ` +${gs.length - 1}` : ''}
                          </span>
                        )}
                      </td>
                      <td title={full(u.lastLoginAt)}>
                        {u.lastLoginAt ? (
                          ago(u.lastLoginAt)
                        ) : (
                          <Badge tone="warn">Chưa đăng nhập</Badge>
                        )}
                      </td>
                      <td>
                        <Badge tone={u.status === 'active' ? 'ok' : 'warn'}>
                          {u.status === 'active' ? 'Đang dùng' : 'Đang khóa'}
                        </Badge>
                      </td>
                      <td className="acc-actions" onClick={(e) => e.stopPropagation()}>
                        <MoreMenu label={`Thao tác ${u.name}`} testId="sys-user-more">
                          <button
                            type="button"
                            className="ui-btn ui-btn--line"
                            onClick={() => setOpenUser(u)}
                          >
                            Xem chi tiết
                          </button>
                          {u.authKind === 'password' && (
                            <button
                              type="button"
                              className="ui-btn ui-btn--line"
                              data-testid="sys-user-reset"
                              onClick={() => void resetPassword(u)}
                            >
                              Đặt lại mật khẩu
                            </button>
                          )}
                          {u.status === 'active' ? (
                            u.id !== meId && (
                              <button
                                type="button"
                                className="ui-btn ui-btn--danger-line"
                                onClick={() => void act(u, true)}
                              >
                                Khóa…
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              className="ui-btn ui-btn--line"
                              onClick={() => void act(u, false)}
                            >
                              Mở khóa
                            </button>
                          )}
                        </MoreMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {data && data.total > USER_PAGE && (
          <div className="acc-row lib-more" data-testid="sys-user-pager">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={page <= 0 || loading}
              onClick={() => setPage(page - 1)}
            >
              Trước
            </button>
            <span className="acc-muted">
              Trang{' '}
              <input
                className="ui-input usr-page"
                type="number"
                min={1}
                max={pages}
                aria-label="Nhảy tới trang"
                value={page + 1}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (n >= 1 && n <= pages) setPage(n - 1);
                }}
              />{' '}
              / {pages} · {data.total} tài khoản
            </span>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={(page + 1) * USER_PAGE >= data.total || loading}
              onClick={() => setPage(page + 1)}
            >
              Sau
            </button>
          </div>
        )}
      </Card>
      {creating && (
        <CreateUser
          onClose={() => setCreating(false)}
          onDone={() => {
            setCreating(false);
            reload();
          }}
          onOpenEmail={(email) => {
            setCreating(false);
            void api<PageData>('GET', `/sys/users?q=${enc(email)}&page=0&size=5`).then((r) => {
              const hit = r.ok
                ? r.data.rows.find((x) => x.email === email.toLowerCase())
                : undefined;
              if (hit) setOpenUser(hit);
            });
          }}
        />
      )}
      {inviting && (
        <InviteUser
          onClose={() => setInviting(false)}
          onDone={() => {
            setInviting(false);
            reload();
          }}
        />
      )}
      {cur && (
        <UserDetail
          user={cur}
          meId={meId}
          onClose={() => setOpenUser(null)}
          reload={reload}
          onStatus={(status) => setOpenUser((o) => (o ? { ...o, status } : o))}
        />
      )}
    </>
  );
}
