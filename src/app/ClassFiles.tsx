// Tầng "Của lớp" (mốc 12 đợt 2; SPEC §11.6): tệp, link riêng của một lớp (ảnh bảng, phiếu ôn, link Canva…).
// Chỉ giáo viên của lớp (chủ nhiệm, dạy thay) và Vận hành thấy. Xóa có hỏi (SPEC 8.8). Gắn vào buổi: mốc 14.
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../core/apiClient';
import { confirmDialog, toast } from '../ui/overlay';
import { uploadClassFile } from './classUpload';

interface ClassFile {
  id: string;
  kind: string;
  title: string;
  url: string | null;
  fileUrl: string | null;
  byName: string;
  at: number;
}
const KIND: Record<string, string> = {
  image: 'Ảnh',
  pdf: 'PDF',
  video: 'Video',
  audio: 'Audio',
  link: 'Link',
};

export function ClassFiles({ sid, cid }: { sid: string; cid: string }) {
  const [list, setList] = useState<ClassFile[] | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const base = `/schools/${sid}/classes/${cid}/files`;
  const load = useCallback(
    () =>
      void api<ClassFile[]>('GET', base).then((r) => {
        if (r.ok) setList(r.data);
        else {
          setList([]);
          toast(r.message, 'error');
        }
      }),
    [base],
  );
  useEffect(load, [load]);

  const addLink = async () => {
    const d = await confirmDialog({
      title: 'Thêm link cho lớp',
      fields: [
        { label: 'Tên', value: '' },
        { label: 'Link (https://…)', value: '' },
      ],
      confirmLabel: 'Thêm',
    });
    if (!d.ok) return;
    const [title, url] = d.values ?? [];
    const r = await api('POST', base, { kind: 'link', title, url });
    if (!r.ok) return toast(r.message, 'error');
    load();
  };
  const addFile = async (f: File) => {
    setBusy(true);
    try {
      await uploadClassFile(sid, cid, f);
      load();
    } catch (e) {
      toast(`Không tải lên được: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(false);
    }
  };
  const remove = async (it: ClassFile) => {
    const r = await confirmDialog({
      title: `Xóa "${it.title}" khỏi lớp?`,
      body: 'Tệp, link bị gỡ khỏi "Của lớp". Không khôi phục được.',
      confirmLabel: 'Xóa',
      danger: true,
    });
    if (!r.ok) return;
    const d = await api('DELETE', `${base}/${it.id}`);
    if (!d.ok) return toast(d.message, 'error');
    load();
  };

  return (
    <section className="acc-card" data-testid="class-files">
      <div className="acc-row acc-row--between">
        <h3 className="acc-h3">Của lớp</h3>
        <span className="acc-actions">
          <button type="button" className="ui-btn ui-btn--line" onClick={() => void addLink()}>
            Thêm link
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={busy}
            onClick={() => file.current?.click()}
          >
            {busy ? 'Đang tải lên…' : 'Tải tệp lên'}
          </button>
          <input
            ref={file}
            type="file"
            hidden
            accept="image/*,.pdf,.mp4,.webm,.mov,.mp3,.m4a,.wav,.ogg"
            data-testid="class-file-input"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void addFile(f);
              e.target.value = '';
            }}
          />
        </span>
      </div>
      <p className="acc-muted">Chỉ giáo viên của lớp và Vận hành thấy.</p>
      {list?.length === 0 && <p className="acc-muted">Chưa có tệp nào.</p>}
      <ul className="acc-list">
        {list?.map((it) => (
          <li key={it.id} data-testid="class-file">
            <a href={it.url ?? it.fileUrl ?? '#'} target="_blank" rel="noopener noreferrer">
              {it.title}
            </a>{' '}
            <span className="acc-muted">
              {KIND[it.kind] ?? it.kind} · {it.byName} ·{' '}
              {new Date(it.at).toLocaleDateString('vi-VN')}
            </span>{' '}
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => void remove(it)}
              aria-label={`Xóa ${it.title}`}
            >
              Xóa
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
