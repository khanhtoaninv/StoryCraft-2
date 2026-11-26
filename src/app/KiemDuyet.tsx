// Kiểm duyệt (Học vụ, Admin; kế hoạch Giáo trình và Kiểm duyệt mục 2): "Bài trình duyệt" (Duyệt kèm ô "Công
// khai ngay", Trả lại kèm ghi chú), "Tài nguyên mới" (mặc định đạt, chỉ Từ chối khi có vấn đề; "Chấp nhận tất cả"
// tính đúng các mục đang hiện), "Bị từ chối". Không có dữ liệu học sinh (K4).
import { useCallback, useEffect, useState } from 'react';
import { KIND_NAME, type ItemKind, type MyItem, type ReviewQueue } from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import { Denied, NeedLogin, Shell } from './AccountShell';
import { libApi } from './ctx';
import { isManagerMe } from './libActions';
import { LibTabs } from './libTabs';
import { Drawer, Empty } from './OpsKit';
import { guard } from './resourceActions';
import { reviewChanged } from './reviewCount';
import { ReviewPreview } from './ReviewPreview';

const day = (t: number | null | undefined) => (t ? new Date(t).toLocaleDateString('vi-VN') : '');
const fold = (x: string) =>
  x.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

export function KiemDuyet() {
  return (
    <NeedLogin title="Kiểm duyệt">
      {(me) =>
        isManagerMe(me) ? (
          <Shell title="Kiểm duyệt">
            <div className="lib-tabs">
              <LibTabs me={me} tab="review" />
            </div>
            <Queue />
          </Shell>
        ) : (
          <Denied title="Kiểm duyệt" message="Trang này của Học vụ (hoặc Admin)." />
        )
      }
    </NeedLogin>
  );
}

