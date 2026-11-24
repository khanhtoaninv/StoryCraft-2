// Điều hành trường (mốc 11 đợt 3, mốc 12 đợt 4; SPEC §15): khối, lớp (chủ nhiệm, giáo trình, lưu trữ), hồ sơ
// học sinh của trường, nhập học sinh từ Excel, tài khoản (mời / nhập từ Excel), đặt lại PIN trong 2 lần
// bấm, in thẻ đăng nhập. Mọi thao tác xóa đều hỏi (SPEC §8.8).
import { ClassFiles } from './ClassFiles';
import { ScheduleEditor, ScheduleImport, SessionList } from './ClassSchedule';
import { SchoolWeek } from './Today';
import { libApi } from './ctx';
import { ImportTab, StudentsTab } from './SchoolPeople';
import type { Curriculum } from '../core/serverLib';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ROLE_NAME, type SchoolRole } from '../core/apiClient';
import { checkStaffRows, checkStudentNames, type RowError } from '../core/rosterRules';
import { confirmDialog, toast } from '../ui/overlay';
import { NeedLogin, Shell, showInviteLinks } from './AccountShell';
import { go } from './accountRoutes';
import { setCardJob } from './cardsState';
import { ConsentPanel } from './ConsentPanel';
import {
  downloadCsv,
  readTable,
  STAFF_TEMPLATE,
  staffRowsFrom,
  STUDENT_TEMPLATE,
  studentNamesFrom,
} from './rosterImport';

interface School {
  id: string;
  name: string;
  roles: SchoolRole[];
}
interface Grade {
  id: string;
  name: string;
}
interface Klass {
  id: string;
  name: string;
  gradeId: string | null;
  students: number;
  teachers: string[];
  homeroomId: string | null;
  status: 'open' | 'archived';
  curricula: { branchId: string; curriculumId: string; isDefault: boolean }[];
  live: boolean;
}
interface Member {
  id: string;
  email: string;
  name: string;
  roles: SchoolRole[];
  classes: string[];
}
interface Invite {
  email: string;
  name: string;
  role: SchoolRole;
  expiresAt: number;
}
export interface Student {
  id: string;
  name: string;
  locked: boolean;
}
interface Made {
  id: string;
  name: string;
  pin: string;
}

const errorsOf = (r: { extra: Record<string, unknown> }) =>
  (r.extra.errors as RowError[] | undefined) ?? [];

/** Lấy dữ liệu một đường GET, kèm hàm tải lại. */
function useGet<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState<{ status: number; message: string } | null>(null);
  const load = useCallback(() => {
    if (!path) return;
    void api<T>('GET', path).then((r) => {
      if (r.ok) {
        setData(r.data);
        setErr(null);
      } else setErr({ status: r.status, message: r.message });
    });
  }, [path]);
  useEffect(load, [load]);
  return { data, err, load };
}

function Denied({ title, message }: { title: string; message?: string }) {
  return (
    <Shell title={title}>
      <p className="acc-msg" data-testid="denied">
        {message ?? 'Bạn không có quyền mở trang này.'}
      </p>
    </Shell>
  );
}

export function SchoolAdmin({ sid }: { sid: string }) {
  return <NeedLogin title="Điều hành trường">{() => <SchoolAdminIn sid={sid} />}</NeedLogin>;
}

function SchoolAdminIn({ sid }: { sid: string }) {
  const school = useGet<School>(`/schools/${sid}`);
  const [tab, setTab] = useState<'classes' | 'week' | 'students' | 'import' | 'staff'>('classes');
  if (school.err) return <Denied title="Điều hành trường" message={school.err.message} />;
  if (!school.data) return <Shell title="Điều hành trường">Đang tải…</Shell>;
  if (!school.data.roles.includes('ops')) return <Denied title={school.data.name} />;
  return (
    <Shell title={`Điều hành: ${school.data.name}`}>
      <div className="acc-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'classes'}
          className="acc-tab"
          onClick={() => setTab('classes')}
        >
          Khối và lớp
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'week'}
          className="acc-tab"
          onClick={() => setTab('week')}
        >
          Lịch tuần
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'students'}
          className="acc-tab"
          onClick={() => setTab('students')}
        >
          Học sinh
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'import'}
          className="acc-tab"
          onClick={() => setTab('import')}
        >
          Nhập từ Excel
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'staff'}
          className="acc-tab"
          onClick={() => setTab('staff')}
        >
          Giáo viên
        </button>
      </div>
      {tab === 'classes' ? (
        <ClassesTab sid={sid} />
      ) : tab === 'week' ? (
        <SchoolWeek sid={sid} />
      ) : tab === 'students' ? (
        <StudentsTab sid={sid} schoolName={school.data.name} />
      ) : tab === 'import' ? (
        <>
          <ImportTab sid={sid} schoolName={school.data.name} />
          <ScheduleImport sid={sid} />
        </>
      ) : (
        <StaffTab sid={sid} />
      )}
    </Shell>
  );
}

