// Trang đầu Học vụ, khối "Giáo trình đang chạy" (S2b phiên 47): số lớp dùng từng giáo trình, lớp gần hết bài,
// lời báo từ Điều hành (đánh dấu đã xử lý). Chỉ tên lớp và số đếm, không có dữ liệu học sinh (K4).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { toast } from '../ui/overlay';
import { Badge, Card, Empty } from './OpsKit';

interface Running {
  curricula: {
    id: string;
    name: string;
    classes: number;
    low: { school: string; className: string; left: number; empty: number }[];
  }[];
  notices: {
    id: string;
    schoolId: string;
    school: string;
    text: string;
    at: number;
    className: string;
  }[];
}

export function RunningCurricula() {
  const [d, setD] = useState<Running | null>(null);
  const load = useCallback(
    () => void api<Running>('GET', '/lib/running').then((r) => r.ok && setD(r.data)),
    [],
  );
  useEffect(load, [load]);
  const done = async (n: Running['notices'][number]) => {
    const r = await api('POST', `/lib/notices/${n.schoolId}/${n.id}/done`);
    if (!r.ok) return toast(r.message, 'error');
    load();
  };
  if (!d) return null;
  const used = d.curricula.filter((c) => c.classes > 0);
  return (
    <div className="acc-split">
      <Card title={`Lời báo từ Điều hành (${d.notices.length})`} testId="hv-notices">
        {d.notices.length === 0 ? (
          <Empty title="Không có lời báo" />
        ) : (
          <ul className="ops-list">
            {d.notices.map((n) => (
              <li key={n.id} data-testid="hv-notice">
                <span>
                  {n.text} <span className="acc-muted">· {n.school}</span>
                </span>
                <span className="acc-actions">
                  <a className="ui-btn ui-btn--line" href="#/giao-trinh">
                    Mở giáo trình
                  </a>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    onClick={() => void done(n)}
                  >
                    Đã xử lý
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title={`Giáo trình đang chạy (${used.length})`} testId="hv-running">
        {used.length === 0 ? (
          <Empty title="Chưa lớp nào dùng giáo trình" />
        ) : (
          <ul className="ops-list">
            {used.map((c) => (
              <li key={c.id}>
                <span className="acc-row">
                  <b>{c.name}</b>
                  <span className="acc-muted">{c.classes} lớp</span>
                  {c.low.map((l) => (
                    <Badge key={`${l.school}-${l.className}`} tone="warn">
                      {l.className} còn {l.left} bài{l.empty ? `, ${l.empty} buổi hết bài` : ''}
                    </Badge>
                  ))}
                </span>
                <a className="ui-btn ui-btn--line" href="#/giao-trinh">
                  Sửa
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
