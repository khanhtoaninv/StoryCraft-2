// Phần dùng chung của các trang dạng Thư viện (Thư viện, Kiểm duyệt; kế hoạch TV-1): tìm, chip loại, sắp xếp,
// lưới / hàng, thẻ, "Xem thêm".
import { useState, type DragEvent, type ReactNode } from 'react';
import { KIND_NAME, type ItemKind, type LibApi } from '../core/serverLib';
import { Icon } from '../ui/Icon';
import type { LibEntry } from './libActions';
import { Tags } from './LibParts';
import { LibStatusBadge } from './libTabs';
import { ByLine } from './ResourceLine';
import { SetPopup } from './SetPopup';
import { KindCover } from './resourceActions';

export const KINDS = Object.keys(KIND_NAME) as ItemKind[];
/** Số thẻ hiện đầu tiên, mỗi lần "Xem thêm" mở thêm bấy nhiêu. */
export const PAGE = 24;
/** Số thẻ mỗi trang ở Thư viện (chọn được), mặc định đầu tiên. */
export const PAGE_SIZES = [25, 50, 100] as const;
export type LibSort = 'new' | 'name' | 'kind';
export type LibView = 'grid' | 'list';

export const libDay = (t: number) => new Date(t).toLocaleDateString('vi-VN');
const fold = (x: string) =>
  x.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

