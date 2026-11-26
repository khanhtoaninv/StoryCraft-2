// "Người quản" của Admin (màn 8 bản phác; bảng 12.4 hàng 1): bảng có cột vai, trạng thái, đăng nhập cuối; bấm
// hàng mở ngăn chi tiết có ô tick vai (Học vụ; Vận hành theo trường; cũng là giáo viên) và Ngừng / Mở lại tài
// khoản. Admin không xem dữ liệu học sinh (K4).
import { useState } from 'react';
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { showInviteLinks } from './AccountShell';
import { Avatar, Badge, Drawer } from './OpsKit';

export interface Person {
  id: string;
  email: string;
  name: string;
  status: string;
  admin: boolean;
  academic: boolean;
  opsSchools: string[];
  teacherSchools?: string[];
  lastLoginAt?: number | null;
}
export interface PendingInvite {
  email: string;
  name: string;
  academic: boolean;
  opsSchools: string[];
  expiresAt: number;
}

const when = (t: number | null | undefined) =>
  t ? new Date(t).toLocaleString('vi-VN') : 'chưa đăng nhập';

function RoleBadges({
  academic,
  admin,
  ops,
  teacher,
}: {
  academic: boolean;
  admin?: boolean;
  ops: string[];
  teacher?: boolean;
}) {
  return (
    <span className="acc-chips">
      {admin && <Badge tone="info">Admin</Badge>}
      {academic && <Badge tone="info">Học vụ</Badge>}
      {ops.length > 0 && <Badge>Vận hành: {ops.join(', ')}</Badge>}
      {teacher && <Badge>Giáo viên</Badge>}
      {!admin && !academic && !ops.length && !teacher && <span className="acc-muted">—</span>}
    </span>
  );
}

