// Kiểm duyệt (Học vụ, Admin; kế hoạch Giáo trình và Kiểm duyệt mục 2): tab của Thư viện, cùng bố cục (ô tìm, chip
// loại, thẻ, ngăn xem). Ba phần: "Bài trình duyệt" (Duyệt kèm ô "Công khai ngay", Trả lại kèm ghi chú),
// "Tài nguyên mới" (mặc định đạt, chỉ Từ chối khi có vấn đề; "Chấp nhận tất cả" tính các mục khớp bộ lọc),
// "Bị từ chối". Không có dữ liệu học sinh (K4).
import { useCallback, useEffect, useState } from 'react';
import type { Me } from '../core/apiClient';
import { KIND_NAME, type ItemKind, type MyItem, type ReviewQueue } from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import { Denied, NeedLogin, Shell } from './AccountShell';
import { go } from './accountRoutes';
import { libApi } from './ctx';
import { fromMine, type LibCard } from './KhoBai';
import { isManagerMe } from './libActions';
import {
  LibBar,
  LibCardBox,
  libDay,
  LibMore,
  matcher,
  PAGE,
  sortCards,
  useLibView,
  type LibSort,
} from './LibCards';
import { LibDrawer, LockButton } from './LibParts';
import { LibStatusBadge, LibTabs } from './libTabs';
import { ReviewGradeSide, ReviewTable } from './KiemDuyetTable';
import { Empty } from './OpsKit';
import { ReadingGradeBox, useSavedGrade } from './ReadingGradeBox';
import { guard, resourceHash } from './resourceActions';
import { reviewChanged } from './reviewCount';

export function KiemDuyet() {
  return (
    <NeedLogin title="Kiểm duyệt">
      {(me) =>
        isManagerMe(me) ? (
          <Queue me={me} />
        ) : (
          <Denied title="Kiểm duyệt" message="Trang này của Học vụ (hoặc Admin)." />
        )
      }
    </NeedLogin>
  );
}

type Part = 'submitted' | 'fresh' | 'rejected';
const PARTS: { id: Part; label: string; empty: string }[] = [
  { id: 'submitted', label: 'Bài trình duyệt', empty: 'Không có bài chờ duyệt' },
  { id: 'fresh', label: 'Tài nguyên mới', empty: 'Đã xem hết' },
  { id: 'rejected', label: 'Bị từ chối', empty: 'Không có mục bị từ chối' },
];
/** Máy chủ nhận tối đa chừng này mục mỗi lần chấp nhận. */
const ACCEPT_BATCH = 1000;

type Card = LibCard & { mark?: string };
const toCard = (part: Part, x: MyItem): Card => ({
  ...fromMine(x),
  at: (part === 'submitted' ? x.submittedAt : null) ?? x.updatedAt,
});
const metaOf = (part: Part, x: Card) =>
  `${x.ownerName} · ${part === 'submitted' ? 'gửi ' : ''}${libDay(x.at)}`;

