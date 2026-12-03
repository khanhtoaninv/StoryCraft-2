// Hộp xác nhận, thông báo nhanh có "Hoàn tác" và bảng "Công cụ và cách vận hành" của màn dạy (mốc 13a).
// Mọi thao tác xóa phải hỏi (SPEC §8.8): hộp này thay `confirm` của trình duyệt.
import { useEffect, useRef } from 'react';
import { useTeach, type TeachModel } from './teachModel';

export function TeachDialogs({
  m,
  help,
  onHelp,
}: {
  m: TeachModel;
  help: boolean;
  onHelp: (v: boolean) => void;
}) {
  useTeach(m);
  const no = useRef<HTMLButtonElement>(null);
  const d = m.dialog;
  useEffect(() => {
    if (d) no.current?.focus();
  }, [d]);
  useEffect(() => {
    const s = m.snack;
    if (!s) return;
    const id = setTimeout(() => {
      if (m.snack === s) {
        m.snack = null;
        m.emit();
      }
    }, 5000);
    return () => clearTimeout(id);
  }, [m.snack, m]);
  const close = () => {
    m.dialog = null;
    m.emit();
  };
  return (
    <>
      {d && (
        <div
          className="tw-dlg"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div
            className="tw-dlg__box"
            role="alertdialog"
            aria-label={d.title}
            data-testid="teach-dialog"
          >
            <h4>{d.title}</h4>
            <p>{d.body}</p>
            <div className="tw-dlg__row">
              <button
                ref={no}
                type="button"
                className="tw-btn"
                onClick={close}
                data-testid="teach-dialog-no"
              >
                Hủy
              </button>
              <button
                type="button"
                className="tw-btn tw-btn--danger"
                data-testid="teach-dialog-ok"
                onClick={() => {
                  const f = d.fn;
                  close();
                  f();
                }}
              >
                {d.ok}
              </button>
            </div>
          </div>
        </div>
      )}
      {m.snack && (
        <div className="tw-snack" role="status" data-testid="teach-snack">
          <span>{m.snack.text}</span>
          <button
            type="button"
            onClick={() => {
              const u = m.snack!.undo;
              m.snack = null;
              m.emit();
              u();
            }}
          >
            Hoàn tác
          </button>
        </div>
      )}
      {help && (
        <div className="tw-spec" onMouseDown={(e) => e.target === e.currentTarget && onHelp(false)}>
          <div
            className="tw-spec__box"
            role="dialog"
            aria-label="Công cụ và cách vận hành"
            data-testid="teach-help"
          >
            <div className="tw-row">
              <b className="tw-grow">Công cụ và cách vận hành</b>
              <button type="button" className="tw-btn tw-btn--s" onClick={() => onHelp(false)}>
                Đóng
              </button>
            </div>
            <p className="tw-mu">
              Thanh đáy tụt xuống, chỉ còn cái tai ở giữa mép đáy. Bấm tai (hoặc <kbd>Tab</kbd>) thì
              thanh nhô lên: trái lật trang, giữa công cụ, phải Thoát. Ngăn Quản lớp mở bằng tai ở
              mép phải (hoặc <kbd>Q</kbd>). Nét vẽ chỉ lưu theo buổi và theo trang, không vào dữ
              liệu bài. <kbd>1</kbd>–<kbd>5</kbd> đổi màu bút.
            </p>
            <table>
              <thead>
                <tr>
                  <th>Công cụ</th>
                  <th>Phím</th>
                  <th>Cách dùng</th>
                </tr>
              </thead>
              <tbody>
                {HELP.map(([a, b, c]) => (
                  <tr key={a}>
                    <td>
                      <b>{a}</b>
                    </td>
                    <td>
                      <kbd>{b}</kbd>
                    </td>
                    <td>{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

const HELP: [string, string, string][] = [
  [
    'Con trỏ',
    'V',
    'Trả chuột về bài. Rê vào nét, chữ, ô che thì kéo để dời; giữ Alt khi kéo để nhân đôi; kéo góc để đổi cỡ.',
  ],
  [
    'Bút',
    'P',
    'Kéo để vẽ. Giữ Shift: đường thẳng ngang / dọc; Shift+Ctrl: chéo 45°. Hộp nhỏ chọn màu và nét.',
  ],
  ['Hình khối', 'R', 'Kéo để vẽ hình chữ nhật; giữ Shift thành hình tròn. Chỉ vẽ viền.'],
  ['Dạ quang', 'H', 'Như bút, trong suốt, mặc định vàng.'],
  ['Tẩy', 'E', 'Rê qua nét nào thì xóa nét đó.'],
  [
    'Xóa hết',
    'Delete',
    'Xóa nét, chữ, ô che của trang đang xem; hỏi lại nếu trang có hơn 3 đối tượng.',
  ],
  [
    'Hoàn tác / Làm lại',
    'Ctrl+Z / Ctrl+Y',
    'Từng thao tác trên trang đang xem, tối đa 60 bước, không lưu.',
  ],
  ['Đèn soi', 'S', 'Làm tối cả màn, chỉ sáng một vòng theo chuột; cuộn chuột đổi cỡ vòng.'],
  [
    'Phóng to vùng',
    'Z',
    'Kéo khung chữ nhật, vùng đó phóng đầy màn; Esc hoặc chip "Thu về" để thoát.',
  ],
  ['Chữ', 'T', 'Bấm chỗ cần ghi rồi gõ; thanh nhỏ trên ô chữ chọn cỡ S / M / L và màu.'],
  ['Che / hiện', 'C', 'Kéo ô che đáp án; bấm ô để hiện, bấm lại để che; dấu × để bỏ ô.'],
  ['Màn đen / trắng', 'B / Shift+B', 'Che cả màn tạm thời; bấm hoặc Esc để quay lại.'],
  [
    'Bảng trắng',
    'W',
    'Toàn màn hình (có nút + Bảng) hoặc bảng nhỏ trong bài (kéo, đổi cỡ, viết trực tiếp).',
  ],
  [
    'Hẹn giờ',
    '—',
    'Chọn 1 / 3 / 5 / 10 phút; đồng hồ nhỏ ở góc phải, phóng to được; hết giờ chữ đỏ.',
  ],
  ['Quản lớp', 'Q', 'Mở / đóng ngăn bên phải: Điểm danh, Bài giảng, BTVN, Gamify.'],
  ['Mở / thu thanh', 'Tab', 'Kéo thanh đáy lên / hạ xuống; Esc cũng hạ.'],
];