export function AdminPeople({
  people,
  invites,
  schools,
  me,
  reload,
}: {
  people: Person[];
  invites: PendingInvite[];
  schools: { id: string; name: string }[];
  /** Tài khoản đang đăng nhập (không tự ngừng mình). */
  me: string;
  reload: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const schoolName = (id: string) => schools.find((s) => s.id === id)?.name ?? id;
  const open = people.find((p) => p.id === openId) ?? null;

  const patch = async (p: Person, body: Record<string, unknown>, done: string) => {
    const r = await api('PATCH', `/sys/users/${p.id}`, body);
    if (!r.ok) return toast(r.message, 'error');
    toast(done);
    reload();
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
    await patch(
      p,
      { academic: on },
      on ? `${p.name} giữ vai Học vụ.` : `${p.name} thôi vai Học vụ.`,
    );
  };
  const setOps = async (p: Person, id: string, on: boolean) => {
    if (!on) {
      const ok = await confirmDialog({
        title: `Gỡ Vận hành "${schoolName(id)}" của ${p.name}?`,
        body: 'Người này mất quyền Vận hành ở trường đó ngay. Gán lại được.',
        confirmLabel: 'Gỡ vai Vận hành',
        danger: true,
      });
      if (!ok.ok) return;
    }
    const next = on ? [...p.opsSchools, id] : p.opsSchools.filter((x) => x !== id);
    await patch(p, { opsSchools: next }, `Đã lưu trường của ${p.name}.`);
  };
  const lock = async (p: Person, on: boolean) => {
    if (on) {
      const ok = await confirmDialog({
        title: `Ngừng tài khoản ${p.name}?`,
        body: 'Người này bị đăng xuất ngay và không đăng nhập được cho tới khi mở lại. Dữ liệu giữ nguyên.',
        confirmLabel: 'Ngừng tài khoản',
        danger: true,
      });
      if (!ok.ok) return;
    }
    const r = await api('POST', `/sys/users/${p.id}/lock`, { locked: on });
    if (!r.ok) return toast(r.message, 'error');
    toast(on ? `Đã ngừng ${p.name}.` : `Đã mở lại ${p.name}.`);
    reload();
  };
  const invite = async () => {
    const d = await confirmDialog({
      title: 'Mời người quản',
      fields: [
        { label: 'Họ tên', value: '' },
        { label: 'Email', value: '' },
      ],
      checksLabel: 'Vai',
      checks: [
        { label: 'Học vụ (toàn hệ thống)', checked: false },
        ...schools.map((s) => ({ label: `Vận hành: ${s.name}`, checked: false })),
      ],
      confirmLabel: 'Mời',
    });
    if (!d.ok) return;
    const [name, email] = d.values ?? [];
    const [academic, ...ops] = d.checks ?? [];
    const r = await api<{
      existing: boolean;
      invites: { name: string; email: string; token: string }[];
    }>('POST', '/sys/invites', {
      name,
      email,
      academic: !!academic,
      opsSchools: schools.filter((_, i) => ops[i]).map((s) => s.id),
    });
    if (!r.ok) return toast(r.message, 'error');
    if (r.data.existing) toast(`${email} đã có tài khoản: đã gán vai ngay.`);
    else await showInviteLinks(r.data.invites);
    reload();
  };

  return (
    <section className="acc-card">
      <div className="acc-row acc-row--between">
        <h2 className="acc-h2">Người quản</h2>
        <button type="button" className="ui-btn ui-btn--primary" onClick={() => void invite()}>
          Mời người quản
        </button>
      </div>
      <p className="acc-muted">Bấm một người để gán vai. Một người giữ được nhiều vai.</p>
      <div className="acc-scroll">
        <table className="acc-table" data-testid="sys-people">
          <thead>
            <tr>
              <th>Người</th>
              <th>Vai</th>
              <th>Trạng thái</th>
              <th>Đăng nhập cuối</th>
            </tr>
          </thead>
          <tbody>
            {people.map((p) => (
              <tr
                key={p.id}
                data-testid="sys-person"
                className="ops-row--link"
                onClick={() => setOpenId(p.id)}
              >
                <td>
                  <button type="button" className="acc-link" onClick={() => setOpenId(p.id)}>
                    {p.name}
                  </button>{' '}
                  <span className="acc-muted">{p.email}</span>
                </td>
                <td>
                  <RoleBadges
                    admin={p.admin}
                    academic={p.academic}
                    ops={p.opsSchools.map(schoolName)}
                    teacher={(p.teacherSchools ?? []).length > 0}
                  />
                </td>
                <td>
                  <Badge tone={p.status === 'active' ? 'ok' : 'bad'}>
                    {p.status === 'active' ? 'Đang dùng' : 'Đã ngừng'}
                  </Badge>
                </td>
                <td className="acc-muted">{when(p.lastLoginAt)}</td>
              </tr>
            ))}
            {invites.map((i) => (
              <tr key={i.email} className="acc-muted">
                <td>
                  {i.name} <span className="acc-muted">{i.email}</span>
                </td>
                <td>
                  <RoleBadges academic={i.academic} ops={i.opsSchools.map(schoolName)} />
                </td>
                <td>
                  <Badge tone="warn">Chờ nhận lời mời</Badge>
                </td>
                <td>—</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="acc-muted">
        Giáo viên do Vận hành mời vào từng trường; một tài khoản dùng được ở mọi trường. Admin và
        Học vụ không xem dữ liệu học sinh (K4).
      </p>
      {open && (
        <Drawer title={open.name} onClose={() => setOpenId(null)} testId="sys-person-drawer">
          <div className="enroll-head">
            <Avatar name={open.name} size={48} />
            <span className="ops-person__text">
              <b>{open.name}</b>
              <span className="acc-muted">{open.email}</span>
              <span className="acc-muted">Đăng nhập cuối: {when(open.lastLoginAt)}</span>
            </span>
          </div>
          <fieldset className="enroll-classes">
            <legend className="acc-h3">Vai</legend>
            <label className="enroll-pick">
              <input
                type="checkbox"
                checked={open.academic}
                onChange={(e) => void setAcademic(open, e.target.checked)}
              />
              <span className="enroll-pick__name">Học vụ</span>
              <span className="acc-muted">toàn hệ thống</span>
            </label>
            {schools.map((s) => (
              <label key={s.id} className="enroll-pick">
                <input
                  type="checkbox"
                  checked={open.opsSchools.includes(s.id)}
                  onChange={(e) => void setOps(open, s.id, e.target.checked)}
                />
                <span className="enroll-pick__name">Vận hành</span>
                <span className="acc-muted">{s.name}</span>
              </label>
            ))}
            <label className="enroll-pick">
              <input
                type="checkbox"
                checked={(open.teacherSchools ?? []).length > 0}
                disabled={!open.opsSchools.length && !(open.teacherSchools ?? []).length}
                onChange={(e) =>
                  void patch(
                    open,
                    { teacher: e.target.checked },
                    e.target.checked
                      ? `${open.name} cũng là giáo viên.`
                      : `${open.name} thôi vai giáo viên.`,
                  )
                }
              />
              <span className="enroll-pick__name">Cũng là giáo viên</span>
              <span className="acc-muted">ở các trường mình Vận hành</span>
            </label>
          </fieldset>
          {open.id !== me && (
            <div className="acc-row">
              {open.status === 'active' ? (
                <button
                  type="button"
                  className="ui-btn ui-btn--danger-line"
                  onClick={() => void lock(open, true)}
                >
                  Ngừng tài khoản…
                </button>
              ) : (
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => void lock(open, false)}
                >
                  Mở lại
                </button>
              )}
            </div>
          )}
        </Drawer>
      )}
    </section>
  );
}
