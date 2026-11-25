// Vận hành trường (mốc 11 đợt 3, mốc 12 đợt 4; SPEC §15): khối, lớp (chủ nhiệm, giáo trình, lưu trữ), hồ sơ
// học sinh của trường, nhập học sinh từ Excel, tài khoản (mời / nhập từ Excel), đặt lại PIN trong 2 lần
// bấm, in thẻ đăng nhập. Mọi thao tác xóa đều hỏi (SPEC §8.8).
import { ScheduleEditor, ScheduleImport } from './ClassSchedule';
import { SchoolWeek } from './Today';
import { libApi } from './ctx';
import { ImportTab } from './SchoolPeople';
import { SchoolStudentList } from './StudentProfile';
import { ClassWizard, LessonGrid, SchoolOverview } from './OpsSchool';
import { Badge, DataTable, Progress, RateBadge, useGet as useGetKit } from './OpsKit';
import type { SchoolTab } from './accountRoutes';
import type { Curriculum } from '../core/serverLib';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ROLE_NAME, type SchoolRole } from '../core/apiClient';
import { checkStaffRows, checkStudentNames, type RowError } from '../core/rosterRules';
import { confirmDialog, toast } from '../ui/overlay';
import { Denied, NeedLogin, Shell, showInviteLinks } from './AccountShell';
import { go } from './accountRoutes';
import { setCardJob } from './cardsState';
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
  /** Bản 3.2 D10: vai giáo viên đã ngừng; lớp đang dạy thay; số buổi đã dạy (có buổi thì không xóa). */
  stopped?: boolean;
  subClasses?: string[];
  taught?: number;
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

export function SchoolAdmin({ sid, tab }: { sid: string; tab?: SchoolTab }) {
  return (
    <NeedLogin title="Vận hành trường">{() => <SchoolAdminIn sid={sid} tab={tab} />}</NeedLogin>
  );
}

const TAB_TITLE: Record<SchoolTab | 'home', string> = {
  home: 'Tổng quan trường',
  lop: 'Lớp',
  'hoc-sinh': 'Học sinh',
  'giao-vien': 'Giáo viên',
  lich: 'Lịch tuần',
  'giao-bai': 'Lịch và giao bài',
  nhap: 'Nhập từ Excel',
  'lap-lop': 'Lập lớp mới',
};

/** Trang trường của Vận hành: mỗi mục một địa chỉ (menu bên trái; phiên 47). */
function SchoolAdminIn({ sid, tab }: { sid: string; tab?: SchoolTab }) {
  const school = useGet<School>(`/schools/${sid}`);
  if (school.err) return <Denied title="Vận hành trường" message={school.err.message} />;
  if (!school.data) return <Shell title="Vận hành trường">Đang tải…</Shell>;
  if (!school.data.roles.includes('ops')) return <Denied title={school.data.name} />;
  const name = school.data.name;
  const t = tab ?? 'home';
  return (
    <Shell
      title={TAB_TITLE[t]}
      sub={`Vận hành: ${name}`}
      crumbs={t === 'lap-lop' ? [{ label: 'Lớp', href: `#/truong/${sid}/lop` }] : undefined}
      actions={
        t === 'lop' || t === 'home' ? (
          <a
            className="ui-btn ui-btn--primary"
            href={`#/truong/${sid}/lap-lop`}
            data-testid="class-wizard-open"
          >
            Lập lớp mới
          </a>
        ) : undefined
      }
    >
      {t === 'home' ? (
        <SchoolOverview sid={sid} />
      ) : t === 'lop' ? (
        <ClassesTab sid={sid} />
      ) : t === 'lich' ? (
        <SchoolWeek sid={sid} />
      ) : t === 'hoc-sinh' ? (
        <SchoolStudentList sid={sid} />
      ) : t === 'nhap' ? (
        <>
          <ImportTab sid={sid} schoolName={name} />
          <ScheduleImport sid={sid} />
        </>
      ) : t === 'giao-bai' ? (
        <LessonGrid sid={sid} />
      ) : t === 'lap-lop' ? (
        <ClassWizard sid={sid} />
      ) : (
        <StaffTab sid={sid} />
      )}
    </Shell>
  );
}

interface OverviewClass {
  id: string;
  done: number;
  total: number;
  attRate: number | null;
  week: number;
  next: number | null;
  live: boolean;
}

