// Thẻ "Hướng dẫn diễn tập" (S5 phiên 47): khi nạp demo bước 6 (trường trống), mỗi vai thấy danh sách việc của
// mình theo tuần của học kỳ thu nhỏ, có lối đi tới đúng màn; tick việc đã làm (nhớ trên máy này), tắt được.
import { useState } from 'react';
import type { Me } from '../core/apiClient';

const KEY = 'sc.rehearsal';
const DONE = 'sc.rehearsal.done';

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* trình duyệt chặn lưu */
  }
};
/** Bật / tắt thẻ (khung demo gọi khi nạp bước 6 / bước khác). */
export const setRehearsal = (on: boolean) => {
  write(KEY, on ? '1' : null);
  if (on) write(DONE, null);
};

interface Task {
  id: string;
  week: string;
  text: string;
  href?: string;
}

function tasksOf(me: Me): Task[] {
  const out: Task[] = [];
  const ops = me.schools.find((s) => s.roles.includes('ops'));
  const teach = me.schools.some((s) => s.roles.includes('teacher'));
  if (me.user.sysAdmin)
    out.push(
      {
        id: 'ad1',
        week: 'Tuần 0',
        text: 'Tạo một trường kèm mời Vận hành',
        href: '#/he-thong/truong',
      },
      {
        id: 'ad2',
        week: 'Tuần 0',
        text: 'Bật vai Học vụ cho một người quản (hỏi lại khi gỡ)',
        href: '#/he-thong',
      },
      {
        id: 'ad3',
        week: 'Cuối',
        text: 'Tìm "gv.nam", tạo liên kết đặt lại mật khẩu',
        href: '#/he-thong/tai-khoan',
      },
      { id: 'ad4', week: 'Cuối', text: 'Xem nhật ký hệ thống', href: '#/he-thong/nhat-ky' },
    );
  if (me.user.academic)
    out.push(
      {
        id: 'hv1',
        week: 'Tuần 0',
        text: 'Duyệt các bài giáo viên đã trình: Công khai, Theo giáo trình hoặc trả sửa',
        href: '#/cho-duyet',
      },
      {
        id: 'hv2',
        week: 'Tuần 0',
        text: 'Dựng giáo trình: Level, Unit có định mức buổi, 8 lesson có mã, set dùng chung một tài nguyên',
        href: '#/giao-trinh',
      },
      {
        id: 'hv3',
        week: 'Tuần 0',
        text: 'Sửa mô tả (khối, chủ đề) một bài ở Thư viện',
        href: '#/kho',
      },
      {
        id: 'hv4',
        week: 'Tuần 3',
        text: 'Xử lý lời báo "lớp sắp hết bài" ở trang đầu',
        href: '#/cho-duyet',
      },
    );
  if (ops) {
    const b = `#/truong/${ops.id}`;
    out.push(
      {
        id: 'dh1',
        week: 'Tuần 0',
        text: 'Nhập giáo viên, học sinh từ Excel; tạo, ngừng một giáo viên',
        href: `${b}/nhap`,
      },
      {
        id: 'dh2',
        week: 'Tuần 0',
        text: 'Lập 2 lớp (giáo trình, lịch theo giai đoạn), xếp học sinh ở mục Học sinh',
        href: `${b}/lap-lop`,
      },
      {
        id: 'dh3',
        week: 'Tuần 2',
        text: 'Cho nghỉ một buổi; xếp dạy thay 3 ngày từ trang giáo viên',
        href: `${b}/giao-vien`,
      },
      {
        id: 'dh4',
        week: 'Tuần 2',
        text: 'Nhắc giáo viên chốt buổi quá giờ (khối Hôm nay)',
        href: b,
      },
      {
        id: 'dh5',
        week: 'Tuần 3',
        text: 'Báo Học vụ lớp sắp hết bài; chuyển 1 em sang lớp khác có ngày hiệu lực, bảo lưu 1 em; duyệt đề nghị chuyển lớp',
        href: `${b}/hoc-sinh`,
      },
      {
        id: 'dh6',
        week: 'Cuối',
        text: 'Xem lịch tuần (lọc giáo viên), nhật ký truy cập',
        href: `${b}/lich`,
      },
    );
  }
  if (teach)
    out.push(
      {
        id: 'gv1',
        week: 'Tuần 1',
        text: 'Chuẩn bị buổi ba nhóm: Giáo trình, Thư viện, Sản phẩm học sinh; ghi chú',
        href: '#/lop',
      },
      {
        id: 'gv2',
        week: 'Tuần 1',
        text: 'Mở buổi từ Lịch dạy, bấm Bắt đầu buổi (chọn Live Course để có mã); học sinh vào bằng mã + chọn tên',
        href: '#/hom-nay',
      },
      {
        id: 'gv3',
        week: 'Tuần 1',
        text: 'Kết thúc: điểm danh ba biểu tượng, tick "Đã dạy xong lesson chính", Chốt buổi',
        href: '#/hom-nay',
      },
      { id: 'gv4', week: 'Tuần 2', text: 'Ghi sổ bù buổi quên chốt', href: '#/hom-nay' },
      { id: 'gv5', week: 'Cuối', text: 'Xem Hành trình lớp và hồ sơ một em', href: '#/lop' },
    );
  return out;
}

export function RehearsalGuide({ me }: { me: Me }) {
  const [on, setOn] = useState(() => read(KEY) === '1');
  const [done, setDone] = useState<string[]>(() => {
    try {
      return JSON.parse(read(DONE) ?? '[]') as string[];
    } catch {
      return [];
    }
  });
  const [open, setOpen] = useState(true);
  if (!on) return null;
  const tasks = tasksOf(me);
  if (!tasks.length) return null;
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    write(DONE, JSON.stringify(next));
  };
  const left = tasks.filter((t) => !done.includes(t.id)).length;
  return (
    <section className="acc-card rehearsal" data-testid="rehearsal-guide">
      <div className="acc-row acc-row--between">
        <h2 className="acc-h2">
          Hướng dẫn diễn tập học kỳ thu nhỏ · còn {left}/{tasks.length} việc
        </h2>
        <span className="acc-actions">
          <button type="button" className="ui-btn ui-btn--line" onClick={() => setOpen(!open)}>
            {open ? 'Thu gọn' : 'Mở'}
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => {
              setRehearsal(false);
              setOn(false);
            }}
          >
            Tắt hướng dẫn
          </button>
        </span>
      </div>
      {open && (
        <ul className="ops-list">
          {tasks.map((t) => (
            <li key={t.id}>
              <label className="ui-check acc-check">
                <input
                  type="checkbox"
                  checked={done.includes(t.id)}
                  onChange={() => toggle(t.id)}
                />
                <span>
                  <span className="acc-muted">{t.week} · </span>
                  {t.text}
                </span>
              </label>
              {t.href && (
                <a className="ui-btn ui-btn--line" href={t.href}>
                  Đi tới
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
