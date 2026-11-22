// Nhật ký truy cập của trường (mốc 11 đợt 8; KIEN-TRUC 4.2, 7.1): quản trị trường xem cả trường, giáo
// viên xem phần nói về mình. Chỉ đọc (nhật ký chỉ ghi thêm).
import { useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import { NeedLogin, Shell } from './AccountShell';

interface Entry {
  id: string;
  at: number;
  userName: string;
  action: string;
  target: { kind: string; id: string };
  note: unknown;
}

const ACTION: Record<string, string> = {
  'consent.record': 'Ghi nhận đồng ý',
  classPins: 'In thẻ (PIN mới) cả lớp',
  studentPin: 'Đặt lại PIN',
  memberRemove: 'Gỡ tài khoản khỏi trường',
  gradeDelete: 'Xóa khối',
  classDelete: 'Xóa lớp',
  studentDelete: 'Xóa học sinh',
  courseDelete: 'Xóa hẳn bài',
  curriculumDelete: 'Xóa giáo trình',
  templateDelete: 'Xóa mẫu',
  storylineDelete: 'Xóa bài Storyline',
  restore: 'Khôi phục dữ liệu trường',
};

export function AccessLog({ sid }: { sid: string }) {
  return <NeedLogin title="Nhật ký truy cập">{() => <AccessLogIn sid={sid} />}</NeedLogin>;
}

function AccessLogIn({ sid }: { sid: string }) {
  const [rows, setRows] = useState<Entry[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    void api<Entry[]>('GET', `/schools/${sid}/access-log`).then((r) =>
      r.ok ? setRows(r.data) : setErr(r.message),
    );
  }, [sid]);
  return (
    <Shell title="Nhật ký truy cập">
      <p>
        <a href="#/tai-khoan">← Tài khoản</a>
      </p>
      {err && <p className="acc-warn">{err}</p>}
      {!err && !rows && <p className="acc-muted">Đang tải…</p>}
      {rows && (
        <section className="acc-card">
          {rows.length ? (
            <table className="acc-table" data-testid="access-log">
              <thead>
                <tr>
                  <th>Lúc</th>
                  <th>Ai</th>
                  <th>Việc</th>
                  <th>Đối tượng</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} data-action={r.action}>
                    <td>{new Date(r.at).toLocaleString('vi-VN')}</td>
                    <td>{r.userName}</td>
                    <td>{ACTION[r.action] ?? r.action}</td>
                    <td className="acc-muted">
                      {r.target.kind} {r.target.id}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="acc-muted">Chưa có dòng nào.</p>
          )}
        </section>
      )}
    </Shell>
  );
}
