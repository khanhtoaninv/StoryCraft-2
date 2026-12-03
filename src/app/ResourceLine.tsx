// Cách trình bày một tài nguyên trong danh sách (Giáo trình, hộp chọn từ giáo trình, tab Bài giảng của buổi),
// giống hàng của hộp chọn Thư viện: biểu tượng loại, tên đậm, dòng dưới là ảnh đại diện và tên người tạo.
import type { ItemKind } from '../core/serverLib';
import { Avatar } from './OpsKit';
import { KindCover } from './resourceActions';

/** Dòng dưới tên của mọi thẻ tài nguyên: ảnh đại diện nhỏ và tên người tạo (không ghi loại, ngày). */
export function ByLine({
  name,
  extra,
  userId,
}: {
  name?: string | null;
  extra?: string;
  /** Mã tài khoản người tạo: để hiện ảnh đại diện thật. */
  userId?: string | null;
}) {
  if (!name) return null;
  return (
    <span className="res-line__by" data-testid="res-by">
      <Avatar name={name} size={18} userId={userId} />
      <span className="acc-muted">{extra ? `${name} · ${extra}` : name}</span>
    </span>
  );
}

export function ResourceLine({
  kind,
  title,
  by,
  byId,
  extra,
}: {
  /** Không có: mục không còn trong thư viện. */
  kind?: ItemKind | null;
  title: string;
  by?: string | null;
  byId?: string | null;
  /** Ghi chú nối sau tên người tạo (ví dụ "đang khóa"). */
  extra?: string;
}) {
  return (
    <span className="res-line">
      {kind && <KindCover kind={kind} />}
      <span className="pickc-row__text">
        <b className="res-line__title" title={title}>
          {title}
        </b>
        <ByLine name={by} extra={extra} userId={byId} />
      </span>
    </span>
  );
}