function ClassesTab({ sid }: { sid: string }) {
  const grades = useGet<Grade[]>(`/schools/${sid}/grades`);
  const classes = useGet<Klass[]>(`/schools/${sid}/classes`);
  const members = useGet<Member[]>(`/schools/${sid}/members`);
  const [gradeName, setGradeName] = useState('');
  const [className, setClassName] = useState('');
  const [gradeId, setGradeId] = useState('');
  const [homeroom, setHomeroom] = useState('');
  const names = new Map((members.data ?? []).map((m) => [m.id, m.name]));
  const teachers = (members.data ?? []).filter((m) => m.roles.includes('teacher'));
  const gradeOf = new Map((grades.data ?? []).map((g) => [g.id, g.name]));

  const addGrade = async (e: FormEvent) => {
    e.preventDefault();
    const r = await api('POST', `/schools/${sid}/grades`, { name: gradeName });
    if (!r.ok) return toast(r.message, 'error');
    setGradeName('');
    grades.load();
  };
  const removeGrade = async (g: Grade) => {
    const ok = await confirmDialog({
      title: `Xóa khối "${g.name}"?`,
      body: 'Các lớp của khối vẫn giữ, chỉ không còn thuộc khối nào.',
      confirmLabel: 'Xóa',
      danger: true,
    });
    if (!ok.ok) return;
    await api('DELETE', `/schools/${sid}/grades/${g.id}`);
    grades.load();
    classes.load();
  };
  const addClass = async (e: FormEvent) => {
    e.preventDefault();
    const r = await api<Klass>('POST', `/schools/${sid}/classes`, {
      name: className,
      gradeId: gradeId || null,
      homeroomId: homeroom || null,
    });
    if (!r.ok) return toast(r.message, 'error');
    setClassName('');
    toast(`Đã tạo lớp ${r.data.name}.`);
    classes.load();
  };
  const removeClass = async (c: Klass) => {
    const ok = await confirmDialog({
      title: `Xóa lớp "${c.name}"?`,
      body: 'Lớp bị xóa hẳn, không khôi phục được. Muốn giữ để xem lại thì "Lưu trữ" ở trang lớp.',
      items: [
        `${c.students} học sinh rời lớp (hồ sơ vẫn ở trường)`,
        'Buổi chưa dạy và lịch của lớp bị xóa; buổi đã dạy giữ lại',
      ],
      confirmLabel: 'Xóa lớp',
      danger: true,
    });
    if (!ok.ok) return;
    const r = await api('DELETE', `/schools/${sid}/classes/${c.id}`);
    if (!r.ok) return toast(r.message, 'error');
    classes.load();
  };
  const setGrade = async (c: Klass, g: string) => {
    await api('PATCH', `/schools/${sid}/classes/${c.id}`, { gradeId: g || null });
    classes.load();
  };

  return (
    <>
      <section className="acc-card">
        <h2 className="acc-h2">Khối</h2>
        <div className="acc-chips">
          {(grades.data ?? []).map((g) => (
            <span key={g.id} className="acc-chip">
              {g.name}
              <button
                type="button"
                className="acc-chip__x"
                aria-label={`Xóa khối ${g.name}`}
                onClick={() => void removeGrade(g)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <form className="acc-inline" onSubmit={(e) => void addGrade(e)}>
          <input
            className="ui-input"
            aria-label="Tên khối mới"
            placeholder="Khối 3"
            value={gradeName}
            onChange={(e) => setGradeName(e.target.value)}
            required
          />
          <button type="submit" className="ui-btn ui-btn--line">
            Thêm khối
          </button>
        </form>
      </section>
      <section className="acc-card">
        <h2 className="acc-h2">Lớp</h2>
        <form className="acc-inline" onSubmit={(e) => void addClass(e)}>
          <input
            className="ui-input"
            aria-label="Tên lớp mới"
            placeholder="3A"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            required
          />
          <select
            className="ui-input"
            aria-label="Khối của lớp mới"
            value={gradeId}
            onChange={(e) => setGradeId(e.target.value)}
          >
            <option value="">(Không thuộc khối)</option>
            {(grades.data ?? []).map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
          <select
            className="ui-input"
            aria-label="Chủ nhiệm của lớp mới"
            value={homeroom}
            onChange={(e) => setHomeroom(e.target.value)}
          >
            <option value="">(Chưa có chủ nhiệm)</option>
            {teachers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <button type="submit" className="ui-btn ui-btn--primary">
            Thêm lớp
          </button>
        </form>
        <table className="acc-table" data-testid="classes-table">
          <thead>
            <tr>
              <th>Lớp</th>
              <th>Khối</th>
              <th>Học sinh</th>
              <th>Chủ nhiệm</th>
              <th>Trạng thái</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(classes.data ?? []).map((c) => (
              <tr key={c.id} data-testid="class-row">
                <td>
                  <a href={`#/truong/${sid}/lop/${c.id}`}>{c.name}</a>
                </td>
                <td>
                  <select
                    className="ui-input"
                    aria-label={`Khối của lớp ${c.name}`}
                    value={c.gradeId ?? ''}
                    onChange={(e) => void setGrade(c, e.target.value)}
                  >
                    <option value="">—</option>
                    {(grades.data ?? []).map((g) => (
                      <option key={g.id} value={g.id}>
                        {gradeOf.get(g.id)}
                      </option>
                    ))}
                  </select>
                </td>
                <td>{c.students}</td>
                <td>{c.homeroomId ? (names.get(c.homeroomId) ?? '?') : '—'}</td>
                <td>{c.status === 'archived' ? 'Lưu trữ' : 'Đang mở'}</td>
                <td className="acc-actions">
                  <a className="ui-btn ui-btn--line" href={`#/truong/${sid}/lop/${c.id}`}>
                    Học sinh
                  </a>
                  <button
                    type="button"
                    className="ui-btn ui-btn--danger-line"
                    onClick={() => void removeClass(c)}
                  >
                    Xóa
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

/** Bảng xem trước khi nhập: dòng lỗi tô đỏ, có số dòng theo tệp. */
function Preview({
  cols,
  rows,
  lines,
  errors,
}: {
  cols: string[];
  rows: string[][];
  lines: number[];
  errors: RowError[];
}) {
  const bad = new Map(errors.map((e) => [e.row, e.message]));
  return (
    <div className="acc-preview" data-testid="import-preview">
      {errors.length > 0 && (
        <p className="acc-msg" role="alert" data-testid="import-errors">
          {errors.length} dòng lỗi, chưa lưu gì. Sửa tệp rồi chọn lại:
        </p>
      )}
      <table className="acc-table">
        <thead>
          <tr>
            <th>Dòng</th>
            {cols.map((c) => (
              <th key={c}>{c}</th>
            ))}
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              className={bad.has(lines[i]) ? 'acc-bad' : undefined}
              data-testid="preview-row"
            >
              <td className="acc-muted">{lines[i]}</td>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
              <td className="acc-bad__msg">{bad.get(lines[i]) ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StaffTab({ sid }: { sid: string }) {
  const members = useGet<Member[]>(`/schools/${sid}/members`);
  const invites = useGet<Invite[]>(`/schools/${sid}/invites`);
  const classes = useGet<Klass[]>(`/schools/${sid}/classes`);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<SchoolRole>('teacher');
  const [preview, setPreview] = useState<{
    rows: { name: string; email: string; role: string }[];
    lines: number[];
    errors: RowError[];
  } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const classNames = new Map((classes.data ?? []).map((c) => [c.id, c.name]));

  const sendInvites = async (rows: { name: string; email: string; role: string }[]) => {
    const r = await api<{ invites: { name: string; email: string; token: string }[] }>(
      'POST',
      `/schools/${sid}/invites`,
      { rows },
    );
    if (!r.ok) {
      toast(errorsOf(r)[0]?.message ?? r.message, 'error');
      return false;
    }
    invites.load();
    await showInviteLinks(r.data.invites);
    return true;
  };
  const inviteOne = async (e: FormEvent) => {
    e.preventDefault();
    if (await sendInvites([{ name, email, role }])) {
      setName('');
      setEmail('');
    }
  };
  const pick = async (f: File) => {
    try {
      const t = staffRowsFrom(await readTable(f));
      if (t.missing.length)
        return toast(`Tệp thiếu cột: ${t.missing.join(', ')} (dòng tiêu đề).`, 'error');
      setPreview({
        rows: t.rows,
        lines: t.lines,
        errors: checkStaffRows(t.rows).errors.map((x) => ({ ...x, row: t.lines[x.row - 1] })),
      });
    } catch (err) {
      toast((err as Error).message || 'Không đọc được tệp.', 'error');
    }
  };
  const remove = async (m: Member) => {
    const ok = await confirmDialog({
      title: `Gỡ ${m.name} khỏi trường?`,
      body: 'Tài khoản vẫn còn, chỉ không còn thuộc trường này. Lớp người này chủ nhiệm thành "chưa có chủ nhiệm".',
      confirmLabel: 'Gỡ',
      danger: true,
    });
    if (!ok.ok) return;
    const r = await api('DELETE', `/schools/${sid}/members/${m.id}`);
    if (!r.ok) return toast(r.message, 'error');
    members.load();
  };

  return (
    <>
      <section className="acc-card">
        <h2 className="acc-h2">Người trong trường</h2>
        <table className="acc-table" data-testid="members-table">
          <thead>
            <tr>
              <th>Họ tên</th>
              <th>Email</th>
              <th>Vai trò</th>
              <th>Chủ nhiệm lớp</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(members.data ?? []).map((m) => (
              <tr key={m.id}>
                <td>{m.name}</td>
                <td>{m.email}</td>
                <td>{m.roles.map((r) => ROLE_NAME[r]).join(', ')}</td>
                <td>{m.classes.map((c) => classNames.get(c) ?? '?').join(', ') || '—'}</td>
                <td className="acc-actions">
                  <button
                    type="button"
                    className="ui-btn ui-btn--danger-line"
                    onClick={() => void remove(m)}
                  >
                    Gỡ khỏi trường
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(invites.data ?? []).length > 0 && (
          <>
            <h3 className="acc-h3">Đang chờ nhận lời mời</h3>
            <ul className="acc-list" data-testid="pending-invites">
              {invites.data!.map((i) => (
                <li key={i.email + i.role}>
                  {i.name} · {i.email} · {ROLE_NAME[i.role]}{' '}
                  <span className="acc-muted">
                    (hết hạn {new Date(i.expiresAt).toLocaleDateString('vi-VN')})
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <section className="acc-card">
        <h2 className="acc-h2">Mời người vào trường</h2>
        <form className="acc-inline" onSubmit={(e) => void inviteOne(e)}>
          <input
            className="ui-input"
            aria-label="Họ tên người được mời"
            placeholder="Họ tên"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            className="ui-input"
            type="email"
            aria-label="Email người được mời"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <select
            className="ui-input"
            aria-label="Vai trò"
            value={role}
            onChange={(e) => setRole(e.target.value as SchoolRole)}
          >
            {(Object.keys(ROLE_NAME) as SchoolRole[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_NAME[r]}
              </option>
            ))}
          </select>
          <button type="submit" className="ui-btn ui-btn--primary">
            Tạo link mời
          </button>
        </form>
        <div className="acc-inline">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => file.current?.click()}
          >
            Nhập danh sách giáo viên (Excel / CSV)…
          </button>
          <button
            type="button"
            className="acc-link"
            onClick={() => downloadCsv('mau-giao-vien.csv', STAFF_TEMPLATE)}
          >
            Tải tệp mẫu
          </button>
          <input
            ref={file}
            type="file"
            hidden
            accept=".xlsx,.csv"
            data-testid="staff-file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void pick(f);
            }}
          />
        </div>
        {preview && (
          <>
            <Preview
              cols={['Họ tên', 'Email', 'Vai trò']}
              rows={preview.rows.map((r) => [r.name, r.email, r.role || 'Giáo viên'])}
              lines={preview.lines}
              errors={preview.errors}
            />
            <div className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                disabled={preview.errors.length > 0 || !preview.rows.length}
                onClick={() => void sendInvites(preview.rows).then((ok) => ok && setPreview(null))}
              >
                Tạo {preview.rows.length} link mời
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => setPreview(null)}
              >
                Bỏ
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}

/** Mở trang in thẻ cho các học sinh vừa có PIN mới. */
function printCards(schoolId: string, schoolName: string, className: string, students: Made[]) {
  setCardJob({ schoolId, schoolName, className, students });
  go('#/the');
}

/** Bảng học sinh của một lớp: dùng ở trang lớp (quản trị trường) và Lớp của tôi (giáo viên). */
export function StudentTable({
  sid,
  schoolName,
  manage,
  data,
  reload,
}: {
  sid: string;
  schoolName: string;
  manage: boolean;
  data: { classId: string; className: string; students: Student[] };
  reload: () => void;
}) {
  const [fresh, setFresh] = useState<Record<string, string>>({});
  // Đặt lại PIN (K3): bấm "Đặt lại PIN" rồi "Đặt lại" trong hộp hỏi = 2 lần bấm; PIN mới hiện ngay.
  const resetPin = async (s: Student) => {
    const ok = await confirmDialog({
      title: `Đặt lại PIN cho ${s.name}?`,
      body: 'PIN cũ không dùng được nữa. PIN mới hiện ngay để đọc cho học sinh hoặc in thẻ.',
      confirmLabel: 'Đặt lại',
    });
    if (!ok.ok) return;
    const r = await api<Made>('POST', `/schools/${sid}/students/${s.id}/pin`);
    if (!r.ok) return toast(r.message, 'error');
    setFresh((f) => ({ ...f, [s.id]: r.data.pin }));
    reload();
  };
  const rename = async (s: Student) => {
    const d = await confirmDialog({
      title: 'Đổi tên học sinh',
      input: { label: 'Họ tên', value: s.name },
      confirmLabel: 'Lưu',
    });
    if (!d.ok) return;
    const r = await api('PATCH', `/schools/${sid}/students/${s.id}`, { name: d.value });
    if (!r.ok) return toast(r.message, 'error');
    reload();
  };
  const remove = async (s: Student) => {
    const ok = await confirmDialog({
      title: `Xóa học sinh ${s.name}?`,
      body: 'Hồ sơ học sinh bị xóa khỏi trường (mọi lớp), không khôi phục được. Chỉ đổi lớp thì dùng "Chuyển lớp" ở thẻ Học sinh.',
      confirmLabel: 'Xóa',
      danger: true,
    });
    if (!ok.ok) return;
    await api('DELETE', `/schools/${sid}/students/${s.id}`);
    reload();
  };
  const reprintAll = async () => {
    const ok = await confirmDialog({
      title: `In lại thẻ cả lớp ${data.className}?`,
      body: 'PIN chỉ lưu dạng băm nên không đọc lại được: in lại là đặt PIN mới cho cả lớp. PIN cũ hết dùng được.',
      confirmLabel: 'Đặt PIN mới và in',
    });
    if (!ok.ok) return;
    const r = await api<{ students: Made[] }>(
      'POST',
      `/schools/${sid}/classes/${data.classId}/pins`,
    );
    if (!r.ok) return toast(r.message, 'error');
    printCards(sid, schoolName, data.className, r.data.students);
  };
  const freshList = data.students
    .filter((s) => fresh[s.id])
    .map((s) => ({ ...s, pin: fresh[s.id] }));

  return (
    <section className="acc-card">
      <div className="acc-row acc-row--between">
        <h2 className="acc-h2">Học sinh ({data.students.length})</h2>
        <span className="acc-row">
          {freshList.length > 0 && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => printCards(sid, schoolName, data.className, freshList)}
            >
              In thẻ PIN mới ({freshList.length})
            </button>
          )}
          {data.students.length > 0 && (
            <button type="button" className="ui-btn ui-btn--line" onClick={() => void reprintAll()}>
              In lại thẻ cả lớp…
            </button>
          )}
        </span>
      </div>
      <table className="acc-table" data-testid="students-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Họ tên</th>
            <th>PIN</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {data.students.map((s, i) => (
            <tr key={s.id} data-testid="student-row">
              <td className="acc-muted">{i + 1}</td>
              <td>{s.name}</td>
              <td>
                {fresh[s.id] ? (
                  <b className="acc-code" data-testid="new-pin">
                    {fresh[s.id]}
                  </b>
                ) : s.locked ? (
                  <span className="acc-warn">Đang khóa 1 phút</span>
                ) : (
                  <span className="acc-muted">••••</span>
                )}
              </td>
              <td className="acc-actions">
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => void resetPin(s)}
                >
                  Đặt lại PIN
                </button>
                {manage && (
                  <>
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      onClick={() => void rename(s)}
                    >
                      Đổi tên
                    </button>
                    <button
                      type="button"
                      className="ui-btn ui-btn--danger-line"
                      onClick={() => void remove(s)}
                    >
                      Xóa
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function ClassPage({ sid, cid }: { sid: string; cid: string }) {
  return <NeedLogin title="Lớp">{() => <ClassPageIn sid={sid} cid={cid} />}</NeedLogin>;
}

function ClassPageIn({ sid, cid }: { sid: string; cid: string }) {
  const school = useGet<School>(`/schools/${sid}`);
  const list = useGet<{
    classId: string;
    className: string;
    students: Student[];
  }>(`/schools/${sid}/classes/${cid}/students`);
  const members = useGet<Member[]>(`/schools/${sid}/members`);
  const classes = useGet<Klass[]>(`/schools/${sid}/classes`);
  const [preview, setPreview] = useState<{
    names: string[];
    lines: number[];
    errors: RowError[];
  } | null>(null);
  const [one, setOne] = useState('');
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [pool, setPool] = useState<{ id: string; name: string; classes: string[] }[]>([]);
  const [sessionsKey, setSessionsKey] = useState(0);
  const file = useRef<HTMLInputElement>(null);
  const cls = classes.data?.find((c) => c.id === cid);
  useEffect(() => {
    void libApi()
      ?.curricula()
      .then(setCurricula, () => setCurricula([]));
    void api<{ id: string; name: string; classes: string[] }[]>(
      'GET',
      `/schools/${sid}/students`,
    ).then((r) => r.ok && setPool(r.data));
  }, [sid, cid]);

  if (school.err || list.err)
    return <Denied title="Lớp" message={(school.err ?? list.err)!.message} />;
  if (!school.data || !list.data) return <Shell title="Lớp">Đang tải…</Shell>;
  if (!school.data.roles.includes('ops')) return <Denied title="Lớp" />;
  const data = list.data;
  const existing = data.students.map((s) => s.name);

  const save = async (names: string[]) => {
    const r = await api<{ students: Made[] }>('POST', `/schools/${sid}/classes/${cid}/students`, {
      names,
    });
    if (!r.ok) {
      const errs = errorsOf(r);
      // Máy chủ đánh số theo thứ tự trong danh sách; đổi sang số dòng của tệp.
      if (errs.length && preview)
        setPreview({
          ...preview,
          errors: errs.map((x) => ({ ...x, row: preview.lines[x.row - 1] ?? x.row })),
        });
      toast(errs[0]?.message ?? r.message, 'error');
      return;
    }
    setPreview(null);
    setOne('');
    list.load();
    classes.load();
    const n = r.data.students.length;
    const p = await confirmDialog({
      title: `Đã thêm ${n} học sinh`,
      body: 'PIN chỉ hiện một lần lúc này. In thẻ đăng nhập ngay để phát cho học sinh.',
      confirmLabel: `In ${n} thẻ`,
      cancelLabel: 'Để sau',
    });
    if (p.ok) printCards(sid, school.data!.name, data.className, r.data.students);
  };
  const pick = async (f: File) => {
    try {
      const t = studentNamesFrom(await readTable(f));
      if (!t.names.length) return toast('Tệp không có dòng nào.', 'error');
      setPreview({ ...t, errors: checkStudentNames(t.names, existing, t.lines) });
    } catch (err) {
      toast((err as Error).message || 'Không đọc được tệp.', 'error');
    }
  };
  const archived = cls?.status === 'archived';
  const teacherList = (members.data ?? []).filter((m) => m.roles.includes('teacher'));
  const homeroomName = teacherList.find((m) => m.id === cls?.homeroomId)?.name;
  /** Đổi chủ nhiệm (đúng 1 người): giáo viên cũ mất quyền với lớp ngay. */
  const setHomeroom = async (uid: string) => {
    const next = teacherList.find((m) => m.id === uid);
    const ok = await confirmDialog({
      title: next ? `Giao chủ nhiệm cho ${next.name}?` : 'Bỏ chủ nhiệm của lớp?',
      body: homeroomName
        ? `${homeroomName} mất quyền với lớp ngay (dạy, xem hồ sơ học sinh). Dạy thay phân công theo buổi.`
        : 'Chủ nhiệm dạy, nhập, sửa buổi và xem hồ sơ học sinh của lớp.',
      confirmLabel: next ? 'Giao chủ nhiệm' : 'Bỏ chủ nhiệm',
    });
    if (!ok.ok) return;
    const r = await api('PUT', `/schools/${sid}/classes/${cid}/homeroom`, { userId: uid || null });
    if (!r.ok) return toast(r.message, 'error');
    toast('Đã đổi chủ nhiệm.');
    classes.load();
  };
  /** Ghi các nhánh giáo trình của lớp (mỗi giáo trình một nhánh, một nhánh mặc định). */
  const saveBranches = async (list: { curriculumId: string; isDefault: boolean }[]) => {
    const r = await api('PUT', `/schools/${sid}/classes/${cid}/curricula`, { curricula: list });
    if (!r.ok) return toast(r.message, 'error');
    classes.load();
  };
  const branches = cls?.curricula ?? [];
  const archive = async (on: boolean) => {
    const ok = await confirmDialog(
      on
        ? {
            title: `Lưu trữ lớp ${data.className}?`,
            body: 'Lớp chỉ xem: không mở buổi, không thêm học sinh, không sửa. Hồ sơ học sinh vẫn ở trường. Mở lại được.',
            confirmLabel: 'Lưu trữ lớp',
            danger: true,
          }
        : {
            title: `Mở lại lớp ${data.className}?`,
            confirmLabel: 'Mở lại',
          },
    );
    if (!ok.ok) return;
    const r = await api('POST', `/schools/${sid}/classes/${cid}/archive`, { archived: on });
    if (!r.ok) return toast(r.message, 'error');
    classes.load();
    list.load();
  };
  const addExisting = async (stid: string) => {
    if (!stid) return;
    const r = await api('POST', `/schools/${sid}/classes/${cid}/students`, { studentIds: [stid] });
    if (!r.ok) return toast(r.message, 'error');
    list.load();
    classes.load();
  };

  return (
    <Shell title={`Lớp ${data.className}`}>
      <p>
        <a href={`#/truong/${sid}`}>← {school.data.name}</a>
      </p>
      {archived && (
        <p className="acc-warn" role="status" data-testid="class-archived">
          Lớp đã lưu trữ: chỉ xem.{' '}
          <button type="button" className="ui-btn ui-btn--line" onClick={() => void archive(false)}>
            Mở lại lớp
          </button>
        </p>
      )}
      <div className="acc-split">
        <section className="acc-card" data-testid="class-homeroom">
          <h2 className="acc-h2">Giáo viên chủ nhiệm (đúng 1 người)</h2>
          {teacherList.length ? (
            <label className="acc-inline">
              <select
                className="ui-input"
                aria-label="Giáo viên chủ nhiệm"
                value={cls?.homeroomId ?? ''}
                disabled={archived}
                onChange={(e) => void setHomeroom(e.target.value)}
              >
                <option value="">(Chưa có chủ nhiệm)</option>
                {teacherList.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="acc-muted">Trường chưa có giáo viên. Mời ở thẻ "Giáo viên".</p>
          )}
          <p className="acc-muted">
            Đổi giữa khóa: giáo viên cũ mất quyền ngay. Dạy thay phân công theo buổi.
          </p>
        </section>
        <section className="acc-card" data-testid="class-curricula">
          <h2 className="acc-h2">Giáo trình (mỗi giáo trình là một nhánh lộ trình)</h2>
          <ul className="acc-list">
            {branches.map((b, i) => (
              <li key={b.branchId} className="acc-row">
                <span className="acc-chip">Nhánh {i + 1}</span>
                <b>{curricula.find((x) => x.id === b.curriculumId)?.name ?? b.curriculumId}</b>
                <label className="ui-check acc-check">
                  <input
                    type="radio"
                    name="branch-default"
                    checked={b.isDefault}
                    disabled={archived}
                    onChange={() =>
                      void saveBranches(
                        branches.map((x) => ({
                          curriculumId: x.curriculumId,
                          isDefault: x.branchId === b.branchId,
                        })),
                      )
                    }
                  />
                  <span>Mặc định</span>
                </label>
                {!archived && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    onClick={() =>
                      void saveBranches(
                        branches
                          .filter((x) => x.branchId !== b.branchId)
                          .map((x) => ({ curriculumId: x.curriculumId, isDefault: x.isDefault })),
                      )
                    }
                  >
                    Bỏ
                  </button>
                )}
              </li>
            ))}
          </ul>
          {!archived && (
            <select
              className="ui-input"
              aria-label="Thêm giáo trình"
              value=""
              onChange={(e) =>
                e.target.value &&
                void saveBranches([
                  ...branches.map((x) => ({
                    curriculumId: x.curriculumId,
                    isDefault: x.isDefault,
                  })),
                  { curriculumId: e.target.value, isDefault: !branches.length },
                ])
              }
            >
              <option value="">Thêm giáo trình…</option>
              {curricula
                .filter((x) => !branches.some((b) => b.curriculumId === x.id))
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
          )}
        </section>
      </div>
      {!archived && (
        <section className="acc-card">
          <h2 className="acc-h2">Thêm học sinh</h2>
          <label className="acc-inline">
            <span className="acc-muted">Thêm từ hồ sơ trường</span>
            <select
              className="ui-input"
              aria-label="Thêm từ hồ sơ trường"
              value=""
              onChange={(e) => void addExisting(e.target.value)}
            >
              <option value="">Chọn học sinh…</option>
              {pool
                .filter((p) => !p.classes.includes(cid))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
          <form
            className="acc-inline"
            onSubmit={(e) => {
              e.preventDefault();
              void save([one]);
            }}
          >
            <input
              className="ui-input"
              aria-label="Họ tên học sinh mới"
              placeholder="Họ tên"
              value={one}
              onChange={(e) => setOne(e.target.value)}
              required
            />
            <button type="submit" className="ui-btn ui-btn--line">
              Thêm
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              onClick={() => file.current?.click()}
            >
              Nhập từ Excel / CSV…
            </button>
            <button
              type="button"
              className="acc-link"
              onClick={() => downloadCsv('mau-hoc-sinh.csv', STUDENT_TEMPLATE)}
            >
              Tải tệp mẫu
            </button>
            <input
              ref={file}
              type="file"
              hidden
              accept=".xlsx,.csv"
              data-testid="students-file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void pick(f);
              }}
            />
          </form>
          {preview && (
            <>
              <Preview
                cols={['Họ tên']}
                rows={preview.names.map((n) => [n])}
                lines={preview.lines}
                errors={preview.errors}
              />
              <div className="acc-row">
                <button
                  type="button"
                  className="ui-btn ui-btn--primary"
                  disabled={preview.errors.length > 0}
                  onClick={() => void save(preview.names)}
                  data-testid="import-save"
                >
                  Lưu {preview.names.length} học sinh
                </button>
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => setPreview(null)}
                >
                  Bỏ
                </button>
              </div>
            </>
          )}
        </section>
      )}
      <ScheduleEditor
        sid={sid}
        cid={cid}
        disabled={archived}
        onSaved={() => setSessionsKey((k) => k + 1)}
      />
      <SessionList
        sid={sid}
        cid={cid}
        manage={!archived}
        teach={false}
        teachers={teacherList.map((m) => ({ id: m.id, name: m.name }))}
        reloadKey={sessionsKey}
      />
      <StudentTable sid={sid} schoolName={school.data.name} manage data={data} reload={list.load} />
      {!archived && (
        <div className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--danger-line"
            onClick={() => void archive(true)}
          >
            Lưu trữ lớp…
          </button>
        </div>
      )}
      <section className="acc-card">
        <h2 className="acc-h2">Đồng ý của phụ huynh</h2>
        <ConsentPanel sid={sid} cid={cid} manage />
      </section>
      <ClassFiles sid={sid} cid={cid} />
    </Shell>
  );
}
