// Admin làm tất (0.13.15; bản phác `docs/ban-phac/admin-tai-khoan/giao-vien-hoc-sinh.html`): Giáo viên, Học sinh, Lớp
// của mọi trường và Thùng rác. Dữ liệu mỗi trường nằm ở kho riêng, nên danh sách gộp bằng cách đọc từng trường (chọn
// một trường để lọc). Chọn nhiều rồi thao tác hàng loạt; xóa là chuyển vào Thùng rác (khôi phục trong 30 ngày) và luôn
// hỏi trước; "Xóa hẳn" hỏi riêng, không hoàn lại.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { Avatar, Badge, Card, Empty } from './OpsKit';

interface SchoolLite {
  id: string;
  name: string;
  status: string;
}
interface Member {
  id: string;
  name: string;
  email: string;
  roles: string[];
  classes: string[];
  stopped?: boolean;
  taught?: number;
}
interface SchoolStudent {
  id: string;
  name: string;
  birth: string;
  classes: string[];
  status: string;
}
interface ClassLite {
  id: string;
  name: string;
  status: string;
  homeroomId?: string | null;
  studentCount?: number;
}
interface TrashRow {
  id: string;
  schoolId: string;
  schoolName: string;
  kind: 'class' | 'student' | 'teacher';
  name: string;
  deletedAt: number;
  expiresAt: number;
}

const fold = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
const KIND_NAME = { class: 'Lớp', student: 'Học sinh', teacher: 'Giáo viên' } as const;
const daysLeft = (t: number) => Math.max(0, Math.ceil((t - Date.now()) / 86_400_000));

/** Danh sách trường đang dùng (bản nhẹ: chỉ mã, tên, trạng thái). Rời màn thì hủy yêu cầu đang chờ. */
function useSchools() {
  const [schools, setSchools] = useState<SchoolLite[] | null>(null);
  useEffect(() => {
    const ac = new AbortController();
    void api<SchoolLite[]>('GET', '/sys/schools?lite=1', undefined, {}, ac.signal).then((r) => {
      if (ac.signal.aborted) return;
      setSchools(r.ok ? r.data.filter((s) => s.status !== 'deleted') : []);
    });
    return () => ac.abort();
  }, []);
  return schools;
}

/** Giá trị "Tất cả trường": đọc mọi trường (chậm khi nhiều trường, mỗi trường là một kho riêng). */
const ALL = '*';
const PICK_KEY = 'sc.sys.roster.school';

/**
 * Trường đang xem. Mặc định là trường đã chọn lần trước (còn tồn tại) hoặc trường đầu danh sách, không phải "Tất cả":
 * đọc 166 trường mất cả chục giây (0.13.19). Rỗng = chưa biết (chờ danh sách trường).
 */
