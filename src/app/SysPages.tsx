// Admin chi tiết (S4 phiên 47): Trường (số đếm, đổi tên, khóa, lưu trữ, tạo trường kèm mời Vận hành), Tài khoản
// người dùng (tìm theo email / tên, trường, vai, lần đăng nhập cuối, đặt lại mật khẩu, khóa / mở khóa), Nhật ký
// hệ thống. Đặt lại mật khẩu bằng liên kết (màn công khai). Chỉ số đếm, không dữ liệu học sinh (K4).
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../core/apiClient';
import { Denied, NeedLogin, Shell } from './AccountShell';
import { type SysTab } from './accountRoutes';
import { Card, Empty } from './OpsKit';
import { showLink } from './linkDialog';
import { Schools } from './SchoolsAdmin';
import { Settings } from './SysSettings';
import { SysClasses, SysStudents, SysTeachers, SysTrash } from './SysRoster';
import { CreateUser, Users } from './UsersAdmin';

const TITLE: Record<SysTab, string> = {
  truong: 'Trường',
  'tai-khoan': 'Tài khoản người dùng',
  'giao-vien': 'Giáo viên',
  'hoc-sinh': 'Học sinh',
  lop: 'Lớp',
  'thung-rac': 'Thùng rác',
  'nhat-ky': 'Nhật ký hệ thống',
  'cai-dat': 'Cài đặt',
};
const dt = (t: number | null) => (t ? new Date(t).toLocaleString('vi-VN') : '—');

export { showLink };

/** Giáo viên: danh sách các trường; "+ Tạo giáo viên" mở form tạo tài khoản (chọn trường làm giáo viên). */
function TeachersTab() {
  const [creating, setCreating] = useState(false);
  const [rev, setRev] = useState(0);
  return (
    <>
      <SysTeachers key={rev} onCreate={() => setCreating(true)} />
      {creating && (
        <CreateUser
          title="Tạo giáo viên"
          onClose={() => setCreating(false)}
          onDone={() => {
            setCreating(false);
            setRev((v) => v + 1);
          }}
          onOpenEmail={() => setCreating(false)}
        />
      )}
    </>
  );
}

export function SysPages({ tab }: { tab: SysTab }) {
  return (
    <NeedLogin title={TITLE[tab]}>
      {(me) =>
        !me.user.sysAdmin ? (
          <Denied title={TITLE[tab]} />
        ) : (
          <Shell title={TITLE[tab]} crumbs={[{ label: 'Hệ thống', href: '#/he-thong' }]}>
            {tab === 'truong' && <Schools />}
            {tab === 'tai-khoan' && <Users meId={me.user.id} />}
            {tab === 'giao-vien' && <TeachersTab />}
            {tab === 'hoc-sinh' && <SysStudents />}
            {tab === 'lop' && <SysClasses />}
            {tab === 'thung-rac' && <SysTrash />}
            {tab === 'nhat-ky' && <SysLog />}
            {tab === 'cai-dat' && <Settings />}
          </Shell>
        )
      }
    </NeedLogin>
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
  'user.create': 'tạo tài khoản',
  'user.temp': 'cấp lại mật khẩu tạm cho',
  'user.lock': 'khóa tài khoản',
  'user.unlock': 'mở khóa tài khoản',
  'user.profile': 'sửa hồ sơ của',
  'admin.act': 'làm việc trong trường',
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