function Queue() {
  const lib = libApi();
  const [data, setData] = useState<ReviewQueue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<ItemKind | ''>('');
  const [author, setAuthor] = useState('');
  const [view, setView] = useState<MyItem | null>(null);

  const load = useCallback(() => {
    void lib?.reviewQueue().then(
      (d) => {
        setError(null);
        setData(d);
        reviewChanged();
      },
      (e: Error) => setError(e.message),
    );
  }, [lib]);
  useEffect(load, [load]);

  if (!lib) return null;
  if (error)
    return (
      <p className="acc-warn" role="alert">
        {error}
      </p>
    );
  if (!data) return <p className="acc-muted">Đang tải…</p>;

  const act = (fn: () => Promise<boolean | void>) =>
    void guard(async () => {
      if ((await fn()) !== false) load();
    });

  const approve = (x: MyItem) =>
    act(async () => {
      const r = await confirmDialog({
        title: `Duyệt "${x.title}"?`,
        body: 'Mục thành tài nguyên Hệ thống, rời "Của tôi" của tác giả. Không công khai thì chỉ Học vụ, Quản trị thấy; chỗ giáo viên tự thêm vẫn bị vô hiệu.',
        checks: [{ label: 'Công khai ngay', checked: false }],
        checksLabel: 'Hiển thị',
        confirmLabel: 'Duyệt',
      });
      if (!r.ok) return false;
      await lib.review(x.id, r.checks?.[0] ? 'approve' : 'curriculum');
      toast(`Đã duyệt "${x.title}".`);
    });
  const back = (x: MyItem) =>
    act(async () => {
      const r = await confirmDialog({
        title: `Trả lại "${x.title}"?`,
        input: { label: 'Ghi chú cho người soạn (bắt buộc)', value: '' },
        confirmLabel: 'Trả lại',
      });
      if (!r.ok) return false;
      if (!r.value.trim()) {
        toast('Cần ghi chú cho người soạn.', 'warn');
        return false;
      }
      await lib.review(x.id, 'fix', r.value.trim());
      toast(`Đã trả lại "${x.title}".`);
    });
  const reject = (x: MyItem) =>
    act(async () => {
      const used = (await lib.usage(x.id).catch(() => null))?.sessionCount ?? 0;
      const r = await confirmDialog({
        title: `Từ chối "${x.title}"?`,
        body: [
          'Mục bị khóa.',
          used ? `${used} buổi đang dùng sẽ hiện "Bị từ chối" (không gỡ).` : '',
          'Tác giả sửa nội dung rồi mới mở khóa lại được.',
        ]
          .filter(Boolean)
          .join(' '),
        input: { label: 'Lý do (bắt buộc)', value: '' },
        confirmLabel: 'Từ chối',
        danger: true,
      });
      if (!r.ok) return false;
      if (!r.value.trim()) {
        toast('Cần ghi lý do.', 'warn');
        return false;
      }
      await lib.reject(x.id, r.value.trim());
      toast(`Đã từ chối "${x.title}".`);
    });

  const authors = [...new Set(data.fresh.map((x) => x.ownerName))].sort((a, b) =>
    a.localeCompare(b, 'vi'),
  );
  const needle = fold(q.trim().replace(/^#/, ''));
  const shown = data.fresh.filter(
    (x) =>
      (!kind || x.kind === kind) &&
      (!author || x.ownerName === author) &&
      (!needle || [x.title, x.ownerName, ...(x.tags ?? [])].some((s) => fold(s).includes(needle))),
  );
  const acceptAll = () =>
    act(async () => {
      const n = await lib.accept(shown.map((x) => ({ originId: x.originId, mark: x.mark ?? '' })));
      toast(`Đã chấp nhận ${n} mục.`);
    });

  const row = (x: MyItem, extra: string, actions: React.ReactNode, note?: string | null) => (
    <li key={x.id} data-testid="review-item" data-id={x.id}>
      <span>
        <b>{x.title}</b>{' '}
        <span className="acc-muted">
          {KIND_NAME[x.kind]} · {x.ownerName} · {extra}
          {x.allChildren ? ` · set ${x.allChildren} mục con` : ''}
        </span>
        {note && <span className="acc-muted"> · {note}</span>}
      </span>
      <span className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="review-view"
          onClick={() => setView(x)}
        >
          Xem
        </button>
        {actions}
      </span>
    </li>
  );

  return (
    <>
      <section aria-label="Bài trình duyệt" data-testid="review-submitted">
        <h2 className="acc-h3">Bài trình duyệt ({data.submitted.length})</h2>
        {data.submitted.length === 0 ? (
          <Empty title="Không có bài chờ duyệt" />
        ) : (
          <ul className="ops-list">
            {data.submitted.map((x) =>
              row(
                x,
                `gửi ${day(x.submittedAt)}`,
                <>
                  <button
                    type="button"
                    className="ui-btn ui-btn--primary"
                    data-testid="review-approve"
                    onClick={() => approve(x)}
                  >
                    Duyệt
                  </button>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="review-back"
                    onClick={() => back(x)}
                  >
                    Trả lại
                  </button>
                </>,
              ),
            )}
          </ul>
        )}
      </section>
      <section aria-label="Tài nguyên mới" data-testid="review-fresh">
        <div className="acc-row acc-row--between">
          <h2 className="acc-h3">Tài nguyên mới ({data.fresh.length})</h2>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            data-testid="review-accept"
            disabled={!shown.length}
            onClick={acceptAll}
          >
            Chấp nhận tất cả ({shown.length})
          </button>
        </div>
        <p className="acc-muted">
          Mục mới hoặc vừa đổi nội dung của giáo viên, Vận hành. Dùng được ngay; chỉ từ chối khi có
          vấn đề.
        </p>
        <div className="lib-bar">
          <input
            className="ui-input"
            type="search"
            aria-label="Tìm theo tên, tag, tác giả"
            placeholder="Tìm theo tên, #tag, tác giả"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <span className="lib-bar__right">
            <select
              className="ui-input"
              aria-label="Loại"
              value={kind}
              onChange={(e) => setKind(e.target.value as ItemKind | '')}
              data-testid="review-kind"
            >
              <option value="">Mọi loại</option>
              {(Object.keys(KIND_NAME) as ItemKind[]).map((k) => (
                <option key={k} value={k}>
                  {KIND_NAME[k]}
                </option>
              ))}
            </select>
            <select
              className="ui-input"
              aria-label="Tác giả"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              data-testid="review-author"
            >
              <option value="">Mọi tác giả</option>
              {authors.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </span>
        </div>
        {shown.length === 0 ? (
          <Empty title={data.fresh.length ? 'Không có mục nào khớp' : 'Đã xem hết'} />
        ) : (
          <ul className="ops-list">
            {shown.map((x) =>
              row(
                x,
                day(x.updatedAt),
                <button
                  type="button"
                  className="ui-btn ui-btn--danger-line"
                  data-testid="review-reject"
                  onClick={() => reject(x)}
                >
                  Từ chối
                </button>,
              ),
            )}
          </ul>
        )}
      </section>
      {data.rejected.length > 0 && (
        <section aria-label="Bị từ chối" data-testid="review-rejected">
          <h2 className="acc-h3">Bị từ chối ({data.rejected.length})</h2>
          <ul className="ops-list">
            {data.rejected.map((x) =>
              row(
                x,
                day(x.updatedAt),
                <button
                  type="button"
                  className="ui-btn ui-btn--line"
                  data-testid="review-unreject"
                  onClick={() => act(() => lib.unreject(x.id))}
                >
                  Bỏ từ chối
                </button>,
                x.rejected,
              ),
            )}
          </ul>
        </section>
      )}
      {view && (
        <Drawer title={view.title} onClose={() => setView(null)} testId="review-drawer" wide>
          <div className="lib-preview">
            <ReviewPreview key={view.id} item={view} />
          </div>
        </Drawer>
      )}
    </>
  );
}
