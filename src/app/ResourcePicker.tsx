// "Chọn từ Thư viện" của buổi dạy (giáo viên; SPEC 3.1). Nguồn: Hệ thống (người kiêm Học vụ) · Chung · Của tôi ·
// Của lớp. "Của tôi" tải tệp lên hoặc dán link (link lưu vào Của tôi rồi mới thêm vào buổi). Chỉ lấy đúng mục đã
// tick. Chỉ lưu con trỏ. Khung chung `ContentPicker`.
import { useEffect, useRef, useState } from 'react';
import { api } from '../core/apiClient';
import { pathLabel } from '../core/folderKit';
import type { FolderInfo, ItemKind, KhoItem, MyItem } from '../core/serverLib';
import { okUrl } from '../core/workMatch';
import { confirmDialog, toast } from '../ui/overlay';
import { ContentPicker, type PickChosen, type PickEntry } from './ContentPicker';
import { libApi } from './ctx';
import { FILE_ACCEPT, FILE_MSG, kindOfFile, uploadFileItem } from './libUpload';
import type { PickGroup } from './PickFrame';
import { guard } from './resourceActions';
import { usesDraft } from '../core/draftKit';
import { go } from './accountRoutes';
import { ALL_KINDS, CreateDialog } from './CreateDialog';
import { blankInSession, SessionNew } from './SessionCreate';
import { editHash } from './editEntry';
import { keepSessionLink, selectNameNext, type SessionLink } from './newItem';

export type PickSource = 'system' | 'library' | 'mine' | 'class';
export interface Picked {
  kind: 'lesson' | 'item' | 'file' | 'link';
  ref: string;
  title: string;
  itemKind?: ItemKind;
}
interface ClassFile {
  id: string;
  kind: ItemKind;
  title: string;
  url: string | null;
  fileUrl: string | null;
  byName: string;
  at: number;
}

const SOURCE_NAME: Record<PickSource, string> = {
  system: 'Hệ thống',
  library: 'Chung',
  mine: 'Của tôi',
  class: 'Của lớp',
};

/** Mục bị từ chối, đang chờ duyệt hoặc mới chưa áp dụng không dùng cho buổi. */
const usable = (x: { submit?: string | null; rejected?: string | null; fresh?: boolean }) =>
  x.submit !== 'wait' && x.rejected == null && !x.fresh;

const fromKho = (x: KhoItem): PickEntry => ({
  key: `l:${x.id}`,
  ref: x.id,
  origin: x.originId ?? x.id,
  kind: x.kind,
  title: x.title,
  by: x.ownerName,
  at: x.doneAt,
  tags: x.tags ?? [],
  parent: x.parent,
  folder: x.folder ?? null,
});
const fromMine = (x: MyItem): PickEntry => ({
  key: `l:${x.id}`,
  ref: x.id,
  origin: x.originId,
  kind: x.kind,
  title: x.title,
  by: x.ownerName,
  at: x.updatedAt,
  tags: x.tags ?? [],
  parent: x.parent,
  folder: x.folder ?? null,
  state: (x.visibility ?? 'private') === 'private' ? 'Đang khóa' : 'Đang chia sẻ',
});
const fromFile = (f: ClassFile): PickEntry => ({
  key: `f:${f.id}`,
  ref: f.id,
  origin: f.id,
  kind: f.kind,
  title: f.title,
  by: f.byName,
  at: f.at,
  tags: [],
  file: { url: f.url, fileUrl: f.fileUrl },
});

