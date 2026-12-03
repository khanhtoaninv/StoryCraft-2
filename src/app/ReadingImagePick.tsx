// Chọn một ảnh từ Thư viện cho từ mới của Reading: mục Hình ảnh của mình và của thư viện chung. Ảnh được chép
// thành tệp của bài.
import { useEffect, useState } from 'react';
import type { LibApi } from '../core/serverLib';
import { foldText } from './cmdkLogic';
import { guard } from './resourceActions';

interface Choice {
  id: string;
  title: string;
}
const srcOf = (id: string) => `/api/v1/lib/items/${encodeURIComponent(id)}/file`;

export function ReadingImagePick({
  lib,
  onPick,
  onClose,
}: {
  lib: LibApi;
  onPick: (file: File) => void;
  onClose: () => void;
}) {
  const [list, setList] = useState<Choice[] | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => {
    let stale = false;
    void guard(async () => {
      // Vai không có "Của tôi" thì chỉ lấy thư viện chung.
      const [mine, shared] = await Promise.all([
        lib.mine().catch(() => []),
        lib.library('', 'image'),
      ]);
      if (stale) return;
      const all = new Map<string, Choice>();
      for (const x of [...mine, ...shared]) if (x.kind === 'image') all.set(x.id, x);
      setList([...all.values()]);
    });
    return () => {
      stale = true;
    };
  }, [lib]);
  const pick = (x: Choice) =>
    void guard(async () => {
      const res = await fetch(srcOf(x.id));
      if (!res.ok) throw new Error('Không đọc được ảnh này.');
      const blob = await res.blob();
      const ext = blob.type.split('/')[1] ?? 'png';
      onPick(new File([blob], `${x.title}.${ext}`, { type: blob.type }));
    });
  const shown = list?.filter((x) => foldText(x.title).includes(foldText(q.trim())));
  return (
    <div
      className="rd-pick"
      role="dialog"
      aria-modal="true"
      aria-label="Chọn ảnh từ Thư viện"
      data-testid="reading-pick"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div className="rd-pick__box">
        <p className="acc-row">
          <b>Chọn ảnh từ Thư viện</b>
          <span className="aud-grow" />
          <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
            Đóng
          </button>
        </p>
        <input
          className="ui-input"
          type="search"
          autoFocus
          aria-label="Tìm ảnh theo tên"
          placeholder="Tìm theo tên"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {!shown && <p className="acc-muted">Đang tải…</p>}
        {shown && !shown.length && <p className="acc-muted">Không có ảnh nào.</p>}
        <div className="rd-pick__grid">
          {shown?.map((x) => (
            <button key={x.id} type="button" className="rd-pick__item" onClick={() => pick(x)}>
              <img src={srcOf(x.id)} alt="" loading="lazy" />
              <span>{x.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
