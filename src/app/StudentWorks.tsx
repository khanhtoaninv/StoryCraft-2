// Sản phẩm học sinh của buổi (S3 phiên 47; SPEC §16.0): giáo viên dán một hoặc nhiều dòng "tên em – link" (hoặc
// cả đoạn chat), app tự khớp tên, giáo viên sửa chỗ khớp sai rồi lưu. Em tự gửi từ màn vào buổi cũng hiện ở
// đây. Không giao bài, không chấm trong app (SPEC §0.3).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { matchStudent, parseWorks, type WorkLine } from '../core/workMatch';
import { confirmDialog, toast } from '../ui/overlay';
import { Badge, Empty } from './OpsKit';

interface Work {
  id: string;
  studentId: string;
  name: string;
  url: string;
  note: string | null;
  self: boolean;
  at: number;
}

export function StudentWorks({
  base,
  roster,
  editable,
}: {
  /** Đường API của buổi. */
  base: string;
  roster: { id: string; name: string }[];
  editable: boolean;
}) {
  const [list, setList] = useState<Work[] | null>(null);
  const [text, setText] = useState('');
  const [picked, setLines] = useState<WorkLine[] | null>(null);
  // Danh sách lớp có thể tải xong sau khi bấm "Xem trước": dòng chưa chọn được khớp lại theo danh sách mới nhất.
  const lines = picked
    ? picked.map((l) => (l.studentId ? l : { ...l, studentId: matchStudent(l.name, roster) }))
    : null;
  const load = useCallback(
    () => void api<Work[]>('GET', `${base}/works`).then((r) => setList(r.ok ? r.data : [])),
    [base],
  );
  useEffect(load, [load]);
  const preview = () => {
    const l = parseWorks(text, roster);
    if (!l.length) return toast('Không thấy dòng nào có link http(s).', 'warn');
    setLines(l);
  };
  const save = async () => {
    if (!lines) return;
    if (lines.some((l) => !l.studentId))
      return toast('Còn dòng chưa chọn học sinh: chọn tay hoặc bỏ dòng đó.', 'warn');
    const r = await api<{ added: number }>('POST', `${base}/works`, {
      rows: lines.map((l) => ({ studentId: l.studentId, url: l.url })),
    });
    if (!r.ok) return toast(r.message, 'error');
    toast(`Đã lưu ${r.data.added} sản phẩm.`);
    setLines(null);
    setText('');
    load();
  };
  const remove = async (w: Work) => {
    const ok = await confirmDialog({
      title: `Bỏ sản phẩm của ${w.name}?`,
      body: w.url,
      confirmLabel: 'Bỏ',
      danger: true,
    });
    if (!ok.ok) return;
    const r = await api('DELETE', `${base}/works/${w.id}`);
    if (!r.ok) return toast(r.message, 'error');
    load();
  };
  return (
    <section className="acc-card" data-testid="panel-works">
      <h3 className="acc-h3">Sản phẩm học sinh ({list?.length ?? 0})</h3>
      {list && list.length === 0 && (
        <Empty
          title="Chưa có sản phẩm"
          hint="Dán link em gửi (Padlet, Canva, Drive…), hoặc em tự gửi khi vào buổi."
        />
      )}
      {!!list?.length && (
        <ul className="ops-list" data-testid="works-list">
          {list.map((w) => (
            <li key={w.id} data-testid="work-row">
              <span className="acc-row">
                <b>{w.name}</b>
                <a href={w.url} target="_blank" rel="noopener noreferrer">
                  {w.url}
                </a>
                {w.self && <Badge>em tự gửi</Badge>}
              </span>
              {editable && (
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  onClick={() => void remove(w)}
                >
                  Bỏ
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {editable && !lines && (
        <>
          <label className="ops-field">
            <span className="ops-field__label">
              Dán "tên em – link" (mỗi em một dòng, dán cả đoạn chat được)
            </span>
            <textarea
              className="ui-input ops-note-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={'An – https://padlet.com/…\nBình: https://canva.com/…'}
              data-testid="works-paste"
            />
          </label>
          <span className="acc-row">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!text.trim()}
              onClick={preview}
              data-testid="works-preview"
            >
              Khớp tên
            </button>
          </span>
        </>
      )}
      {lines && (
        <>
          <table className="acc-table" data-testid="works-match">
            <tbody>
              {lines.map((l, i) => (
                <tr key={`${l.line}-${i}`} data-matched={l.studentId ? '1' : '0'}>
                  <td className="acc-muted">{l.name || '(không có tên)'}</td>
                  <td>
                    <select
                      className="ui-input"
                      aria-label={`Học sinh của dòng ${l.line}`}
                      value={l.studentId ?? ''}
                      onChange={(e) =>
                        setLines(
                          lines.map((x, j) =>
                            j === i ? { ...x, studentId: e.target.value || null } : x,
                          ),
                        )
                      }
                    >
                      <option value="">Chọn học sinh…</option>
                      {roster.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="acc-muted">{l.url}</td>
                  <td>
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      onClick={() => setLines(lines.filter((_, j) => j !== i))}
                    >
                      Bỏ dòng
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <span className="acc-row">
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              onClick={() => void save()}
              data-testid="works-save"
            >
              Lưu {lines.length} sản phẩm
            </button>
            <button type="button" className="ui-btn ui-btn--line" onClick={() => setLines(null)}>
              Quay lại
            </button>
          </span>
        </>
      )}
    </section>
  );
}
