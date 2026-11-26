// Mục ngoài app trong "Của tôi" (mốc 12 đợt 2; SPEC §10.3 mức A, B, C; P5): PDF, video, audio, HTML, link,
// bài Storyline. Thêm tệp hoặc link, Trình duyệt / Rút lại, Xem, Xóa (có hỏi). Bài app nằm ở danh sách course
// phía trên.
import { useEffect, useRef, useState } from 'react';
import {
  KIND_NAME,
  STATUS_NAME,
  VISIBILITY_NAME,
  type ItemKind,
  type MyItem,
  type NewItem,
} from '../core/serverLib';
import { confirmDialog, toast } from '../ui/overlay';
import { libApi } from './ctx';
import { teach, viewItem } from './KhoBai';

const hexOf = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Loại mục theo kiểu tệp; không nhận thì null. */
export function kindOfFile(f: { name: string; type: string }): NewItem['kind'] | null {
  const t = f.type || '';
  const ext = (/\.([a-z0-9]+)$/i.exec(f.name)?.[1] ?? '').toLowerCase();
  if (t === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (t.startsWith('video/') || ['mp4', 'webm', 'mov'].includes(ext)) return 'video';
  if (t.startsWith('audio/') || ['mp3', 'm4a', 'wav', 'ogg'].includes(ext)) return 'audio';
  if (t === 'text/html' || ['html', 'htm'].includes(ext)) return 'html';
  return null;
}

const MIME: Record<string, string> = {
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  html: 'text/html',
  htm: 'text/html',
};

/** Tải một tệp lên kho (băm, chỉ gửi khi máy chủ chưa có) rồi tạo mục. Học vụ: vào thẳng thư viện (S1c). */
export async function uploadFileItem(
  lib: NonNullable<ReturnType<typeof libApi>>,
  f: File,
  kind: NewItem['kind'],
  /** Mục riêng của giáo trình (Học vụ tải từ Kho giáo trình). */
  visibility?: NewItem['visibility'],
) {
  const bytes = new Uint8Array(await f.arrayBuffer());
  const hash = hexOf(await crypto.subtle.digest('SHA-256', bytes as BufferSource));
  if ((await lib.missing([hash])).length) await lib.putBlob(hash, bytes);
  const ext = (/\.([a-z0-9]+)$/i.exec(f.name)?.[1] ?? '').toLowerCase();
  return lib.createItem({
    kind,
    title: f.name.replace(/\.[^.]+$/, '') || f.name,
    file: { hash, size: bytes.length, name: f.name, mime: f.type || MIME[ext] || '' },
    ...(visibility ? { visibility } : {}),
  });
}

export function MyFiles() {
  const lib = libApi();
  const [list, setList] = useState<MyItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const load = () => {
    if (!lib) return;
    void lib.mine().then(
      (r) => setList(r.filter((x) => x.kind !== 'course')),
      () => setList([]),
    );
  };
  useEffect(load, [lib]);
  if (!lib) return null;

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      toast(`Không thực hiện được: ${(e as Error).message}`, 'error');
    }
    load();
  };
  const addLink = () =>
    run(async () => {
      const d = await confirmDialog({
        title: 'Thêm link vào Của tôi',
        fields: [
          { label: 'Tên', value: '' },
          { label: 'Link (https://…)', value: '' },
        ],
        confirmLabel: 'Thêm',
      });
      if (!d.ok) return;
      const [title, url] = d.values ?? [];
      await lib.createItem({ kind: 'link', title: title ?? '', url: url ?? '' });
      toast(`Đã thêm link "${title}".`);
    });
  const addFile = (f: File) =>
    run(async () => {
      const kind = kindOfFile(f);
      if (!kind) throw new Error('Chỉ nhận PDF, video, audio, HTML.');
      setBusy(true);
      try {
        await uploadFileItem(lib, f, kind);
        toast(`Đã thêm "${f.name}".`);
      } finally {
        setBusy(false);
      }
    });
  const submit = (it: MyItem) =>
    run(async () => {
      await lib.submit(it.id);
      toast(`Đã trình duyệt "${it.title}".`);
    });
  const withdraw = (it: MyItem) =>
    run(async () => {
      await lib.withdraw(it.id);
      toast(`Đã rút lại "${it.title}".`);
    });
  const remove = (it: MyItem) =>
    run(async () => {
      const r = await confirmDialog({
        title: `Xóa "${it.title}"?`,
        body: 'Mục bị xóa hẳn khỏi Của tôi. Không khôi phục được.',
        confirmLabel: 'Xóa hẳn',
        danger: true,
      });
      if (!r.ok) return;
      await lib.deleteItem(it.id);
      toast(`Đã xóa "${it.title}".`);
    });
  const open = (it: MyItem) => (it.kind === 'storyline' ? teach(it) : void viewItem(it.id));

  return (
    <section aria-label="Tệp và link của tôi" data-testid="my-files">
      <div className="home__listhead">
        <h2 className="home__h">Tệp và link</h2>
        <span className="home__links">
          <button type="button" className="ui-btn ui-btn--line" onClick={() => void addLink()}>
            Thêm link
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={busy}
            onClick={() => file.current?.click()}
            data-testid="add-file"
          >
            {busy ? 'Đang tải lên…' : 'Thêm tệp (PDF, video, audio, HTML)'}
          </button>
          <input
            ref={file}
            type="file"
            hidden
            accept=".pdf,.mp4,.webm,.mov,.mp3,.m4a,.wav,.ogg,.html,.htm"
            data-testid="my-file-input"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void addFile(f);
              e.target.value = '';
            }}
          />
        </span>
      </div>
      {list?.length === 0 && (
        <p className="empty">Chưa có tệp hay link nào. Bài Storyline tải ở Thư viện chung.</p>
      )}
      <ul className="home__list">
        {list?.map((it) => (
          <li key={it.id} className="home__item" data-testid="my-item" data-id={it.id}>
            <button type="button" className="home__open" onClick={() => open(it)}>
              <b>{it.title}</b>
              <span>
                {KIND_NAME[it.kind as ItemKind]} · {STATUS_NAME[it.libStatus]} ·{' '}
                {it.visibility ? `${VISIBILITY_NAME[it.visibility]} · ` : ''}
                {new Date(it.updatedAt).toLocaleString('vi-VN')}
              </span>
              {it.libStatus === 'needs_fix' && it.reviewNote && (
                <span className="home__note">Học vụ: "{it.reviewNote}"</span>
              )}
            </button>
            {(it.libStatus === 'my' || it.libStatus === 'needs_fix') && (
              <button type="button" className="ui-btn ui-btn--line" onClick={() => void submit(it)}>
                {it.libStatus === 'needs_fix' ? 'Trình lại' : 'Trình duyệt'}
              </button>
            )}
            {it.libStatus === 'pending' && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                onClick={() => void withdraw(it)}
              >
                Rút lại
              </button>
            )}
            {(it.libStatus === 'my' || it.libStatus === 'needs_fix') && (
              <button
                type="button"
                className="ui-btn ui-btn--line home__del"
                onClick={() => void remove(it)}
              >
                Xóa
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
