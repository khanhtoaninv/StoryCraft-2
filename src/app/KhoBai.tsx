// Thư viện chung (SPEC §11.3 bản 3.0; mốc 12 đợt 2; thay "Kho bài" của trường ở mốc 11): bài app và tài
// nguyên đã được Học vụ duyệt, dùng cho mọi trường. Tìm theo tên, lọc theo loại. Mỗi dòng: Dạy / Xem, Mở,
// Bản mới (bài của mình). Tải bài Storyline (zip) vào "Của tôi". Học vụ / Admin gỡ được mục khỏi thư viện.
import { useEffect, useRef, useState } from 'react';
import {
  KIND_NAME,
  VISIBILITY_NAME,
  type ItemKind,
  type KhoItem,
  type MyItem,
  type Visibility,
} from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { go } from './accountRoutes';
import { canAuthor, libApi } from './ctx';
import { readStorylineZip, uploadStoryline } from './storylineUpload';
import type { Picked } from './ResourcePicker';
import { UseForSession } from './UseForSession';
import { Badge, MoreMenu } from './OpsKit';
import {
  cloneCourse,
  editItemInfo,
  guard,
  KindCover,
  newRevision,
  resourceHash,
  unpublishItem,
} from './resourceActions';
import { kindOfFile, uploadFileItem } from './MyFiles';

/** Mở chế độ Dạy: toàn màn hình phải xin ngay trong lúc bấm. */
export function teach(item: Pick<KhoItem, 'kind' | 'id'>) {
  void document.documentElement.requestFullscreen?.().catch(() => undefined);
  go(
    item.kind === 'storyline'
      ? `#/sl/${encodeURIComponent(item.id)}`
      : `#/play/${encodeURIComponent(item.id)}`,
  );
}

/** Mở mục ngoài app (PDF, video, audio, HTML, link) ở thẻ mới. */
export async function viewItem(id: string) {
  const lib = libApi();
  if (!lib) return;
  try {
    const it = await lib.item(id);
    const href = it.url ?? it.fileUrl;
    if (href) window.open(href, '_blank', 'noopener');
  } catch (e) {
    toast(`Không mở được: ${(e as Error).message}`, 'error');
  }
}

const day = (t: number) => new Date(t).toLocaleDateString('vi-VN');

/** Chưa đăng nhập: thư viện chung, giáo trình chỉ có trên máy chủ. */
export function NeedSchool({ title }: { title: string }) {
  const a = useAccount();
  return (
    <Shell title={title}>
      <p className="acc-msg" role="status">
        {a.status === 'in'
          ? `${title} có khi dùng tài khoản. Về danh sách course, chọn "Nơi lưu" là "Của tôi".`
          : `${title} có khi đăng nhập tài khoản. `}
        {a.status !== 'in' && <a href="#/dang-nhap">Đăng nhập</a>}
      </p>
    </Shell>
  );
}

const KINDS: ItemKind[] = ['course', 'pdf', 'video', 'audio', 'link', 'html', 'storyline'];
const PAGE = 24;

/** Hàng lọc theo chế độ hiển thị (Q1: giữ hai tab của đặc tả, thêm hàng lọc). */
type VisFilter = 'all' | Visibility | 'pending';
const VIS_FILTERS: [VisFilter, string][] = [
  ['all', 'Tất cả'],
  ['private', VISIBILITY_NAME.private],
  ['curriculum', VISIBILITY_NAME.curriculum],
  ['public', VISIBILITY_NAME.public],
  ['pending', 'Chờ duyệt'],
];

/** Một thẻ: mục đã duyệt của thư viện, hoặc mục của mình / hàng chờ (chưa duyệt). */
type CardItem = KhoItem & { waiting?: boolean; draft?: boolean };
const asCard = (m: MyItem): CardItem => ({
  kind: m.kind,
  id: m.id,
  originId: m.originId,
  title: m.title,
  rev: m.rev,
  doneAt: m.updatedAt,
  ownerId: m.ownerId,
  ownerName: m.ownerName,
  visibility: m.visibility ?? 'private',
  waiting: m.libStatus === 'pending',
  draft: m.libStatus !== 'approved',
});

