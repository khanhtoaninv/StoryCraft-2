// Hộp chọn nội dung dùng chung cho "+ Nội dung" của lesson (Học vụ) và "Chọn từ Thư viện" (giáo viên): tab
// nguồn, ô tìm, chip loại, sắp xếp, hàng có hình loại / tag / dấu Set, khung xem bên phải; chân hộp ghim đáy
// liệt kê mục đã chọn kèm nguồn. Hai hộp chỉ khác nguồn, quyền và cách chọn set (người gọi quyết ở `onToggle`).
import { useState, type ReactNode } from 'react';
import { KIND_NAME, type ItemKind } from '../core/serverLib';
import { Icon } from '../ui/Icon';
import { teach, viewItem } from './KhoBai';
import { ByLine } from './ResourceLine';
import { KINDS, LibMore, matcher, PAGE, sortCards, type LibSort } from './LibCards';
import { Tags } from './LibParts';
import { Empty } from './OpsKit';
import { PickFrame, type PickGroup } from './PickFrame';
import { KindCover } from './resourceActions';
import { MediaFrame, ReviewPreview } from './ReviewPreview';

export interface PickEntry {
  /** Khóa riêng trong hộp (cũng là khóa của mục đã chọn). */
  key: string;
  /** Con trỏ sẽ ghi (mã mục, mã tệp). */
  ref: string;
  /** Mã dòng bài (set, "đã có"); tệp của lớp: như `ref`. */
  origin: string;
  kind: ItemKind;
  title: string;
  /** Tác giả hoặc nơi để. */
  by: string;
  /** Mã tài khoản người tạo (hiện ảnh đại diện thật). */
  byId?: string | null;
  at: number;
  tags: string[];
  parent?: { originId: string; title: string } | null;
  /** Thư mục chứa mục (Của tôi, Hệ thống); null = gốc. */
  folder?: string | null;
  /** Chữ thêm ở dòng phụ (trạng thái khóa…). */
  state?: string;
  /** Đã có sẵn: không chọn lại. */
  had?: boolean;
  /** Tệp, link của lớp (không phải mục thư viện). */
  file?: { url: string | null; fileUrl: string | null };
}

export interface PickChosen {
  entry: PickEntry;
  /** Tên nguồn, hiện ở chân hộp. */
  from: string;
}

function openFull(e: PickEntry) {
  if (e.file) {
    const href = e.file.url ?? e.file.fileUrl;
    if (href) window.open(href, '_blank', 'noopener');
    return;
  }
  // Reading, Map tour không có tệp để mở ở thẻ mới: mở thẳng khung dạy.
  if (['course', 'storyline', 'reading', 'maptour'].includes(e.kind))
    teach({ kind: e.kind, id: e.ref });
  else void viewItem(e.ref);
}

/** Tệp, link của lớp: xem tại chỗ (mục thư viện dùng `ReviewPreview`). */
function FilePreview({ entry }: { entry: PickEntry }) {
  const { url, fileUrl } = entry.file!;
  return (
    <MediaFrame
      kind={entry.kind}
      title={entry.title}
      fileUrl={fileUrl}
      url={entry.kind === 'link' ? url : null}
    />
  );
}