/** Ô tìm: không phân biệt dấu, bỏ `#` đầu; khớp một trong các chữ của mục. */
export function matcher(q: string) {
  const needle = fold(q.trim().replace(/^#/, ''));
  return (texts: string[]) => !needle || texts.some((s) => fold(s).includes(needle));
}

export function sortCards<T extends { title: string; kind: ItemKind; at: number }>(
  list: T[],
  sort: LibSort,
) {
  return [...list].sort((a, b) =>
    sort === 'name'
      ? a.title.localeCompare(b.title, 'vi')
      : sort === 'kind'
        ? KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || b.at - a.at
        : b.at - a.at,
  );
}

const VIEW_KEY = 'sc.libView';
const readView = (): LibView => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
};
/** Lưới / hàng, nhớ ở máy, chung cho các trang. */
export function useLibView(): [LibView, () => void] {
  const [view, setView] = useState<LibView>(readView);
  return [
    view,
    () => {
      const next: LibView = view === 'grid' ? 'list' : 'grid';
      setView(next);
      try {
        localStorage.setItem(VIEW_KEY, next);
      } catch {
        /* không nhớ được */
      }
    },
  ];
}

/** Một hàng (0.12.168): ô chọn hết, thao tác mục chọn, số mục mỗi trang, sắp xếp, lưới / hàng; chip loại sát lề phải. */
export function LibBar({
  kind,
  onKind,
  sort,
  onSort,
  view,
  onView,
  bulk,
  pageSize,
  onPageSize,
}: {
  kind: ItemKind | '';
  onKind: (k: ItemKind | '') => void;
  sort: LibSort;
  onSort: (s: LibSort) => void;
  view: LibView;
  onView: () => void;
  /** Chọn nhiều: ô tick chọn hết trang (trước chip "Tất cả") và ô thao tác với mục đã chọn. */
  bulk?: {
    checked: boolean;
    some: boolean;
    onToggle: () => void;
    count: number;
    actions: ReactNode;
  };
  /** Số thẻ mỗi trang (25 / 50 / 100), đặt trước ô sắp xếp. */
  pageSize?: number;
  onPageSize?: (n: number) => void;
}) {
  const label = view === 'grid' ? 'Xem dạng hàng' : 'Xem dạng lưới';
  return (
    <div className="lib-bar">
      {bulk && (
        <label className="lib-pick-hit lib-pick-hit--bar">
          <input
            type="checkbox"
            className="lib-bar__all"
            aria-label="Chọn tất cả mục đang hiển thị"
            title="Chọn tất cả mục đang hiển thị"
            checked={bulk.checked}
            ref={(el) => {
              if (el) el.indeterminate = bulk.some && !bulk.checked;
            }}
            data-testid="lib-pick-all"
            onChange={bulk.onToggle}
          />
        </label>
      )}
      <span className="lib-bar__left">
        {bulk?.actions}
        {pageSize && onPageSize && (
          <select
            className="ui-input"
            aria-label="Số mục mỗi trang"
            value={pageSize}
            onChange={(e) => onPageSize(Number(e.target.value))}
            data-testid="lib-page-size"
          >
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n} mục
              </option>
            ))}
          </select>
        )}
        <select
          className="ui-input"
          aria-label="Sắp xếp"
          value={sort}
          onChange={(e) => onSort(e.target.value as LibSort)}
          data-testid="lib-sort"
        >
          <option value="new">Mới nhất</option>
          <option value="name">Tên A–Z</option>
          <option value="kind">Theo loại</option>
        </select>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          aria-label={label}
          title={label}
          data-testid="lib-view"
          onClick={onView}
        >
          <Icon name={view === 'grid' ? 'list' : 'grid'} />
        </button>
      </span>
      <label className="lib-kinds">
        <span className="acc-muted">Loại</span>
        <select
          className="ui-input"
          aria-label="Loại tài nguyên"
          value={kind}
          onChange={(e) => onKind(e.target.value as ItemKind | '')}
          data-testid="lib-kind"
        >
          {(['', ...KINDS] as (ItemKind | '')[]).map((k) => (
            <option key={k || 'all'} value={k}>
              {k ? KIND_NAME[k] : 'Tất cả'}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

/** Một thẻ (dạng lưới) hoặc một hàng. */
export function LibCardBox({
  item,
  view,
  by,
  onOpen,
  onOpenParent,
  lib,
  onTag,
  lock,
  actions,
  testId,
  pick,
  onDrag,
  path,
  banner,
}: {
  item: LibEntry;
  view: LibView;
  /** Tên người tạo, hiện cùng ảnh đại diện dưới tên. */
  by: string;
  onOpen: () => void;
  /** Mở một mục của set (bấm một hàng trong hộp "Set"). */
  onOpenParent: (id: string) => void;
  /** Có: dòng "Set" mở hộp danh sách set. */
  lib: LibApi;
  onTag: (t: string) => void;
  lock: ReactNode;
  actions: ReactNode;
  testId: string;
  /** Ô chọn nhiều (thư mục: chuyển nhiều mục một lần). */
  pick?: { checked: boolean; onToggle: () => void };
  /** Kéo thẻ thả lên thư mục. */
  onDrag?: (e: DragEvent) => void;
  /** Đường dẫn thư mục khi đang tìm / lọc ("Unit 3 › Reading"). */
  path?: string;
  /** Dải báo trên thẻ (còn thay đổi chưa áp dụng). */
  banner?: ReactNode;
}) {
  const sets = item.children ?? 0;
  const [setOpen, setSetOpen] = useState(false);
  const tags = item.tags ?? [];
  return (
    <article
      className={view === 'grid' ? 'acc-card kho-card' : 'acc-card lib-row'}
      data-testid={testId}
      data-id={item.id}
      data-kind={item.kind}
      draggable={!!onDrag}
      onDragStart={onDrag}
    >
      {pick && (
        // 0.12.172: ô 20 px nằm trong vùng bấm 36 px (hàng: cột 40 px), bấm đâu trong vùng cũng chọn.
        <label className="lib-pick-hit">
          <input
            type="checkbox"
            className="lib-pick"
            aria-label={`Chọn: ${item.title}`}
            checked={pick.checked}
            data-testid="lib-pick"
            onChange={pick.onToggle}
          />
        </label>
      )}
      <button
        type="button"
        className={sets ? 'kho-card__open kho-card__open--set' : 'kho-card__open'}
        aria-label={`Xem: ${item.title}`}
        data-testid="kho-open"
        onClick={onOpen}
      >
        <KindCover kind={item.kind} image={item.coverUrl} />
      </button>
      <div className="lib-card__text">
        <button type="button" className="lib-card__title" onClick={onOpen}>
          {item.title}
        </button>
        {/* 0.12.172: mỗi dòng một ô giữ chỗ cố định ở thẻ lưới; thiếu thông tin thì ô để trống. */}
        <div className="lib-card__slot">
          <ByLine name={by} userId={item.system ? null : item.ownerId} />
        </div>
        {path && (
          <span className="lib-card__path" data-testid="lib-card-path">
            {path}
          </span>
        )}
        <div className="lib-card__slot">
          {item.parent ? (
            <button
              type="button"
              className="lib-card__parent"
              data-testid="lib-card-parent"
              onClick={() => setSetOpen(true)}
            >
              Set: <u>{item.parent.title}</u>
            </button>
          ) : (
            sets > 0 && (
              <button
                type="button"
                className="lib-card__parent"
                data-testid="lib-setmark"
                onClick={() => setSetOpen(true)}
              >
                <u>Set · {sets} mục con</u>
              </button>
            )
          )}
        </div>
      </div>
      <div className="lib-tagrow">
        <Tags tags={tags.slice(0, 3)} onPick={onTag} />
        {tags.length > 3 && (
          <button type="button" className="lib-tag" onClick={onOpen}>
            +{tags.length - 3}
          </button>
        )}
      </div>
      <LibStatusBadge item={item} />
      {banner}
      {lock && <span className="lib-card__lock">{lock}</span>}
      <span className="kho-card__acts">{actions}</span>
      {setOpen && (
        <SetPopup lib={lib} item={item} onOpen={onOpenParent} onClose={() => setSetOpen(false)} />
      )}
    </article>
  );
}

/** Chia trang của Thư viện: Trước / Sau và khoảng đang xem. */
export function LibPager({
  page,
  size,
  total,
  onPage,
}: {
  page: number;
  size: number;
  total: number;
  onPage: (p: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (total <= size) return null;
  return (
    <div className="acc-row lib-more" data-testid="lib-pager">
      <button
        type="button"
        className="ui-btn ui-btn--line"
        data-testid="lib-prev"
        disabled={page <= 0}
        onClick={() => onPage(page - 1)}
      >
        Trước
      </button>
      <span className="acc-muted">
        Trang {page + 1} / {pages} · {page * size + 1}–{Math.min(total, (page + 1) * size)} /{' '}
        {total} mục
      </span>
      <button
        type="button"
        className="ui-btn ui-btn--line"
        data-testid="lib-next"
        disabled={page >= pages - 1}
        onClick={() => onPage(page + 1)}
      >
        Sau
      </button>
    </div>
  );
}

export function LibMore({
  limit,
  total,
  onMore,
}: {
  limit: number;
  total: number;
  onMore: () => void;
}) {
  if (total <= limit) return null;
  return (
    <div className="acc-row lib-more">
      <span className="acc-muted">
        Đang hiện {limit} / {total} mục
      </span>
      <button type="button" className="ui-btn ui-btn--line" data-testid="lib-more" onClick={onMore}>
        Xem thêm
      </button>
    </div>
  );
}
