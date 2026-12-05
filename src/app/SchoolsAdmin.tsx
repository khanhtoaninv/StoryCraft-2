// Admin › Trường (bản phác `docs/ban-phac/admin-truong/truong.html`): danh sách có tìm, lọc, sắp xếp; bấm hàng mở
// hộp chi tiết (thông tin, người Vận hành, số liệu, vùng nguy hiểm); "+ Tạo trường" mở hộp hai bước (tên, rồi người
// Vận hành: tài khoản có sẵn hoặc mời qua email). Chỉ số đếm, Admin không mở dữ liệu học sinh (K4).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { Avatar, Badge, Card, Drawer, Empty, MoreMenu } from './OpsKit';
import { showLink, showTempPassword } from './linkDialog';

export interface SchoolRow {
  id: string;
  name: string;
  status: string;
  createdAt: number;
  classes: number;
  students: number;
  week: number;
  teachers: number;
  ops: string[];
  invites: number;
}
interface OpsPerson {
  id: string;
  name: string;
  email: string;
  status: string;
  authKind: string;
}
interface OpsInvite {
  id: string;
  email: string;
  name: string;
  expiresAt: number;
}
interface UserHit {
  id: string;
  name: string;
  email: string;
  authKind: string;
}
type Status = 'active' | 'locked' | 'archived';

const STATUS_NAME: Record<string, string> = {
  active: 'Đang hoạt động',
  locked: 'Đã khóa',
  archived: 'Đã lưu trữ',
  maintenance: 'Đang khôi phục',
};
/** Loại tài khoản (cột `auth_kind`); hiện chỉ có mật khẩu, Google để sau (K10). */
const KIND_NAME: Record<string, string> = { password: 'Mật khẩu', google: 'Google' };
export const kindOf = (k: string) => KIND_NAME[k] ?? k;
const SORTS = [
  { id: 'name', label: 'Tên' },
  { id: 'new', label: 'Mới tạo' },
  { id: 'students', label: 'Nhiều học sinh' },
] as const;
type SortId = (typeof SORTS)[number]['id'];
export const fold = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();

export function inviteLink(token: string) {
  return `${location.origin}/#/moi/${token}`;
}

/* ---------- Chọn người Vận hành: tài khoản có sẵn hoặc mời qua email ---------- */

export type OpsChoice =
  | { userId: string }
  | { email: string; name: string }
  | { create: true; email: string; name: string }
  | null;

