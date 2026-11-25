// Sau buổi (mốc 12 bản 3.2 đợt 7; SPEC §12, §15 bản 3.2, bản phác màn Sau buổi): "Bài đã dạy" theo 3 nhóm (số
// mục, số bài đã chữa), ô "Đã dạy xong lesson chính", nhận xét chung của buổi, Lưu nháp / Chốt buổi; sao chép
// từng em để gửi phụ huynh. Điểm danh ba biểu tượng, bài về nhà, sản phẩm học sinh ở các khung cạnh bên.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { toast } from '../ui/overlay';
import { ATT_NAME, Badge, type AttState } from './OpsKit';

interface Summary {
  summary: string;
  closedAt: number | null;
  taught: { curriculum: number; library: number; student: number };
}
interface Mark {
  branch: string;
  ref: string;
  role: string;
  done: boolean;
  shown: string[];
}

export function SessionAfter({
  base,
  editable,
  mains,
  rows,
  className,
}: {
  base: string;
  editable: boolean;
  mains: { branch: string; ref: string | null; title: string | null }[];
  rows: { studentId: string; name: string; att: AttState | null; hw?: { state: string } | null }[];
  className: string;
}) {
  const [sum, setSum] = useState<Summary | null>(null);
  const [text, setText] = useState('');
  const [marks, setMarks] = useState<Mark[]>([]);
  const load = useCallback(() => {
    void api<Summary>('GET', `${base}/summary`).then((r) => {
      if (!r.ok) return;
      setSum(r.data);
      setText(r.data.summary);
    });
    void api<Mark[]>('GET', `${base}/lessons`).then((r) => r.ok && setMarks(r.data));
  }, [base]);
  useEffect(load, [load]);
  const main = mains.filter((m) => m.ref);
  const done = main.length > 0 && main.every((m) => marks.find((x) => x.ref === m.ref)?.done);
  const setDone = async (v: boolean) => {
    const list = [
      ...main.map((m) => ({
        branch: m.branch,
        ref: m.ref!,
        role: 'main',
        done: v,
        shown: marks.find((x) => x.ref === m.ref)?.shown,
      })),
      ...marks.filter((x) => x.role !== 'main'),
    ];
    const r = await api('PUT', `${base}/lessons`, { items: list });
    if (!r.ok) return toast(r.message, 'error');
    load();
  };
  const save = async (close: boolean) => {
    const r = await api('PUT', `${base}/summary`, { text, close });
    if (!r.ok) return toast(r.message, 'error');
    toast(close ? 'Đã chốt buổi.' : 'Đã lưu nháp.');
    load();
  };
  /** Sao chép phần của một em (dán vào tin nhắn gửi phụ huynh). */
  const copy = async (r: (typeof rows)[number]) => {
    const lines = [
      `${r.name} · lớp ${className}`,
      `Điểm danh: ${r.att ? ATT_NAME[r.att] : 'chưa ghi'}`,
      ...(main.length ? [`Bài học: ${main.map((m) => m.title ?? '').join(', ')}`] : []),
      ...(text.trim() ? [`Nhận xét chung: ${text.trim()}`] : []),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast(`Đã sao chép phần của ${r.name}.`);
    } catch {
      toast('Không sao chép được trên trình duyệt này.', 'warn');
    }
  };
  return (
    <section className="acc-card" data-testid="session-after">
      <div className="acc-row acc-row--between">
        <h3 className="acc-h3">Báo cáo buổi</h3>
        {sum?.closedAt ? <Badge tone="ok">Đã chốt</Badge> : <Badge tone="warn">Nháp</Badge>}
      </div>
      {sum && (
        <p data-testid="after-taught">
          Bài đã dạy: Giáo trình {sum.taught.curriculum} mục · Thư viện {sum.taught.library} mục ·
          Sản phẩm học sinh {sum.taught.student} bài đã chữa
        </p>
      )}
      {main.length > 0 && (
        <label className="ui-check acc-check">
          <input
            type="checkbox"
            data-testid="after-main-done"
            checked={done}
            disabled={!editable}
            onChange={(e) => void setDone(e.target.checked)}
          />
          <span>Đã dạy xong lesson chính ({main.map((m) => m.title).join(', ')})</span>
        </label>
      )}
      <label className="ops-field">
        <span className="ops-field__label">Nhận xét chung của buổi</span>
        <textarea
          className="ui-input ops-note-input"
          value={text}
          disabled={!editable}
          data-testid="after-summary"
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      {editable && (
        <div className="acc-row">
          <button type="button" className="ui-btn ui-btn--line" onClick={() => void save(false)}>
            Lưu nháp
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            data-testid="after-close"
            onClick={() => void save(true)}
          >
            Chốt buổi
          </button>
        </div>
      )}
      <details>
        <summary>Gửi phụ huynh (sao chép từng em)</summary>
        <ul className="ops-list">
          {rows.map((r) => (
            <li key={r.studentId}>
              <span>{r.name}</span>
              <button type="button" className="ui-btn ui-btn--line" onClick={() => void copy(r)}>
                Sao chép
              </button>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
