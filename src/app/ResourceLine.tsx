// Cách trình bày một tài nguyên trong danh sách (Giáo trình, hộp chọn từ giáo trình, tab Bài giảng của buổi),
// giống hàng của hộp chọn Thư viện: biểu tượng loại, tên đậm, dòng dưới "Loại · Tác giả".
import { KIND_NAME, type ItemKind } from '../core/serverLib';
import { Avatar } from './OpsKit';
import { KindCover } from './resourceActions';

export function ResourceLine({
  kind,
  title,
  by,
  meta,
  creator,
}: {
  /** Không có: mục không còn trong thư viện. */
  kind?: ItemKind | null;
  title: string;
  by?: string | null;
  /** Thay chữ loại (tệp của lớp chưa rõ loại). */
  meta?: string;
  /** Dòng dưới là avatar tròn và tên người tạo (không ghi tên loại). */
  creator?: boolean;
}) {
  const line = [meta ?? (kind ? KIND_NAME[kind] : null), by].filter(Boolean).join(' · ');
  return (
    <span className="res-line">
      {kind && <KindCover kind={kind} />}
      <span className="pickc-row__text">
        <b className="res-line__title" title={title}>
          {title}
        </b>
        {creator ? (
          by && (
            <span className="res-line__by" data-testid="res-by">
              <Avatar name={by} size={18} />
              <span className="acc-muted">{by}</span>
            </span>
          )
        ) : (
          line && <span className="acc-muted">{line}</span>
        )}
      </span>
    </span>
  );
}
