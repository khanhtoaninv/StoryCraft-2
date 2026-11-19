// Thư viện tài nguyên của course (SPEC §11.6; mốc 10 đợt 4): lưới ảnh / âm / video, tải lên, đổi tên, "Nơi dùng",
// xóa tài nguyên không dùng (hỏi, liệt kê), "Xóa mọi tài nguyên không dùng" (hỏi, nêu số). Tài nguyên đang dùng
// không xóa được. Khung là UI của app (token --ui-*).
import { useEffect, useMemo, useRef, useState } from 'react';
import { assetUsage, type AssetPlace } from '../core/assetUsage';
import type { Asset } from '../core/types';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { Lazy } from '../ui/Lazy';
import { deleteUnusedAssets, renameAsset, uploadAssets } from './commands';
import { store, useEditor } from './ctx';

type Filter = 'all' | Asset['type'];
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'image', label: 'Ảnh' },
  { id: 'audio', label: 'Âm' },
  { id: 'video', label: 'Video' },
];

/** Cỡ ước lượng của tài nguyên nhúng (base64 → byte). */
function sizeOf(src: string): string {
  if (!src.startsWith('data:')) return 'Link';
  const b64 = src.slice(src.indexOf(',') + 1);
  const bytes = src.includes(';base64,') ? Math.floor((b64.length * 3) / 4) : b64.length;
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function Preview({ a }: { a: Asset }) {
  if (a.type === 'image')
    return <img className="al-preview" src={a.src} alt="" draggable={false} />;
  if (a.type === 'video')
    return <video className="al-preview" src={a.src} preload="metadata" muted aria-hidden="true" />;
  return (
    <span className="al-preview al-preview--audio">
      <Icon name="audio" />
    </span>
  );
}

function goto(p: AssetPlace) {
  if (p.slideId) store.gotoSlide(p.slideId);
  if (p.layerId) store.gotoLayer(p.layerId);
  if (p.objId) store.select([p.objId], { scope: null, groupScope: null });
}

export function AssetLibrary({ onClose }: { onClose: () => void }) {
  const course = useEditor((s) => s.course)!;
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const usage = useMemo(() => assetUsage(course), [course]);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('[role="alertdialog"]')) return;
      e.stopPropagation();
      closeRef.current();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);
  const entries = Object.entries(course.library).filter(
    ([, a]) => a && (filter === 'all' || a.type === filter),
  );
  const unused = Object.keys(course.library).filter((id) => !usage.has(id));
  return (
    <div className="ui-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="ui-dialog cl al"
        role="dialog"
        aria-modal="true"
        aria-label="Thư viện tài nguyên"
        data-testid="asset-library"
      >
        <div className="cl-head">
          <h2 className="ui-dialog__title">Thư viện tài nguyên</h2>
          <IconButton icon="close" label="Đóng thư viện tài nguyên" onClick={onClose} />
        </div>
        <div className="al-bar">
          <div className="cl-tabs" role="tablist" aria-label="Loại tài nguyên">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                className="cl-tab"
                onClick={() => setFilter(f.id)}
              >
                {f.label} (
                {
                  Object.values(course.library).filter((a) => f.id === 'all' || a?.type === f.id)
                    .length
                }
                )
              </button>
            ))}
          </div>
          <span className="al-bar__spacer" />
          <input
            ref={fileRef}
            type="file"
            hidden
            multiple
            accept="image/*,audio/*,video/*"
            data-testid="asset-upload"
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = '';
              if (files.length) void uploadAssets(files);
            }}
          />
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => fileRef.current?.click()}
          >
            <Icon name="upload" /> Tải lên…
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={unused.length === 0}
            title={unused.length ? undefined : 'Mọi tài nguyên đều đang được dùng'}
            onClick={() => void deleteUnusedAssets(unused, true)}
          >
            Xóa mọi tài nguyên không dùng ({unused.length})
          </button>
        </div>
        <div className="al-grid" role="list">
          {entries.length === 0 && (
            <p className="empty">Chưa có tài nguyên. Bấm "Tải lên…" để thêm ảnh, âm, video.</p>
          )}
          {entries.map(([id, a]) => {
            const places = usage.get(id) ?? [];
            return (
              <div
                key={id}
                className="al-item"
                role="listitem"
                data-testid="asset-item"
                data-asset={id}
                aria-label={a.name}
              >
                <Lazy height={96}>
                  <Preview a={a} />
                </Lazy>
                <span className="al-name" title={a.name}>
                  {a.name}
                </span>
                <span className="al-meta">
                  {sizeOf(a.src)} ·{' '}
                  {places.length ? `Dùng ở ${places.length} chỗ` : <b>Không dùng</b>}
                </span>
                <span className="al-actions">
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    aria-expanded={open === id}
                    disabled={!places.length}
                    onClick={() => setOpen(open === id ? null : id)}
                  >
                    Nơi dùng
                  </button>
                  <IconButton
                    icon="edit"
                    label={`Đổi tên ${a.name}`}
                    onClick={() => void renameAsset(id)}
                  />
                  <IconButton
                    icon="trash"
                    label={
                      places.length
                        ? `${a.name} đang được dùng, không xóa được`
                        : `Xóa tài nguyên ${a.name}`
                    }
                    disabled={places.length > 0}
                    onClick={() => void deleteUnusedAssets([id])}
                  />
                </span>
                {open === id && (
                  <ul className="al-places" aria-label={`Nơi dùng ${a.name}`}>
                    {places.map((p, i) => (
                      <li key={i}>
                        {p.slideId ? (
                          <button
                            type="button"
                            className="al-place"
                            onClick={() => {
                              onClose();
                              goto(p);
                            }}
                          >
                            {p.label}
                          </button>
                        ) : (
                          <span>{p.label}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
