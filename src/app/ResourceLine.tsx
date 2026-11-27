// Cách trình bày một tài nguyên trong danh sách (Giáo trình, hộp chọn từ giáo trình, tab Bài giảng của buổi),
// giống hàng của hộp chọn Thư viện: biểu tượng loại, tên đậm, dòng dưới "Loại · Tác giả".
import { KIND_NAME, type ItemKind } from '../core/serverLib';
import { KindCover } from './resourceActions';

export function ResourceLine({
  kind,
  title,
  by,
  meta,
}: {
  /** Không có: mục không còn trong thư viện. */
  kind?: ItemKind | null;
  title: string;
  by?: string | null;
  /** Thay chữ loại (tệp của lớp chưa rõ loại). */
  meta?: string;
}) {
  const line = [meta ?? (kind ? KIND_NAME[kind] : null), by].filter(Boolean).join(' · ');
  return (
    <span className="res-line">
      {kind && <KindCover kind={kind} />}
      <span className="pickc-row__text">
        <b className="res-line__title" title={title}>
          {title}
        </b>
        {line && <span className="acc-muted">{line}</span>}
      </span>
    </span>
  );
}
