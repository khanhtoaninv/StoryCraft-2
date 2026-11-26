// Hồ sơ học sinh theo trường và nhập học sinh từ Excel (mốc 12 đợt 4; SPEC §15 bản 3.0; ảnh phác "Hồ sơ học
// sinh", "Nhập từ Excel"). Một học sinh một hồ sơ, học được nhiều lớp (bản 3.2: không có PIN);
// chuyển lớp thì hồ sơ đi theo, dữ liệu buổi ở lớp cũ giữ nguyên. Việc của Vận hành.
import { useEffect, useRef, useState } from 'react';
import { api } from '../core/apiClient';
import { checkStudentRows, type RowError, type StudentRow } from '../core/rosterRules';
import { confirmDialog, toast } from '../ui/overlay';
import { downloadCsv, readTable, SCHOOL_STUDENT_TEMPLATE, studentRowsFrom } from './rosterImport';

export interface Klass {
  id: string;
  name: string;
  status: string;
}
interface SchoolStudent {
  id: string;
  name: string;
  birth: string;
  classes: string[];
  locked: boolean;
}
interface Profile {
  id: string;
  name: string;
  profile: { birth?: string; nickname?: string };
  parentContact: { name?: string; phone?: string; other?: string };
  locked: boolean;
  classes: { classId: string; className: string; from: number; to: number | null }[];
}

function useList<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const load = () =>
    void api<T>('GET', path).then((r) => {
      if (r.ok) setData(r.data);
      else toast(r.message, 'error');
    });
  useEffect(load, [path]);
  return { data, load };
}

const month = (t: number) =>
  t
    ? new Date(t).toLocaleDateString('vi-VN', { month: '2-digit', year: 'numeric' })
    : 'trước 12/2026';