function Queue({ me }: { me: Me }) {
  const lib = libApi()!;
  /** Mục Reading đang mở khung đánh giá. */
  const [graded, setGraded] = useState<string | null>(null);
  const [data, setData] = useState<ReviewQueue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [part, setPart] = useState<Part>('submitted');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<ItemKind | ''>('');
  const [author, setAuthor] = useState('');
  const [sort, setSort] = useState<LibSort>('new');
  const [view, toggleView] = useLibView();
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  /** Đổi sau mỗi lần đọc lại (ngăn xem đọc lại set). */
  const [rev, setRev] = useState(0);

  const load = useCallback(() => {
    void lib.reviewQueue().then(
      (d) => {
        setError(null);
        setData(d);
        setRev((n) => n + 1);
        reviewChanged();
      },
      (e: Error) => setError(e.message),
    );
  }, [lib]);
  useEffect(load, [load]);
  const grading = useSavedGrade(lib, (id) => {
    setGraded(id);
    load();
  });

  const all = (data?.[part] ?? []).map((x) => toCard(part, x));
  const match = matcher(q);
  const shown = sortCards(
    all.filter(
      (x) =>
        (!kind || x.kind === kind) &&
        (!author || x.ownerName === author) &&
        match([x.title, x.ownerName, ...(x.tags ?? [])]),
    ),
    sort,
  );
  const authors = [...new Set(all.map((x) => x.ownerName))].sort((a, b) =>
    a.localeCompare(b, 'vi'),
  );
  const viewing = shown.find((x) => x.id === open) ?? null;

  /** Làm một quyết định rồi đọc lại; đang xem mục đó thì sang mục kế. */
  const decide = (id: string | null, fn: () => Promise<boolean>) =>
    void guard(async () => {
      let done: boolean;
      try {
        done = await fn();
      } catch (e) {
        load();
        throw e;
      }
      if (!done) return;
      if (id && id === open) {
        const i = shown.findIndex((x) => x.id === id);
        setOpen((shown[i + 1] ?? shown[i - 1])?.id ?? null);
      }
      load();
    });

  const approve = (x: Card) =>
    decide(x.id, async () => {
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
      return true;
    });
  const back = (x: Card) =>
    decide(x.id, async () => {
      const r = await confirmDialog({
        title: `Trả lại "${x.title}"?`,
        input: { label: 'Ghi chú cho người soạn (bắt buộc)', value: '', required: true },
        confirmLabel: 'Trả lại',
      });
      if (!r.ok) return false;
      await lib.review(x.id, 'fix', r.value.trim());
      toast(`Đã trả lại "${x.title}".`);
      return true;
    });
  const reject = (x: Card) =>
    decide(x.id, async () => {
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
        input: { label: 'Lý do (bắt buộc)', value: '', required: true },
        confirmLabel: 'Từ chối',
        danger: true,
      });
      if (!r.ok) return false;
      await lib.reject(x.id, r.value.trim());
      toast(`Đã từ chối "${x.title}".`);
      return true;
    });
  const unreject = (x: Card) =>
    decide(x.id, async () => {
      await lib.unreject(x.id);
      toast(`Đã bỏ từ chối "${x.title}".`);
      return true;
    });
  const acceptOne = (x: Card) =>
    decide(x.id, async () => {
      const n = await lib.accept([{ originId: x.originId, mark: x.mark ?? '' }]);
      // 0: tác giả vừa đổi nội dung sau khi mở trang.
      toast(
        n ? `Đã chấp nhận "${x.title}".` : `"${x.title}" vừa đổi nội dung, hãy xem lại.`,
        n ? 'info' : 'warn',
      );
      if (!n) load();
      return n > 0;
    });
  const acceptAll = () =>
    decide(null, async () => {
      const list = shown.map((x) => ({ originId: x.originId, mark: x.mark ?? '' }));
      const hidden = list.length - Math.min(list.length, limit);
      const r = await confirmDialog({
        title: `Chấp nhận ${list.length} tài nguyên?`,
        body: [
          'Các mục được đánh dấu đã xem, không hiện lại ở đây trừ khi tác giả đổi nội dung. Mục không chuyển sang Hệ thống.',
          hidden ? `Gồm cả ${hidden} mục chưa hiện (bấm "Xem thêm" để xem).` : '',
        ]
          .filter(Boolean)
          .join(' '),
        confirmLabel: 'Chấp nhận tất cả',
      });
      if (!r.ok) return false;
      let n = 0;
      for (let i = 0; i < list.length; i += ACCEPT_BATCH)
        n += await lib.accept(list.slice(i, i + ACCEPT_BATCH));
      toast(`Đã chấp nhận ${n} mục.`);
      return true;
    });

  /** Nút quyết định trên thẻ và ở chân ngăn xem. */
  const button = (
    id: string,
    label: string,
    run: () => void,
    tone: 'primary' | 'line' | 'danger-line' = 'line',
  ) => (
    <button type="button" className={`ui-btn ui-btn--${tone}`} data-testid={id} onClick={run}>
      {label}
    </button>
  );
  const viewButton = (x: Card, tone: 'primary' | 'line') =>
    button('review-view', 'Xem', () => setOpen(x.id), tone);
  const cardActions = (x: Card) =>
    part === 'submitted' ? (
      <>
        {button('review-approve', 'Duyệt', () => approve(x), 'primary')}
        {viewButton(x, 'line')}
        {button('review-back', 'Trả lại', () => back(x))}
      </>
    ) : part === 'fresh' ? (
      <>
        {viewButton(x, 'primary')}
        {button('review-reject', 'Từ chối', () => reject(x), 'danger-line')}
      </>
    ) : (
      <>
        {viewButton(x, 'primary')}
        {button('review-unreject', 'Bỏ từ chối', () => unreject(x))}
      </>
    );
  const drawerActions = (x: Card) =>
    part === 'submitted' ? (
      <>
        {button('review-drawer-approve', 'Duyệt', () => approve(x), 'primary')}
        {button('review-drawer-back', 'Trả lại', () => back(x))}
      </>
    ) : part === 'fresh' ? (
      <>
        {button('review-drawer-accept', 'Chấp nhận', () => acceptOne(x), 'primary')}
        {button('review-drawer-reject', 'Từ chối', () => reject(x), 'danger-line')}
      </>
    ) : (
      button('review-drawer-unreject', 'Bỏ từ chối', () => unreject(x), 'primary')
    );

  const reset = () => setLimit(PAGE);
  const searchTag = (t: string) => {
    setQ(`#${t}`);
    setOpen(null);
    reset();
  };
  /** Mục cha: đang ở phần này thì mở ngăn, không thì sang trang Chi tiết. */
  const openParent = (id: string) => {
    if (shown.some((x) => x.id === id)) setOpen(id);
    else go(resourceHash(id));
  };
  const current = PARTS.find((p) => p.id === part)!;
  const rate = part === 'submitted' ? shown.find((x) => x.id === graded) : undefined;
  const raw = (id: string) => data?.[part].find((x) => x.id === id);
  const runGrade = (id: string) => {
    const r = raw(id)?.reading;
    grading.ask(id, {
      level: r?.level ?? undefined,
      genre: r?.grade?.genre,
      targets: r?.grade?.targets,
    });
  };

  return (
    <Shell title="Thư viện">
      <div className="lib-tabs">
        <LibTabs me={me} tab="review" />
        <input
          className="ui-input lib-tools__search"
          type="search"
          aria-label="Tìm theo tên, tag, tác giả"
          placeholder="Tìm theo tên, #tag, tác giả"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            reset();
          }}
          data-testid="lib-search"
        />
      </div>
      <LibBar
        kind={kind}
        onKind={(k) => {
          setKind(k);
          reset();
        }}
        sort={sort}
        onSort={setSort}
        view={view}
        onView={toggleView}
      />
      <div className="lib-bar">
        <div className="acc-tabs lib-parts" role="tablist" aria-label="Phần kiểm duyệt">
          {PARTS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="acc-tab"
              role="tab"
              aria-selected={part === p.id}
              data-testid={`review-part-${p.id}`}
              onClick={() => {
                setPart(p.id);
                setAuthor('');
                setOpen(null);
                reset();
              }}
            >
              {p.label}
              {data ? ` (${data[p.id].length})` : ''}
            </button>
          ))}
        </div>
        <span className="lib-bar__right">
          <select
            className="ui-input"
            aria-label="Tác giả"
            value={author}
            onChange={(e) => {
              setAuthor(e.target.value);
              reset();
            }}
            data-testid="review-author"
          >
            <option value="">Mọi tác giả</option>
            {authors.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          {part === 'fresh' && (
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              data-testid="review-accept"
              disabled={!shown.length}
              onClick={acceptAll}
            >
              Chấp nhận tất cả ({shown.length})
            </button>
          )}
        </span>
      </div>
      {part === 'fresh' && (
        <p className="acc-muted">
          Mục mới hoặc vừa đổi nội dung của giáo viên, Vận hành. Dùng được ngay; chỉ từ chối khi có
          vấn đề.
        </p>
      )}
      {error && (
        <div className="acc-row">
          <p className="acc-warn" role="alert">
            {error}
          </p>
          {button('review-retry', 'Thử lại', load)}
        </div>
      )}
      {!data ? (
        !error && <p className="acc-muted">Đang tải…</p>
      ) : (
        <section aria-label={current.label} data-testid={`review-${part}`}>
          {grading.ui}
          {shown.length === 0 ? (
            <Empty title={all.length ? 'Không có mục nào khớp' : current.empty} />
          ) : part === 'submitted' ? (
            <div className="kd-two">
              <ReviewTable
                list={shown.slice(0, limit).flatMap((x) => raw(x.id) ?? [])}
                open={rate?.id ?? null}
                busy={grading.busy}
                onGrade={(id) => setGraded((v) => (v === id ? null : id))}
                onRun={(x) => runGrade(x.id)}
                actions={(x) => cardActions(shown.find((c) => c.id === x.id)!)}
              />
              {rate && raw(rate.id)?.reading?.grade && (
                <ReviewGradeSide
                  title={rate.title}
                  grade={raw(rate.id)!.reading!.grade!}
                  onClose={() => setGraded(null)}
                  onRead={() => setOpen(rate.id)}
                  onBack={() => back(rate)}
                  onApprove={() => approve(rate)}
                  rerun={() => runGrade(rate.id)}
                />
              )}
            </div>
          ) : (
            <div className={view === 'grid' ? 'acc-cards kho-grid' : 'lib-list'} data-view={view}>
              {shown.slice(0, limit).map((x) => (
                <LibCardBox
                  key={x.id}
                  testId="review-item"
                  item={x}
                  view={view}
                  by={x.ownerName}
                  onOpen={() => setOpen(x.id)}
                  onOpenParent={openParent}
                  lib={lib}
                  onTag={searchTag}
                  // Chỉ mục mới đổi khóa được ngay trên thẻ; hai phần kia chỉ xem.
                  lock={
                    <LockButton
                      lib={lib}
                      me={part === 'fresh' ? me : null}
                      item={x}
                      onChanged={load}
                      card
                    />
                  }
                  actions={cardActions(x)}
                />
              ))}
            </div>
          )}
          <LibMore limit={limit} total={shown.length} onMore={() => setLimit(limit + PAGE)} />
        </section>
      )}
      {viewing && (
        <LibDrawer
          key={viewing.id}
          lib={lib}
          me={me}
          item={viewing}
          rev={rev}
          readOnly
          onClose={() => setOpen(null)}
          onOpen={openParent}
          onTag={searchTag}
          onChanged={load}
          onAddChild={() => undefined}
          intro={
            <>
              <p className="acc-muted" data-testid="review-drawer-info">
                {KIND_NAME[viewing.kind]} · {metaOf(part, viewing)} · mục{' '}
                {shown.indexOf(viewing) + 1} / {shown.length}
              </p>
              <LibStatusBadge item={viewing} />
              {viewing.kind === 'reading' && (
                <ReadingGradeBox lib={lib} id={viewing.id} canRun startOpen />
              )}
            </>
          }
          footer={drawerActions(viewing)}
        />
      )}
    </Shell>
  );
}
