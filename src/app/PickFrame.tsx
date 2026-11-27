// Khung chọn nội dung dùng chung cho ba hộp của Chuẩn bị buổi (0.12.45; màn 6a, 6b, 6c bản phác): ngăn rộng,
// tiêu đề nêu buổi nào, cột trái chuyển nhóm Giáo trình / Thư viện / Sản phẩm học sinh, chân hộp cố định.
import type { ReactNode } from 'react';
import { Drawer } from './OpsKit';

export type PickGroup = 'curriculum' | 'library' | 'student';
const GROUP_NAME: Record<PickGroup, string> = {
  curriculum: 'Giáo trình',
  library: 'Thư viện',
  student: 'Sản phẩm học sinh',
};
/** Mã kiểm của nút chuyển sang từng nhóm (giữ tên cũ của 0.12.3x). */
const GROUP_TEST: Record<PickGroup, string> = {
  curriculum: 'pickbox-to-curriculum',
  library: 'pickbox-to-library',
  student: 'pickbox-to-student',
};

/** "Buổi 26/11 · Unit 2": dòng phụ của tiêu đề hộp. */
export function sessionLabel(at: number | null | undefined, unit?: string | null) {
  const d = at
    ? new Date(at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
    : '';
  return [d ? `Buổi ${d}` : 'Buổi chưa xếp ngày', unit].filter(Boolean).join(' · ');
}

export function PickFrame({
  title,
  session,
  group,
  onGroup,
  testId,
  onClose,
  side,
  foot,
  children,
}: {
  title: string;
  /** Buổi đang chuẩn bị (ngày, Unit). Trống khi hộp mở ngoài Chuẩn bị buổi. */
  session?: string;
  group?: PickGroup;
  /** Có thì hiện cột nhóm bên trái. */
  onGroup?: (g: PickGroup) => void;
  testId: string;
  onClose: () => void;
  /** Thêm vào cột trái, dưới các nhóm (ví dụ danh sách học sinh ở 6c). */
  side?: ReactNode;
  foot?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Drawer
      title={
        <>
          {title}
          {session && (
            <span className="pickbox__session" data-testid="pickbox-session">
              {' '}
              · {session}
            </span>
          )}
        </>
      }
      onClose={onClose}
      testId={testId}
      label={session ? `${title} · ${session}` : title}
      wide
      className="ops-drawer__panel--pick"
      footer={foot && <div className="pickbox__foot">{foot}</div>}
    >
      <div className={onGroup || side ? 'pickbox' : 'pickbox pickbox--solo'}>
        {(onGroup || side) && (
          <nav className="pickbox__groups" aria-label="Nhóm nội dung">
            {onGroup &&
              (Object.keys(GROUP_NAME) as PickGroup[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  className="gt-node"
                  aria-current={g === group ? 'true' : undefined}
                  data-testid={g === group ? undefined : GROUP_TEST[g]}
                  onClick={() => g !== group && onGroup(g)}
                >
                  {GROUP_NAME[g]}
                </button>
              ))}
            {side}
          </nav>
        )}
        <div className="pickbox__main">{children}</div>
      </div>
    </Drawer>
  );
}
