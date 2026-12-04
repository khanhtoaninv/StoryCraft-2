// Thư viện (SPEC §11.3, §11.6; kế hoạch Giáo trình và Kiểm duyệt mục 1): tab "Chung" (mục đang Công khai),
// "Của tôi" (mọi mục của mình, Thùng rác); Học vụ, Admin thêm "Hệ thống" và "Kiểm duyệt". Cùng một bố cục cho mọi
// tài khoản, không có quyền thì ẩn nút. Chủ mục tự chia sẻ bằng khóa; set một cha nhiều con; "+ Tạo mới".
import { useEntryState } from './navBack';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { importCourseJson } from '../core/io';
import { folderPath, pathLabel, placeTargets } from '../core/folderKit';
import {
  KIND_NAME,
  type FolderInfo,
  type ItemInfo,
  type ItemKind,
  type KhoItem,
  type MyItem,
} from '../core/serverLib';
import { TRASH_DAYS } from '../core/storage';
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
  trashMany,
  withdrawEntry,
  type LibEntry,
} from './libActions';
import {
  LibBar,
  LibCardBox,
  libDay as day,
  LibPager,
  matcher,
  PAGE_SIZES,
  sortCards,
  useLibView,
  type LibSort,
} from './LibCards';
import { ALL_KINDS } from './CreateDialog';
import { LibTabs, type LibTab } from './libTabs';
import { DRAG_ITEMS, FolderStrip, MoveDialog } from './LibFolders';
import { LibDrawer, LockButton, NewCourseDrawer, SetPicker, TagDialog } from './LibParts';
import { TOUR_TEMP_NAME } from '../core/mapTourKit';
import { usesDraft, usesView } from '../core/draftKit';
import { MoreMenu } from './OpsKit';
import { PendingBanner } from './PendingBanner';
import type { Picked } from './ResourcePicker';
import { editEntry, editHash, pdfHash } from './editEntry';
import { cloneCourse, editItemInfo, guard, newRevision, resourceHash } from './resourceActions';
import { HtmlAddDialog, type HtmlAdd } from './HtmlAddDialog';
import { readHtmlPack, readStorylineZip, uploadStoryline } from './storylineUpload';
import { Icon } from '../ui/Icon';
import { UseForSession } from './UseForSession';
import { onCreateRequest, takeCreate } from './createRequest';
import { forgetFolder, peekFolder, TAB_NAME } from './libPlace';
import { ScreenHead } from './ScreenHead';
import { CreateDialog } from './CreateDialog';
import { openLayer } from './playStore';
import { youtubeEmbed } from './linkEmbed';
import { selectNameNext } from './newItem';

/** Đường khung tương tác theo loại mục (SPEC §11.7). */
const FRAME_PATH: Partial<Record<ItemKind, string>> = {
  reading: 'rd',
  audio: 'au',
  video: 'vd',
  pdf: 'pf',
  image: 'im',
  maptour: 'mt',
};

/** Mở chế độ Dạy đè lên trang đang đứng: toàn màn hình phải xin ngay trong lúc bấm. */
export function teach(item: { kind: ItemKind; id: string }) {
  void document.documentElement.requestFullscreen?.().catch(() => undefined);
  openLayer({ kind: item.kind, id: item.id });
}

/** Dạy từ màn sửa: sang trang riêng, để màn sửa không còn nhận phím và ghi bản đang sửa trước khi chiếu. */
export function teachPage(item: { kind: ItemKind; id: string }) {
  void document.documentElement.requestFullscreen?.().catch(() => undefined);
  const at = item.kind === 'storyline' ? 'sl' : (FRAME_PATH[item.kind] ?? 'play');
  go(`#/${at}/${encodeURIComponent(item.id)}`);
}

/** "Dạy thử" từ màn sửa (0.13.11): màn dạy đủ Trình chiếu, Quản lớp; thoát thì quay lại màn sửa này. */
export function trialPage(id: string) {
  void document.documentElement.requestFullscreen?.().catch(() => undefined);
  go(`#/day-thu/${encodeURIComponent(id)}?ve=${encodeURIComponent(location.hash)}`);
}

/** Loại mục mở bằng khung tương tác của app (SPEC §11.7). */
export const isFramed = (kind: ItemKind) => kind in FRAME_PATH;