function OpsPicker({
  exclude = [],
  onChange,
}: {
  /** Mã tài khoản không hiện (đã là Vận hành của trường này). */
  exclude?: string[];
  onChange: (c: OpsChoice) => void;
}) {
  const [mode, setMode] = useState<'have' | 'invite' | 'new'>('have');
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<UserHit[] | null>(null);
  const [pick, setPick] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(() => {
      void api<UserHit[]>('GET', `/sys/users?q=${encodeURIComponent(q.trim())}`).then((r) =>
        setHits(r.ok ? r.data : []),
      );
    }, 250);
    return () => clearTimeout(t);
  }, [q]);
  const emit = (m: 'have' | 'invite' | 'new', p: string, e: string, n: string) =>
    onChange(
      m === 'have'
        ? p
          ? { userId: p }
          : null
        : m === 'new'
          ? e.trim() && n.trim()
            ? { create: true, email: e.trim(), name: n.trim() }
            : null
          : e.trim()
            ? { email: e.trim(), name: n.trim() }
            : null,
    );
  const searching = q.trim().length >= 2;
  const shown = (searching ? (hits ?? []) : []).filter((u) => !exclude.includes(u.id));
  return (
    <div className="acc-col">
      <div className="ops-tabs" role="tablist" aria-label="Cách chọn người Vận hành">
        {(
          [
            ['have', 'Tài khoản có sẵn'],
            ['invite', 'Mời bằng email'],
            ['new', 'Tạo tài khoản'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            className="ops-tab"
            data-testid={`ops-tab-${id}`}
            onClick={() => {
              setMode(id);
              emit(id, pick, email, name);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === 'have' ? (
        <>
          <input
            className="ui-input"
            placeholder="Tìm theo tên hoặc email (từ 2 ký tự)"
            aria-label="Tìm tài khoản"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            data-testid="ops-q"
          />
          {searching && hits && shown.length === 0 && (
            <p className="acc-muted">Không thấy tài khoản nào.</p>
          )}
          <ul className="acc-list">
            {shown.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  className={pick === u.id ? 'ui-btn ui-btn--primary' : 'ui-btn ui-btn--line'}
                  aria-pressed={pick === u.id}
                  data-testid="ops-pick"
                  onClick={() => {
                    setPick(u.id);
                    emit('have', u.id, email, name);
                  }}
                >
                  {u.name} · {u.email} · {kindOf(u.authKind)}
                </button>
              </li>
            ))}
          </ul>
          <p className="acc-muted">
            Chưa có tài khoản?{' '}
            <button type="button" className="ui-btn ui-btn--line" onClick={() => setMode('invite')}>
              Mời bằng email
            </button>
            : người nhận tự đặt mật khẩu qua liên kết.
          </p>
        </>
      ) : (
        <>
          <label className="ops-field">
            <span className="ops-field__label">Email người Vận hành</span>
            <input
              className="ui-input"
              type="email"
              value={email}
              data-testid="new-school-ops"
              onChange={(e) => {
                setEmail(e.target.value);
                emit(mode, pick, e.target.value, name);
              }}
            />
          </label>
          <label className="ops-field">
            <span className="ops-field__label">Họ tên (cần nếu email chưa có tài khoản)</span>
            <input
              className="ui-input"
              value={name}
              data-testid="new-school-opsname"
              onChange={(e) => {
                setName(e.target.value);
                emit(mode, pick, email, e.target.value);
              }}
            />
          </label>
          <p className="acc-muted">
            {mode === 'new'
              ? 'Hệ thống tạo mật khẩu tạm, hiện một lần sau khi tạo; người dùng phải đổi ở lần đăng nhập đầu.'
              : 'Tạo liên kết mời (7 ngày, dùng một lần). Email đã có tài khoản thì giao vai ngay.'}
          </p>
        </>
      )}
    </div>
  );
}

/* ---------- Tạo trường ---------- */

function CreateSchool({
  names,
  onClose,
  onDone,
}: {
  names: string[];
  onClose: () => void;
  onDone: (id: string | null) => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [who, setWho] = useState<OpsChoice>(null);
  const [busy, setBusy] = useState(false);
  const dup = names.some((n) => fold(n) === fold(name.trim()));
  const ready = who !== null && !('email' in who && !who.email.includes('@'));
  const submit = async () => {
    if (!who || busy) return;
    setBusy(true);
    const body =
      'userId' in who
        ? { name: name.trim(), opsUserId: who.userId }
        : 'create' in who
          ? { name: name.trim(), opsNew: { email: who.email, name: who.name } }
          : { name: name.trim(), opsEmail: who.email, opsName: who.name };
    const r = await api<{
      school: { id: string; name: string };
      invite: {
        existing?: boolean;
        created?: boolean;
        token?: string;
        email?: string;
        password?: string;
      } | null;
    }>('POST', '/sys/schools', body);
    setBusy(false);
    if (!r.ok) {
      // Có thể trường đã tạo nhưng lời mời lỗi giữa chừng: kiểm lại danh sách trước khi báo.
      const again = await api<SchoolRow[]>('GET', '/sys/schools');
      const made = again.ok ? again.data.find((s) => s.name === name.trim()) : undefined;
      if (made) {
        await confirmDialog({
          title: `Đã tạo trường "${made.name}", chưa mời được`,
          body: `${r.message} Trường đang ở nhóm "Chưa có người Vận hành"; mở chi tiết để thêm người Vận hành.`,
          confirmLabel: 'Mở trường',
          cancelLabel: 'Đóng',
        }).then((d) => onDone(d.ok ? made.id : null));
        return;
      }
      return toast(r.message, 'error');
    }
    toast(`Đã tạo trường "${r.data.school.name}".`);
    if (r.data.invite?.created && r.data.invite.password)
      await showTempPassword(
        `Đã tạo tài khoản cho ${r.data.invite.email}`,
        r.data.invite.email ?? '',
        r.data.invite.password,
      );
    if (r.data.invite?.token)
      await showLink(
        'Lời mời Vận hành',
        `Gửi link cho ${r.data.invite.email} (hết hạn sau 7 ngày, dùng một lần).`,
        inviteLink(r.data.invite.token),
      );
    onDone(r.data.school.id);
  };
  return (
    <Drawer
      title="Tạo trường"
      onClose={onClose}
      testId="school-create"
      footer={
        step === 1 ? (
          <>
            <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
              Thôi
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              disabled={!name.trim() || dup}
              data-testid="new-school-next"
              onClick={() => setStep(2)}
            >
              Tiếp
            </button>
          </>
        ) : (
          <>
            <button type="button" className="ui-btn ui-btn--line" onClick={() => setStep(1)}>
              Quay lại
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              disabled={!ready || busy}
              data-testid="new-school-submit"
              onClick={() => void submit()}
            >
              Tạo trường
            </button>
          </>
        )
      }
    >
      <p className="acc-muted">
        {step === 1 ? 'Bước 1/2: tên trường' : 'Bước 2/2: người Vận hành (bắt buộc)'}
      </p>
      {step === 1 ? (
        <label className="ops-field">
          <span className="ops-field__label">Tên trường</span>
          <input
            className="ui-input"
            value={name}
            autoFocus
            data-testid="new-school-name"
            onChange={(e) => setName(e.target.value)}
          />
          {dup && (
            <span className="ops-field__err">Đã có trường tên "{name.trim()}". Đặt tên khác.</span>
          )}
        </label>
      ) : (
        <OpsPicker onChange={setWho} />
      )}
    </Drawer>
  );
}

/* ---------- Hộp chi tiết một trường ---------- */

function SchoolDetail({
  school,
  onClose,
  reload,
}: {
  school: SchoolRow;
  onClose: () => void;
  reload: () => void;
}) {
  const [ops, setOps] = useState<{ people: OpsPerson[]; invites: OpsInvite[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const sid = school.id;
  const load = useCallback(() => {
    void api<{ people: OpsPerson[]; invites: OpsInvite[] }>('GET', `/sys/schools/${sid}/ops`).then(
      (r) => {
        setFailed(!r.ok);
        if (r.ok) setOps(r.data);
      },
    );
  }, [sid]);
  useEffect(load, [load]);
  const done = () => {
    load();
    reload();
  };
  const rename = async () => {
    const v = (editing ?? '').trim();
    setEditing(null);
    if (!v || v === school.name) return;
    const r = await api('PATCH', `/sys/schools/${sid}`, { name: v });
    if (!r.ok) return toast(r.message, 'error');
    reload();
  };
  const setStatus = async (status: Status) => {
    if (status === 'locked') {
      const ok = await confirmDialog({
        title: `Khóa trường "${school.name}"?`,
        body: 'Không ai trong trường (Vận hành, giáo viên) vào được dữ liệu trường cho tới khi mở lại. Dữ liệu giữ nguyên.',
        confirmLabel: 'Khóa trường',
        danger: true,
      });
      if (!ok.ok) return;
    }
    if (status === 'archived') {
      const ok = await confirmDialog({
        title: `Lưu trữ trường "${school.name}"?`,
        body: 'Trường ẩn khỏi danh sách thường, không ai trong trường vào được. Dữ liệu giữ nguyên, mở lại được.',
        confirmLabel: 'Lưu trữ',
        danger: true,
        input: { label: 'Gõ tên trường để xác nhận', value: '', required: true },
      });
      if (!ok.ok) return;
      if (ok.value.trim() !== school.name)
        return toast('Tên gõ lại chưa khớp, chưa lưu trữ.', 'error');
    }
    const r = await api('PATCH', `/sys/schools/${sid}`, { status });
    if (!r.ok) return toast(r.message, 'error');
    reload();
    if (status !== 'active') onClose();
  };
  const removeOps = async (p: OpsPerson) => {
    if ((ops?.people.length ?? 0) <= 1)
      return toast(
        'Trường phải còn ít nhất một người Vận hành. Thêm người khác trước khi gỡ.',
        'error',
      );
    const ok = await confirmDialog({
      title: `Gỡ ${p.name} khỏi Vận hành?`,
      body: 'Chỉ bỏ vai Vận hành ở trường này; tài khoản vẫn còn.',
      confirmLabel: 'Gỡ',
      danger: true,
    });
    if (!ok.ok) return;
    const r = await api('DELETE', `/sys/schools/${sid}/ops/${p.id}`);
    if (!r.ok) return toast(r.message, 'error');
    done();
  };
  const reset = async (p: OpsPerson) => {
    const ok = await confirmDialog({
      title: `Đặt lại mật khẩu cho ${p.name}?`,
      body: 'Tạo một liên kết dùng một lần (hết hạn sau 3 ngày). Mật khẩu cũ vẫn dùng được tới khi người này đặt mật khẩu mới.',
      confirmLabel: 'Tạo liên kết',
    });
    if (!ok.ok) return;
    const r = await api<{ token: string }>('POST', `/sys/users/${p.id}/reset`);
    if (!r.ok) return toast(r.message, 'error');
    await showLink(
      'Liên kết đặt lại mật khẩu',
      `Gửi cho ${p.name} <${p.email}>. App chưa gửi email.`,
      `${location.origin}/#/dat-lai/${r.data.token}`,
    );
  };
  const cancelInvite = async (i: OpsInvite) => {
    const r = await api('DELETE', `/sys/schools/${sid}/invites/${encodeURIComponent(i.id)}`);
    if (!r.ok) {
      toast(r.message, 'error');
      return false;
    }
    done();
    return true;
  };
  const resend = async (i: OpsInvite) => {
    if (!(await cancelInvite(i))) return;
    const r = await api<{ invites: { token: string }[] }>('POST', '/sys/invites', {
      email: i.email,
      name: i.name,
      opsSchools: [sid],
    });
    if (!r.ok) return toast(r.message, 'error');
    done();
    if (r.data.invites[0])
      await showLink(
        'Lời mời Vận hành',
        `Gửi link cho ${i.email} (hết hạn sau 7 ngày, dùng một lần).`,
        inviteLink(r.data.invites[0].token),
      );
  };
  const inactive = school.status !== 'active';
  return (
    <Drawer
      title={
        <span className="acc-row">
          {school.name}{' '}
          <Badge tone={school.status === 'active' ? 'ok' : 'warn'}>
            {STATUS_NAME[school.status] ?? school.status}
          </Badge>
        </span>
      }
      label={`Trường ${school.name}`}
      onClose={onClose}
      testId="school-detail"
    >
      {ops && ops.people.length === 0 && (
        <p className="acc-warn" data-testid="school-no-ops">
          Chưa có người Vận hành. Thêm để giáo viên bắt đầu dùng.
        </p>
      )}
      <Card title="Thông tin">
        {editing === null ? (
          <p className="acc-row">
            <span>
              Tên trường: <b>{school.name}</b>
            </span>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="school-rename"
              onClick={() => setEditing(school.name)}
            >
              Sửa tên
            </button>
          </p>
        ) : (
          <p className="acc-row">
            <input
              className="ui-input"
              value={editing}
              autoFocus
              aria-label="Tên trường"
              data-testid="school-rename-input"
              onChange={(e) => setEditing(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void rename();
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  setEditing(null);
                }
              }}
            />
            <button type="button" className="ui-btn ui-btn--primary" onClick={() => void rename()}>
              Lưu
            </button>
          </p>
        )}
        <p className="acc-muted">
          Tạo ngày {new Date(school.createdAt).toLocaleDateString('vi-VN')}
        </p>
      </Card>
      <Card
        title="Người Vận hành"
        actions={
          !inactive && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="school-ops-add"
              onClick={() => setAdding(true)}
            >
              + Thêm người Vận hành
            </button>
          )
        }
      >
        {failed && (
          <p className="acc-warn">
            Không tải được người Vận hành.{' '}
            <button type="button" className="ui-btn ui-btn--line" onClick={load}>
              Thử lại
            </button>
          </p>
        )}
        {!ops && !failed && <p className="acc-muted">Đang tải…</p>}
        {ops && (
          <ul className="acc-list">
            {ops.people.map((p) => (
              <li key={p.id} className="acc-row" data-testid="school-ops">
                <Avatar name={p.name} userId={p.id} size={28} />
                <span>
                  {p.name} <span className="acc-muted">{p.email}</span>
                </span>
                <Badge>{kindOf(p.authKind)}</Badge>
                <span className="acc-actions">
                  {p.authKind === 'password' && (
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      onClick={() => void reset(p)}
                    >
                      Đặt lại mật khẩu
                    </button>
                  )}
                  {!inactive && (
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      data-testid="school-ops-remove"
                      onClick={() => void removeOps(p)}
                    >
                      Gỡ
                    </button>
                  )}
                </span>
              </li>
            ))}
            {ops.invites.map((i) => (
              <li key={i.id} className="acc-row" data-testid="school-invite">
                <span>
                  {i.name || i.email} <span className="acc-muted">{i.email}</span>
                </span>
                <Badge tone="warn">Mời chờ</Badge>
                <span className="acc-actions">
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    onClick={() => void resend(i)}
                  >
                    Gửi lại
                  </button>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="school-invite-cancel"
                    onClick={() => void cancelInvite(i)}
                  >
                    Hủy
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Số liệu (chỉ số đếm)">
        <p>
          {school.classes} lớp · {school.teachers} giáo viên · {school.students} học sinh ·{' '}
          {school.week} buổi tuần này
        </p>
        <p className="acc-muted">Admin không mở dữ liệu học sinh của trường (K4).</p>
      </Card>
      <Card title="Vùng nguy hiểm">
        {inactive ? (
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="school-reopen"
            onClick={() => void setStatus('active')}
          >
            Mở lại trường
          </button>
        ) : (
          <>
            <p className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--danger-line"
                data-testid="school-lock"
                onClick={() => void setStatus('locked')}
              >
                Khóa trường…
              </button>
              <span className="acc-muted">
                Tạm dừng: không ai trong trường vào được; mở lại bất cứ lúc nào.
              </span>
            </p>
            <p className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--danger-line"
                data-testid="school-archive"
                onClick={() => void setStatus('archived')}
              >
                Lưu trữ…
              </button>
              <span className="acc-muted">
                Cất khỏi danh sách thường; gõ lại tên trường để xác nhận.
              </span>
            </p>
          </>
        )}
      </Card>
      {adding && ops && (
        <AddOps
          school={school}
          exclude={ops.people.map((p) => p.id)}
          onClose={() => setAdding(false)}
          onDone={() => {
            setAdding(false);
            done();
          }}
        />
      )}
    </Drawer>
  );
}

function AddOps({
  school,
  exclude,
  onClose,
  onDone,
}: {
  school: SchoolRow;
  exclude: string[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [who, setWho] = useState<OpsChoice>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!who || busy) return;
    setBusy(true);
    if ('userId' in who) {
      const r = await api('POST', `/sys/schools/${school.id}/ops`, { userId: who.userId });
      setBusy(false);
      if (!r.ok) return toast(r.message, 'error');
      toast('Đã thêm người Vận hành.');
      return onDone();
    }
    const r = await api<{ existing: boolean; invites: { token: string }[] }>(
      'POST',
      '/sys/invites',
      {
        email: who.email,
        name: who.name,
        opsSchools: [school.id],
      },
    );
    setBusy(false);
    if (!r.ok) return toast(r.message, 'error');
    if (r.data.invites[0])
      await showLink(
        'Lời mời Vận hành',
        `Gửi link cho ${who.email} (hết hạn sau 7 ngày, dùng một lần).`,
        inviteLink(r.data.invites[0].token),
      );
    else toast(`${who.email} đã có tài khoản: đã giao Vận hành.`);
    onDone();
  };
  return (
    <Drawer
      title={`Thêm người Vận hành cho ${school.name}`}
      onClose={onClose}
      testId="school-ops-dialog"
      footer={
        <>
          <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
            Thôi
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!who || busy}
            data-testid="school-ops-submit"
            onClick={() => void submit()}
          >
            Thêm
          </button>
        </>
      }
    >
      <OpsPicker exclude={exclude} onChange={setWho} />
    </Drawer>
  );
}

/* ---------- Danh sách ---------- */

export function Schools() {
  const [list, setList] = useState<SchoolRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Status | null>('active');
  const [noOps, setNoOps] = useState(false);
  const [sort, setSort] = useState<SortId>('name');
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const load = useCallback((signal?: AbortSignal) => {
    void api<SchoolRow[]>('GET', '/sys/schools', undefined, {}, signal).then((r) => {
      if (signal?.aborted) return;
      setFailed(!r.ok);
      if (r.ok) setList(r.data);
    });
  }, []);
  useEffect(() => {
    const ac = new AbortController();
    load(ac.signal);
    return () => ac.abort();
  }, [load]);
  const count = (s: Status) => (list ?? []).filter((x) => x.status === s).length;
  const noOpsCount = (list ?? []).filter((x) => x.status === 'active' && x.ops.length === 0).length;
  const shown = useMemo(() => {
    const needle = fold(q.trim());
    const rows = (list ?? []).filter(
      (s) =>
        (status === null || s.status === status) &&
        (!noOps || s.ops.length === 0) &&
        (!needle || fold(s.name).includes(needle)),
    );
    return rows.sort((a, b) =>
      sort === 'new'
        ? b.createdAt - a.createdAt
        : sort === 'students'
          ? b.students - a.students
          : a.name.localeCompare(b.name, 'vi'),
    );
  }, [list, q, status, noOps, sort]);
  const open = list?.find((s) => s.id === openId) ?? null;
  const act = async (s: SchoolRow, next: Status) => {
    const r = await api('PATCH', `/sys/schools/${s.id}`, { status: next });
    if (!r.ok) return toast(r.message, 'error');
    load();
  };
  const active = (list ?? []).filter((s) => s.status === 'active');
  return (
    <>
      <div className="acc-row acc-row--between">
        <p className="acc-muted" data-testid="sys-school-sum">
          {list
            ? `${active.length} trường đang hoạt động · ${active.reduce((t, s) => t + s.classes, 0)} lớp · ${active.reduce((t, s) => t + s.students, 0)} học sinh · ${active.reduce((t, s) => t + s.week, 0)} buổi tuần này (chỉ số đếm, Admin không mở dữ liệu học sinh)`
            : ' '}
        </p>
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          data-testid="school-new"
          onClick={() => setCreating(true)}
        >
          + Tạo trường
        </button>
      </div>
      <Card title={list ? `Trường (${shown.length})` : 'Trường'} testId="sys-school-table">
        <div className="acc-row">
          <input
            className="ui-input"
            placeholder="Tìm theo tên trường"
            aria-label="Tìm theo tên trường"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            data-testid="sys-school-q"
          />
          {(['active', 'locked', 'archived'] as const).map((s) => (
            <button
              key={s}
              type="button"
              className={status === s ? 'ui-btn ui-btn--primary' : 'ui-btn ui-btn--line'}
              aria-pressed={status === s}
              onClick={() => setStatus(status === s ? null : s)}
            >
              {STATUS_NAME[s]} {list ? count(s) : ''}
            </button>
          ))}
          {noOpsCount > 0 && (
            <button
              type="button"
              className={noOps ? 'ui-btn ui-btn--primary' : 'ui-btn ui-btn--line'}
              aria-pressed={noOps}
              data-testid="sys-school-noops"
              onClick={() => setNoOps(!noOps)}
            >
              Chưa có người Vận hành {noOpsCount}
            </button>
          )}
          <label className="acc-row">
            <span className="acc-muted">Sắp xếp</span>
            <select
              className="ui-input ops-table__filter"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortId)}
            >
              {SORTS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {failed && (
          <p className="acc-warn">
            Không tải được danh sách trường.{' '}
            <button type="button" className="ui-btn ui-btn--line" onClick={() => load()}>
              Thử lại
            </button>
          </p>
        )}
        {!list && !failed && <p className="acc-muted">Đang tải…</p>}
        {list && list.length === 0 && (
          <Empty
            title="Chưa có trường nào"
            hint="Tạo trường đầu tiên và chọn người Vận hành."
            action={
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                onClick={() => setCreating(true)}
              >
                + Tạo trường đầu tiên
              </button>
            }
          />
        )}
        {list && list.length > 0 && shown.length === 0 && (
          <Empty title="Không có trường khớp bộ lọc" />
        )}
        {shown.length > 0 && (
          <div className="acc-scroll">
            <table className="acc-table">
              <thead>
                <tr>
                  <th>Trường</th>
                  <th>Người Vận hành</th>
                  <th>Lớp</th>
                  <th>Giáo viên</th>
                  <th>Học sinh</th>
                  <th>Trạng thái</th>
                  <th aria-label="Thao tác" />
                </tr>
              </thead>
              <tbody>
                {shown.map((s) => (
                  <tr
                    key={s.id}
                    data-testid="sys-school"
                    tabIndex={0}
                    aria-label={`Mở trường ${s.name}`}
                    onClick={() => setOpenId(s.id)}
                    onKeyDown={(e) => e.key === 'Enter' && setOpenId(s.id)}
                  >
                    <td>
                      <b>{s.name}</b>
                    </td>
                    <td>
                      {s.ops.length === 0 ? (
                        <Badge tone="warn">Chưa có</Badge>
                      ) : (
                        <span title={s.ops.join(', ')}>
                          {s.ops[0]}
                          {s.ops.length > 1 ? ` +${s.ops.length - 1}` : ''}
                        </span>
                      )}
                      {s.invites > 0 && (
                        <span className="acc-muted"> · {s.invites} lời mời chờ</span>
                      )}
                    </td>
                    <td className="acc-nums">{s.classes}</td>
                    <td className="acc-nums">{s.teachers}</td>
                    <td className="acc-nums">{s.students}</td>
                    <td>
                      <Badge tone={s.status === 'active' ? 'ok' : 'warn'}>
                        {STATUS_NAME[s.status] ?? s.status}
                      </Badge>
                    </td>
                    <td className="acc-actions" onClick={(e) => e.stopPropagation()}>
                      <MoreMenu label={`Thao tác trường ${s.name}`} testId="school-more">
                        <button
                          type="button"
                          className="ui-btn ui-btn--line"
                          onClick={() => setOpenId(s.id)}
                        >
                          Mở
                        </button>
                        {s.status === 'active' ? (
                          <>
                            <button
                              type="button"
                              className="ui-btn ui-btn--line"
                              onClick={() => setOpenId(s.id)}
                            >
                              Khóa hoặc lưu trữ…
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="ui-btn ui-btn--line"
                            onClick={() => void act(s, 'active')}
                          >
                            Mở lại
                          </button>
                        )}
                      </MoreMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {list && status === 'active' && count('archived') > 0 && (
          <p className="acc-muted">
            Đang ẩn {count('archived')} trường đã lưu trữ ·{' '}
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => setStatus('archived')}
            >
              Hiện
            </button>
          </p>
        )}
      </Card>
      {creating && (
        <CreateSchool
          names={(list ?? []).map((s) => s.name)}
          onClose={() => setCreating(false)}
          onDone={(id) => {
            setCreating(false);
            load();
            if (id) setOpenId(id);
          }}
        />
      )}
      {open && <SchoolDetail school={open} onClose={() => setOpenId(null)} reload={load} />}
    </>
  );
}