function useSchoolChoice(schools: SchoolLite[] | null): [string, (v: string) => void] {
  const [picked, setPicked] = useState(() => {
    try {
      return sessionStorage.getItem(PICK_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const only = !schools
    ? ''
    : picked === ALL || schools.some((s) => s.id === picked)
      ? picked
      : (schools[0]?.id ?? ALL);
  const choose = (v: string) => {
    try {
      sessionStorage.setItem(PICK_KEY, v);
    } catch {
      /* bỏ qua */
    }
    setPicked(v);
  };
  return [only, choose];
}

/** Đọc danh sách của một trường (hoặc mọi trường) trong một lượt gọi; máy chủ gắn mã và tên trường vào từng dòng. */
function useAcross<T>(
  schools: SchoolLite[] | null,
  only: string,
  kind: 'members' | 'students' | 'classes',
  rev: number,
) {
  type Row = T & { sid: string; school: string };
  const key = `${kind}|${only}|${rev}`;
  const [res, setRes] = useState<{ key: string; rows: Row[]; failed: number } | null>(null);
  useEffect(() => {
    if (!schools || !only) return;
    const ac = new AbortController();
    const q = only === ALL ? '' : `?school=${encodeURIComponent(only)}`;
    void api<{ rows: Row[]; failed: number }>(
      'GET',
      `/sys/across/${kind}${q}`,
      undefined,
      {},
      ac.signal,
    ).then((r) => {
      if (ac.signal.aborted) return;
      setRes({ key, rows: r.ok ? r.data.rows : [], failed: r.ok ? r.data.failed : 1 });
    });
    return () => ac.abort();
  }, [schools, only, kind, rev, key]);
  // Kết quả của lần chọn trước không hiện cho lần chọn mới (đang tải thì `rows` là null).
  const cur = res && res.key === key ? res : null;
  return { rows: cur?.rows ?? null, failed: cur?.failed ?? 0 };
}

function SchoolPick({
  schools,
  value,
  onChange,
}: {
  schools: SchoolLite[] | null;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="acc-row">
      <span className="acc-muted">Trường</span>
      <select
        className="ui-input"
        value={value}
        aria-label="Trường"
        data-testid="roster-school"
        onChange={(e) => onChange(e.target.value)}
      >
        <option value={ALL}>Tất cả trường (chậm)</option>
        {(schools ?? []).map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Thanh thao tác hàng loạt: chỉ hiện khi có mục chọn. */
function BulkBar({
  n,
  noun,
  children,
  onClear,
}: {
  n: number;
  noun: string;
  children: React.ReactNode;
  onClear: () => void;
}) {
  if (!n) return null;
  return (
    <div
      className="acc-row usr-bulk"
      role="toolbar"
      aria-label="Thao tác hàng loạt"
      data-testid="roster-bulk"
    >
      <b>
        {n} {noun} đã chọn
      </b>
      {children}
      <button type="button" className="ui-btn ui-btn--line" onClick={onClear}>
        Bỏ chọn
      </button>
    </div>
  );
}

/** Hỏi trước khi chuyển vào Thùng rác (nêu số mục, tên, thời hạn khôi phục). */
async function askTrash(noun: string, names: string[]) {
  const n = names.length;
  const r = await confirmDialog({
    title: n === 1 ? `Chuyển "${names[0]}" vào Thùng rác?` : `Chuyển ${n} ${noun} vào Thùng rác?`,
    body: `${n > 1 ? `${names.slice(0, 3).join(', ')}${n > 3 ? ` và ${n - 3} mục khác` : ''} sẽ ` : 'Mục này sẽ '}biến khỏi danh sách. Dữ liệu buổi (điểm danh, sản phẩm) giữ nguyên; khôi phục được trong 30 ngày ở Thùng rác.`,
    confirmLabel: 'Chuyển vào Thùng rác',
    cancelLabel: 'Thôi',
    danger: true,
  });
  return r.ok;
}

/** Chạy một thao tác cho từng mục đã chọn, báo kết quả một lần. */
async function runEach<T>(items: T[], one: (x: T) => Promise<boolean>, done: string) {
  let ok = 0;
  for (const x of items) if (await one(x)) ok++;
  if (ok === items.length) toast(done);
  else toast(`Làm được ${ok}/${items.length} mục; còn lại bị từ chối.`, 'error');
}

function useSel() {
  const [sel, setSel] = useState<Set<string>>(new Set());
  return {
    sel,
    has: (k: string) => sel.has(k),
    toggle: (k: string) =>
      setSel((p) => {
        const n = new Set(p);
        if (n.has(k)) n.delete(k);
        else n.add(k);
        return n;
      }),
    set: (keys: string[]) => setSel(new Set(keys)),
    clear: () => setSel(new Set()),
  };
}

/* ---------- Giáo viên ---------- */

export function SysTeachers({ onCreate }: { onCreate: () => void }) {
  const schools = useSchools();
  const [only, setOnly] = useSchoolChoice(schools);
  const [q, setQ] = useState('');
  const [state, setState] = useState<'active' | 'stopped' | 'all'>('active');
  const [rev, setRev] = useState(0);
  const { rows, failed } = useAcross<Member>(
    schools,
    only,
    'members',
    rev,
  );
  const s = useSel();
  const teachers = useMemo(
    () =>
      (rows ?? [])
        .filter((m) => m.roles.includes('teacher'))
        .filter((m) => state === 'all' || (state === 'stopped') === !!m.stopped)
        .filter((m) => !q.trim() || fold(`${m.name} ${m.email}`).includes(fold(q.trim()))),
    [rows, q, state],
  );
  const key = (m: { sid: string; id: string }) => `${m.sid}:${m.id}`;
  const picked = teachers.filter((m) => s.has(key(m)));
  const reload = () => {
    s.clear();
    setRev((v) => v + 1);
  };
  const stop = async () => {
    await runEach(
      picked,
      async (m) =>
        (await api('POST', `/schools/${m.sid}/teachers/${m.id}/stop`, { stopped: true })).ok,
      'Đã ngừng dạy.',
    );
    reload();
  };
  const trash = async () => {
    if (
      !(await askTrash(
        'giáo viên',
        picked.map((m) => m.name),
      ))
    )
      return;
    await runEach(
      picked,
      async (m) => (await api('DELETE', `/schools/${m.sid}/teachers/${m.id}`)).ok,
      `Đã chuyển ${picked.length} giáo viên vào Thùng rác.`,
    );
    reload();
  };
  return (
    <>
      <div className="acc-row acc-row--between">
        <p className="acc-muted" data-testid="roster-sum">
          {rows
            ? `${teachers.length} giáo viên${failed ? ` · ${failed} trường chưa đọc được` : ''}`
            : ' '}
        </p>
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          data-testid="roster-create"
          onClick={onCreate}
        >
          + Tạo giáo viên
        </button>
      </div>
      <Card title="Giáo viên" testId="roster-teachers">
        <div className="acc-row usr-bar">
          <input
            className="ui-input"
            type="search"
            placeholder="Tìm tên hoặc email"
            aria-label="Tìm tên hoặc email"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            data-testid="roster-q"
          />
          <SchoolPick
            schools={schools}
            value={only}
            onChange={(v) => {
              setOnly(v);
              s.clear();
            }}
          />
          {(['active', 'stopped', 'all'] as const).map((k) => (
            <button
              key={k}
              type="button"
              className={state === k ? 'ui-btn ui-btn--primary' : 'ui-btn ui-btn--line'}
              aria-pressed={state === k}
              onClick={() => setState(k)}
            >
              {{ active: 'Đang dạy', stopped: 'Đã ngừng', all: 'Tất cả' }[k]}
            </button>
          ))}
        </div>
        <BulkBar n={picked.length} noun="giáo viên" onClear={s.clear}>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="roster-stop"
            onClick={() => void stop()}
          >
            Ngừng dạy
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="roster-trash"
            onClick={() => void trash()}
          >
            Chuyển vào Thùng rác…
          </button>
        </BulkBar>
        {rows && teachers.length === 0 && <Empty title="Không có giáo viên khớp bộ lọc." />}
        {teachers.length > 0 && (
          <div className="acc-scroll">
            <table className="acc-table usr-table">
              <thead>
                <tr>
                  <th style={{ width: 28 }}>
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả giáo viên đang hiện"
                      checked={picked.length === teachers.length}
                      onChange={(e) => s.set(e.target.checked ? teachers.map(key) : [])}
                    />
                  </th>
                  <th>Giáo viên</th>
                  <th>Trường</th>
                  <th>Lớp chủ nhiệm</th>
                  <th>Buổi đã dạy</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((m) => (
                  <tr
                    key={key(m)}
                    data-testid="roster-teacher"
                    className="sys-user-row"
                    tabIndex={0}
                    aria-label={`Mở trang giáo viên ${m.name}`}
                    onClick={() => (location.hash = `#/truong/${m.sid}/giao-vien/${m.id}`)}
                    onKeyDown={(e) =>
                      e.key === 'Enter' && (location.hash = `#/truong/${m.sid}/giao-vien/${m.id}`)
                    }
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Chọn ${m.name}`}
                        checked={s.has(key(m))}
                        onChange={() => s.toggle(key(m))}
                      />
                    </td>
                    <td>
                      <span className="acc-row">
                        <Avatar name={m.name} size={28} userId={m.id} />
                        <span>
                          <b>{m.name}</b>
                          <br />
                          <span className="acc-muted">{m.email}</span>
                        </span>
                      </span>
                    </td>
                    <td>{m.school}</td>
                    <td>{m.classes.length ? m.classes.join(', ') : '—'}</td>
                    <td>{m.taught ?? 0}</td>
                    <td>
                      <Badge tone={m.stopped ? 'muted' : 'ok'}>
                        {m.stopped ? 'Đã ngừng' : 'Đang dạy'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

/* ---------- Học sinh ---------- */

export function SysStudents() {
  const schools = useSchools();
  const [only, setOnly] = useSchoolChoice(schools);
  const [q, setQ] = useState('');
  const [state, setState] = useState<'active' | 'none' | 'stopped' | 'all'>('active');
  const [rev, setRev] = useState(0);
  const { rows, failed } = useAcross<SchoolStudent>(
    schools,
    only,
    'students',
    rev,
  );
  const s = useSel();
  const students = useMemo(
    () =>
      (rows ?? [])
        .filter((x) =>
          state === 'all'
            ? true
            : state === 'stopped'
              ? x.status !== 'active'
              : x.status === 'active' && (state === 'none' ? x.classes.length === 0 : true),
        )
        .filter((x) => !q.trim() || fold(x.name).includes(fold(q.trim()))),
    [rows, q, state],
  );
  const key = (m: { sid: string; id: string }) => `${m.sid}:${m.id}`;
  const picked = students.filter((m) => s.has(key(m)));
  const reload = () => {
    s.clear();
    setRev((v) => v + 1);
  };
  const trash = async () => {
    if (
      !(await askTrash(
        'học sinh',
        picked.map((m) => m.name),
      ))
    )
      return;
    await runEach(
      picked,
      async (m) => (await api('DELETE', `/schools/${m.sid}/students/${m.id}`)).ok,
      `Đã chuyển ${picked.length} học sinh vào Thùng rác.`,
    );
    reload();
  };
  const bySchool = [...new Set(picked.map((m) => m.sid))];
  return (
    <>
      <div className="acc-row acc-row--between">
        <p className="acc-muted" data-testid="roster-sum">
          {rows
            ? `${students.length} học sinh${failed ? ` · ${failed} trường chưa đọc được` : ''}`
            : ' '}
        </p>
        <span className="acc-row">
          {only && only !== ALL && (
            <a
              className="ui-btn ui-btn--line"
              href={`#/truong/${only}/hoc-sinh`}
              data-testid="roster-school-students"
            >
              Gán lớp, chuyển lớp, nhập Excel ›
            </a>
          )}
        </span>
      </div>
      <Card title="Học sinh" testId="roster-students">
        <div className="acc-row usr-bar">
          <input
            className="ui-input"
            type="search"
            placeholder="Tìm tên học sinh"
            aria-label="Tìm tên học sinh"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            data-testid="roster-q"
          />
          <SchoolPick
            schools={schools}
            value={only}
            onChange={(v) => {
              setOnly(v);
              s.clear();
            }}
          />
          {(['active', 'none', 'stopped', 'all'] as const).map((k) => (
            <button
              key={k}
              type="button"
              className={state === k ? 'ui-btn ui-btn--primary' : 'ui-btn ui-btn--line'}
              aria-pressed={state === k}
              onClick={() => setState(k)}
            >
              {
                { active: 'Đang học', none: 'Chưa có lớp', stopped: 'Đã ngừng học', all: 'Tất cả' }[
                  k
                ]
              }
            </button>
          ))}
        </div>
        <BulkBar n={picked.length} noun="học sinh" onClear={s.clear}>
          {bySchool.length === 1 && (
            <a className="ui-btn ui-btn--line" href={`#/truong/${bySchool[0]}/hoc-sinh`}>
              Gán lớp, chuyển lớp ›
            </a>
          )}
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="roster-trash"
            onClick={() => void trash()}
          >
            Chuyển vào Thùng rác…
          </button>
        </BulkBar>
        {rows && students.length === 0 && <Empty title="Không có học sinh khớp bộ lọc." />}
        {students.length > 0 && (
          <div className="acc-scroll">
            <table className="acc-table usr-table">
              <thead>
                <tr>
                  <th style={{ width: 28 }}>
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả học sinh đang hiện"
                      checked={picked.length === students.length}
                      onChange={(e) => s.set(e.target.checked ? students.map(key) : [])}
                    />
                  </th>
                  <th>Học sinh</th>
                  <th>Trường</th>
                  <th>Số lớp</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {students.map((m) => (
                  <tr
                    key={key(m)}
                    data-testid="roster-student"
                    className="sys-user-row"
                    tabIndex={0}
                    aria-label={`Mở hồ sơ ${m.name}`}
                    onClick={() => (location.hash = `#/truong/${m.sid}/hs/${m.id}`)}
                    onKeyDown={(e) =>
                      e.key === 'Enter' && (location.hash = `#/truong/${m.sid}/hs/${m.id}`)
                    }
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Chọn ${m.name}`}
                        checked={s.has(key(m))}
                        onChange={() => s.toggle(key(m))}
                      />
                    </td>
                    <td>
                      <b>{m.name}</b>
                      {m.birth && <span className="acc-muted"> · {m.birth}</span>}
                    </td>
                    <td>{m.school}</td>
                    <td>{m.classes.length || <Badge tone="warn">Chưa có lớp</Badge>}</td>
                    <td>
                      <Badge tone={m.status === 'active' ? 'ok' : 'muted'}>
                        {m.status === 'active' ? 'Đang học' : 'Đã ngừng học'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

/* ---------- Lớp ---------- */

export function SysClasses() {
  const schools = useSchools();
  const [only, setOnly] = useSchoolChoice(schools);
  const [q, setQ] = useState('');
  const [rev, setRev] = useState(0);
  const { rows, failed } = useAcross<ClassLite>(
    schools,
    only,
    'classes',
    rev,
  );
  const s = useSel();
  const classes = useMemo(
    () => (rows ?? []).filter((c) => !q.trim() || fold(c.name).includes(fold(q.trim()))),
    [rows, q],
  );
  const key = (m: { sid: string; id: string }) => `${m.sid}:${m.id}`;
  const picked = classes.filter((m) => s.has(key(m)));
  const trash = async () => {
    if (
      !(await askTrash(
        'lớp',
        picked.map((m) => m.name),
      ))
    )
      return;
    await runEach(
      picked,
      async (m) => (await api('DELETE', `/schools/${m.sid}/classes/${m.id}`)).ok,
      `Đã chuyển ${picked.length} lớp vào Thùng rác.`,
    );
    s.clear();
    setRev((v) => v + 1);
  };
  return (
    <>
      <div className="acc-row acc-row--between">
        <p className="acc-muted" data-testid="roster-sum">
          {rows ? `${classes.length} lớp${failed ? ` · ${failed} trường chưa đọc được` : ''}` : ' '}
        </p>
        {only && only !== ALL && (
          <a
            className="ui-btn ui-btn--primary"
            href={`#/truong/${only}/lap-lop`}
            data-testid="roster-new-class"
          >
            + Lập lớp
          </a>
        )}
      </div>
      <Card title="Lớp" testId="roster-classes">
        <div className="acc-row usr-bar">
          <input
            className="ui-input"
            type="search"
            placeholder="Tìm tên lớp"
            aria-label="Tìm tên lớp"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            data-testid="roster-q"
          />
          <SchoolPick
            schools={schools}
            value={only}
            onChange={(v) => {
              setOnly(v);
              s.clear();
            }}
          />
        </div>
        <BulkBar n={picked.length} noun="lớp" onClear={s.clear}>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="roster-trash"
            onClick={() => void trash()}
          >
            Chuyển vào Thùng rác…
          </button>
        </BulkBar>
        {rows && classes.length === 0 && <Empty title="Không có lớp khớp bộ lọc." />}
        {classes.length > 0 && (
          <div className="acc-scroll">
            <table className="acc-table usr-table">
              <thead>
                <tr>
                  <th style={{ width: 28 }} />
                  <th>Lớp</th>
                  <th>Trường</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((c) => (
                  <tr
                    key={key(c)}
                    data-testid="roster-class"
                    className="sys-user-row"
                    tabIndex={0}
                    aria-label={`Mở lớp ${c.name}`}
                    onClick={() => (location.hash = `#/truong/${c.sid}/lop/${c.id}`)}
                    onKeyDown={(e) =>
                      e.key === 'Enter' && (location.hash = `#/truong/${c.sid}/lop/${c.id}`)
                    }
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Chọn ${c.name}`}
                        checked={s.has(key(c))}
                        onChange={() => s.toggle(key(c))}
                      />
                    </td>
                    <td>
                      <b>{c.name}</b>
                    </td>
                    <td>{c.school}</td>
                    <td>
                      <Badge tone={c.status === 'archived' ? 'muted' : 'ok'}>
                        {c.status === 'archived' ? 'Lưu trữ' : 'Đang mở'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

/* ---------- Thùng rác ---------- */

export function SysTrash() {
  const [rows, setRows] = useState<TrashRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [kind, setKind] = useState<'all' | TrashRow['kind']>('all');
  const load = useCallback((signal?: AbortSignal) => {
    void api<TrashRow[]>('GET', '/sys/trash', undefined, {}, signal).then((r) => {
      if (signal?.aborted) return;
      setFailed(!r.ok);
      setRows(r.ok ? r.data : []);
    });
  }, []);
  useEffect(() => {
    const ac = new AbortController();
    load(ac.signal);
    return () => ac.abort();
  }, [load]);
  const shown = (rows ?? []).filter((r) => kind === 'all' || r.kind === kind);
  const count = (k: TrashRow['kind']) => (rows ?? []).filter((r) => r.kind === k).length;
  const restore = async (r: TrashRow) => {
    const res = await api('POST', `/schools/${r.schoolId}/trash/${r.id}/restore`);
    if (res.ok) toast(`Đã khôi phục "${r.name}".`);
    else toast(res.message, 'error');
    load();
  };
  const purge = async (r: TrashRow) => {
    const d = await confirmDialog({
      title: `Xóa hẳn "${r.name}"?`,
      body: `${KIND_NAME[r.kind]} này sẽ bị xóa khỏi Thùng rác và không khôi phục được nữa.`,
      confirmLabel: 'Xóa hẳn',
      cancelLabel: 'Thôi',
      danger: true,
    });
    if (!d.ok) return;
    const res = await api('DELETE', `/schools/${r.schoolId}/trash/${r.id}`);
    if (res.ok) toast('Đã xóa hẳn.');
    else toast(res.message, 'error');
    load();
  };
  return (
    <Card title="Thùng rác" testId="roster-trash-card">
      <div className="acc-row usr-bar">
        {(
          [
            ['all', `Tất cả ${rows?.length ?? ''}`],
            ['teacher', `Giáo viên ${rows ? count('teacher') : ''}`],
            ['student', `Học sinh ${rows ? count('student') : ''}`],
            ['class', `Lớp ${rows ? count('class') : ''}`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={kind === k ? 'ui-btn ui-btn--primary' : 'ui-btn ui-btn--line'}
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="acc-muted">Mục bị xóa nằm ở đây 30 ngày rồi tự xóa hẳn.</p>
      {failed && <p className="acc-warn">Không tải được Thùng rác.</p>}
      {rows && shown.length === 0 && !failed && <Empty title="Thùng rác trống." />}
      {shown.length > 0 && (
        <div className="acc-scroll">
          <table className="acc-table usr-table">
            <thead>
              <tr>
                <th>Tên</th>
                <th>Loại</th>
                <th>Trường</th>
                <th>Còn lại</th>
                <th aria-label="Thao tác" />
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={`${r.schoolId}:${r.id}`} data-testid="roster-trash-row">
                  <td>
                    <b>{r.name}</b>
                  </td>
                  <td>{KIND_NAME[r.kind]}</td>
                  <td>{r.schoolName}</td>
                  <td>{daysLeft(r.expiresAt)} ngày</td>
                  <td className="acc-actions">
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      data-testid="roster-restore"
                      aria-label={`Khôi phục ${r.name}`}
                      onClick={() => void restore(r)}
                    >
                      Khôi phục
                    </button>
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      data-testid="roster-purge"
                      aria-label={`Xóa hẳn ${r.name}`}
                      onClick={() => void purge(r)}
                    >
                      Xóa hẳn…
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
