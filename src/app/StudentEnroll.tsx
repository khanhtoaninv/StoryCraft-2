// Xếp lớp ở mục Học sinh (mốc 12 bản 3.2 đợt 4; SPEC §15 bản 3.2; KIEN-TRUC 12.8 D3). Chỉ làm ở đây (trang
// Lớp chỉ xem và "+ Thêm học sinh" gọi cùng đường).
// - Bảng phụ Gán lớp: trái là danh sách học sinh có tìm và ô tick, phải là lớp đích (em mới có "+ Mới"); không
//   cho chọn lớp mà mọi em đang chọn đã học; em đã ở lớp đích không gửi lên.
// - Chuyển lớp: một em, trái là lớp cũ ("Chuyển đi"), phải là lớp mới ("+ Mới từ <ngày>").
// - Bảo lưu / Ngừng học / Mở lại: chọn lớp bằng nút chọn (một lớp hoặc tất cả), ngày bằng ô chọn ngày, lý do;
//   Ngừng học hỏi xác nhận; Bảo lưu có "Ngày quay lại" (để trống được).
// - Ngăn chi tiết: phụ huynh, các lớp kèm nút riêng, yêu cầu chờ duyệt, lịch sử xếp lớp, ghi chú giáo viên.
// Không có nút xóa học sinh.
import { useState } from 'react';
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { Avatar, Badge, dateTimeText, Drawer, useGet } from './OpsKit';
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
  birth?: string;
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dm = (date: string) => date.split('-').reverse().slice(0, 2).join('/');
const norm = (t: string) =>
  t.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

