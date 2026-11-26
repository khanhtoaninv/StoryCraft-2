// Đưa dữ liệu trên máy lên tài khoản trường (mốc 11 đợt 8; kế hoạch mốc 11 M5). Chọn course (có thể gồm
// Thùng rác), Take note, Mẫu của tôi; báo từng mục đạt / lỗi. Dữ liệu trên máy giữ nguyên (T3).
import { useEffect, useState } from 'react';
import { importLocal, type ImportResult, type LocalData } from '../core/localUpload';
import { toast } from '../ui/overlay';
import { Shell } from './AccountShell';
import { clientId, localData, serverTemplates, setWhere, useWhere } from './ctx';
import { NeedSchool } from './KhoBai';

const STATE_LABEL: Record<ImportResult['state'], string> = {
  ok: 'Đạt',
  had: 'Đã có',
  error: 'Lỗi',
};
const KIND_LABEL: Record<ImportResult['kind'], string> = {
  course: 'Course',
  note: 'Take note',
  template: 'Mẫu',
};

export function ImportLocal() {
  const where = useWhere();
  const [data, setData] = useState<LocalData | null>(null);
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const [withTrash, setWithTrash] = useState(false);
  const [notes, setNotes] = useState(true);
  const [templates, setTemplates] = useState(true);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<ImportResult[]>([]);

  // Trang này ghi lên tài khoản.
  useEffect(() => {
    void setWhere('account');
  }, []);

  useEffect(() => {
    void localData().then(
      (d) => {
        setData(d);
        setPicked(new Set(d.courses.filter((c) => !c.trashed).map((c) => c.course.id)));
      },
      () => setData({ courses: [], notes: [], templates: [] }),
    );
  }, []);

  if (where.kind !== 'account') return <NeedSchool title="Đưa dữ liệu trên máy lên tài khoản" />;
  const title = 'Đưa dữ liệu trên máy lên "Của tôi"';
  if (!data || !picked)
    return (
      <Shell title={title}>
        <p className="acc-muted">Đang đọc dữ liệu trên máy…</p>
      </Shell>
    );

  const shown = data.courses.filter((c) => withTrash || !c.trashed);
  const chosen = shown.filter((c) => picked.has(c.course.id)).map((c) => c.course.id);
  const toggle = (id: string, on: boolean) => {
    const next = new Set(picked);
    if (on) next.add(id);
    else next.delete(id);
    setPicked(next);
  };
  const run = async () => {
    setBusy(true);
    setResults([]);
    const got: ImportResult[] = [];
    try {
      await importLocal(
        data,
        { courses: chosen, notes, templates },
        {
          client: clientId(),
          templates: serverTemplates(),
          onItem: (r) => {
            got.push(r);
            setResults([...got]);
          },
        },
      );
    } finally {
      setBusy(false);
    }
    const bad = got.filter((r) => r.state === 'error').length;
    toast(
      bad
        ? `Xong, ${bad} mục lỗi. Xem danh sách bên dưới.`
        : `Đã đưa lên ${got.filter((r) => r.state === 'ok').length} mục.`,
      bad ? 'warn' : 'info',
    );
  };
  const nothing =
    !chosen.length && !(notes && data.notes.length) && !(templates && data.templates.length);

  return (
    <Shell title={title}>
      <section className="acc-card" data-testid="import-local">
        <p className="acc-muted">
          Dữ liệu trên máy giữ nguyên sau khi đưa lên. Bài đã có trên máy chủ (cùng mã) thì bỏ qua,
          không ghi đè.
        </p>
        <h2 className="acc-h2">Course trên máy ({shown.length})</h2>
        <label className="ui-check acc-check">
          <input
            type="checkbox"
            checked={withTrash}
            onChange={(e) => setWithTrash(e.target.checked)}
            data-testid="import-trash"
          />
          <span>Gồm bài trong Thùng rác ({data.courses.filter((c) => c.trashed).length})</span>
        </label>
        {shown.length ? (
          <ul className="acc-list" data-testid="import-courses">
            {shown.map(({ course, trashed }) => (
              <li key={course.id}>
                <label className="ui-check acc-check">
                  <input
                    type="checkbox"
                    checked={picked.has(course.id)}
                    onChange={(e) => toggle(course.id, e.target.checked)}
                  />
                  <span>
                    {course.title || '(chưa đặt tên)'}
                    {trashed && <span className="acc-muted"> · Thùng rác</span>}
                    {course.status === 'done' && <span className="acc-muted"> · Hoàn thành</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="acc-muted">Không có course nào trên máy.</p>
        )}
        <h2 className="acc-h2">Khác</h2>
        <label className="ui-check acc-check">
          <input
            type="checkbox"
            checked={notes}
            onChange={(e) => setNotes(e.target.checked)}
            data-testid="import-notes"
          />
          <span>Take note ({data.notes.length})</span>
        </label>
        <label className="ui-check acc-check">
          <input
            type="checkbox"
            checked={templates}
            onChange={(e) => setTemplates(e.target.checked)}
            data-testid="import-templates"
          />
          <span>Mẫu của tôi ({data.templates.length})</span>
        </label>
        <div className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={busy || nothing}
            onClick={() => void run()}
            data-testid="import-run"
          >
            {busy ? 'Đang đưa lên…' : 'Đưa lên'}
          </button>
        </div>
      </section>
      {results.length > 0 && (
        <section className="acc-card">
          <h2 className="acc-h2">Kết quả</h2>
          <table className="acc-table" data-testid="import-results">
            <thead>
              <tr>
                <th>Loại</th>
                <th>Mục</th>
                <th>Kết quả</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr
                  key={`${r.kind}:${r.id}`}
                  className={r.state === 'error' ? 'acc-bad' : undefined}
                  data-state={r.state}
                >
                  <td>{KIND_LABEL[r.kind]}</td>
                  <td>{r.label}</td>
                  <td>
                    {STATE_LABEL[r.state]}
                    {r.message && <span className="acc-muted"> · {r.message}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </Shell>
  );
}
