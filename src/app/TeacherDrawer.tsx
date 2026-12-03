// Ngăn chi tiết giáo viên (màn 12 bản phác; Q2: ngăn bên để sửa và gán vai, trang riêng giữ để xem lịch): họ
// tên, số điện thoại, trạng thái; vai theo lớp (Chủ nhiệm; Dạy thay theo buổi hoặc khoảng ngày) với Gán / Gỡ;
// Ngừng / Mở lại; Xóa chỉ khi chưa dạy buổi nào (hỏi).
import { useState } from 'react';
import { api } from '../core/apiClient';
import { addDays, localDate } from '../core/schedule';
import { confirmDialog, toast } from '../ui/overlay';
import { whenText } from './ClassSchedule';
import type { Journey } from './journeyTypes';
import { Avatar, Badge, Drawer, useGet } from './OpsKit';

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone?: string;
  stopped?: boolean;
  classes: string[];
  taught?: number;
}
interface Klass {
  id: string;
  name: string;
  status: string;
  homeroomId?: string | null;
}
interface Page {
  subbing: { id: string; classId: string; className: string; scheduledAt: number }[];
  counts: { week: number; month: number };
}

export function TeacherDrawer({
  sid,
  member,
  classes,
  onClose,
  onChanged,
  onStop,
  onDelete,
}: {
  sid: string;
  member: StaffMember;
  classes: Klass[];
  onClose: () => void;
  onChanged: () => void;
  onStop: (stop: boolean) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(member.name);
  const [phone, setPhone] = useState(member.phone ?? '');
  const [addClass, setAddClass] = useState('');
  const [today] = useState(() => localDate(Date.now()));
  const [sub, setSub] = useState({ classId: '', from: today, to: addDays(today, 7) });
  const [busy, setBusy] = useState(false);
  const page = useGet<Page>(`/schools/${sid}/teachers/${member.id}`);
  const open = classes.filter((c) => c.status === 'open');
  const name_ = (id: string) => classes.find((c) => c.id === id)?.name ?? '?';

  const saveInfo = async () => {
    const r = await api('PATCH', `/schools/${sid}/teachers/${member.id}`, { name, phone });
    if (!r.ok) return toast(r.message, 'error');
    toast('Đã lưu.');
    onChanged();
  };
  const setHomeroom = async (classId: string, uid: string | null) => {
    const k = classes.find((c) => c.id === classId);
    const other = k?.homeroomId && k.homeroomId !== member.id;
    const ok = await confirmDialog({
      title: uid
        ? `Giao chủ nhiệm lớp ${k?.name} cho ${member.name}?`
        : `Gỡ chủ nhiệm lớp ${k?.name}?`,
      body: uid
        ? other
          ? 'Lớp đang có chủ nhiệm khác: người đó mất quyền với lớp ngay (mỗi lớp đúng một chủ nhiệm).'
          : 'Chủ nhiệm dạy, nhập, sửa buổi và xem hồ sơ học sinh của lớp.'
        : `${member.name} mất quyền với lớp ngay. Lớp thành "chưa có chủ nhiệm".`,
      confirmLabel: uid ? 'Giao chủ nhiệm' : 'Gỡ',
      danger: !uid,
    });
    if (!ok.ok) return;
    const r = await api('PUT', `/schools/${sid}/classes/${classId}/homeroom`, { userId: uid });
    if (!r.ok) return toast(r.message, 'error');
    setAddClass('');
    onChanged();
  };
  const setSubstitute = async (classId: string, sessionId: string, uid: string | null) =>
    api('PUT', `/schools/${sid}/classes/${classId}/sessions/${sessionId}/substitute`, {
      userId: uid,
    });
  const removeSub = async (s: Page['subbing'][number]) => {
    const ok = await confirmDialog({
      title: `Gỡ dạy thay buổi ${whenText(s.scheduledAt)}?`,
      body: `Lớp ${s.className}: buổi về lại cho chủ nhiệm.`,
      confirmLabel: 'Gỡ',
      danger: true,
    });
    if (!ok.ok) return;
    const r = await setSubstitute(s.classId, s.id, null);
    if (!r.ok) return toast(r.message, 'error');
    page.load();
    onChanged();
  };
  /** Gán dạy thay mọi buổi chưa dạy của lớp trong khoảng ngày (một ngày = một buổi). */
  const addSubs = async () => {
    if (!sub.classId) return toast('Chọn lớp.', 'warn');
    if (!sub.from || !sub.to || sub.to < sub.from) return toast('Khoảng ngày không đúng.', 'warn');
    setBusy(true);
    try {
      const j = await api<Journey>('GET', `/schools/${sid}/classes/${sub.classId}/journey`);
      if (!j.ok) return toast(j.message, 'error');
      const list = j.data.sessions.filter((s) => {
        if (s.status !== 'planned' || s.scheduledAt === null) return false;
        const d = localDate(s.scheduledAt);
        return d >= sub.from && d <= sub.to;
      });
      if (!list.length) return toast('Không có buổi chưa dạy trong khoảng này.', 'warn');
      const ok = await confirmDialog({
        title: `Phân công ${member.name} dạy thay ${list.length} buổi?`,
        items: list.slice(0, 20).map((s) => whenText(s.scheduledAt)),
        confirmLabel: 'Phân công',
      });
      if (!ok.ok) return;
      for (const s of list) {
        const r = await setSubstitute(sub.classId, s.id, member.id);
        if (!r.ok) return toast(r.message, 'error');
      }
      toast(`Đã phân công ${list.length} buổi.`);
      page.load();
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer title={member.name} onClose={onClose} testId="teacher-drawer">
      <div className="enroll-head">
        <Avatar name={member.name} size={48} userId={member.id} />
        <span className="ops-person__text">
          <span className="acc-muted">{member.email}</span>
          <Badge tone={member.stopped ? 'bad' : 'ok'}>
            {member.stopped ? 'Đã ngừng' : 'Đang làm việc'}
          </Badge>
          {page.data && (
            <span className="acc-muted">
              {page.data.counts.week} buổi tuần này · đã dạy {page.data.counts.month} buổi trong 30
              ngày
            </span>
          )}
        </span>
      </div>
      <div className="ops-form-grid">
        <label className="ops-field">
          <span className="ops-field__label">Họ tên</span>
          <input
            className="ui-input"
            data-testid="teacher-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="ops-field">
          <span className="ops-field__label">Số điện thoại</span>
          <input
            className="ui-input"
            type="tel"
            data-testid="teacher-phone"
            value={phone}
            maxLength={30}
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>
        <span className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="teacher-save"
            disabled={!name.trim() || (name === member.name && phone === (member.phone ?? ''))}
            onClick={() => void saveInfo()}
          >
            Lưu thông tin
          </button>
        </span>
      </div>
      <h3 className="acc-h3">Chủ nhiệm</h3>
      <ul className="ops-list" data-testid="teacher-homeroom">
        {member.classes.map((c) => (
          <li key={c} className="gt-row">
            <span className="gt-row__name">Lớp {name_(c)}</span>
            <button
              type="button"
              className="ui-btn ui-btn--danger-line"
              onClick={() => void setHomeroom(c, null)}
            >
              Gỡ
            </button>
          </li>
        ))}
        {!member.classes.length && <li className="acc-muted">Chưa chủ nhiệm lớp nào.</li>}
      </ul>
      {!member.stopped && (
        <div className="acc-row">
          <select
            className="ui-input"
            aria-label="Lớp để giao chủ nhiệm"
            data-testid="teacher-add-class"
            value={addClass}
            onChange={(e) => setAddClass(e.target.value)}
          >
            <option value="">Chọn lớp…</option>
            {open
              .filter((c) => !member.classes.includes(c.id))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="teacher-assign"
            disabled={!addClass}
            onClick={() => void setHomeroom(addClass, member.id)}
          >
            Gán chủ nhiệm
          </button>
        </div>
      )}
      <h3 className="acc-h3">Dạy thay</h3>
      <ul className="ops-list">
        {(page.data?.subbing ?? []).map((s) => (
          <li key={s.id} className="gt-row">
            <span className="gt-row__name">
              Lớp {s.className} · {whenText(s.scheduledAt)}
            </span>
            <button
              type="button"
              className="ui-btn ui-btn--danger-line"
              onClick={() => void removeSub(s)}
            >
              Gỡ
            </button>
          </li>
        ))}
        {page.data && !page.data.subbing.length && (
          <li className="acc-muted">Không dạy thay buổi nào.</li>
        )}
      </ul>
      {!member.stopped && (
        <div className="ops-form-grid">
          <label className="ops-field">
            <span className="ops-field__label">Lớp cần dạy thay</span>
            <select
              className="ui-input"
              value={sub.classId}
              onChange={(e) => setSub({ ...sub, classId: e.target.value })}
            >
              <option value="">Chọn lớp…</option>
              {open
                .filter((c) => !member.classes.includes(c.id))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="ops-field">
            <span className="ops-field__label">Từ ngày</span>
            <input
              className="ui-input"
              type="date"
              value={sub.from}
              onChange={(e) => setSub({ ...sub, from: e.target.value })}
            />
          </label>
          <label className="ops-field">
            <span className="ops-field__label">Đến ngày</span>
            <input
              className="ui-input"
              type="date"
              value={sub.to}
              onChange={(e) => setSub({ ...sub, to: e.target.value })}
            />
          </label>
          <span className="acc-row">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={busy || !sub.classId}
              onClick={() => void addSubs()}
            >
              Gán dạy thay
            </button>
          </span>
        </div>
      )}
      <a href={`#/truong/${sid}/giao-vien/${member.id}`} data-testid="teacher-page-link">
        Xem lịch và buổi dạy
      </a>
      <div className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="teacher-stop"
          onClick={() => onStop(!member.stopped)}
        >
          {member.stopped ? 'Mở lại' : 'Ngừng'}
        </button>
        {!member.taught && (
          <button
            type="button"
            className="ui-btn ui-btn--danger-line"
            data-testid="teacher-delete"
            onClick={onDelete}
          >
            Xóa
          </button>
        )}
      </div>
    </Drawer>
  );
}