/** Bảng phụ hai bảng: Gán lớp (`from` trống) hoặc Chuyển lớp (một em, từ lớp `from`). */
export function EnrollPanel({
  sid,
  students,
  all,
  classes,
  from,
  onClose,
  onDone,
}: {
  sid: string;
  students: EnrollStudent[];
  /** Mọi học sinh của trường: Gán lớp tick thêm được ngay trong bảng. */
  all?: EnrollStudent[];
  classes: EnrollKlass[];
  from?: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const isMove = !!from;
  // Lớp đích hợp lệ: đang mở, khác lớp cũ, và còn ít nhất một em đang chọn chưa học lớp đó.
  const open = classes.filter(
    (c) =>
      c.status === 'open' &&
      c.id !== from &&
      (!students.length || students.some((s) => !s.classes.includes(c.id))),
  );
  const [target, setTarget] = useState('');
  const to = open.some((c) => c.id === target) ? target : (open[0]?.id ?? '');
  const [date, setDate] = useState(today());
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState(() => new Set(students.map((s) => s.id)));
  const [q, setQ] = useState('');
  const [noClass, setNoClass] = useState(false);
  const dest = useGet<{ students: { id: string; name: string }[] }>(
    to ? `/schools/${sid}/classes/${to}/students` : null,
  );
  const old = useGet<{ students: { id: string; name: string }[] }>(
    from ? `/schools/${sid}/classes/${from}/students` : null,
  );
  const pool = isMove
    ? students
    : (all ?? students).filter((s) => s.status !== 'stopped' || sel.has(s.id));
  const have = new Set((dest.data?.students ?? []).map((s) => s.id));
  const inTarget = (s: EnrollStudent) => have.has(s.id) || s.classes.includes(to);
  const picked = isMove ? students : pool.filter((s) => sel.has(s.id));
  const fresh = to ? picked.filter((s) => !inTarget(s)) : [];
  // 0.12.43: em đã ở lớp đích không hiện để chọn (trừ em đang tick sẵn: vẫn hiện kèm nhãn để biết vì sao không gán).
  const shown = pool.filter(
    (s) =>
      (!q.trim() || norm(s.name).includes(norm(q.trim()))) &&
      (!noClass || !s.classes.length) &&
      (!to || !inTarget(s) || sel.has(s.id)),
  );
  const byId = new Map((all ?? students).map((s) => [s.id, s]));
  /** Nhãn trạng thái của em trong lớp đích (bảng phải). */
  const destTag = (id: string) => {
    const s = byId.get(id);
    if (!s) return null;
    if (s.status === 'paused' || s.classStatus?.[to] === 'paused')
      return <Badge tone="warn">Bảo lưu</Badge>;
    if (s.pending?.length) return <Badge tone="info">Chờ chuyển</Badge>;
    const other = s.classes.filter((c) => c !== to);
    return other.length ? (
      <span className="acc-muted">cũng học {other.map((c) => name(c)).join(', ')}</span>
    ) : null;
  };
  const name = (id: string) => classes.find((c) => c.id === id)?.name ?? '?';
  const toggle = (id: string) => {
    const n = new Set(sel);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    setSel(n);
  };
  const submit = async () => {
    if (!to) return toast('Chọn lớp.', 'warn');
    if (!date) return toast('Chọn ngày hiệu lực.', 'warn');
    setBusy(true);
    try {
      if (isMove) {
        for (const s of fresh) {
          const r = await api<{ status: string }>(
            'POST',
            `/schools/${sid}/classes/${from}/transfers`,
            { studentId: s.id, toClass: to, date },
          );
          if (!r.ok) return toast(r.message, 'error');
          toast(
            r.data.status === 'pending'
              ? `Đã đăng ký chuyển ${s.name}: chờ Vận hành duyệt.`
              : `${s.name} chuyển sang ${name(to)} từ ${dm(date)}.`,
          );
        }
      } else {
        const r = await api<{ added: number }>('POST', `/schools/${sid}/enroll`, {
          studentIds: fresh.map((s) => s.id),
          classId: to,
          date,
        });
        if (!r.ok) return toast(r.message, 'error');
        toast(`Đã gán ${r.data.added} em vào ${name(to)} từ ${dm(date)}.`);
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
        isMove
          ? `Chuyển lớp: ${students[0]?.name ?? ''}`
          : picked.length
            ? `Gán lớp: ${picked
                .slice(0, 3)
                .map((s) => s.name)
                .join(', ')}${picked.length > 3 ? ` và ${picked.length - 3} em` : ''}`
            : 'Gán lớp'
      }
      onClose={onClose}
      testId="enroll-panel"
      wide
    >
      {!open.length && (
        <p role="alert" data-testid="enroll-none">
          {isMove
            ? 'Không còn lớp đang mở nào khác để chuyển.'
            : 'Các em đang chọn đã học mọi lớp đang mở.'}
        </p>
      )}
      <div className="acc-inline">
        <label className="acc-field">
          <span>{isMove ? 'Lớp mới' : 'Lớp'}</span>
          <select
            className="ui-input"
            aria-label="Lớp đích"
            data-testid="enroll-target"
            value={to}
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
          <h3 className="acc-h3">
            {isMove ? `Lớp cũ: ${name(from!)}` : `Học sinh cần gán (đã tick ${picked.length})`}
          </h3>
          {!isMove && (
            <div className="acc-row">
              <input
                className="ui-input"
                type="search"
                placeholder="Tìm học sinh…"
                aria-label="Tìm học sinh cần gán"
                data-testid="enroll-search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <button
                type="button"
                className="ui-btn ui-btn--line"
                aria-pressed={noClass}
                data-testid="enroll-noclass"
                onClick={() => setNoClass(!noClass)}
              >
                Chưa có lớp
              </button>
            </div>
          )}
          <ul className="acc-list enroll-list" data-testid="enroll-left">
            {isMove
              ? (old.data?.students ?? []).map((s) => (
                  <li key={s.id}>
                    {students.some((x) => x.id === s.id) ? (
                      <>
                        <s>{s.name}</s> <Badge tone="warn">Chuyển đi</Badge>
                      </>
                    ) : (
                      s.name
                    )}
                  </li>
                ))
              : shown.map((s) => (
                  <li key={s.id}>
                    <label className="enroll-pick" data-testid="enroll-pick">
                      <input
                        type="checkbox"
                        checked={sel.has(s.id)}
                        onChange={() => toggle(s.id)}
                      />
                      <span className="enroll-pick__name">{s.name}</span>
                      <span className="acc-muted">
                        {s.classes.length ? `đang học ${s.classes.map(name).join(', ')}` : 'chưa có lớp'}
                      </span>
                      {sel.has(s.id) && to && inTarget(s) && (
                        <Badge tone="warn">Đã ở lớp này</Badge>
                      )}
                    </label>
                  </li>
                ))}
          </ul>
        </section>
        <section className="acc-group">
          <h3 className="acc-h3" data-testid="enroll-dest-head">
            Lớp {to ? name(to) : ''}
            {dest.data && (
              <span className="acc-muted"> · hiện có {dest.data.students.length} em</span>
            )}
          </h3>
          <ul className="acc-list enroll-list" data-testid="enroll-right">
            {fresh.map((s) => (
              <li key={`new-${s.id}`} data-testid="enroll-new">
                <span className="enroll-pick__name">{s.name}</span>
                <Badge tone="ok">{isMove ? `+ Mới từ ${dm(date)}` : '+ Mới'}</Badge>
              </li>
            ))}
            {(dest.data?.students ?? []).map((s) => (
              <li key={s.id}>
                <span className="enroll-pick__name">{s.name}</span>
                {destTag(s.id)}
              </li>
            ))}
            {dest.data && !dest.data.students.length && !fresh.length && (
              <li className="acc-muted">Lớp chưa có học sinh.</li>
            )}
          </ul>
        </section>
      </div>
      <div className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          disabled={busy || !to || !fresh.length}
          data-testid="enroll-save"
          onClick={() => void submit()}
        >
          {isMove ? 'Chuyển lớp' : `Gán lớp (${fresh.length} em)`}
        </button>
        <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
          Hủy
        </button>
        <span className="acc-muted" data-testid="enroll-foot">
          {isMove
            ? 'Em rời lớp cũ từ ngày hiệu lực; lịch sử buổi cũ giữ nguyên.'
            : 'Gán thêm không làm mất lớp khác của em.'}
        </span>
      </div>
    </Drawer>
  );
}

export type StatusTo = 'paused' | 'stopped' | 'active';
const STATUS_ACTION: Record<StatusTo, string> = {
  paused: 'Bảo lưu',
  stopped: 'Ngừng học',
  active: 'Mở lại',
};

/** Bảo lưu / Ngừng học / Mở lại: một lớp hoặc tất cả (nút chọn), ngày (ô chọn ngày), lý do. */
export function StatusPanel({
  sid,
  students,
  classes,
  to,
  only,
  onClose,
  onDone,
}: {
  sid: string;
  students: EnrollStudent[];
  classes: EnrollKlass[];
  to: StatusTo;
  /** Chọn sẵn một lớp, hoặc `all`. */
  only?: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const mine = [...new Set(students.flatMap((s) => s.classes))];
  // 0.12.47: chọn sẵn khi chỉ có một lớp hợp lệ cho thao tác (Bảo lưu / Ngừng: lớp đang học; Mở lại: lớp đang
  // bảo lưu). Nhiều lớp thì không chọn sẵn: người dùng phải tự chọn để khỏi ghi nhầm.
  const paused = (k: string) => students.every((s) => s.classStatus?.[k] === 'paused');
  const fit = mine.filter((k) => (to === 'active' ? paused(k) : !paused(k)));
  const [pick, setPick] = useState(
    only ?? (fit.length === 1 ? fit[0] : mine.length === 1 ? mine[0] : ''),
  );
  const [date, setDate] = useState(today());
  const [back, setBack] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const label = STATUS_ACTION[to];
  const name = (id: string) => classes.find((c) => c.id === id)?.name ?? '?';
  const who = students.length === 1 ? students[0].name : `${students.length} em`;
  const scope = pick === 'all' ? 'tất cả các lớp' : pick ? `lớp ${name(pick)}` : '';
  const options = [...mine, ...(to === 'stopped' || mine.length > 1 ? ['all'] : [])];
  const post = (classId: string, status: StatusTo, day: string, note: string) =>
    api<{ changed: number }>('POST', `/schools/${sid}/enroll/status`, {
      studentIds: students.map((s) => s.id),
      classId,
      status,
      date: day,
      reason: note,
    });
  const submit = async () => {
    if (!pick) return toast('Chọn lớp.', 'warn');
    if (!date) return toast('Chọn ngày hiệu lực.', 'warn');
    if (to === 'paused' && back && back <= date)
      return toast('Ngày quay lại phải sau ngày bắt đầu bảo lưu.', 'warn');
    if (to === 'stopped') {
      const ok = await confirmDialog({
        title: `Ngừng học: ${who}?`,
        body: `Ngừng học ${scope} từ ngày ${dm(date)}. Hồ sơ và lịch sử không bị xóa.${
          pick === 'all' ? ' Hồ sơ chuyển thành "Đã ngừng học".' : ''
        }`,
        confirmLabel: 'Xác nhận ngừng học',
        danger: true,
      });
      if (!ok.ok) return;
    }
    setBusy(true);
    try {
      const r = await post(pick, to, date, reason);
      if (!r.ok) return toast(r.message, 'error');
      // Ngày quay lại: hẹn "đang học" từ ngày đó cho đúng các lớp vừa bảo lưu.
      if (to === 'paused' && back)
        for (const k of pick === 'all' ? mine : [pick]) {
          const r2 = await post(k, 'active', back, '');
          if (!r2.ok) return toast(r2.message, 'error');
        }
      toast(`${label}: đã ghi ${r.data.changed} lượt.`);
      onDone();
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Drawer title={`${label}: ${who}`} onClose={onClose} testId="status-panel">
      <fieldset className="enroll-classes" data-testid="status-classes">
        <legend className="acc-h3">Lớp</legend>
        {options.map((k) => {
          const st =
            students.length === 1 && k !== 'all' ? students[0].classStatus?.[k] : undefined;
          return (
            <label key={k} className="enroll-pick" data-testid="status-class">
              <input
                type="radio"
                name="status-class"
                checked={pick === k}
                onChange={() => setPick(k)}
              />
              <span className="enroll-pick__name">{k === 'all' ? 'Tất cả các lớp' : name(k)}</span>
              {st && <Badge tone={st === 'paused' ? 'warn' : 'ok'}>{STATUS_TEXT[st] ?? st}</Badge>}
            </label>
          );
        })}
        {!options.length && <p className="acc-muted">Em chưa học lớp nào.</p>}
      </fieldset>
      <div className="acc-inline">
        <label className="acc-field">
          <span>{to === 'paused' ? 'Bảo lưu từ ngày' : 'Ngày hiệu lực'}</span>
          <input
            className="ui-input"
            type="date"
            data-testid="status-date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        {to === 'paused' && (
          <label className="acc-field">
            <span>Ngày quay lại</span>
            <input
              className="ui-input"
              type="date"
              data-testid="status-back"
              aria-describedby="status-back-hint"
              value={back}
              onChange={(e) => setBack(e.target.value)}
            />
            <span className="acc-muted" id="status-back-hint" data-testid="status-back-hint">
              {back ? `Học lại từ ${dm(back)}` : 'Để trống = chưa biết ngày quay lại'}
            </span>
          </label>
        )}
      </div>
      <label className="acc-field">
        <span>Lý do</span>
        <input
          className="ui-input"
          data-testid="status-reason"
          value={reason}
          maxLength={500}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      <p className="acc-muted">
        {to === 'stopped'
          ? 'Ngừng học không xóa hồ sơ. Ngừng tất cả các lớp thì hồ sơ thành "Đã ngừng học".'
          : to === 'paused'
            ? 'Bảo lưu một lớp không ảnh hưởng lớp khác.'
            : 'Em học tiếp lớp đã chọn từ ngày hiệu lực.'}
      </p>
      <div className="acc-row">
        <button
          type="button"
          className={to === 'stopped' ? 'ui-btn ui-btn--danger-line' : 'ui-btn ui-btn--primary'}
          disabled={busy || !pick}
          data-testid="status-save"
          onClick={() => void submit()}
        >
          {label}
        </button>
        <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
          Hủy
        </button>
      </div>
    </Drawer>
  );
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
  onStatus,
  onMove,
}: {
  sid: string;
  student: EnrollStudent;
  classes: EnrollKlass[];
  onClose: () => void;
  onStatus: (to: StatusTo, only: string) => void;
  onMove: (from: string) => void;
}) {
  const hist = useGet<History>(`/schools/${sid}/students/${student.id}/history`).data;
  const rec = useGet<{ notes: { id: string; at: number; text: string; by: string }[] }>(
    `/schools/${sid}/students/${student.id}/record`,
  );
  const name = (id: string | null) => classes.find((c) => c.id === id)?.name ?? '?';
  const pending = hist?.transfers.filter((t) => t.status === 'pending') ?? [];
  return (
    <Drawer title={student.name} onClose={onClose} testId="student-drawer">
      <div className="enroll-head" data-testid="drawer-head">
        <Avatar name={student.name} size={48} />
        <dl className="ops-kv">
          <dt>Ngày sinh</dt>
          <dd>{student.birth || 'chưa ghi'}</dd>
          <dt>Phụ huynh</dt>
          <dd>{student.parent || 'chưa ghi'}</dd>
          <dt>Số liên hệ</dt>
          <dd>{student.phone || 'chưa ghi'}</dd>
        </dl>
      </div>
      {student.status === 'stopped' && <Badge tone="bad">Đã ngừng học</Badge>}
      <h3 className="acc-h3">Các lớp</h3>
      <ul className="acc-list" data-testid="drawer-classes">
        {student.classes.map((k) => {
          const paused = student.classStatus?.[k] === 'paused';
          return (
            <li key={k} className="acc-row acc-row--between">
              <span>
                {name(k)}{' '}
                <Badge tone={paused ? 'warn' : 'ok'}>{paused ? 'Bảo lưu' : 'Đang học'}</Badge>
              </span>
              <span className="acc-row">
                <button type="button" className="ui-btn ui-btn--line" onClick={() => onMove(k)}>
                  Chuyển
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => onStatus(paused ? 'active' : 'paused', k)}
                >
                  {paused ? 'Mở lại' : 'Bảo lưu'}
                </button>
              </span>
            </li>
          );
        })}
        {!student.classes.length && <li className="acc-muted">Chưa có lớp.</li>}
      </ul>
      <h3 className="acc-h3">Yêu cầu chờ duyệt</h3>
      <ul className="acc-list" data-testid="drawer-pending">
        {pending.map((t) => (
          <li key={t.id}>
            <span>
              Chuyển {name(t.fromClass)} → {name(t.toClass)} từ {dm(t.date)}
            </span>
            <span className="ops-push">
              <Badge tone="warn">Chờ Vận hành duyệt</Badge>
            </span>
          </li>
        ))}
        {!pending.length && <li className="acc-muted">Không có yêu cầu nào.</li>}
      </ul>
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
      <h3 className="acc-h3">Ghi chú giáo viên (chỉ xem)</h3>
      {rec.err && <p className="acc-muted">{rec.err.message}</p>}
      <ol className="ops-timeline" data-testid="drawer-notes">
        {(rec.data?.notes ?? []).map((n) => (
          <li key={n.id}>
            <span className="ops-timeline__meta">
              {dateTimeText(n.at)} · {n.by || 'Không rõ'}
            </span>
            <span>{n.text}</span>
          </li>
        ))}
        {rec.data && !rec.data.notes.length && <li className="acc-muted">Chưa có ghi chú.</li>}
      </ol>
      <div className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => go(`#/truong/${sid}/hs/${student.id}`)}
        >
          Sửa hồ sơ, xem portfolio
        </button>
        {student.status !== 'stopped' && (
          <button
            type="button"
            className="ui-btn ui-btn--danger-line"
            data-testid="drawer-stop-all"
            onClick={() => onStatus('stopped', 'all')}
          >
            Ngừng học tất cả các lớp
          </button>
        )}
      </div>
    </Drawer>
  );
}