export function KhoBai() {
  const lib = libApi();
  const account = useAccount();
  const [items, setItems] = useState<KhoItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<ItemKind | ''>('');
  const file = useRef<HTMLInputElement>(null);
  const direct = useRef<HTMLInputElement>(null);
  const me = account.status === 'in' ? account.me : null;
  const author = canAuthor(me);
  const manager = !!me && (me.user.academic || me.user.sysAdmin);
  const teacher = !!me && me.schools.some((x) => x.roles.includes('teacher'));
  const [using, setUsing] = useState<Picked | null>(null);
  const [vis, setVis] = useState<VisFilter>('all');
  const [mineList, setMineList] = useState<MyItem[]>([]);
  const [queue, setQueue] = useState<MyItem[]>([]);
  // Đã duyệt: hiện 24 thẻ đầu, "Xem thêm" mở thêm 24.
  const [limit, setLimit] = useState(PAGE);

  const refresh = () => {
    if (!lib) return;
    void lib.library(q.trim(), kind).then(
      (r) => {
        setError(null);
        setItems(r);
      },
      (e: Error) => {
        setError(e.message);
        setItems([]);
      },
    );
  };
  useEffect(refresh, [lib, kind]);
  // Mục chưa duyệt không có ở thư viện chung: đọc thêm Của tôi (người soạn) và hàng chờ (Học vụ).
  useEffect(() => {
    if (!lib) return;
    if (author) void lib.mine().then(setMineList, () => setMineList([]));
    if (manager) void lib.queue().then(setQueue, () => setQueue([]));
  }, [lib, author, manager]);

  if (!lib) return <NeedSchool title="Thư viện chung" />;

  const run = guard;
  // Bảng 12.4: bản mới chỉ bài của mình. Máy chủ kiểm lại.
  const mine = (it: KhoItem) => it.ownerId === me?.user.id;
  const newRev = (it: KhoItem) => run(() => newRevision(it));
  const clone = (it: KhoItem) => run(() => cloneCourse(it));
  const unpublish = (it: KhoItem) =>
    run(async () => {
      if (await unpublishItem(lib, it)) refresh();
    });
  const editInfo = (it: KhoItem) =>
    run(async () => {
      if (await editItemInfo(lib, it)) refresh();
    });
  const waiting = manager ? queue : mineList.filter((m) => m.libStatus === 'pending');
  const needle = q.trim().toLowerCase();
  const fromMine = (list: MyItem[]) =>
    list
      .filter(
        (m) => (!kind || m.kind === kind) && (!needle || m.title.toLowerCase().includes(needle)),
      )
      .map(asCard);
  const cards: CardItem[] | null =
    vis === 'pending'
      ? fromMine(waiting)
      : vis === 'private'
        ? fromMine(mineList.filter((m) => (m.visibility ?? 'private') === 'private'))
        : (items?.filter((it) => vis === 'all' || it.visibility === vis) ?? null);
  // S1c: Học vụ tải tệp / link thẳng vào thư viện chung.
  const publishFile = (f: File) =>
    run(async () => {
      const k = kindOfFile(f);
      if (!k) throw new Error('Chỉ nhận PDF, video, audio, HTML.');
      setBusy(`Đang tải "${f.name}"…`);
      try {
        await uploadFileItem(lib, f, k);
      } finally {
        setBusy(null);
      }
      toast(`Đã đưa "${f.name}" vào thư viện chung.`);
      refresh();
    });
  const publishLink = () =>
    run(async () => {
      const d = await confirmDialog({
        title: 'Thêm link vào thư viện chung',
        fields: [
          { label: 'Tên', value: '' },
          { label: 'Link (https://…)', value: '' },
        ],
        confirmLabel: 'Thêm',
      });
      if (!d.ok) return;
      const [title, url] = d.values ?? [];
      await lib.createItem({ kind: 'link', title: title ?? '', url: url ?? '' });
      toast(`Đã thêm link "${title}" vào thư viện chung.`);
      refresh();
    });
  const upload = (f: File) =>
    run(async () => {
      setBusy('Đang giải nén…');
      try {
        const zip = await readStorylineZip(new Uint8Array(await f.arrayBuffer()));
        const title = f.name.replace(/\.zip$/i, '') || 'Bài Storyline';
        const r = await uploadStoryline(lib, title, zip, (d, n) =>
          setBusy(n ? `Đang tải lên ${d}/${n} tệp…` : 'Đang ghi…'),
        );
        toast(
          `Đã thêm bài Storyline "${title}" vào Của tôi (tệp khởi chạy ${r.entry}). Trình duyệt để đưa vào thư viện chung.`,
        );
      } finally {
        setBusy(null);
      }
    });

  return (
    <Shell title="Thư viện chung">
      <div className="acc-row acc-row--between">
        <p className="acc-muted">Đã duyệt, dùng cho mọi trường.</p>
        <span className="acc-actions">
          {manager && queue.length > 0 && (
            <a className="ui-btn ui-btn--line" href="#/cho-duyet" data-testid="lib-queue-count">
              Chờ duyệt <Badge tone="warn">{queue.length}</Badge>
            </a>
          )}
          <a className="ui-btn ui-btn--line" href="#/giao-trinh">
            Giáo trình
          </a>
          {manager && !author && (
            <>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!!busy}
                data-testid="lib-upload"
                onClick={() => direct.current?.click()}
              >
                Tải tệp lên thư viện…
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => void publishLink()}
              >
                Thêm link…
              </button>
              <input
                ref={direct}
                type="file"
                accept=".pdf,.mp4,.webm,.mov,.mp3,.m4a,.wav,.ogg,.html,.htm"
                hidden
                data-testid="lib-file"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void publishFile(f);
                  e.target.value = '';
                }}
              />
            </>
          )}
          {author && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!!busy}
              data-testid="sl-upload"
              onClick={() => file.current?.click()}
            >
              Tải bài Storyline (zip)…
            </button>
          )}
        </span>
        <input
          ref={file}
          type="file"
          accept=".zip,application/zip"
          hidden
          data-testid="sl-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = '';
          }}
        />
      </div>
      {/* 0.12.44: một hàng tab (Hệ thống / Của tôi rồi chế độ hiển thị), loại bài là chip. */}
      <div className="lib-tabs">
        <div className="acc-chips" role="tablist" aria-label="Thư viện">
          <button type="button" className="acc-tab" role="tab" aria-selected={true}>
            Hệ thống
          </button>
          {author && (
            <a className="acc-tab" role="tab" aria-selected={false} href="#/soan">
              Của tôi
            </a>
          )}
        </div>
        <span className="lib-tabs__sep" aria-hidden="true" />
        <div className="acc-chips" role="group" aria-label="Chế độ hiển thị">
          {VIS_FILTERS.map(([v, label]) => (
            <button
              key={v}
              type="button"
              className="acc-tab"
              aria-pressed={vis === v}
              aria-selected={vis === v}
              data-testid={`lib-vis-${v}`}
              onClick={() => {
                setVis(v);
                setLimit(PAGE);
              }}
            >
              {label}
              {v === 'pending' && waiting.length > 0 ? ` (${waiting.length})` : ''}
            </button>
          ))}
        </div>
      </div>
      <form
        className="lib-tools"
        onSubmit={(e) => {
          e.preventDefault();
          setLimit(PAGE);
          refresh();
        }}
      >
        <input
          className="ui-input lib-tools__search"
          type="search"
          aria-label="Tìm theo tên"
          placeholder="Tìm theo tên"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          data-testid="lib-search"
        />
        <button type="submit" className="ui-btn ui-btn--line">
          Tìm
        </button>
      </form>
      <div className="acc-chips lib-kinds" role="group" aria-label="Loại" data-testid="lib-kind">
        {(['', ...KINDS] as (ItemKind | '')[]).map((k) => (
          <button
            key={k || 'all'}
            type="button"
            className="ops-filter-chip"
            aria-pressed={kind === k}
            data-testid={`lib-kind-${k || 'all'}`}
            onClick={() => {
              setKind(k);
              setLimit(PAGE);
            }}
          >
            {k ? KIND_NAME[k] : 'Mọi loại'}
          </button>
        ))}
      </div>
      {busy && (
        <p className="acc-msg" role="status" data-testid="sl-busy">
          {busy}
        </p>
      )}
      {error && (
        <p className="acc-warn" role="alert">
          {error}
        </p>
      )}
      {cards === null && <p className="acc-muted">Đang tải…</p>}
      {cards?.length === 0 && !error && (
        <p className="acc-muted">
          {vis === 'all'
            ? 'Chưa có mục nào. Ở "Của tôi", bấm "Trình duyệt" ở bài đã soạn xong; Học vụ duyệt thì bài vào thư viện chung.'
            : 'Không có mục nào khớp bộ lọc.'}
        </p>
      )}
      {!!cards?.length && (
        <div className="acc-cards kho-grid" data-testid="kho-list">
          {cards.slice(0, limit).map((it) => (
            <article
              key={it.id}
              className="acc-card kho-card"
              data-testid="kho-item"
              data-id={it.id}
              data-kind={it.kind}
            >
              <a
                className="kho-card__open"
                href={resourceHash(it.id)}
                aria-label={`Chi tiết: ${it.title}`}
                data-testid="kho-open"
              >
                <KindCover kind={it.kind} />
                <b className="kho-card__title">{it.title}</b>
              </a>
              <span className="acc-muted">
                {[it.grade, it.topic, it.minutes ? `${it.minutes} phút` : null]
                  .filter(Boolean)
                  .join(' · ') || KIND_NAME[it.kind]}
                {it.kind === 'course' ? ` · bản ${it.rev}` : ''}
              </span>
              {it.description && <p className="kho-card__desc">{it.description}</p>}
              <span className="acc-muted">
                {it.ownerName} · {it.draft ? 'sửa' : 'duyệt'} {day(it.doneAt)}
              </span>
              <span className="acc-row">
                {it.visibility && (
                  <span className="acc-chip" data-testid="kho-visibility">
                    {VISIBILITY_NAME[it.visibility]}
                  </span>
                )}
                {(it.waiting || queue.some((x) => x.originId === it.originId)) && (
                  <Badge tone="warn">Chờ duyệt</Badge>
                )}
                {!!it.lessons && (
                  <span className="acc-muted" data-testid="kho-lessons">
                    Dùng ở {it.lessons} lesson
                  </span>
                )}
              </span>
              <span className="kho-card__acts">
                {teacher && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--primary"
                    data-testid="kho-use"
                    title="Dùng cho buổi…"
                    onClick={() =>
                      setUsing({
                        kind: it.kind === 'course' ? 'lesson' : 'item',
                        ref: it.id,
                        title: it.title,
                        itemKind: it.kind,
                      })
                    }
                  >
                    Dùng cho buổi
                  </button>
                )}
                <button
                  type="button"
                  className={teacher ? 'ui-btn ui-btn--line' : 'ui-btn ui-btn--primary'}
                  onClick={() =>
                    it.kind === 'course' || it.kind === 'storyline'
                      ? teach(it)
                      : void viewItem(it.id)
                  }
                >
                  {(it.kind === 'course' || it.kind === 'storyline') && mine(it) ? 'Dạy' : 'Xem'}
                </button>
                {!it.draft && (manager || (it.kind === 'course' && (mine(it) || author))) && (
                  <MoreMenu label={`Thao tác khác: ${it.title}`}>
                    {it.kind === 'course' && mine(it) && (
                      <a className="ui-btn ui-btn--line" href={`#/c/${encodeURIComponent(it.id)}`}>
                        Mở
                      </a>
                    )}
                    {it.kind === 'course' && !mine(it) && author && (
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        data-testid="kho-clone"
                        onClick={() => void clone(it)}
                      >
                        Nhân bản về Của tôi
                      </button>
                    )}
                    {it.kind === 'course' && mine(it) && author && (
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        onClick={() => void newRev(it)}
                      >
                        Bản mới
                      </button>
                    )}
                    {manager && (
                      <>
                        <button
                          type="button"
                          className="ui-btn ui-btn--line"
                          data-testid="kho-info"
                          onClick={() => void editInfo(it)}
                        >
                          Sửa mô tả
                        </button>
                        <button
                          type="button"
                          className="ui-btn ui-btn--danger-line"
                          onClick={() => void unpublish(it)}
                        >
                          Gỡ…
                        </button>
                      </>
                    )}
                  </MoreMenu>
                )}
              </span>
            </article>
          ))}
        </div>
      )}
      {!!cards && cards.length > limit && (
        <div className="acc-row lib-more">
          <span className="acc-muted">
            Đang hiện {limit} / {cards.length} mục
          </span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="lib-more"
            onClick={() => setLimit(limit + PAGE)}
          >
            Xem thêm
          </button>
        </div>
      )}
      {using && me && <UseForSession me={me} item={using} onClose={() => setUsing(null)} />}
    </Shell>
  );
}
