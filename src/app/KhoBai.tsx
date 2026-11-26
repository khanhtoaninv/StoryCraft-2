// Thư viện (SPEC §11.3, §11.6; kế hoạch Giáo trình và Kiểm duyệt mục 1): tab "Chung" (mục đang Công khai),
// "Của tôi" (mọi mục của mình, Thùng rác); Học vụ, Admin thêm "Hệ thống" và "Kiểm duyệt". Cùng một bố cục cho mọi
// tài khoản, không có quyền thì ẩn nút. Chủ mục tự chia sẻ bằng khóa; set một cha nhiều con; "+ Tạo mới".
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { importCourseJson } from '../core/io';
import { KIND_NAME, type ItemKind, type KhoItem, type MyItem } from '../core/serverLib';
import { TRASH_DAYS } from '../core/storage';
import { Icon } from '../ui/Icon';
import { confirmDialog, toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { Shell } from './AccountShell';
import { go } from './accountRoutes';
import { canAuthor, libApi, setWhere, storage } from './ctx';
import {
  exportEntry,
  hasMineMe,
  isManagerMe,
  ownsEntry,
  renameEntry,
  submitEntry,
  trashEntry,
  withdrawEntry,
  type LibEntry,
} from './libActions';
import { LibStatusBadge, LibTabs, type LibTab } from './libTabs';
import { LibDrawer, LockButton, NewCourseDrawer, SetPicker, TagDialog, Tags } from './LibParts';
import { ACCEPT, FILE_MSG, kindOfFile, uploadFileItem } from './libUpload';
import { MoreMenu } from './OpsKit';
import type { Picked } from './ResourcePicker';
import {
  cloneCourse,
  editCourse,
  editItemInfo,
  guard,
  KindCover,
  newRevision,
} from './resourceActions';
import { readStorylineZip, uploadStoryline } from './storylineUpload';
import { UseForSession } from './UseForSession';

/** Mở chế độ Dạy: toàn màn hình phải xin ngay trong lúc bấm. */
export function teach(item: { kind: ItemKind; id: string }) {
  void document.documentElement.requestFullscreen?.().catch(() => undefined);
  go(
    item.kind === 'storyline'
      ? `#/sl/${encodeURIComponent(item.id)}`
      : `#/play/${encodeURIComponent(item.id)}`,
  );
}

/** Mở mục ngoài app (PDF, video, audio, ảnh, HTML, link) ở thẻ mới. */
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
        {title} có khi {a.status === 'in' ? 'dùng tài khoản' : 'đăng nhập tài khoản'}.{' '}
        {a.status !== 'in' && <a href="#/dang-nhap">Đăng nhập</a>}
      </p>
    </Shell>
  );
}

const KINDS = Object.keys(KIND_NAME) as ItemKind[];
const PAGE = 24;
const VIEW_KEY = 'sc.libView';
type View = 'grid' | 'list';
type Sort = 'new' | 'name' | 'kind';

const readView = (): View => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
};
const fold = (x: string) =>
  x.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

/** Một thẻ: mục của thư viện chung hoặc của mình. */
export type LibCard = LibEntry & {
  rev: number;
  at: number;
  ownerName: string;
  libStatus?: MyItem['libStatus'];
  /** Số lesson đang trỏ tới mục (tab Chung, Hệ thống). */
  lessons?: number;
  grade?: string | null;
  topic?: string | null;
  minutes?: number | null;
  description?: string | null;
};
const fromKho = (x: KhoItem): LibCard => ({
  ...x,
  originId: x.originId ?? x.id,
  visibility: x.visibility ?? 'private',
  at: x.doneAt,
  // Tab Chung chỉ có bản đã khóa nội dung.
  libStatus: x.libStatus ?? 'approved',
});
export const fromMine = (x: MyItem): LibCard => ({
  ...x,
  visibility: x.visibility ?? 'private',
  at: x.updatedAt,
});