/** Thẻ "Học sinh": danh sách hồ sơ của trường và một hồ sơ đang mở. */
export function StudentsTab({ sid, schoolName }: { sid: string; schoolName: string }) {
  const list = useList<SchoolStudent[]>(`/schools/${sid}/students`);
  const classes = useList<Klass[]>(`/schools/${sid}/classes`);
  const [pick, setPick] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const className = new Map((classes.data ?? []).map((c) => [c.id, c.name]));
  const shown = (list.data ?? []).filter(
    (s) => !q.trim() || s.name.toLocaleLowerCase('vi').includes(q.trim().toLocaleLowerCase('vi')),
  );
  return (
    <div className="acc-split">
      <section className="acc-card">
        <input
          className="ui-input"
          type="search"
          aria-label="Tìm học sinh"
          placeholder="Tìm học sinh"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <p className="acc-muted">{list.data?.length ?? 0} hồ sơ</p>
        <ul className="acc-list" data-testid="school-students">
          {shown.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className="acc-tab"
                aria-selected={s.id === pick}
                data-testid="school-student"
                onClick={() => setPick(s.id)}
              >
                <b>{s.name}</b>{' '}
                <span className="acc-muted">
                  {s.classes.length
                    ? s.classes.map((c) => className.get(c) ?? '?').join(', ')
                    : 'chưa xếp lớp'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {pick ? (
        <ProfileCard
          key={pick}
          sid={sid}
          stid={pick}
          schoolName={schoolName}
          classes={(classes.data ?? []).filter((c) => c.status === 'open')}
          changed={list.load}
        />
      ) : (
        <p className="acc-muted">Chọn một học sinh để xem hồ sơ.</p>
      )}
    </div>
  );
}

export function ProfileCard({
  sid,
  stid,
  changed,
}: {
  sid: string;
  stid: string;
  schoolName?: string;
  classes?: Klass[];
  changed: () => void;
}) {
  const [cur, setCur] = useState<Profile | null>(null);
  const [form, setForm] = useState<Record<string, string> | null>(null);
  const load = () =>
    void api<Profile>('GET', `/schools/${sid}/students/${stid}`).then((r) => {
      if (!r.ok) return toast(r.message, 'error');
      setCur(r.data);
      setForm({
        name: r.data.name,
        birth: r.data.profile.birth ?? '',
        nickname: r.data.profile.nickname ?? '',
        parent: r.data.parentContact.name ?? '',
        phone: r.data.parentContact.phone ?? '',
        other: r.data.parentContact.other ?? '',
      });
    });
  useEffect(load, [sid, stid]);
  const p = { load };
  if (!cur || !form) return <p className="acc-muted">Đang tải…</p>;
  const field = (k: string, label: string) => (
    <label className="acc-field">
      <span>{label}</span>
      <input
        className="ui-input"
        value={form[k]}
        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
      />
    </label>
  );
  const save = async () => {
    const r = await api('PATCH', `/schools/${sid}/students/${stid}`, {
      name: form.name,
      profile: { birth: form.birth, nickname: form.nickname },
      parentContact: { name: form.parent, phone: form.phone, other: form.other },
    });
    if (!r.ok) return toast(r.message, 'error');
    toast('Đã lưu hồ sơ.');
    p.load();
    changed();
  };
  // Bản 3.2: không có PIN; xếp lớp, chuyển lớp, bảo lưu chỉ ở mục Học sinh (ngăn chi tiết).
  return (
    <section className="acc-card acc-form" data-testid="student-profile">
      <div className="acc-row acc-row--between">
        <h2 className="acc-h2">{cur.name}</h2>
        <span className="acc-actions">
          <button type="button" className="ui-btn ui-btn--primary" onClick={() => void save()}>
            Lưu
          </button>
        </span>
      </div>
      <div className="acc-split">
        <div>
          {field('name', 'Họ tên')}
          {field('birth', 'Ngày sinh (dd/mm/yyyy)')}
          {field('nickname', 'Tên gọi trong lớp')}
        </div>
        <div>
          {field('parent', 'Phụ huynh')}
          {field('phone', 'Điện thoại phụ huynh')}
          {field('other', 'Zalo / email')}
        </div>
      </div>
      <h3 className="acc-h3">Các lớp</h3>
      <ul className="acc-list" data-testid="profile-classes">
        {cur.classes.map((c) => (
          <li key={`${c.classId}-${c.from}`}>
            {c.className} · từ {month(c.from)}
            {c.to !== null ? ` · đến ${month(c.to)} (đã xong)` : ''}
          </li>
        ))}
      </ul>
      <p className="acc-muted">
        Xếp lớp, chuyển lớp, bảo lưu, ngừng học: ở mục Học sinh (bấm tên em). Dữ liệu buổi ở lớp cũ
        giữ nguyên.
      </p>
    </section>
  );
}

/** Thẻ "Nhập từ Excel": học sinh của trường (lớp không bắt buộc; dòng trùng gộp thành một hồ sơ). */
export function ImportTab({ sid }: { sid: string; schoolName?: string }) {
  const classes = useList<Klass[]>(`/schools/${sid}/classes`);
  const [preview, setPreview] = useState<{
    file: string;
    rows: StudentRow[];
    lines: number[];
    errors: RowError[];
    merges: { row: number; into: number }[];
  } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const openNames = (classes.data ?? []).filter((c) => c.status === 'open').map((c) => c.name);
  const pick = async (f: File) => {
    try {
      const t = studentRowsFrom(await readTable(f));
      if (t.missing.length)
        return toast(`Tệp thiếu cột: ${t.missing.join(', ')} (dòng tiêu đề).`, 'error');
      if (!t.rows.length) return toast('Tệp không có dòng nào.', 'error');
      setPreview({
        file: f.name,
        ...t,
        ...checkStudentRows(t.rows, classes.data ? openNames : null, t.lines),
      });
    } catch (err) {
      toast((err as Error).message || 'Không đọc được tệp.', 'error');
    }
  };
  const save = async () => {
    if (!preview) return;
    if (preview.merges.length) {
      const ok = await confirmDialog({
        title: `Gộp ${preview.merges.length} dòng trùng?`,
        body: 'Dòng cùng họ tên và ngày sinh là cùng một học sinh: gộp thành một hồ sơ học nhiều lớp, ',
        confirmLabel: 'Gộp và lưu',
      });
      if (!ok.ok) return;
    }
    const r = await api<{
      created: { id: string; name: string }[];
      reused: number;
      enrolled: number;
    }>('POST', `/schools/${sid}/students/import`, {
      rows: preview.rows.map((x, i) => ({ ...x, line: preview.lines[i] })),
    });
    if (!r.ok) {
      const errs = (r.extra.errors as RowError[] | undefined) ?? [];
      if (errs.length) setPreview({ ...preview, errors: errs });
      return toast(errs[0]?.message ?? r.message, 'error');
    }
    setPreview(null);
    const n = r.data.created.length;
    // Bản 3.2 D11: không cấp PIN, không in thẻ đăng nhập.
    await confirmDialog({
      title: `Đã lưu ${n} hồ sơ mới`,
      body: `${r.data.enrolled} lượt xếp lớp${r.data.reused ? `, ${r.data.reused} hồ sơ đã có được dùng lại` : ''}.`,
      confirmLabel: 'Đóng',
    });
  };
  const bad = new Map((preview?.errors ?? []).map((e) => [e.row, e.message]));
  const merged = new Map((preview?.merges ?? []).map((m) => [m.row, m.into]));
  return (
    <section className="acc-card" data-testid="student-import">
      <h2 className="acc-h2">Nhập học sinh từ Excel</h2>
      <div className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          onClick={() => file.current?.click()}
        >
          Chọn tệp…
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          onClick={() => downloadCsv('mau-hoc-sinh-truong.csv', SCHOOL_STUDENT_TEMPLATE)}
        >
          Tải tệp mẫu
        </button>
        <input
          ref={file}
          type="file"
          hidden
          accept=".xlsx,.csv"
          data-testid="school-students-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void pick(f);
          }}
        />
      </div>
      <p className="acc-muted">
        Cột: Họ tên, Ngày sinh, Phụ huynh, Điện thoại, Lớp (không bắt buộc). Học sinh không có tài
        khoản, không có PIN: vào buổi Live bằng mã buổi và chọn tên.
      </p>
      {preview && (
        <div className="acc-preview" data-testid="import-preview">
          <p className="acc-row">
            <b>{preview.file}</b>
            <span className="acc-muted">{preview.rows.length} dòng</span>
            <span>{preview.rows.length - preview.errors.length} dòng hợp lệ</span>
            {preview.errors.length > 0 && (
              <span className="acc-warn" role="alert" data-testid="import-errors">
                {preview.errors.length} dòng lỗi. Còn lỗi thì không lưu dòng nào; sửa tệp rồi chọn
                lại.
              </span>
            )}
          </p>
          <div className="acc-scroll">
            <table className="acc-table">
              <thead>
                <tr>
                  <th>Dòng</th>
                  <th>Họ tên</th>
                  <th>Ngày sinh</th>
                  <th>Phụ huynh</th>
                  <th>Điện thoại</th>
                  <th>Lớp (không bắt buộc)</th>
                  <th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((r, i) => {
                  const line = preview.lines[i];
                  return (
                    <tr
                      key={line}
                      className={bad.has(line) ? 'acc-bad' : undefined}
                      data-testid="preview-row"
                    >
                      <td className="acc-muted">{line}</td>
                      <td>{r.name}</td>
                      <td>{r.birth}</td>
                      <td>{r.parent}</td>
                      <td>{r.phone}</td>
                      <td>{r.className}</td>
                      <td className={bad.has(line) ? 'acc-bad__msg' : 'acc-muted'}>
                        {bad.get(line) ??
                          (merged.has(line)
                            ? `Trùng dòng ${merged.get(line)} (cùng tên, ngày sinh): gộp một hồ sơ`
                            : r.className
                              ? ''
                              : 'Chưa xếp lớp')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="acc-row">
            <button type="button" className="ui-btn ui-btn--line" onClick={() => setPreview(null)}>
              Hủy
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              disabled={preview.errors.length > 0}
              data-testid="school-import-save"
              onClick={() => void save()}
            >
              Lưu {preview.rows.length - preview.merges.length} học sinh
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
