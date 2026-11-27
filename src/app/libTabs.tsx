// Phần dùng chung của Thư viện và Kiểm duyệt: hàng tab theo vai (kế hoạch TV-3), nhãn trạng thái trên thẻ.
import type { Me } from '../core/apiClient';
import type { LinkInfo } from '../core/serverLib';
import { hasMineMe, isManagerMe } from './libActions';
import { Badge } from './OpsKit';
import { useReviewCount } from './reviewCount';

export type LibTab = 'system' | 'sys' | 'mine';

/** Học vụ, Admin: Hệ thống · Chung · Của tôi · Kiểm duyệt; người khác: Chung · Của tôi. */
export function LibTabs({ me, tab }: { me: Me | null; tab: LibTab | 'review' }) {
  const manager = isManagerMe(me);
  const waiting = useReviewCount(manager, tab);
  const list = [
    manager && { id: 'system', label: 'Hệ thống', href: '#/kho/he-thong', test: 'lib-tab-shelf' },
    { id: 'sys', label: 'Chung', href: '#/kho', test: 'lib-tab-system' },
    hasMineMe(me) && { id: 'mine', label: 'Của tôi', href: '#/kho/cua-toi', test: 'lib-tab-mine' },
    manager && { id: 'review', label: 'Kiểm duyệt', href: '#/kiem-duyet', test: 'lib-tab-review' },
  ].filter((x) => !!x);
  return (
    <div className="acc-chips" role="tablist" aria-label="Thư viện">
      {list.map((x) => (
        <a
          key={x.id}
          className="acc-tab"
          role="tab"
          aria-selected={tab === x.id}
          href={x.href}
          data-testid={x.test}
        >
          {x.label}
          {x.id === 'review' && waiting > 0 && (
            <span className="ops-nav__count lib-tabs__count" data-testid="lib-tab-count">
              {waiting}
            </span>
          )}
        </a>
      ))}
    </div>
  );
}

/** Nhãn Chờ duyệt / Bị trả lại / Bị từ chối trên thẻ, kèm ghi chú. */
export function LibStatusBadge({ item }: { item: LinkInfo }) {
  const note =
    item.rejected != null ? item.rejected : item.submit === 'back' ? item.submitNote : null;
  const badge =
    item.rejected != null ? (
      <Badge tone="bad">Bị từ chối</Badge>
    ) : item.submit === 'wait' ? (
      <Badge tone="warn">Chờ duyệt</Badge>
    ) : item.submit === 'back' ? (
      <Badge tone="warn">Bị trả lại</Badge>
    ) : null;
  if (!badge) return null;
  return (
    <p className="lib-status" data-testid="lib-status">
      {badge}
      {note && <span className="acc-muted"> {note}</span>}
    </p>
  );
}