/** Mục "Lớp": khối (thêm, xóa) và bảng lớp có sĩ số, chủ nhiệm, giáo trình, tiến độ, chuyên cần 4 tuần. */
function ClassesTab({ sid }: { sid: string }) {
  const grades = useGet<Grade[]>(`/schools/${sid}/grades`);
  const classes = useGet<Klass[]>(`/schools/${sid}/classes`);
  const members = useGet<Member[]>(`/schools/${sid}/members`);
  const ov = useGetKit<{ classes: OverviewClass[] }>(`/schools/${sid}/overview`);
  const [gradeName, setGradeName] = useState('');
  const names = new Map((members.data ?? []).map((m) => [m.id, m.name]));
  const gradeOf = new Map((grades.data ?? []).map((g) => [g.id, g.name]));
  const stat = new Map((ov.data?.classes ?? []).map((c) => [c.id, c]));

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
  return (
    <>
      <section className="acc-card">
        <div className="acc-row acc-row--between">
          <h2 className="acc-h2">Khối</h2>
          <form className="acc-inline" onSubmit={(e) => void addGrade(e)}>
            <input
              className="ui-input"
              aria-label="Tên khối mới"
              placeholder="Tên khối, ví dụ Khối 3"
              value={gradeName}
              onChange={(e) => setGradeName(e.target.value)}
              required
            />
            <button type="submit" className="ui-btn ui-btn--line">
              Thêm khối
            </button>
          </form>
        </div>
        <div className="acc-chips">
          {(grades.data ?? []).length === 0 && <span className="acc-muted">Chưa có khối.</span>}
          {(grades.data ?? []).map((g) => (
            <span key={g.id} className="acc-chip">
              {g.name}
              <span className="acc-muted">
                {' '}
                · {(classes.data ?? []).filter((c) => c.gradeId === g.id).length} lớp
              </span>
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
      </section>
      <section className="acc-card">
        <h2 className="acc-h2">Lớp ({classes.data?.length ?? 0})</h2>
        <DataTable
          testId="classes-table"
          rowTestId="class-row"
          rows={classes.data ?? []}
          rowKey={(c) => c.id}
          search={(c) => `${c.name} ${names.get(c.homeroomId ?? '') ?? ''}`}
          onRow={(c) => go(`#/truong/${sid}/lop/${c.id}`)}
          initialSort={{ id: 'name', dir: 1 }}
          filters={[
            {
              id: 'grade',
              label: 'Khối',
              options: (grades.data ?? []).map((g) => ({ value: g.id, label: g.name })),
              test: (c, v) => c.gradeId === v,
            },
            {
              id: 'status',
              label: 'Trạng thái',
              options: [
                { value: 'open', label: 'Đang mở' },
                { value: 'archived', label: 'Lưu trữ' },
                { value: 'nohome', label: 'Chưa có chủ nhiệm' },
              ],
              test: (c, v) => (v === 'nohome' ? !c.homeroomId : c.status === v),
            },
          ]}
          empty={
            <p className="acc-muted">
              Chưa có lớp. Bấm "Lập lớp mới" (góc trên) để lập lớp theo 4 bước.
            </p>
          }
          cols={[
            {
              id: 'name',
              label: 'Lớp',
              sort: (c) => c.name,
              render: (c) => (
                <a href={`#/truong/${sid}/lop/${c.id}`}>
                  <b>{c.name}</b>
                </a>
              ),
            },
            {
              id: 'grade',
              label: 'Khối',
              sort: (c) => gradeOf.get(c.gradeId ?? '') ?? '',
              render: (c) => gradeOf.get(c.gradeId ?? '') ?? '—',
            },
            {
              id: 'students',
              label: 'Sĩ số',
              sort: (c) => c.students,
              align: 'right',
              render: (c) => c.students,
            },
            {
              id: 'homeroom',
              label: 'Chủ nhiệm',
              sort: (c) => names.get(c.homeroomId ?? '') ?? '',
              render: (c) =>
                c.homeroomId ? (
                  (names.get(c.homeroomId) ?? '?')
                ) : (
                  <Badge tone="warn">Chưa có</Badge>
                ),
            },
            {
              id: 'cur',
              label: 'Giáo trình',
              render: (c) =>
                c.curricula.length ? (
                  `${c.curricula.length} nhánh`
                ) : (
                  <Badge tone="warn">Chưa gán</Badge>
                ),
            },
            {
              id: 'progress',
              label: 'Tiến độ buổi',
              sort: (c) =>
                stat.get(c.id)?.total ? stat.get(c.id)!.done / stat.get(c.id)!.total : null,
              render: (c) => {
                const x = stat.get(c.id);
                return x && x.total ? (
                  <Progress value={x.done} max={x.total} />
                ) : (
                  <span className="acc-muted">Chưa có lịch</span>
                );
              },
            },
            {
              id: 'att',
              label: 'Chuyên cần 4 tuần',
              sort: (c) => stat.get(c.id)?.attRate ?? null,
              render: (c) => <RateBadge value={stat.get(c.id)?.attRate ?? null} />,
            },
            {
              id: 'status',
              label: 'Trạng thái',
              sort: (c) => c.status,
              render: (c) =>
                c.status === 'archived' ? (
                  <Badge>Lưu trữ</Badge>
                ) : c.live || stat.get(c.id)?.live ? (
                  <Badge tone="info">Đang dạy</Badge>
                ) : (
                  <Badge tone="ok">Đang mở</Badge>
                ),
            },
            {
              id: 'act',
              label: '',
              render: (c) => (
                <span className="acc-actions">
                  <a className="ui-btn ui-btn--line" href={`#/truong/${sid}/lop/${c.id}`}>
                    Mở
                  </a>
                </span>
              ),
            },
          ]}
        />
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
    // Bản 3.2 D10: thêm một giáo viên: email đã có tài khoản thì vào trường ngay, chưa có thì tạo lời mời.
    if (rows.length === 1 && rows[0].role === 'teacher') {
      const t = await api<{
        existing: boolean;
        name?: string;
        invites: { name: string; email: string; token: string }[];
      }>('POST', `/schools/${sid}/teachers`, rows[0]);
      if (!t.ok) {
        toast(t.message, 'error');
        return false;
      }
      members.load();
      invites.load();
      if (t.data.existing)
        toast(`${t.data.name ?? rows[0].email} đã có tài khoản: đã thêm làm giáo viên.`);
      else await showInviteLinks(t.data.invites);
      return true;
    }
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
  // Bản 3.2 D10: Vận hành sửa, ngừng, xóa tài khoản giáo viên. Xóa luôn hỏi; đã có buổi dạy thì chỉ ngừng.
  const editTeacher = async (m: Member) => {
    const d = await confirmDialog({
      title: `Sửa giáo viên ${m.name}`,
      fields: [{ label: 'Họ tên', value: m.name }],
      confirmLabel: 'Lưu',
    });
    if (!d.ok) return;
    const r = await api('PATCH', `/schools/${sid}/teachers/${m.id}`, { name: d.values?.[0] ?? '' });
    if (!r.ok) return toast(r.message, 'error');
    toast('Đã lưu.');
    members.load();
  };
  const stopTeacher = async (m: Member, stop: boolean) => {
    if (stop) {
      const ok = await confirmDialog({
        title: `Ngừng giáo viên ${m.name}?`,
        body: 'Người này không vào được lớp của trường nữa. Lớp họ chủ nhiệm thành "chưa có chủ nhiệm"; buổi chưa dạy được phân dạy thay bỏ phân công. Lịch sử dạy giữ nguyên; mở lại được.',
        confirmLabel: 'Ngừng',
        danger: true,
      });
      if (!ok.ok) return;
    }
    const r = await api('POST', `/schools/${sid}/teachers/${m.id}/stop`, { stopped: stop });
    if (!r.ok) return toast(r.message, 'error');
    toast(stop ? `${m.name} đã ngừng.` : `${m.name} dạy lại được.`);
    members.load();
  };
  const deleteTeacher = async (m: Member) => {
    const ok = await confirmDialog({
      title: `Xóa giáo viên ${m.name}?`,
      body: 'Người này chưa dạy buổi nào ở trường. Xóa thì bỏ vai giáo viên ở trường này; không hoàn tác được.',
      confirmLabel: 'Xóa',
      danger: true,
    });
    if (!ok.ok) return;
    const r = await api('DELETE', `/schools/${sid}/teachers/${m.id}`);
    if (!r.ok) return toast(r.message, 'error');
    toast(`Đã xóa ${m.name}.`);
    members.load();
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
              <th>Dạy thay</th>
              <th>Trạng thái</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(members.data ?? []).map((m) => (
              <tr key={m.id} data-testid="member-row">
                <td>
                  {m.roles.includes('teacher') ? (
                    <a href={`#/truong/${sid}/giao-vien/${m.id}`} data-testid="staff-open">
                      {m.name}
                    </a>
                  ) : (
                    m.name
                  )}
                </td>
                <td>{m.email}</td>
                <td>
                  {[...m.roles.map((r) => ROLE_NAME[r]), ...(m.stopped ? ['Giáo viên'] : [])].join(
                    ', ',
                  )}
                </td>
                <td>{m.classes.map((c) => classNames.get(c) ?? '?').join(', ') || '—'}</td>
                <td>
                  {(m.subClasses ?? []).map((c) => classNames.get(c) ?? '?').join(', ') || '—'}
                </td>
                <td data-testid="member-status">{m.stopped ? 'Đã ngừng' : 'Đang làm việc'}</td>
                <td className="acc-actions">
                  {(m.roles.includes('teacher') || m.stopped) && (
                    <>
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        onClick={() => void editTeacher(m)}
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        data-testid="teacher-stop"
                        onClick={() => void stopTeacher(m, !m.stopped)}
                      >
                        {m.stopped ? 'Mở lại' : 'Ngừng'}
                      </button>
                      {!m.taught && (
                        <button
                          type="button"
                          className="ui-btn ui-btn--danger-line"
                          data-testid="teacher-delete"
                          onClick={() => void deleteTeacher(m)}
                        >
                          Xóa
                        </button>
                      )}
                    </>
                  )}
                  {m.roles.includes('ops') && !m.roles.includes('teacher') && !m.stopped && (
                    <button
                      type="button"
                      className="ui-btn ui-btn--danger-line"
                      onClick={() => void remove(m)}
                    >
                      Gỡ khỏi trường
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {(invites.data ?? []).map((i) => (
              <tr key={`inv-${i.email}-${i.role}`} data-testid="member-invited">
                <td>{i.name}</td>
                <td>{i.email}</td>
                <td>{ROLE_NAME[i.role]}</td>
                <td>—</td>
                <td>—</td>
                <td>Chờ nhận lời mời</td>
                <td />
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
                    {/* Bản 3.2 D3: không xóa học sinh; ngừng học ở mục Học sinh. */}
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

/**
 * Phần Vận hành của trang một lớp (phiên 47: trang lớp chung ở `ClassHub`): `settings` = chủ nhiệm, giáo
 * trình, lịch tuần, lưu trữ; `students` = thêm học sinh (hồ sơ trường, gõ tên, Excel), bảng PIN / in thẻ.
 */
export function ClassAdmin({
  sid,
  cid,
  part,
  onChange,
}: {
  sid: string;
  cid: string;
  part: 'settings' | 'students';
  onChange?: () => void;
}) {
  const school = useGet<School>(`/schools/${sid}`);
  const list = useGet<{
    classId: string;
    className: string;
    students: Student[];
  }>(`/schools/${sid}/classes/${cid}/students`);
  const members = useGet<Member[]>(`/schools/${sid}/members`);
  const classes = useGet<Klass[]>(`/schools/${sid}/classes`);
  const grades = useGet<Grade[]>(`/schools/${sid}/grades`);
  const [preview, setPreview] = useState<{
    names: string[];
    lines: number[];
    errors: RowError[];
  } | null>(null);
  const [one, setOne] = useState('');
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [pool, setPool] = useState<{ id: string; name: string; classes: string[] }[]>([]);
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

  if (school.err || list.err) return <p className="acc-msg">{(school.err ?? list.err)!.message}</p>;
  if (!school.data || !list.data) return <p className="acc-muted">Đang tải…</p>;
  if (!school.data.roles.includes('ops')) return null;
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
    onChange?.();
    onChange?.();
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
    onChange?.();
  };
  /** Ghi các nhánh giáo trình của lớp (mỗi giáo trình một nhánh, một nhánh mặc định). */
  const saveBranches = async (list: { curriculumId: string; isDefault: boolean }[]) => {
    const r = await api('PUT', `/schools/${sid}/classes/${cid}/curricula`, { curricula: list });
    if (!r.ok) return toast(r.message, 'error');
    classes.load();
    onChange?.();
    await checkShort();
  };
  /** S2b: giáo trình ngắn hơn lịch thì báo và đề nghị (thêm buổi Ôn tập / gán giáo trình tiếp). */
  const checkShort = async () => {
    const j = await api<{
      sessions: { status: string; lesson: { kind: string; items: { ref: string | null }[] } }[];
    }>('GET', `/schools/${sid}/classes/${cid}/journey`);
    if (!j.ok) return;
    const empty = j.data.sessions.filter(
      (x) =>
        x.status === 'planned' && x.lesson.kind === 'auto' && x.lesson.items.some((i) => !i.ref),
    ).length;
    if (!empty) return;
    const d = await confirmDialog({
      title: `Giáo trình ngắn hơn lịch: ${empty} buổi chưa có bài`,
      body: 'Gán thêm giáo trình tiếp theo (thêm nhánh ở trên), hoặc đổi các buổi chưa có bài thành Ôn tập. Học vụ cũng có thể bổ sung bài vào giáo trình.',
      confirmLabel: `Đổi ${empty} buổi sang Ôn tập`,
      cancelLabel: 'Để sau',
    });
    if (!d.ok) return;
    const r = await api('POST', `/schools/${sid}/classes/${cid}/review-fill`, { count: empty });
    if (!r.ok) return toast(r.message, 'error');
    toast('Đã đổi sang Ôn tập.');
    onChange?.();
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
    onChange?.();
    list.load();
  };
  // S0: đổi khối, xóa lớp nằm ở Cài đặt lớp (không còn ở bảng danh sách lớp).
  const setGrade = async (g: string) => {
    const r = await api('PATCH', `/schools/${sid}/classes/${cid}`, { gradeId: g || null });
    if (!r.ok) return toast(r.message, 'error');
    classes.load();
    onChange?.();
  };
  const removeClass = async () => {
    const ok = await confirmDialog({
      title: `Xóa lớp "${data.className}"?`,
      body: 'Lớp bị xóa hẳn, không khôi phục được. Muốn giữ để xem lại thì "Lưu trữ lớp".',
      items: [
        `${data.students.length} học sinh rời lớp (hồ sơ vẫn ở trường)`,
        'Buổi chưa dạy và lịch của lớp bị xóa; buổi đã dạy giữ lại',
      ],
      confirmLabel: 'Xóa lớp',
      danger: true,
    });
    if (!ok.ok) return;
    const r = await api('DELETE', `/schools/${sid}/classes/${cid}`);
    if (!r.ok) return toast(r.message, 'error');
    toast(`Đã xóa lớp ${data.className}.`);
    go(`#/truong/${sid}/lop`);
  };
  // Bản 3.2 đợt 4: "+ Thêm học sinh" mở danh sách tick, ghi qua cùng đường với mục Học sinh (gán lớp từ hôm
  // nay). Chuyển lớp, bảo lưu, ngừng học chỉ làm ở mục Học sinh.
  const addPicked = async () => {
    if (!picked.length) return;
    const r = await api<{ added: number }>('POST', `/schools/${sid}/enroll`, {
      studentIds: picked,
      classId: cid,
    });
    if (!r.ok) return toast(r.message, 'error');
    toast(`Đã thêm ${r.data.added} em vào lớp.`);
    setPicked([]);
    setPicking(false);
    list.load();
    classes.load();
    onChange?.();
  };

  if (part === 'students')
    return (
      <>
        {!archived && (
          <section className="acc-card">
            <h2 className="acc-h2">Thêm học sinh</h2>
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              data-testid="class-add-students"
              onClick={() => setPicking((v) => !v)}
            >
              + Thêm học sinh
            </button>
            {picking && (
              <div className="acc-group" data-testid="class-add-list">
                <ul className="acc-list">
                  {pool
                    .filter((p) => !p.classes.includes(cid))
                    .map((p) => (
                      <li key={p.id}>
                        <label className="acc-inline">
                          <input
                            type="checkbox"
                            checked={picked.includes(p.id)}
                            onChange={(e) =>
                              setPicked((x) =>
                                e.target.checked ? [...x, p.id] : x.filter((y) => y !== p.id),
                              )
                            }
                          />
                          {p.name}
                        </label>
                      </li>
                    ))}
                </ul>
                <button
                  type="button"
                  className="ui-btn ui-btn--primary"
                  disabled={!picked.length}
                  onClick={() => void addPicked()}
                >
                  Thêm {picked.length} em
                </button>
              </div>
            )}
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
        <StudentTable
          sid={sid}
          schoolName={school.data.name}
          manage
          data={data}
          reload={list.load}
        />
      </>
    );
  return (
    <>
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
                disabled={archived || !cls}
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
      <ScheduleEditor sid={sid} cid={cid} disabled={archived} onSaved={() => onChange?.()} />
      <section className="acc-card" data-testid="class-grade">
        <h2 className="acc-h2">Khối</h2>
        <select
          className="ui-input"
          aria-label={`Khối của lớp ${data.className}`}
          value={cls?.gradeId ?? ''}
          disabled={archived}
          onChange={(e) => void setGrade(e.target.value)}
        >
          <option value="">—</option>
          {(grades.data ?? []).map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </section>
      <section className="acc-card" data-testid="class-danger">
        <h2 className="acc-h2">Lưu trữ hoặc xóa lớp</h2>
        <span className="acc-row">
          {!archived && (
            <button
              type="button"
              className="ui-btn ui-btn--danger-line"
              onClick={() => void archive(true)}
            >
              Lưu trữ lớp…
            </button>
          )}
          <button
            type="button"
            className="ui-btn ui-btn--danger-line"
            data-testid="class-delete"
            onClick={() => void removeClass()}
          >
            Xóa lớp…
          </button>
        </span>
      </section>
    </>
  );
}