export function ResourcePicker({
  title,
  sources,
  sid,
  cid,
  onPick,
  onClose,
  session,
  onGroup,
  have,
  create,
}: {
  title: string;
  sources: PickSource[];
  /** Trường, lớp (nguồn "Của lớp"). */
  sid: string;
  cid: string;
  /** Buổi đang chuẩn bị (dòng phụ tiêu đề). */
  session?: string;
  /** Có thì hiện cột nhóm Giáo trình / Thư viện / Sản phẩm học sinh (Chuẩn bị buổi). */
  onGroup?: (g: PickGroup) => void;
  /** Con trỏ đã có sẵn ở nơi nhận (hiện "Đã có", không chọn lại). */
  have?: string[];
  /** Có thì hiện "+ Tạo mới": bài lưu ở Của tôi; Audio "Thoát" thì về buổi và được thêm vào buổi. */
  create?: SessionLink;
  /** Trả mã các mục chưa thêm được: hộp giữ nguyên lựa chọn đó. */
  onPick: (list: Picked[]) => void | string[] | Promise<void | string[]>;
  onClose: () => void;
}) {
  const [src, setSrc] = useState<PickSource>(sources.includes('library') ? 'library' : sources[0]);
  const [lists, setLists] = useState<Partial<Record<PickSource, PickEntry[]>>>({});
  const [chosen, setChosen] = useState<PickChosen[]>([]);
  const [busy, setBusy] = useState(false);
  // Thư mục (Của tôi, Hệ thống): lọc theo thư mục; "Thêm cả thư mục" chọn mọi mục ngay trong thư mục.
  const [folders, setFolders] = useState<Partial<Record<PickSource, FolderInfo[]>>>({});
  const [folderSel, setFolderSel] = useState<{ src: PickSource; id: string }>({
    src: 'mine',
    id: '',
  });
  const upload = useRef<HTMLInputElement>(null);
  const [createOpen, setCreateOpen] = useState(false);
  /** Bài App, Bài HTML tạo ngay trong buổi. */
  const [more, setMore] = useState<'course' | 'storyline' | null>(null);
  const [failed, setFailed] = useState(0);
  const missing = !lists[src];

  useEffect(() => {
    const L = libApi();
    if (!missing || !L) return;
    const load: Promise<PickEntry[]> =
      src === 'library'
        ? L.library().then((r) => r.filter(usable).map(fromKho))
        : src === 'system'
          ? L.library('', '', { scope: 'system' }).then((r) => r.filter(usable).map(fromKho))
          : src === 'mine'
            ? L.mine().then((r) => r.filter(usable).map(fromMine))
            : api<ClassFile[]>('GET', `/schools/${sid}/classes/${cid}/files`).then((r) =>
                r.ok ? r.data.map(fromFile) : [],
              );
    void load.then(
      (list) => setLists((l) => ({ ...l, [src]: list })),
      (e: Error) => {
        toast(e.message, 'error');
        setLists((l) => ({ ...l, [src]: [] }));
      },
    );
  }, [src, sid, cid, missing]);

  const fscope = src === 'mine' ? 'mine' : src === 'system' ? 'system' : null;
  const fmissing = !!fscope && !folders[src];
  useEffect(() => {
    const L = libApi();
    if (!fscope || !fmissing || !L) return;
    void L.folders(fscope).then(
      (r) => setFolders((f) => ({ ...f, [src]: r })),
      () => setFolders((f) => ({ ...f, [src]: [] })),
    );
  }, [src, fscope, fmissing]);
  const flist = (fscope && folders[src]) || [];
  const sel = folderSel.src === src && flist.some((f) => f.id === folderSel.id) ? folderSel.id : '';
  const all = lists[src] ?? null;
  const originFolder = new Map((all ?? []).map((e) => [e.origin, e.folder ?? null]));
  /** Thư mục của mục; mục con của set theo mục cha. */
  const inFolder = (e: PickEntry) =>
    e.folder ?? (e.parent ? (originFolder.get(e.parent.originId) ?? null) : null);
  const here = all && sel ? all.filter((e) => inFolder(e) === sel) : all;
  const shown = here && here.map((e) => (have?.includes(e.ref) ? { ...e, had: true } : e));
  const addFolder = () => {
    const add = (shown ?? []).filter((e) => !e.had && !chosen.some((x) => x.entry.key === e.key));
    if (!add.length) return toast('Không còn mục nào để thêm trong thư mục này.', 'warn');
    setChosen((c) => [...c, ...add.map((entry) => ({ entry, from: SOURCE_NAME[src] }))]);
    toast(`Đã chọn ${add.length} mục trong thư mục.`);
  };
  const toggle = (e: PickEntry) =>
    setChosen((c) =>
      c.some((x) => x.entry.key === e.key)
        ? c.filter((x) => x.entry.key !== e.key)
        : [...c, { entry: e, from: SOURCE_NAME[src] }],
    );
  /** Mục vừa tạo trong Của tôi: chọn luôn và đọc lại danh sách. */
  const created = (it: { id: string; originId?: string; kind: ItemKind; title: string }) => {
    const entry: PickEntry = {
      key: `l:${it.id}`,
      ref: it.id,
      origin: it.originId ?? it.id,
      kind: it.kind,
      title: it.title,
      by: '',
      at: Date.now(),
      tags: [],
    };
    setChosen((c) => [...c, { entry, from: SOURCE_NAME.mine }]);
    setLists((l) => ({ ...l, mine: undefined }));
  };
  const uploadMine = async (f: File) => {
    const L = libApi();
    const k = kindOfFile(f);
    if (!L) return;
    if (!k) return toast(FILE_MSG, 'warn');
    setBusy(true);
    try {
      created(await uploadFileItem(L, f, k));
      toast(`Đã tải "${f.name}" vào Của tôi.`);
    } catch (e) {
      toast(`Không tải được: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(false);
    }
  };
  const addLink = () =>
    void guard(async () => {
      const L = libApi();
      if (!L) return;
      const d = await confirmDialog({
        title: 'Dán link vào Của tôi',
        fields: [
          { label: 'Tên', value: '' },
          { label: 'Link (https://…)', value: '' },
        ],
        confirmLabel: 'Lưu và chọn',
      });
      if (!d.ok) return;
      const [name = '', url = ''] = d.values ?? [];
      if (!okUrl(url.trim())) return toast('Link phải bắt đầu bằng http:// hoặc https://', 'warn');
      created(
        await L.createItem({ kind: 'link', title: name.trim() || url.trim(), url: url.trim() }),
      );
    });
  const done = async () => {
    setBusy(true);
    setFailed(0);
    try {
      const left = await onPick(
        chosen.map(({ entry: e }) => ({
          kind: e.file ? 'file' : e.kind === 'course' ? 'lesson' : 'item',
          ref: e.ref,
          title: e.title,
          ...(e.file ? {} : { itemKind: e.kind }),
        })),
      );
      // Mất mạng hoặc máy chủ từ chối: giữ hộp và các mục chưa thêm được.
      if (left?.length) {
        setChosen((c) => c.filter((x) => left.includes(x.entry.ref)));
        setFailed(left.length);
        return;
      }
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ContentPicker
        notice={
          failed > 0 && (
            <p className="acc-warn" role="alert" data-testid="pick-failed">
              Chưa thêm được {failed} mục. Lựa chọn được giữ: bấm thêm lại khi có mạng.
            </p>
          )
        }
        footStart={
          create && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="pick-create"
              onClick={() => setCreateOpen(true)}
            >
              + Tạo mới
            </button>
          )
        }
        title={title}
        context={session}
        testId="resource-picker"
        onGroup={onGroup}
        tabs={sources.map((s) => ({ id: s, label: SOURCE_NAME[s] }))}
        tab={src}
        onTab={(id) => setSrc(id as PickSource)}
        tabTest="pick-src"
        entries={shown}
        chosen={chosen}
        onToggle={toggle}
        tools={
          (src === 'mine' || !!flist.length) && (
            <span className="acc-row">
              {flist.length > 0 && (
                <>
                  <select
                    className="ui-input"
                    aria-label="Thư mục"
                    value={sel}
                    data-testid="pick-folder"
                    onChange={(e) => setFolderSel({ src, id: e.target.value })}
                  >
                    <option value="">Mọi thư mục</option>
                    {flist.map((f) => (
                      <option key={f.id} value={f.id}>
                        {pathLabel(flist, f.id)}
                      </option>
                    ))}
                  </select>
                  {sel && (
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      data-testid="pick-folder-all"
                      onClick={addFolder}
                    >
                      Chọn cả thư mục
                    </button>
                  )}
                </>
              )}
              {src === 'mine' && (
                <>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="pick-upload"
                    disabled={busy}
                    onClick={() => upload.current?.click()}
                  >
                    Tải lên…
                  </button>
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    data-testid="pick-link"
                    disabled={busy}
                    onClick={addLink}
                  >
                    Dán link…
                  </button>
                  <input
                    ref={upload}
                    type="file"
                    hidden
                    accept={FILE_ACCEPT}
                    data-testid="pick-file"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadMine(f);
                      e.target.value = '';
                    }}
                  />
                </>
              )}
            </span>
          )
        }
        addTest="pick-done"
        busy={busy}
        onAdd={() => void done()}
        onClose={onClose}
      />
      {create && more && <SessionNew kind={more} link={create} onClose={() => setMore(null)} />}
      {create && libApi() && (
        <CreateDialog
          lib={libApi()!}
          open={createOpen}
          onOpen={() => setCreateOpen(true)}
          onClose={() => setCreateOpen(false)}
          // Loại soạn trong app và gói HTML tạo ở Thư viện.
          kinds={ALL_KINDS}
          onKind={(k) => {
            if (k === 'course' || k === 'storyline') {
              setCreateOpen(false);
              setMore(k);
            } else if (k === 'link') addLink();
            else if ((k === 'reading' || k === 'maptour') && create)
              void guard(async () => {
                if (await blankInSession(libApi()!, create, k)) setCreateOpen(false);
              });
          }}
          onMade={(made, f) => {
            if (usesDraft(made.kind)) {
              keepSessionLink(made.id, create);
              selectNameNext(made.id);
              go(editHash(made.id));
              return;
            }
            created(made);
            setSrc('mine');
            toast(`Đã tải "${f.name}" vào Của tôi.`);
          }}
        />
      )}
    </>
  );
}