export function KhoBai({ tab: want = 'sys' }: { tab?: LibTab }) {
  const lib = libApi();
  const account = useAccount();
  const me = account.status === 'in' ? account.me : null;
  const author = canAuthor(me);
  const manager = isManagerMe(me);
  const teacher = !!me && me.schools.some((x) => x.roles.includes('teacher'));
  const hasMine = hasMineMe(me);
  const tab: LibTab =
    want === 'mine' && hasMine ? 'mine' : want === 'system' && manager ? 'system' : 'sys';
  /** Học vụ, Admin: mục tạo mới đưa thẳng vào Hệ thống (KD-7). */
  const [toSystem, setToSystem] = useState(tab === 'system');
  const systemNew = manager && toSystem;

  const [data, setData] = useState<{ tab: string; cards: LibCard[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rev, setRev] = useState(0);
  const [trash, setTrash] = useState<MyItem[]>([]);
  const [trashOpen, setTrashOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<ItemKind | ''>('');
  const [filter, setFilter] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('new');
  const [view, setView] = useState<View>(readView);
  // Hiện 24 thẻ đầu, "Xem thêm" mở thêm 24.
  const [limit, setLimit] = useState(PAGE);
  const [using, setUsing] = useState<Picked | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [extra, setExtra] = useState<LibCard | null>(null);
  const [picker, setPicker] = useState<{ mode: 'child' | 'parent'; item: LibCard } | null>(null);
  const [tagging, setTagging] = useState<LibCard | null>(null);
  const [creating, setCreating] = useState(false);
  const zip = useRef<HTMLInputElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const json = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => setRev((n) => n + 1), []);
  // Bài mở từ Thư viện là bài của tài khoản (rời "Course trên máy" thì gói còn chờ cũng được gửi).
  useEffect(() => {
    if (author || manager) void setWhere('account');
  }, [author, manager]);
  useEffect(() => {
    if (!lib) return;
    let stale = false;
    const load =
      tab === 'mine'
        ? lib.mine().then((r) => r.map(fromMine))
        : lib
            .library('', '', tab === 'system' ? { scope: 'system' } : {})
            .then((r) => r.map(fromKho));
    void load.then(
      (cards) => {
        if (stale) return;
        setError(null);
        setData({ tab, cards });
      },
      (e: Error) => {
        if (stale) return;
        setError(e.message);
        setData({ tab, cards: [] });
      },
    );
    if (tab !== 'sys')
      void lib.trash().then(
        (r) => !stale && setTrash(r),
        () => !stale && setTrash([]),
      );
    return () => {
      stale = true;
    };
  }, [lib, tab, rev]);

  if (!lib) return <NeedSchool title="Thư viện" />;

  const all = data?.tab === tab ? data.cards : null;
  const needle = fold(q.trim().replace(/^#/, ''));
  const shown = all
    ?.filter(
      (x) =>
        (!kind || x.kind === kind) &&
        filter.every((t) => x.tags?.includes(t)) &&
        (!needle ||
          [x.title, x.ownerName, x.topic ?? '', x.description ?? '', ...(x.tags ?? [])].some((s) =>
            fold(s).includes(needle),
          )),
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.title.localeCompare(b.title, 'vi')
        : sort === 'kind'
          ? KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || b.at - a.at
          : b.at - a.at,
    );
  // Mục đang xem: trong danh sách, hoặc mục cha đọc riêng.
  const viewing = open
    ? (all?.find((x) => x.id === open) ?? (extra?.id === open ? extra : null))
    : null;
  const fresh = (x: LibCard) => all?.find((c) => c.id === x.id) ?? x;

  const addTag = (t: string) => {
    setFilter((f) => (f.includes(t) ? f : [...f, t]));
    setKind('');
    setOpen(null);
    setLimit(PAGE);
  };
  const openItem = (id: string) =>
    void guard(async () => {
      if (!all?.some((x) => x.id === id)) setExtra(fromMine(await lib.item(id)));
      setOpen(id);
    });
  const use = (x: LibCard) => {
    setOpen(null);
    setUsing({
      kind: x.kind === 'course' ? 'lesson' : 'item',
      ref: x.id,
      title: x.title,
      itemKind: x.kind,
    });
  };
  const act = (fn: () => Promise<boolean | void>) =>
    void guard(async () => {
      if ((await fn()) !== false) refresh();
    });

  // ----- Tạo mới -----
  /** Mục mới nằm ở "Của tôi", đang khóa; Học vụ chọn đưa vào Hệ thống thì nằm ở tab Hệ thống. */
  const added = (title: string) => {
    toast(
      systemNew
        ? `Đã thêm "${title}" vào Hệ thống (đang khóa).`
        : `Đã thêm "${title}" vào Của tôi (đang khóa).`,
    );
    const to: LibTab = systemNew ? 'system' : 'mine';
    if (tab !== to) go(to === 'system' ? '#/kho/he-thong' : '#/kho/cua-toi');
    refresh();
  };
  /** Mục vừa tạo (tệp, link) vào Hệ thống nếu Học vụ đã chọn. */
  const shelve = async (id: string) => {
    if (systemNew) await lib.markSystem(id);
  };
  const uploadFile = (f: File) =>
    void guard(async () => {
      const k = kindOfFile(f);
      if (!k) throw new Error(FILE_MSG);
      setBusy(`Đang tải "${f.name}"…`);
      try {
        await shelve((await uploadFileItem(lib, f, k)).id);
      } finally {
        setBusy(null);
      }
      added(f.name);
    });
  const addLink = () =>
    void guard(async () => {
      const d = await confirmDialog({
        title: 'Thêm link',
        fields: [
          { label: 'Tên', value: '' },
          { label: 'Link (https://…)', value: '' },
        ],
        confirmLabel: 'Thêm',
      });
      if (!d.ok) return;
      const [title, url] = d.values ?? [];
      await lib.createItem({
        kind: 'link',
        title: title ?? '',
        url: url ?? '',
        system: systemNew,
      });
      added(title ?? '');
    });
  const uploadZip = (f: File) =>
    void guard(async () => {
      setBusy('Đang giải nén…');
      const title = f.name.replace(/\.zip$/i, '') || 'Bài Storyline';
      try {
        const pack = await readStorylineZip(new Uint8Array(await f.arrayBuffer()));
        const made = await uploadStoryline(lib, title, pack, (d, n) =>
          setBusy(n ? `Đang tải lên ${d}/${n} tệp…` : 'Đang ghi…'),
        );
        await shelve(made.id);
      } finally {
        setBusy(null);
      }
      added(title);
    });
  const importJson = (f: File) =>
    void guard(async () => {
      await setWhere('account');
      const res = await importCourseJson(await f.text(), storage);
      if (!res.ok) return toast(`Không nhập được "${f.name}": ${res.errors[0]}`, 'error');
      if (res.mergedAssets)
        toast(`Đã gộp ${res.mergedAssets} tài nguyên trùng nội dung (ảnh, âm, video giống hệt).`);
      await shelve(res.course.id);
      added(res.course.title);
    });

  /** Storyline Hệ thống: tải gói mới thay vào mục cũ (KD-9). */
  const replaceZip = (x: LibCard) =>
    void guard(async () => {
      const d = await confirmDialog({
        title: `Thay nội dung "${x.title}"`,
        fields: [{ label: 'Gói Storyline (zip)', value: '', type: 'file', accept: '.zip' }],
        confirmLabel: 'Thay',
      });
      const f = d.files?.[0];
      if (!d.ok || !f) return;
      setBusy('Đang giải nén…');
      try {
        const pack = await readStorylineZip(new Uint8Array(await f.arrayBuffer()));
        await uploadStoryline(
          lib,
          x.title,
          pack,
          (n, of) => setBusy(of ? `Đang tải lên ${n}/${of} tệp…` : 'Đang ghi…'),
          x.id,
        );
      } finally {
        setBusy(null);
      }
      toast(`Đã thay nội dung "${x.title}".`);
      refresh();
    });

  /** Menu "⋯" của một thẻ; không có việc nào thì không hiện. */
  const menu = (x: LibCard) => {
    const own = ownsEntry(me, x);
    const course = x.kind === 'course';
    const waiting = x.submit === 'wait';
    const mineOnly = !!me && x.ownerId === me.user.id && !x.system;
    const canTag = (own || manager) && (!waiting || manager);
    /** Sửa được bài app: chủ bài soạn bài, hoặc Học vụ với mục Hệ thống. */
    const edits = own && !waiting && (x.system ? manager : author);
    const items: ReactNode[] = [];
    const add = (id: string, label: string, run: () => void, danger = false) =>
      items.push(
        <button
          key={id}
          type="button"
          className={danger ? 'ui-btn ui-btn--danger-line' : 'ui-btn ui-btn--line'}
          data-testid={`lib-act-${id}`}
          onClick={run}
        >
          {label}
        </button>,
      );
    if (edits && course) {
      const draft = x.libStatus ? x.libStatus === 'my' : x.visibility === 'private';
      if (draft) add('edit', 'Sửa bài', () => void guard(() => editCourse(x.id)));
      else add('rev', 'Bản mới (để sửa)', () => void guard(() => newRevision(x)));
      if (x.system && draft && x.rev > 1)
        add('apply', 'Cho lớp dùng bản này', () =>
          act(async () => {
            await lib.applyRevision(x.id);
            toast(`Lớp đã dùng bản ${x.rev} của "${x.title}".`);
          }),
        );
      if (author && !x.system) add('teach', 'Dạy', () => teach(x));
    }
    if (mineOnly && author && !waiting && !x.hasParent && x.rejected == null)
      add('submit', 'Trình duyệt', () => act(() => submitEntry(lib, x)));
    if (mineOnly && waiting) add('withdraw', 'Rút lại', () => act(() => withdrawEntry(lib, x)));
    if (manager && mineOnly && !x.hasParent)
      add('system', 'Đưa vào Hệ thống', () =>
        act(async () => {
          await lib.markSystem(x.id);
          toast(`"${x.title}" đã vào Hệ thống.`);
        }),
      );
    if (manager && !own && !x.system)
      add('system-copy', 'Nhân bản vào Hệ thống', () =>
        act(async () => {
          await lib.copyToSystem(x.id);
          toast(`Đã nhân bản "${x.title}" vào Hệ thống.`);
        }),
      );
    if (manager && x.system && x.ownerId !== me?.user.id && !x.hasParent && !x.lessons)
      add('release', 'Cho phép tác giả sửa…', () =>
        act(async () => {
          const r = await confirmDialog({
            title: `Trả "${x.title}" cho ${x.ownerName}?`,
            body: 'Mục rời Hệ thống, về "Của tôi" của tác giả, đang khóa. Nơi đang dùng bị vô hiệu đến khi tác giả chia sẻ lại.',
            confirmLabel: 'Trả tác giả',
          });
          if (!r.ok) return false;
          await lib.release(x.id);
        }),
      );
    if (own && !waiting && !course) add('rename', 'Đổi tên', () => act(() => renameEntry(lib, x)));
    if (own && x.system && x.kind === 'storyline')
      add('replace', 'Tải gói mới thay thế…', () => replaceZip(x));
    if (canTag) add('tags', 'Gắn tag', () => setTagging(x));
    if (own && !waiting) {
      if (!x.hasParent) add('child', '+ Thêm mục con', () => setPicker({ mode: 'child', item: x }));
      if (x.hasParent) {
        add('parent', 'Đổi mục cha…', () => setPicker({ mode: 'parent', item: x }));
        add('unset', 'Bỏ khỏi set', () =>
          act(async () => {
            await lib.setParent(x.id, null);
          }),
        );
      } else if (!x.allChildren)
        add('parent', 'Thêm vào set…', () => setPicker({ mode: 'parent', item: x }));
    }
    if (own && !waiting && !course) add('copy', 'Nhân bản', () => act(() => lib.copyItem(x.id)));
    if (course && author && !x.system)
      add(
        'clone',
        own ? 'Nhân bản' : 'Nhân bản về Của tôi',
        () => void guard(() => cloneCourse(x)),
      );
    if (own && course) add('export', 'Xuất', () => void guard(() => exportEntry(lib, x.id)));
    if (manager && x.libStatus !== 'my')
      add('info', 'Sửa mô tả', () => act(() => editItemInfo(lib, x)));
    if (own && !waiting) add('delete', 'Xóa…', () => act(() => trashEntry(lib, x)), true);
    if (!items.length) return null;
    return <MoreMenu label={`Thao tác khác: ${x.title}`}>{items}</MoreMenu>;
  };

  /** "Dùng cho buổi": người dạy, mục không bị vô hiệu. */
  const usable = (x: LibCard) => teacher && x.submit !== 'wait' && x.rejected == null;

  const card = (x: LibCard) => {
    const sets = x.children ?? 0;
    return (
      <article
        key={x.id}
        className={view === 'grid' ? 'acc-card kho-card' : 'acc-card lib-row'}
        data-testid="kho-item"
        data-id={x.id}
        data-kind={x.kind}
      >
        <button
          type="button"
          className={sets ? 'kho-card__open kho-card__open--set' : 'kho-card__open'}
          aria-label={`Xem: ${x.title}`}
          data-testid="kho-open"
          onClick={() => openItem(x.id)}
        >
          <KindCover kind={x.kind} />
        </button>
        <div className="lib-card__text">
          <button type="button" className="lib-card__title" onClick={() => openItem(x.id)}>
            {x.title}
          </button>
          <span className="acc-muted">
            {x.ownerName} · {day(x.at)}
            {x.kind === 'course' && x.rev > 1 ? ` · bản ${x.rev}` : ''}
          </span>
          {x.parent && (
            <button
              type="button"
              className="lib-card__parent"
              data-testid="lib-card-parent"
              onClick={() => openItem(x.parent!.id)}
            >
              Trong set: <u>{x.parent.title}</u>
            </button>
          )}
        </div>
        <div className="lib-tagrow">
          <Tags tags={(x.tags ?? []).slice(0, 3)} onPick={addTag} />
          {(x.tags?.length ?? 0) > 3 && (
            <button type="button" className="lib-tag" onClick={() => openItem(x.id)}>
              +{x.tags!.length - 3}
            </button>
          )}
        </div>
        <LibStatusBadge item={x} />
        <span className="acc-row">
          <LockButton lib={lib} me={me} item={x} onChanged={refresh} />
          {sets > 0 && (
            <span className="lib-setmark" data-testid="lib-setmark">
              Set {sets}
            </span>
          )}
        </span>
        <span className="kho-card__acts">
          {usable(x) && (
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              data-testid="kho-use"
              title="Dùng cho buổi…"
              onClick={() => use(x)}
            >
              Dùng cho buổi
            </button>
          )}
          <button
            type="button"
            className={usable(x) ? 'ui-btn ui-btn--line' : 'ui-btn ui-btn--primary'}
            data-testid="kho-view"
            onClick={() => openItem(x.id)}
          >
            Xem
          </button>
          {menu(x)}
        </span>
      </article>
    );
  };

  return (
    <Shell title="Thư viện">
      <div className="lib-tabs">
        <LibTabs me={me} tab={tab} />
        <input
          className="ui-input lib-tools__search"
          type="search"
          aria-label="Tìm theo tên hoặc tag"
          placeholder="Tìm theo tên hoặc #tag"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setLimit(PAGE);
          }}
          data-testid="lib-search"
        />
        {hasMine && (
          <MoreMenu label="Tạo mới" text="+ Tạo mới" testId="lib-create">
            {manager && (
              <label className="acc-check">
                <input
                  type="checkbox"
                  checked={toSystem}
                  onChange={(e) => setToSystem(e.target.checked)}
                  data-testid="lib-create-system"
                />
                Đưa vào Hệ thống
              </label>
            )}
            {/* Bài app, Storyline chỉ người soạn bài. */}
            {KINDS.filter((k) => author || (k !== 'course' && k !== 'storyline')).map((k) => (
              <button
                key={k}
                type="button"
                className="ui-btn ui-btn--line"
                data-testid={`lib-create-${k}`}
                onClick={() => {
                  if (k === 'course') setCreating(true);
                  else if (k === 'link') addLink();
                  else if (k === 'storyline') zip.current?.click();
                  else if (file.current) {
                    file.current.accept = ACCEPT[k] ?? '';
                    file.current.click();
                  }
                }}
              >
                {KIND_NAME[k]}
              </button>
            ))}
            {author && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="lib-import"
                onClick={() => json.current?.click()}
              >
                Nhập bài app từ tệp JSON
              </button>
            )}
          </MoreMenu>
        )}
        <input
          ref={zip}
          type="file"
          accept=".zip,application/zip"
          hidden
          data-testid="sl-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) uploadZip(f);
            e.target.value = '';
          }}
        />
        <input
          ref={file}
          type="file"
          hidden
          data-testid="lib-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) uploadFile(f);
            e.target.value = '';
          }}
        />
        <input
          ref={json}
          type="file"
          accept="application/json,.json"
          hidden
          data-testid="course-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importJson(f);
            e.target.value = '';
          }}
        />
      </div>
      <div className="lib-bar">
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
              {k ? KIND_NAME[k] : 'Tất cả'}
            </button>
          ))}
        </div>
        <span className="lib-bar__right">
          <select
            className="ui-input"
            aria-label="Sắp xếp"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            data-testid="lib-sort"
          >
            <option value="new">Mới nhất</option>
            <option value="name">Tên A–Z</option>
            <option value="kind">Theo loại</option>
          </select>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            aria-label={view === 'grid' ? 'Xem dạng hàng' : 'Xem dạng lưới'}
            title={view === 'grid' ? 'Xem dạng hàng' : 'Xem dạng lưới'}
            data-testid="lib-view"
            onClick={() => {
              const next: View = view === 'grid' ? 'list' : 'grid';
              setView(next);
              try {
                localStorage.setItem(VIEW_KEY, next);
              } catch {
                /* không nhớ được */
              }
            }}
          >
            <Icon name={view === 'grid' ? 'list' : 'grid'} />
          </button>
        </span>
      </div>
      {filter.length > 0 && (
        <div className="lib-filter" data-testid="lib-filter">
          <b>Đang lọc theo tag:</b>
          {filter.map((t) => (
            <button
              key={t}
              type="button"
              className="lib-tag"
              aria-label={`Bỏ lọc tag ${t}`}
              onClick={() => setFilter(filter.filter((x) => x !== t))}
            >
              #{t} ✕
            </button>
          ))}
          <span className="acc-muted">{shown?.length ?? 0} mục</span>
          <button type="button" className="ui-btn ui-btn--line" onClick={() => setFilter([])}>
            Bỏ lọc
          </button>
        </div>
      )}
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
      {all === null && <p className="acc-muted">Đang tải…</p>}
      {shown?.length === 0 && !error && (
        <p className="acc-muted">
          {all?.length
            ? 'Không có mục nào khớp.'
            : tab === 'mine'
              ? 'Chưa có mục nào. Bấm "+ Tạo mới".'
              : tab === 'system'
                ? 'Chưa có tài nguyên Hệ thống.'
                : 'Chưa có mục nào được chia sẻ. Ở "Của tôi", bấm icon khóa để chia sẻ.'}
        </p>
      )}
      {!!shown?.length && (
        <div
          className={view === 'grid' ? 'acc-cards kho-grid' : 'lib-list'}
          data-testid="kho-list"
          data-view={view}
        >
          {shown.slice(0, limit).map(card)}
        </div>
      )}
      {!!shown && shown.length > limit && (
        <div className="acc-row lib-more">
          <span className="acc-muted">
            Đang hiện {limit} / {shown.length} mục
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
      {tab !== 'sys' && (
        <section aria-label="Thùng rác" data-testid="lib-trash">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            aria-expanded={trashOpen}
            onClick={() => setTrashOpen(!trashOpen)}
          >
            Thùng rác ({trash.length})
          </button>
          {trashOpen && (
            <>
              <p className="acc-muted">Mục đã xóa nằm ở đây {TRASH_DAYS} ngày rồi tự xóa hẳn.</p>
              <ul className="ops-list">
                {trash.map((m) => (
                  <li key={m.id} data-testid="trash-item" data-id={m.id}>
                    <span>
                      <b>{m.title}</b>{' '}
                      <span className="acc-muted">
                        {KIND_NAME[m.kind]} · xóa {day(m.deletedAt ?? 0)}
                      </span>
                    </span>
                    <span className="acc-row">
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        onClick={() =>
                          act(async () => {
                            await lib.restoreItem(m.id);
                            toast(`Đã khôi phục "${m.title}".`);
                          })
                        }
                      >
                        Khôi phục
                      </button>
                      <button
                        type="button"
                        className="ui-btn ui-btn--danger-line"
                        onClick={() =>
                          act(async () => {
                            const r = await confirmDialog({
                              title: `Xóa hẳn "${m.title}"?`,
                              body: 'Mục bị xóa hẳn và không khôi phục được.',
                              confirmLabel: 'Xóa hẳn',
                              danger: true,
                            });
                            if (!r.ok) return false;
                            await lib.purgeItem(m.id);
                          })
                        }
                      >
                        Xóa hẳn
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
      {viewing && (
        <LibDrawer
          key={viewing.id}
          lib={lib}
          me={me}
          item={viewing}
          rev={rev}
          onClose={() => setOpen(null)}
          onOpen={openItem}
          onTag={addTag}
          onChanged={refresh}
          onAddChild={() => setPicker({ mode: 'child', item: viewing })}
          onUse={usable(viewing) ? () => use(viewing) : undefined}
        />
      )}
      {picker && (
        <SetPicker
          lib={lib}
          mode={picker.mode}
          item={fresh(picker.item)}
          onClose={() => setPicker(null)}
          onChanged={refresh}
        />
      )}
      {tagging && (
        <TagDialog
          lib={lib}
          item={fresh(tagging)}
          onClose={() => setTagging(null)}
          onChanged={refresh}
        />
      )}
      {creating && <NewCourseDrawer onClose={() => setCreating(false)} />}
      {using && me && <UseForSession me={me} item={using} onClose={() => setUsing(null)} />}
    </Shell>
  );
}
