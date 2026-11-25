// Xếp lớp ở mục Học sinh (mốc 12 bản 3.2 đợt 4; SPEC §15 bản 3.2; KIEN-TRUC 12.8 D3). Chỉ làm ở đây (trang
// Lớp chỉ xem và "+ Thêm học sinh" gọi cùng đường).
// - Bảng phụ Gán lớp / Chuyển lớp: hai bảng (trái: học sinh cần gán, hoặc lớp cũ với em "Chuyển đi"; phải: lớp
//   đích, em mới có nhãn "+ Mới" / "+ Mới từ <ngày>"), ô chọn lớp, ngày hiệu lực.
// - Bảo lưu / Ngừng học: một lớp hoặc tất cả, ngày, lý do (Ngừng học hỏi xác nhận; Bảo lưu để trống ngày quay
//   lại được).
// - Ngăn chi tiết bên phải: phụ huynh, các lớp kèm Chuyển / Bảo lưu riêng, yêu cầu chờ duyệt, lịch sử xếp lớp.
// Không có nút xóa học sinh.
import { useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { Badge, Drawer, useGet } from './OpsKit';
import { go } from './accountRoutes';

export interface EnrollKlass {
  id: string;
  name: string;
  status: string;
}
export interface EnrollStudent {
  id: string;
  name: string;
  classes: string[];
  classStatus?: Record<string, string>;
  status?: string;
  pending?: { toClass: string; date: string }[];
  parent?: string;
  phone?: string;
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dm = (date: string) => date.split('-').reverse().slice(0, 2).join('/');

/** Bảng phụ hai bảng: Gán lớp (`from` trống) hoặc Chuyển lớp (một em, từ lớp `from`). */
export function EnrollPanel({
  sid,
  students,
  classes,
  from,
  onClose,
  onDone,
}: {
  sid: string;
  students: EnrollStudent[];
  classes: EnrollKlass[];
  from?: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const open = classes.filter((c) => c.status === 'open' && c.id !== from);
  const [target, setTarget] = useState(open[0]?.id ?? '');
  const [date, setDate] = useState(today());
  const [busy, setBusy] = useState(false);
  const dest = useGet<{ students: { id: string; name: string }[] }>(
    target ? `/schools/${sid}/classes/${target}/students` : null,
  );
  const old = useGet<{ students: { id: string; name: string }[] }>(
    from ? `/schools/${sid}/classes/${from}/students` : null,
  );
  const moving = new Set(students.map((s) => s.id));
  const have = new Set((dest.data?.students ?? []).map((s) => s.id));
  const isMove = !!from;
  const name = (id: string) => classes.find((c) => c.id === id)?.name ?? '?';
  const submit = async () => {
    if (!target) return toast('Chọn lớp.', 'warn');
    setBusy(true);
    try {
      if (isMove) {
        for (const s of students) {
          const r = await api<{ status: string }>(
            'POST',
            `/schools/${sid}/classes/${from}/transfers`,
            { studentId: s.id, toClass: target, date },
          );
          if (!r.ok) return toast(r.message, 'error');
          toast(
            r.data.status === 'pending'
              ? `Đã đăng ký chuyển ${s.name}: chờ Vận hành duyệt.`
              : `${s.name} chuyển sang ${name(target)} từ ${dm(date)}.`,
          );
        }
      } else {
        const r = await api<{ added: number }>('POST', `/schools/${sid}/enroll`, {
          studentIds: students.map((s) => s.id),
          classId: target,
          date,
        });
        if (!r.ok) return toast(r.message, 'error');
        toast(`Đã gán ${r.data.added} em vào ${name(target)} từ ${dm(date)}.`);
      }
      onDone();
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Drawer
      title={
        isMove ? `Chuyển lớp: ${students[0]?.name ?? ''}` : `Gán lớp cho ${students.length} em`
      }
      onClose={onClose}
      testId="enroll-panel"
      wide
    >
      <div className="acc-inline">
        <label className="acc-field">
          <span>{isMove ? 'Lớp mới' : 'Lớp'}</span>
          <select
            className="ui-input"
            aria-label="Lớp đích"
            data-testid="enroll-target"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          >
            {open.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="acc-field">
          <span>Ngày hiệu lực</span>
          <input
            className="ui-input"
            type="date"
            aria-label="Ngày hiệu lực"
            data-testid="enroll-date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
      </div>
      <div className="enroll-two" data-testid="enroll-two">
        <section className="acc-group">
          <h3 className="acc-h3">{isMove ? `Lớp cũ: ${name(from!)}` : 'Học sinh cần gán'}</h3>
          <ul className="acc-list" data-testid="enroll-left">
            {(isMove ? (old.data?.students ?? []) : students).map((s) => (
              <li key={s.id}>
                {isMove && moving.has(s.id) ? (
                  <>
                    <s>{s.name}</s> <Badge tone="warn">Chuyển đi</Badge>
                  </>
                ) : (
                  s.name
                )}
              </li>
            ))}
          </ul>
        </section>
        <section className="acc-group">
          <h3 className="acc-h3">Lớp {target ? name(target) : ''}</h3>
          <ul className="acc-list" data-testid="enroll-right">
            {(dest.data?.students ?? []).map((s) => (
              <li key={s.id}>{s.name}</li>
            ))}
            {students
              .filter((s) => !have.has(s.id))
              .map((s) => (
                <li key={`new-${s.id}`} data-testid="enroll-new">
                  {s.name} <Badge tone="ok">{isMove ? `+ Mới từ ${dm(date)}` : '+ Mới'}</Badge>
                </li>
              ))}
          </ul>
        </section>
      </div>
      <div className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          disabled={busy || !target}
          data-testid="enroll-save"
          onClick={() => void submit()}
        >
          {isMove ? 'Chuyển lớp' : 'Gán lớp'}
        </button>
        <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
          Hủy
        </button>
      </div>
    </Drawer>
  );
}

/** Bảo lưu / Ngừng học / Mở lại: một lớp hoặc tất cả, ngày, lý do. */
export async function changeStatus(
  sid: string,
  students: EnrollStudent[],
  classes: EnrollKlass[],
  to: 'paused' | 'stopped' | 'active',
  onDone: () => void,
  only?: string,
) {
  const mine = [...new Set(students.flatMap((s) => s.classes))];
  const list = only ? [only] : mine;
  const label = to === 'paused' ? 'Bảo lưu' : to === 'stopped' ? 'Ngừng học' : 'Mở lại';
  const names = list.map((id) => classes.find((c) => c.id === id)?.name ?? '?');
  const d = await confirmDialog({
    title: `${label}: ${students.length === 1 ? students[0].name : `${students.length} em`}`,
    body:
      (only
        ? `Lớp ${names[0]}.`
        : `Ghi số thứ tự lớp (${names.map((n, i) => `${i + 1}. ${n}`).join(' · ') || 'chưa có lớp'}), hoặc "tất cả".`) +
      (to === 'stopped'
        ? ' Ngừng học không xóa hồ sơ; ngừng tất cả các lớp thì hồ sơ thành "Đã ngừng học".'
        : to === 'paused'
          ? ' Bảo lưu một lớp không ảnh hưởng lớp khác. Ngày quay lại để trống được.'
          : ''),
    fields: [
      ...(only ? [] : [{ label: 'Lớp (số thứ tự hoặc "tất cả")', value: 'tất cả' }]),
      { label: 'Ngày hiệu lực (yyyy-mm-dd)', value: today() },
      { label: 'Lý do', value: '' },
    ],
    confirmLabel: label,
    danger: to === 'stopped',
  });
  if (!d.ok) return;
  const v = d.values ?? [];
  const [pick, date, reason] = only ? ['', v[0], v[1]] : v;
  let classId = only ?? 'all';
  if (!only && !/^t(ất|at)? ?c(ả|a)?$/i.test((pick ?? '').trim())) {
    const n = Number((pick ?? '').trim());
    if (!Number.isInteger(n) || n < 1 || n > list.length)
      return toast('Số thứ tự lớp không đúng.', 'warn');
    classId = list[n - 1];
  }
  const r = await api<{ changed: number }>('POST', `/schools/${sid}/enroll/status`, {
    studentIds: students.map((s) => s.id),
    classId,
    status: to,
    date,
    reason,
  });
  if (!r.ok) return toast(r.message, 'error');
  toast(`${label}: đã ghi ${r.data.changed} lượt.`);
  onDone();
}

interface History {
  rows: {
    classId: string;
    className: string;
    status: string;
    from: string;
    to: string | null;
    note: string | null;
  }[];
  transfers: {
    id: string;
    fromClass: string | null;
    toClass: string | null;
    date: string;
    status: string;
    note: string | null;
  }[];
}
const STATUS_TEXT: Record<string, string> = {
  active: 'Đang học',
  paused: 'Bảo lưu',
  stopped: 'Ngừng học',
};

/** Ngăn chi tiết bên phải của một em. */
export function StudentDrawer({
  sid,
  student,
  classes,
  onClose,
  onChanged,
  onMove,
}: {
  sid: string;
  student: EnrollStudent;
  classes: EnrollKlass[];
  onClose: () => void;
  onChanged: () => void;
  onMove: (from: string) => void;
}) {
  const [hist, setHist] = useState<History | null>(null);
  const load = () =>
    void api<History>('GET', `/schools/${sid}/students/${student.id}/history`).then(
      (r) => r.ok && setHist(r.data),
    );
  useEffect(load, [sid, student.id]);
  const name = (id: string | null) => classes.find((c) => c.id === id)?.name ?? '?';
  const done = () => {
    load();
    onChanged();
  };
  return (
    <Drawer title={student.name} onClose={onClose} testId="student-drawer">
      <p>
        Phụ huynh: {student.parent || '—'}
        {student.phone ? ` · ${student.phone}` : ''}
      </p>
      {student.status === 'stopped' && <Badge tone="bad">Đã ngừng học</Badge>}
      <h3 className="acc-h3">Các lớp</h3>
      <ul className="acc-list" data-testid="drawer-classes">
        {student.classes.map((k) => (
          <li key={k} className="acc-row">
            <span>
              {name(k)}{' '}
              {student.classStatus?.[k] === 'paused' && <Badge tone="warn">Bảo lưu</Badge>}
            </span>
            <button type="button" className="ui-btn ui-btn--line" onClick={() => onMove(k)}>
              Chuyển
            </button>
            {student.classStatus?.[k] === 'paused' ? (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => void changeStatus(sid, [student], classes, 'active', done, k)}
              >
                Mở lại
              </button>
            ) : (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => void changeStatus(sid, [student], classes, 'paused', done, k)}
              >
                Bảo lưu
              </button>
            )}
          </li>
        ))}
        {!student.classes.length && <li className="acc-muted">Chưa có lớp.</li>}
      </ul>
      {hist && hist.transfers.some((t) => t.status === 'pending') && (
        <>
          <h3 className="acc-h3">Yêu cầu chờ duyệt</h3>
          <ul className="acc-list" data-testid="drawer-pending">
            {hist.transfers
              .filter((t) => t.status === 'pending')
              .map((t) => (
                <li key={t.id}>
                  Chuyển {name(t.fromClass)} → {name(t.toClass)} từ {dm(t.date)}
                </li>
              ))}
          </ul>
        </>
      )}
      <h3 className="acc-h3">Lịch sử xếp lớp</h3>
      <ol className="ops-timeline" data-testid="drawer-history">
        {(hist?.rows ?? []).map((r, i) => (
          <li key={i}>
            <span className="ops-timeline__meta">
              {dm(r.from)}
              {r.to ? ` → ${dm(r.to)}` : ''}
            </span>
            <span>
              {r.className} · {STATUS_TEXT[r.status] ?? r.status}
              {r.note ? ` · ${r.note}` : ''}
            </span>
          </li>
        ))}
      </ol>
      <div className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => go(`#/truong/${sid}/hs/${student.id}`)}
        >
          Sửa hồ sơ, xem portfolio
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => go(`#/truong/${sid}/nhap`)}
        >
          Nhập từ file
        </button>
        {student.status !== 'stopped' && (
          <button
            type="button"
            className="ui-btn ui-btn--danger-line"
            data-testid="drawer-stop-all"
            onClick={() =>
              void changeStatus(sid, [student], classes, 'stopped', () => {
                done();
                onClose();
              })
            }
          >
            Ngừng học tất cả các lớp
          </button>
        )}
      </div>
    </Drawer>
  );
}
