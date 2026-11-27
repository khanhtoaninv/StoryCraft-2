// "Chọn từ Thư viện" của buổi dạy (giáo viên; SPEC 3.1). Nguồn: Hệ thống (người kiêm Học vụ) · Chung · Của tôi ·
// Của lớp. "Của tôi" tải tệp lên hoặc dán link (link lưu vào Của tôi rồi mới thêm vào buổi). Chỉ lấy đúng mục đã
// tick. Chỉ lưu con trỏ. Khung chung `ContentPicker`.
import { useEffect, useRef, useState } from 'react';
import { api } from '../core/apiClient';
import type { ItemKind, KhoItem, MyItem } from '../core/serverLib';
import { okUrl } from '../core/workMatch';
import { confirmDialog, toast } from '../ui/overlay';
import { ContentPicker, type PickChosen, type PickEntry } from './ContentPicker';
import { libApi } from './ctx';
import { FILE_ACCEPT, FILE_MSG, kindOfFile, uploadFileItem } from './libUpload';
import type { PickGroup } from './PickFrame';
import { guard } from './resourceActions';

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

/** Mục bị từ chối hoặc đang chờ duyệt không dùng cho buổi. */
const usable = (x: { submit?: string | null; rejected?: string | null }) =>
  x.submit !== 'wait' && x.rejected == null;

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
});
const fromMine = (x: MyItem): PickEntry => ({
  key: `l:${x.id}`,
  ref: x.id,
  origin: x.originId,
  kind: x.kind,
  title: x.title,
  by: x.kind === 'course' && x.rev > 1 ? `bản ${x.rev}` : '',
  at: x.updatedAt,
  tags: x.tags ?? [],
  parent: x.parent,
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
  onPick: (list: Picked[]) => void | Promise<void>;
  onClose: () => void;
}) {
  const [src, setSrc] = useState<PickSource>(sources.includes('library') ? 'library' : sources[0]);
  const [lists, setLists] = useState<Partial<Record<PickSource, PickEntry[]>>>({});
  const [chosen, setChosen] = useState<PickChosen[]>([]);
  const [busy, setBusy] = useState(false);
  const upload = useRef<HTMLInputElement>(null);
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
    try {
      await onPick(
        chosen.map(({ entry: e }) => ({
          kind: e.file ? 'file' : e.kind === 'course' ? 'lesson' : 'item',
          ref: e.ref,
          title: e.title,
          ...(e.file ? {} : { itemKind: e.kind }),
        })),
      );
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ContentPicker
      title={title}
      context={session}
      testId="resource-picker"
      onGroup={onGroup}
      tabs={sources.map((s) => ({ id: s, label: SOURCE_NAME[s] }))}
      tab={src}
      onTab={(id) => setSrc(id as PickSource)}
      tabTest="pick-src"
      entries={lists[src] ?? null}
      chosen={chosen}
      onToggle={toggle}
      tools={
        src === 'mine' && (
          <span className="acc-row">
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
          </span>
        )
      }
      addTest="pick-done"
      busy={busy}
      onAdd={() => void done()}
      onClose={onClose}
    />
  );
}