export function ContentPicker({
  title,
  context,
  testId,
  onGroup,
  tabs,
  tab,
  onTab,
  tabTest,
  entries,
  chosen,
  onToggle,
  tools,
  notice,
  footStart,
  addTest,
  busy,
  onAdd,
  onAddOne,
  onClose,
}: {
  title: string;
  /** Dòng phụ tiêu đề: buổi nào, lesson nào. */
  context?: string;
  testId: string;
  /** Có thì hiện cột nhóm Giáo trình / Thư viện / Học sinh. */
  onGroup?: (g: PickGroup) => void;
  tabs: { id: string; label: string }[];
  tab: string;
  onTab: (id: string) => void;
  /** Tiền tố mã kiểm của nút tab. */
  tabTest: string;
  /** Mục của tab đang mở; `null`: đang tải. */
  entries: PickEntry[] | null;
  chosen: PickChosen[];
  onToggle: (e: PickEntry) => void;
  /** Nút thêm cạnh ô tìm (Tải lên, Dán link). */
  tools?: ReactNode;
  /** Cảnh báo phía trên chân hộp. */
  notice?: ReactNode;
  /** Nút ở đầu chân hộp ("+ Tạo mới"). */
  footStart?: ReactNode;
  addTest: string;
  busy?: boolean;
  onAdd: () => void;
  /** Có thì mỗi dòng có nút "Thêm vào" (thêm ngay mục đó, hộp vẫn mở); không thì nút "Xem". */
  onAddOne?: (e: PickEntry) => void | Promise<void>;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<ItemKind | ''>('');
  const [tag, setTag] = useState('');
  const [sort, setSort] = useState<LibSort>('new');
  const [open, setOpen] = useState<string[]>([]);
  const [viewing, setViewing] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const picked = (e: PickEntry) => chosen.some((c) => c.entry.key === e.key);
  const match = matcher(q);
  const hit = (e: PickEntry) =>
    (!kind || e.kind === kind) &&
    (!tag || e.tags.includes(tag)) &&
    match([e.title, e.by, ...e.tags]);
  const filtering = !!(q.trim() || kind || tag);

  const all = sortCards(entries ?? [], sort);
  const here = new Set(all.map((e) => e.origin));
  /** Mục con nằm dưới mục cha khi mục cha cùng tab; không thì đứng riêng. */
  const isChild = (e: PickEntry) => !!e.parent && here.has(e.parent.originId);
  const groups = all
    .filter((e) => !isChild(e))
    .map((e) => {
      const kids = all.filter((k) => isChild(k) && k.parent!.originId === e.origin);
      const hits = filtering ? kids.filter(hit) : kids;
      return { e, kids, hits, show: hit(e) || (filtering && hits.length > 0) };
    })
    .filter((g) => g.show);
  const view = all.find((e) => e.key === viewing) ?? null;

  const reset = () => setLimit(PAGE);
  const pickTag = (t: string) => {
    setTag(t);
    reset();
  };

  const row = (e: PickEntry, child: boolean, kids: number, expanded: boolean) => (
    <li
      key={e.key}
      className={child ? 'pickc-row pickc-row--sub' : 'pickc-row'}
      data-testid="pick-row"
      data-id={e.origin}
      data-ref={e.ref}
      data-on={picked(e) ? 'true' : undefined}
      aria-current={view?.key === e.key ? 'true' : undefined}
      onClick={(ev) => {
        if (!(ev.target as HTMLElement).closest('input,button')) setViewing(e.key);
      }}
    >
      <input
        type="checkbox"
        aria-label={`Chọn ${e.title}`}
        checked={!!e.had || picked(e)}
        disabled={e.had}
        onChange={() => onToggle(e)}
      />
      <KindCover kind={e.kind} />
      <span className="pickc-row__text">
        <b>{e.title}</b>
        <ByLine name={e.by} extra={e.state} userId={e.byId} />
      </span>
      {!view && (
        <span className="pickc-row__tags">
          <Tags tags={e.tags.slice(0, 2)} onPick={pickTag} />
        </span>
      )}
      {e.had && <span className="pickc-had">Đã có</span>}
      {kids > 0 && (
        <button
          type="button"
          className="lib-setmark pickc-set"
          aria-expanded={expanded}
          data-testid="pick-set"
          onClick={() =>
            setOpen((o) => (o.includes(e.key) ? o.filter((k) => k !== e.key) : [...o, e.key]))
          }
        >
          Set {kids}
          <Icon name={expanded ? 'chevronDown' : 'chevronRight'} />
        </button>
      )}
      {onAddOne ? (
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="pick-add-one"
          disabled={e.had || busy}
          onClick={() => void onAddOne(e)}
        >
          Thêm vào
        </button>
      ) : (
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="pick-view"
          onClick={() => setViewing(e.key)}
        >
          Xem
        </button>
      )}
    </li>
  );

  return (
    <PickFrame
      title={title}
      session={context}
      group="library"
      onGroup={onGroup}
      testId={testId}
      onClose={onClose}
      foot={
        <>
          {notice}
          <div className="pickc-foot">
            {footStart}
            <div className="pickc-chosen" data-testid="pick-chosen">
              {chosen.map((c) => (
                <button
                  key={c.entry.key}
                  type="button"
                  className="pickc-chip"
                  aria-label={`Bỏ chọn ${c.entry.title}`}
                  onClick={() => onToggle(c.entry)}
                >
                  {c.entry.title}
                  <span className="acc-muted">· {c.from}</span>
                  <Icon name="close" />
                </button>
              ))}
              {!chosen.length && <span className="acc-muted">Chưa chọn mục nào.</span>}
            </div>
            <button type="button" className="ui-btn" onClick={onClose}>
              Hủy
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              data-testid={addTest}
              disabled={!chosen.length || busy}
              onClick={onAdd}
            >
              Thêm {chosen.length || ''} mục
            </button>
          </div>
        </>
      }
    >
      <div className="pickc-top">
        <div className="acc-tabs" role="tablist" aria-label="Nguồn">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              className="acc-tab"
              aria-selected={tab === t.id}
              data-testid={`${tabTest}-${t.id}`}
              onClick={() => {
                onTab(t.id);
                setViewing(null);
                reset();
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input
          className="ui-input pickc-search"
          type="search"
          aria-label="Tìm theo tên, tag, tác giả"
          placeholder="Tìm theo tên, #tag, tác giả"
          data-testid="pick-search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            reset();
          }}
        />
        {tools}
      </div>
      <div className="lib-bar">
        <select
          className="ui-input lib-select"
          aria-label="Loại"
          data-testid="pick-kind"
          value={kind}
          onChange={(e) => {
            setKind(e.target.value as ItemKind | '');
            reset();
          }}
        >
          <option value="">Loại: Tất cả{entries ? ` (${entries.length})` : ''}</option>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_NAME[k]}
              {entries ? ` (${entries.filter((x) => x.kind === k).length})` : ''}
            </option>
          ))}
        </select>
        <select
          className="ui-input lib-select"
          aria-label="Sắp xếp"
          value={sort}
          onChange={(e) => setSort(e.target.value as LibSort)}
        >
          <option value="new">Mới nhất</option>
          <option value="name">Tên A–Z</option>
          <option value="kind">Theo loại</option>
        </select>
      </div>
      {tag && (
        <div className="acc-row">
          <span className="acc-muted">Đang lọc tag</span>
          <button
            type="button"
            className="lib-tag"
            aria-label={`Bỏ lọc tag ${tag}`}
            onClick={() => pickTag('')}
          >
            #{tag} <Icon name="close" />
          </button>
        </div>
      )}
      <div className="pickc-body">
        <div className="pickc-scroll">
          {!entries ? (
            <p className="acc-muted">Đang tải…</p>
          ) : !groups.length ? (
            <Empty title="Không có mục nào khớp" />
          ) : (
            <ul className="pickc-list">
              {groups.slice(0, limit).flatMap(({ e, kids, hits }) => {
                const expanded = open.includes(e.key) || (filtering && hits.length > 0);
                return [
                  row(e, false, kids.length, expanded),
                  ...(expanded ? hits.map((k) => row(k, true, 0, false)) : []),
                ];
              })}
            </ul>
          )}
          <LibMore limit={limit} total={groups.length} onMore={() => setLimit((n) => n + PAGE)} />
        </div>
        {view && (
          <aside className="pickc-view" aria-label="Xem nội dung" data-testid="pick-preview">
            <div className="acc-row acc-row--between">
              <h3 className="acc-h3">{view.title}</h3>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                aria-label="Đóng khung xem"
                onClick={() => setViewing(null)}
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="pickc-view__media">
              {view.file ? (
                <FilePreview key={view.key} entry={view} />
              ) : (
                <ReviewPreview
                  key={view.key}
                  bare
                  item={{ id: view.ref, kind: view.kind, title: view.title }}
                />
              )}
            </div>
            <ByLine name={view.by} extra={view.state} userId={view.byId} />
            {view.tags.length > 0 && (
              <span className="acc-muted">{view.tags.map((t) => `#${t}`).join(' ')}</span>
            )}
            <div className="pickc-view__acts">
              <button type="button" className="ui-btn ui-btn--line" onClick={() => openFull(view)}>
                Mở toàn màn
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={view.had}
                onClick={() => onToggle(view)}
              >
                {view.had ? 'Đã có' : picked(view) ? 'Bỏ chọn' : 'Chọn mục này'}
              </button>
            </div>
          </aside>
        )}
      </div>
    </PickFrame>
  );
}