/** Mở mục ngoài app (PDF, ảnh, HTML, link) ở thẻ mới; Reading, Audio, Video mở ở khung của app. */
export async function viewItem(id: string) {
  const lib = libApi();
  if (!lib) return;
  try {
    const it = await lib.item(id);
    // Audio, Video mở ở khung của app (SPEC §11.7), không mở thẻ mới.
    const at = FRAME_PATH[it.kind];
    // PDF, Hình ảnh: "Xem" vẫn mở thẻ mới; "Dạy" mở màn dạy của app (SPEC §11.7).
    if (at && it.kind !== 'pdf' && it.kind !== 'image') return openLayer({ kind: it.kind, id });
    // Link YouTube xem ngay trong khung của app (0.12.168); link khác vẫn mở thẻ mới.
    if (it.kind === 'link' && youtubeEmbed(it.url)) return openLayer({ kind: it.kind, id });
    const href = it.url ?? it.fileUrl;
    if (href) window.open(href, '_blank', 'noopener');
  } catch (e) {
    toast(`Không mở được: ${(e as Error).message}`, 'error');
  }
}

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
  /** Soạn bài app và bài HTML: giáo viên, Học vụ, Admin (bảng phân quyền KIEN-TRUC 12.4). */
  const maker = author || manager;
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
  // Chữ tìm, bộ lọc, trang: còn nguyên khi "Thoát" từ trang của một mục về.
  const [q, setQ] = useEntryState('libQ', () => '');
  const [kind, setKind] = useEntryState<ItemKind | ''>('libKind', () => '');
  const [filter, setFilter] = useEntryState<string[]>('libTags', () => []);
  const [sort, setSort] = useEntryState<LibSort>('libSort', () => 'new');
  const [view, toggleView] = useLibView();
  // Chia trang: 25 / 50 / 100 thẻ mỗi trang, mặc định 25.
  const [page, setPage] = useEntryState('libPage', () => 0);
  const [size, setSize] = useEntryState<number>('libSize', () => PAGE_SIZES[0]);
  const [using, setUsing] = useState<Picked | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [extra, setExtra] = useState<LibCard | null>(null);
  const [picker, setPicker] = useState<{ mode: 'child' | 'parent'; item: LibCard } | null>(null);
  const [tagging, setTagging] = useState<LibCard | null>(null);
  const [creating, setCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  // Nút "+ Tạo" ở thanh bên (mọi màn): mở hộp tạo khi vào Thư viện hoặc khi đang ở đây.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (takeCreate()) setCreateOpen(true);
    return onCreateRequest(() => {
      if (takeCreate()) setCreateOpen(true);
    });
  }, []);
  const [addingHtml, setAddingHtml] = useState(false);
  // Thư mục (SPEC §11.6): chỉ ở "Của tôi" và Hệ thống.
  const scope = tab === 'mine' ? 'mine' : tab === 'system' ? 'system' : null;
  // Trạng thái theo tab / phạm vi: đổi tab thì về gốc, bỏ chọn (không cần effect).
  const [fold, setFold] = useState<{ scope: string | null; list: FolderInfo[] }>({
    scope: null,
    list: [],
  });
  const folders = fold.scope === scope ? fold.list : [];
  // Về từ màn xem, màn sửa thì mở đúng thư mục đã để mục.
  const [openState, setOpenState] = useState<{ tab: string; id: string | null }>(() => ({
    tab,
    id: peekFolder(tab),
  }));
  useEffect(forgetFolder, []);
  const openAt = openState.tab === tab ? openState.id : null;
  const setOpenAt = (id: string | null) => setOpenState({ tab, id });
  const [pickState, setPickState] = useState<{ tab: string; ids: string[] }>({ tab, ids: [] });
  const picked = pickState.tab === tab ? pickState.ids : [];
  const setPicked = (f: string[] | ((p: string[]) => string[])) =>
    setPickState((s0) => ({
      tab,
      ids: typeof f === 'function' ? f(s0.tab === tab ? s0.ids : []) : f,
    }));
  /** Đổi bộ lọc, tìm, thư mục: về trang đầu và bỏ chọn (không xóa nhầm mục không nhìn thấy). */
  const rewind = () => {
    setPage(0);
    setPicked([]);
  };
  const [moving, setMoving] = useState<
    { kind: 'items'; ids: string[] } | { kind: 'folder'; f: FolderInfo } | null
  >(null);
  const zip = useRef<HTMLInputElement>(null);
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
    if (scope)
      void lib.folders(scope).then(
        (r) => !stale && setFold({ scope, list: r }),
        () => !stale && setFold({ scope, list: [] }),
      );
    if (tab !== 'sys')
      void lib.trash().then(
        (r) => !stale && setTrash(r),
        () => !stale && setTrash([]),
      );
    return () => {
      stale = true;
    };
  }, [lib, tab, scope, rev]);
  if (!lib) return <NeedSchool title="Thư viện" />;

  const all = data?.tab === tab ? data.cards : null;
  const match = matcher(q);
  const foldersOn = !!scope;
  /** Đang tìm / lọc: quét mọi thư mục, hiện đường dẫn (SPEC §11.6). */
  const searching = !!q.trim() || !!kind || filter.length > 0;
  const here = folders.some((f) => f.id === openAt) ? openAt : null;
  const byOrigin = new Map((all ?? []).map((x) => [x.originId, x]));
  /** Thư mục của thẻ; mục con của set theo mục cha. */
  const folderOf = (x: LibCard): string | null =>
    x.folder ?? (x.parent ? (byOrigin.get(x.parent.originId)?.folder ?? null) : null);
  const shown =
    all &&
    sortCards(
      all.filter(
        (x) =>
          (!foldersOn || searching || folderOf(x) === here) &&
          (!kind || x.kind === kind) &&
          filter.every((t) => x.tags?.includes(t)) &&
          match([x.title, x.ownerName, x.topic ?? '', x.description ?? '', ...(x.tags ?? [])]),
      ),
      sort,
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
    rewind();
  };
  const openItem = (id: string) =>
    void guard(async () => {
      let found = all?.find((x) => x.id === id);
      if (!found) {
        found = fromMine(await lib.item(id));
        setExtra(found);
      }
      // Loại đã chuyển sang §11.8: bấm thẻ là vào màn xem (không còn hộp "Xem").
      if (usesView(found.kind)) go(resourceHash(id));
      else setOpen(id);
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
  // ----- Thư mục -----
  const rootName = TAB_NAME[tab];
  const openFolder = (id: string | null) => {
    setOpenAt(id);
    rewind();
  };
  /** Đường dẫn: Thư viện › tab › thư mục đang mở; mọi cấp trên bấm được và nhận kéo thả. */
  const path = folderPath(folders, here);
  const inPath = path.slice(0, -1);
  const level = (id: string | null, label: string, testId: string) => ({
    label,
    testId,
    onGo: () => openFolder(id),
    onDrop: (ids: string[]) => moveItems(ids, id),
  });
  const crumbs = [
    { label: 'Thư viện', href: '#/kho' },
    ...(here ? [level(null, rootName, 'lib-crumb-root')] : []),
    ...inPath.map((f) => level(f.id, f.name, 'lib-crumb')),
  ];
  const up = here ? () => openFolder(path.at(-2)?.id ?? null) : null;
  const movableId = (id: string) => {
    const c = all?.find((x) => x.id === id);
    return !!c && movable(c);
  };
  /** Mục chuyển được: của mình (hoặc Hệ thống với Học vụ), không phải mục con của set. */
  const movable = (x: LibCard) => foldersOn && !x.hasParent && ownsEntry(me, x);
  const newFolder = () =>
    void guard(async () => {
      if (!scope) return;
      const d = await confirmDialog({
        title: 'Thư mục mới',
        input: { label: 'Tên thư mục', value: '', required: true },
        confirmLabel: 'Tạo',
      });
      if (!d.ok) return;
      await lib.createFolder(scope, d.value, here);
      refresh();
    });
  const renameFolder = (f: FolderInfo) =>
    void guard(async () => {
      const d = await confirmDialog({
        title: 'Đổi tên thư mục',
        input: { label: 'Tên thư mục', value: f.name, required: true },
        confirmLabel: 'Đổi tên',
      });
      if (!d.ok || d.value.trim() === f.name) return;
      await lib.patchFolder(f.id, { name: d.value });
      refresh();
    });
  const removeFolder = (f: FolderInfo) =>
    void guard(async () => {
      const subs = folders.filter((x) => x.parent === f.id).length;
      const d = await confirmDialog({
        title: `Xóa thư mục "${f.name}"?`,
        body: `Thư mục có ${f.items} mục và ${subs} thư mục con. Mục và thư mục con được dời lên một cấp, không bị xóa.`,
        confirmLabel: 'Xóa thư mục',
        danger: true,
      });
      if (!d.ok) return;
      await lib.deleteFolder(f.id);
      if (openAt === f.id) setOpenAt(f.parent);
      refresh();
    });
  /** Chuyển mục (mã mục) vào thư mục; null = ra gốc. */
  const moveItems = (ids: string[], folder: string | null) =>
    void guard(async () => {
      await lib.moveToFolder(ids, folder);
      toast(
        folder
          ? `Đã chuyển ${ids.length} mục vào "${folders.find((f) => f.id === folder)?.name ?? ''}".`
          : `Đã chuyển ${ids.length} mục ra ${rootName}.`,
      );
      setPicked([]);
      refresh();
    });
  const movePicked = (folder: string | null) => {
    const m = moving;
    setMoving(null);
    if (!m) return;
    if (m.kind === 'items') return moveItems(m.ids, folder);
    void guard(async () => {
      await lib.patchFolder(m.f.id, { parent: folder });
      refresh();
    });
  };
  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  // Trang đang hiển thị và chọn nhiều (mọi thẻ đều có ô tick).
  const pages = Math.max(1, Math.ceil((shown?.length ?? 0) / size));
  const cur = Math.min(page, pages - 1);
  const onPage = (shown ?? []).slice(cur * size, (cur + 1) * size);
  const pickedCards = picked
    .map((id) => all?.find((x) => x.id === id))
    .filter((x): x is LibCard => !!x);
  const allOn = onPage.length > 0 && onPage.every((x) => picked.includes(x.id));
  const toggleAll = () => setPicked(allOn ? [] : onPage.map((x) => x.id));
  const canDelete = (x: LibCard) => ownsEntry(me, x) && x.submit !== 'wait';
  const moveOk = foldersOn && pickedCards.every(movable);
  const delOk = pickedCards.every(canDelete);
  const bulkRun = (v: string) => {
    if (v === 'move' && moveOk) setMoving({ kind: 'items', ids: picked });
    else if (v === 'delete' && delOk)
      act(async () => {
        if (!(await trashMany(lib, pickedCards))) return false;
        setPicked([]);
      });
    else if (v === 'clear') setPicked([]);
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
  /** Bài từ tệp vừa tạo xong ở hộp "+ Tạo". */
  const madeFromFile = async (made: ItemInfo, f: File) => {
    await shelve(made.id);
    // Loại lưu theo bản đang sửa: nằm ở thư mục đang mở, vào thẳng màn sửa, ô tên chọn sẵn.
    if (usesDraft(made.kind)) {
      if (here && tab === (systemNew ? 'system' : 'mine')) await lib.moveToFolder([made.id], here);
      selectNameNext(made.id);
      go(editHash(made.id));
      return;
    }
    added(f.name);
    // PDF: vào thẳng màn đặt ô (0.13.11), như các tài nguyên khác.
    if (made.kind === 'pdf') {
      if (here && tab === (systemNew ? 'system' : 'mine')) await lib.moveToFolder([made.id], here);
      go(pdfHash(made.id));
      return;
    }
    // Video, Hình ảnh: mở màn sửa, nơi thêm script, quiz, icon (chỉ khi người dùng bấm).
    if (made.kind === 'video' || made.kind === 'image') go(editHash(made.id));
  };
  /** Chọn một loại không bắt đầu từ tệp. */
  const createKind = (k: ItemKind) => {
    if (k === 'course') setCreating(true);
    else if (k === 'link') addLink();
    else if (k === 'reading') addBlank('reading', 'Reading mới');
    else if (k === 'maptour') addBlank('maptour', TOUR_TEMP_NAME);
    else if (k === 'storyline') setAddingHtml(true);
  };
  /** Reading bắt đầu từ chữ, Map tour từ bản đồ: không cần tệp, tạo mục trống rồi mở màn sửa. */
  const addBlank = (kind: 'reading' | 'maptour', title: string) =>
    void guard(async () => {
      const made = await lib.createItem({ kind, title });
      await shelve(made.id);
      added(made.title);
      go(editHash(made.id));
    });
  /** Bài mới của app (Link, HTML): nằm ở thư mục đang mở, vào thẳng màn xem; tên, địa chỉ, thông tin sửa ở panel. */
  const enterNew = async (id: string, apply = false) => {
    await shelve(id);
    // Bài đã đủ nội dung (gói, link hợp lệ): áp dụng luôn, không bắt người dùng qua màn sửa chỉ để "Thoát".
    if (apply) {
      try {
        const d = await lib.draft<{ editRev: number }>(id);
        await lib.applyDraft(id, d.editRev);
        toast('Đã tạo, đang để riêng tư.');
      } catch {
        /* chưa áp dụng được: màn xem có dải bài mới để áp dụng hoặc bỏ */
      }
    }
    if (here && tab === (systemNew ? 'system' : 'mine')) await lib.moveToFolder([id], here);
    go(resourceHash(id));
  };
  /** Link mới chưa có địa chỉ: nhập ở panel màn xem; không cần thì "Bỏ tài nguyên" ở dải bài mới. */
  const addLink = () =>
    void guard(async () => {
      const made = await lib.createItem({ kind: 'link', title: 'Link mới', fresh: true });
      await enterNew(made.id);
    });
  /** Thêm bài HTML từ hộp thoại: link, hoặc gói (zip, tệp lẻ) đã đọc kèm tệp khởi chạy đã chọn. */
  const addHtml = (v: HtmlAdd) => {
    setAddingHtml(false);
    void guard(async () => {
      setBusy('Đang tải…');
      try {
        const made =
          'url' in v
            ? await lib.createHtmlLink(v.title, v.url, true)
            : await uploadStoryline(
                lib,
                v.title,
                v.pack,
                (d, n) => setBusy(n ? `Đang tải lên ${d}/${n} tệp…` : 'Đang ghi…'),
                undefined,
                true,
              );
        await enterNew(made.id, true);
      } finally {
        setBusy(null);
      }
    });
  };
  /** Đường tắt: thả thẳng một tệp zip hoặc .html (có tên chuẩn); nhiều tệp HTML thì dùng hộp "Thêm bài HTML". */
  const uploadZip = (f: File) =>
    void guard(async () => {
      setBusy('Đang đọc…');
      const title = f.name.replace(/\.(zip|html?)$/i, '') || 'Bài HTML';
      try {
        const pack = await readHtmlPack(f);
        if (!pack.entry)
          throw new Error(
            'Gói có nhiều tệp HTML: thêm bằng "+ Tạo mới › HTML" để chọn tệp mở bài.',
          );
        const made = await uploadStoryline(
          lib,
          title,
          { files: pack.files, entry: pack.entry },
          (d, n) => setBusy(n ? `Đang tải lên ${d}/${n} tệp…` : 'Đang ghi…'),
          undefined,
          true,
        );
        await enterNew(made.id, true);
      } finally {
        setBusy(null);
      }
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
        fields: [{ label: 'Gói HTML (zip)', value: '', type: 'file', accept: '.zip' }],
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
  /** Sửa được: mục mình quản và không chờ duyệt; bài app Hệ thống đang dùng thì sửa qua "Bản mới". */
  const canEdit = (x: LibCard) => {
    const own = ownsEntry(me, x);
    const course = x.kind === 'course';
    const draft = x.libStatus ? x.libStatus === 'my' : x.visibility === 'private';
    const edits = own && x.submit !== 'wait' && (x.system ? manager : maker);
    return own && x.submit !== 'wait' && (course ? edits && (!x.system || draft) : true);
  };
  /** Loại không có trình soạn nội dung riêng: thẻ không có nút Sửa, bấm thẻ vào màn xem (sửa thông tin ở panel). */
  const viaView = (x: LibCard) => ['storyline', 'link', 'video', 'image'].includes(x.kind);
  const editNow = (x: LibCard) =>
    act(async () => {
      await editEntry(lib, me, x.id);
    });
  /** Nhân bản về "Của tôi": mục của người khác cũng được (đã chia sẻ chung). Bài app chỉ người soạn bài. */
  const canCopy = (x: LibCard) =>
    hasMine && !x.fresh && x.submit !== 'wait' && (x.kind !== 'course' || maker);
  /** Hỏi trước khi nhân bản: tạo thêm một mục ở Của tôi, bản gốc không đổi. */
  const sureCopy = async (x: LibCard) =>
    (
      await confirmDialog({
        title: `Nhân bản "${x.title}"?`,
        body: 'Tạo một bản sao trong Của tôi. Bản gốc không đổi.',
        confirmLabel: 'Nhân bản',
        cancelLabel: 'Thôi',
      })
    ).ok;
  /** Bài app: `cloneCourse` tự hỏi xác nhận. */
  const cloneAsk = (x: LibCard) => void guard(() => cloneCourse(x));
  const copyNow = (x: LibCard) =>
    x.kind === 'course'
      ? cloneAsk(x)
      : act(async () => {
          if (!(await sureCopy(x))) return;
          await lib.copyItem(x.id);
          toast(`Đã nhân bản "${x.title}" về Của tôi.`);
        });
  const menu = (x: LibCard, skip: string[] = []) => {
    const own = ownsEntry(me, x);
    const course = x.kind === 'course';
    const waiting = x.submit === 'wait';
    const mineOnly = !!me && x.ownerId === me.user.id && !x.system;
    const canTag = (own || manager) && (!waiting || manager);
    /** Sửa được bài app: chủ bài soạn bài, hoặc Học vụ với mục Hệ thống. */
    const edits = own && !waiting && (x.system ? manager : maker);
    const items: ReactNode[] = [];
    const add = (id: string, label: string, run: () => void, danger = false) =>
      !skip.includes(id) &&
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
    const draft = x.libStatus ? x.libStatus === 'my' : x.visibility === 'private';
    // "Sửa" cho mọi mục mình quản (SPEC §11.6). Bài app Hệ thống đang dùng thì sửa qua "Bản mới".
    if (canEdit(x) && !viaView(x)) add('edit', 'Sửa', () => editNow(x));
    if (edits && course) {
      if (!draft) add('rev', 'Bản mới (để sửa)', () => void guard(() => newRevision(x)));
      if (x.system && draft && x.rev > 1)
        add('apply', 'Cho lớp dùng bản này', () =>
          act(async () => {
            await lib.applyRevision(x.id);
            toast(`Lớp đã dùng bản ${x.rev} của "${x.title}".`);
          }),
        );
      if (author && !x.system) add('teach', 'Dạy', () => teach(x));
    }
    // Loại đã chuyển sang §11.8: "Dạy" chỉ từ buổi học; ở Thư viện là "Dạy thử" (0.13.3).
    if (isFramed(x.kind) && author)
      add('teach', usesView(x.kind) ? 'Dạy thử' : 'Dạy', () =>
        usesView(x.kind) ? go(`#/day-thu/${encodeURIComponent(x.id)}`) : teach(x),
      );
    if (mineOnly && maker && !waiting && !x.hasParent && x.rejected == null && !x.fresh)
      add('submit', 'Trình duyệt', () => act(() => submitEntry(lib, x)));
    if (mineOnly && waiting) add('withdraw', 'Rút lại', () => act(() => withdrawEntry(lib, x)));
    if (manager && mineOnly && !x.hasParent && !x.fresh)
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
    if (movable(x))
      add('move', 'Chuyển vào thư mục…', () => setMoving({ kind: 'items', ids: [x.id] }));
    if (canTag) add('tags', 'Gắn tag', () => setTagging(x));
    if (own && !waiting && !x.fresh) {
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
    if (own && !waiting && !course && !x.fresh)
      add('copy', 'Nhân bản', () =>
        act(async () => {
          if (await sureCopy(x)) await lib.copyItem(x.id);
        }),
      );
    // Bài app Hệ thống: bản sao luôn về "Của tôi", bản gốc không đổi (SPEC 3.1).
    if (course && maker)
      add('clone', own && !x.system ? 'Nhân bản' : 'Nhân bản về Của tôi', () => cloneAsk(x));
    if (own && course) add('export', 'Xuất', () => void guard(() => exportEntry(lib, x.id)));
    if (manager && x.libStatus !== 'my')
      add('info', 'Sửa mô tả', () => act(() => editItemInfo(lib, x)));
    if (own && !waiting) add('delete', 'Xóa…', () => act(() => trashEntry(lib, x)), true);
    if (!items.length) return null;
    return <MoreMenu label={`Thao tác khác: ${x.title}`}>{items}</MoreMenu>;
  };

  /** "Dùng cho buổi": người dạy, mục không bị vô hiệu. */
  const usable = (x: LibCard) => teacher && x.submit !== 'wait' && x.rejected == null && !x.fresh;

  const card = (x: LibCard) => (
    <LibCardBox
      key={x.id}
      testId="kho-item"
      item={x}
      view={view}
      by={x.ownerName}
      onOpen={() => openItem(x.id)}
      onOpenParent={openItem}
      lib={lib}
      onTag={addTag}
      pick={{ checked: picked.includes(x.id), onToggle: () => toggle(x.id) }}
      onDrag={
        movable(x)
          ? (e) => {
              const ids = picked.includes(x.id)
                ? picked.filter((id) => !!all && movableId(id))
                : [x.id];
              e.dataTransfer.setData(DRAG_ITEMS, JSON.stringify(ids));
              e.dataTransfer.effectAllowed = 'move';
            }
          : undefined
      }
      path={foldersOn && searching && folderOf(x) ? pathLabel(folders, folderOf(x)) : undefined}
      // Bài mới chưa áp dụng chưa chia sẻ được.
      lock={!x.fresh && <LockButton lib={lib} me={me} item={x} onChanged={refresh} card />}
      banner={
        x.pending && (
          <PendingBanner
            lib={lib}
            id={x.id}
            title={x.title}
            editRev={x.editRev ?? 0}
            fresh={x.fresh}
            onDone={refresh}
          />
        )
      }
      actions={
        <>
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
          {!usesView(x.kind) && (
            <button
              type="button"
              className={usable(x) ? 'ui-btn ui-btn--line' : 'ui-btn ui-btn--primary'}
              data-testid="kho-view"
              onClick={() => openItem(x.id)}
            >
              Xem
            </button>
          )}
          <span className="kho-card__end">
            {tab !== 'mine' && canCopy(x) && (
              <button
                type="button"
                className="ui-btn ui-btn--line kho-card__ico"
                aria-label={`Nhân bản: ${x.title}`}
                title="Nhân bản về Của tôi"
                data-testid="lib-act-clone"
                onClick={() => copyNow(x)}
              >
                <Icon name="copy" size={20} />
              </button>
            )}
            {canEdit(x) && !viaView(x) && (
              <button
                type="button"
                className="ui-btn ui-btn--line kho-card__ico"
                aria-label={`Sửa: ${x.title}`}
                title="Sửa"
                data-testid="lib-act-edit"
                onClick={() => editNow(x)}
              >
                <Icon name="edit" size={20} />
              </button>
            )}
            {menu(x, tab === 'mine' ? ['edit'] : ['edit', 'teach', 'copy', 'clone'])}
          </span>
        </>
      }
    />
  );

  return (
    <Shell
      title="Thư viện"
      head={
        <ScreenHead
          back={up}
          crumbs={crumbs}
          navTest="lib-crumbs"
          leaf={here ? path.at(-1)?.name : rootName}
          leafTest={here ? 'lib-crumb' : 'lib-crumb-root'}
        >
          {hasMine && foldersOn && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="lib-create-folder"
              onClick={newFolder}
            >
              + Thư mục
            </button>
          )}
          {hasMine && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="lib-create-open"
              onClick={() => setCreateOpen(true)}
            >
              + Tạo
            </button>
          )}
        </ScreenHead>
      }
    >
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
            rewind();
          }}
          data-testid="lib-search"
        />
        <input
          ref={zip}
          type="file"
          accept=".zip,.html,.htm,application/zip"
          hidden
          data-testid="sl-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) uploadZip(f);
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
      <LibBar
        kind={kind}
        onKind={(k) => {
          setKind(k);
          rewind();
        }}
        sort={sort}
        onSort={(s) => {
          setSort(s);
          rewind();
        }}
        view={view}
        onView={toggleView}
        pageSize={size}
        onPageSize={(n) => {
          setSize(n);
          rewind();
        }}
        bulk={{
          checked: allOn,
          some: picked.length > 0,
          onToggle: toggleAll,
          count: picked.length,
          actions: (
            <select
              className="ui-input"
              aria-label="Thao tác với mục đã chọn"
              value=""
              disabled={!picked.length}
              data-testid="lib-bulk"
              onChange={(e) => bulkRun(e.target.value)}
            >
              <option value="">
                {picked.length ? `Đã chọn ${picked.length} mục` : 'Thao tác với mục chọn'}
              </option>
              <option
                value="move"
                disabled={!moveOk}
                title={moveOk ? undefined : 'Không áp dụng cho mục đã chọn'}
              >
                Chuyển vào…
              </option>
              <option
                value="delete"
                disabled={!delOk}
                title={delOk ? undefined : 'Có mục không có quyền xóa'}
              >
                Xóa…
              </option>
              <option value="clear">Bỏ chọn</option>
            </select>
          ),
        }}
      />
      {foldersOn && !searching && (
        <FolderStrip
          view={view}
          folders={folders}
          at={here}
          onGo={openFolder}
          onDropItems={(folder, ids) => moveItems(ids, folder)}
          onRename={renameFolder}
          onMove={(f) => setMoving({ kind: 'folder', f })}
          onRemove={removeFolder}
        />
      )}
      {filter.length > 0 && (
        <div className="lib-filter" data-testid="lib-filter">
          <b>Đang lọc theo tag:</b>
          {filter.map((t) => (
            <button
              key={t}
              type="button"
              className="lib-tag"
              aria-label={`Bỏ lọc tag ${t}`}
              onClick={() => {
                setFilter(filter.filter((x) => x !== t));
                rewind();
              }}
            >
              #{t} ✕
            </button>
          ))}
          <span className="acc-muted">{shown?.length ?? 0} mục</span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => {
              setFilter([]);
              rewind();
            }}
          >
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
            ? foldersOn && !searching && here
              ? 'Thư mục trống. Kéo mục vào đây hoặc dùng "Chuyển vào thư mục…".'
              : 'Không có mục nào khớp.'
            : tab === 'mine'
              ? 'Chưa có mục nào. Bấm "+ Tạo".'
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
          {onPage.map(card)}
        </div>
      )}
      {shown && (
        <LibPager
          page={cur}
          size={size}
          total={shown.length}
          onPage={(p) => {
            setPage(p);
            setPicked([]);
          }}
        />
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
      {moving && (
        <MoveDialog
          title={
            moving.kind === 'folder'
              ? `Chuyển thư mục "${moving.f.name}" vào…`
              : `Chuyển ${moving.ids.length} mục vào thư mục…`
          }
          root={rootName}
          folders={folders}
          allowed={
            moving.kind === 'folder'
              ? placeTargets(folders, moving.f.id)
              : [null, ...folders.map((f) => f.id)]
          }
          current={
            moving.kind === 'folder'
              ? moving.f.parent
              : (() => {
                  const c = all?.find((x) => x.id === moving.ids[0]);
                  return c ? folderOf(c) : null;
                })()
          }
          onPick={movePicked}
          onClose={() => setMoving(null)}
        />
      )}
      {hasMine && (
        <CreateDialog
          lib={lib}
          open={createOpen}
          onOpen={() => setCreateOpen(true)}
          onClose={() => setCreateOpen(false)}
          kinds={ALL_KINDS}
          onKind={createKind}
          onMade={madeFromFile}
          foot={
            maker && (
              <span className="acc-row create-foot">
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
                {maker && (
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="lib-import"
                    onClick={() => {
                      setCreateOpen(false);
                      json.current?.click();
                    }}
                  >
                    Nhập bài app từ tệp JSON
                  </button>
                )}
              </span>
            )
          }
        />
      )}
      {creating && <NewCourseDrawer onClose={() => setCreating(false)} />}
      {addingHtml && <HtmlAddDialog onClose={() => setAddingHtml(false)} onAdd={addHtml} />}
      {using && me && <UseForSession me={me} item={using} onClose={() => setUsing(null)} />}
    </Shell>
  );
}
