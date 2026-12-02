// Thư viện tài nguyên của course (SPEC §11.6; mốc 10 đợt 4, đợt 9): lưới / hàng ảnh, âm, video; tải lên, đổi tên,
// "Nơi dùng", Đổi tệp (mọi chỗ dùng đổi theo); mục "Không dùng" (chọn từng tệp hoặc đưa hết vào thùng rác);
// "Thùng rác" (giữ 30 ngày, khôi phục / xóa hẳn); sắp theo Tên / Ngày. Tài nguyên đang dùng không bỏ được.
// Mở từ tên tệp ở Panel thì tới đúng tệp; mở từ "Chọn từ thư viện" thì có nút Chọn. Khung là UI của app (--ui-*).
import { resolveSrc } from '../core/assetUrl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { assetUsage, daysLeft, type AssetPlace } from '../core/assetUsage';
import type { Asset } from '../core/types';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { Lazy } from '../ui/Lazy';
import { toast } from '../ui/overlay';
import { assetFile, type AssetPick } from './assetLibState';
import {
  deleteUnusedAssets,
  purgeAssets,
  purgeExpiredAssets,
  renameAsset,
  replaceAssetFile,
  restoreAssets,
  uploadAssets,
} from './commands';
import { store, useEditor } from './ctx';
import { readPref, writePref } from '../ui/prefs';

type Filter = 'all' | Asset['type'] | 'unused' | 'trash';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'image', label: 'Ảnh' },
  { id: 'audio', label: 'Âm' },
  { id: 'video', label: 'Video' },
  { id: 'unused', label: 'Không dùng' },
  { id: 'trash', label: 'Thùng rác' },
];
type Sort = 'name' | 'date';
type View = 'grid' | 'rows';
const ACCEPT: Record<Asset['type'], string> = {
  image: 'image/*',
  audio: 'audio/*',
  video: 'video/*',
};

/** Cỡ ước lượng của tài nguyên nhúng (base64 → byte). */
function sizeOf(src: string): string {
  if (src.startsWith('r2:')) return 'Máy chủ';
  if (!src.startsWith('data:')) return 'Link';
  const b64 = src.slice(src.indexOf(',') + 1);
  const bytes = src.includes(';base64,') ? Math.floor((b64.length * 3) / 4) : b64.length;
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
const dateOf = (t?: number) => (t ? new Date(t).toLocaleDateString('vi-VN') : '');

function Preview({ a }: { a: Asset }) {
  if (a.type === 'image')
    return <img className="al-preview" src={resolveSrc(a.src)} alt="" draggable={false} />;
  if (a.type === 'video')
    return (
      <video
        className="al-preview"
        src={resolveSrc(a.src)}
        preload="metadata"
        muted
        aria-hidden="true"
      />
    );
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

export function AssetLibrary({
  onClose,
  focus = null,
  pick = null,
}: {
  onClose: () => void;
  /** Tài nguyên cần tới khi mở từ tên tệp ở Panel (D4-03): cuộn tới, mở sẵn "Nơi dùng". */
  focus?: string | null;
  /** Chế độ chọn một tệp cho đối tượng (D4-08). */
  pick?: AssetPick | null;
}) {
  const course = useEditor((s) => s.course)!;
  const only = pick?.types.length === 1 ? pick.types[0] : null;
  const [filter, setFilter] = useState<Filter>(only ?? 'all');
  const [open, setOpen] = useState<string | null>(focus);
  const [sort, setSortState] = useState<Sort>(() => readPref<Sort>('assets.sort', 'name'));
  const [view, setViewState] = useState<View>(() => readPref<View>('assets.view', 'grid'));
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const gridRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const swapRef = useRef<HTMLInputElement>(null);
  const [swapId, setSwapId] = useState<string | null>(null);
  const usage = useMemo(() => assetUsage(course), [course]);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  // Mở thư viện: xóa hẳn tài nguyên đã nằm trong thùng rác quá 30 ngày.
  useEffect(() => {
    purgeExpiredAssets();
  }, []);
  useEffect(() => {
    if (!focus) return;
    gridRef.current
      ?.querySelector<HTMLElement>(`[data-asset="${CSS.escape(focus)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [focus]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('[role="alertdialog"]')) return;
      e.stopPropagation();
      closeRef.current();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);
  const setSort = (v: Sort) => {
    setSortState(v);
    writePref('assets.sort', v);
  };
  const setView = (v: View) => {
    setViewState(v);
    writePref('assets.view', v);
  };
  const choose = (a: Asset) => {
    if (!pick) return;
    void assetFile(a)
      .then((f) => {
        onClose();
        pick.onPick(f);
      })
      .catch(() => toast(`Không đọc được tệp "${a.name}".`, 'error'));
  };

  const all = Object.entries(course.library).filter(([, a]) => !!a);
  const live = all.filter(([, a]) => !a.trashed);
  const unused = live.filter(([id]) => !usage.has(id)).map(([id]) => id);
  const trash = all.filter(([, a]) => a.trashed).map(([id]) => id);
  const count = (f: Filter) =>
    f === 'unused'
      ? unused.length
      : f === 'trash'
        ? trash.length
        : live.filter(([, a]) => f === 'all' || a.type === f).length;
  const entries = (
    filter === 'trash'
      ? all.filter(([, a]) => a.trashed)
      : filter === 'unused'
        ? live.filter(([id]) => !usage.has(id))
        : live.filter(([, a]) => filter === 'all' || a.type === filter)
  ).sort(([, a], [, b]) =>
    sort === 'date'
      ? (b.added ?? 0) - (a.added ?? 0) || a.name.localeCompare(b.name, 'vi')
      : a.name.localeCompare(b.name, 'vi'),
  );
  // Chọn nhiều chỉ ở mục Không dùng / Thùng rác; bỏ chọn tệp đã rời mục.
  const many = filter === 'unused' || filter === 'trash';
  const sel = [...picked].filter((id) => entries.some(([x]) => x === id));
  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const tabs = pick ? FILTERS.filter((f) => f.id !== 'trash' && f.id !== 'unused') : FILTERS;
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
          <h2 className="ui-dialog__title">
            {pick ? 'Chọn tệp từ Thư viện tài nguyên' : 'Thư viện tài nguyên'}
          </h2>
          <IconButton icon="close" label="Đóng thư viện tài nguyên" onClick={onClose} />
        </div>
        <div className="al-bar">
          <div className="cl-tabs" role="tablist" aria-label="Loại tài nguyên">
            {tabs.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                className="cl-tab"
                onClick={() => {
                  setFilter(f.id);
                  setPicked(new Set());
                }}
              >
                {f.label} ({count(f.id)})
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
          <input
            ref={swapRef}
            type="file"
            hidden
            accept={swapId ? ACCEPT[course.library[swapId]?.type ?? 'image'] : 'image/*'}
            data-testid="asset-swap"
            data-intake="off"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f && swapId) void replaceAssetFile(swapId, f);
            }}
          />
          <button
            type="button"
            className="ui-btn ui-btn--line"
            onClick={() => fileRef.current?.click()}
          >
            <Icon name="upload" /> Tải lên…
          </button>
        </div>
        <div className="al-bar al-bar--tools">
          <label className="al-tool">
            Sắp theo
            <select
              className="ui-input"
              aria-label="Sắp theo"
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
            >
              <option value="name">Tên</option>
              <option value="date">Ngày tải lên</option>
            </select>
          </label>
          <div className="ui-seg" role="radiogroup" aria-label="Cách xem">
            {(
              [
                ['grid', 'Lưới'],
                ['rows', 'Hàng'],
              ] as const
            ).map(([v, l]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={view === v}
                className="ui-seg__btn"
                onClick={() => setView(v)}
              >
                {l}
              </button>
            ))}
          </div>
          <span className="al-bar__spacer" />
          {filter === 'unused' && (
            <>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!sel.length}
                onClick={() => void deleteUnusedAssets(sel).then(() => setPicked(new Set()))}
              >
                Đưa {sel.length} tệp đã chọn vào thùng rác
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={unused.length === 0}
                title={unused.length ? undefined : 'Mọi tài nguyên đều đang được dùng'}
                onClick={() => void deleteUnusedAssets(unused, true)}
              >
                Đưa hết vào thùng rác ({unused.length})
              </button>
            </>
          )}
          {filter === 'trash' && (
            <>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!sel.length}
                onClick={() => {
                  restoreAssets(sel);
                  setPicked(new Set());
                }}
              >
                Khôi phục {sel.length} tệp
              </button>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!sel.length}
                onClick={() => void purgeAssets(sel).then(() => setPicked(new Set()))}
              >
                Xóa hẳn {sel.length} tệp
              </button>
            </>
          )}
          {filter !== 'unused' && filter !== 'trash' && !pick && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={unused.length === 0}
              title={unused.length ? undefined : 'Mọi tài nguyên đều đang được dùng'}
              onClick={() => void deleteUnusedAssets(unused, true)}
            >
              Xóa mọi tài nguyên không dùng ({unused.length})
            </button>
          )}
        </div>
        {filter === 'trash' && (
          <p className="empty">
            Tệp trong thùng rác tự xóa hẳn sau 30 ngày. Course vẫn chứa các tệp này (nặng thêm) cho
            tới khi xóa hẳn.
          </p>
        )}
        <div
          className="al-grid"
          role="list"
          ref={gridRef}
          data-view={view}
          data-many={many || undefined}
        >
          {entries.length === 0 && (
            <p className="empty">
              {filter === 'trash'
                ? 'Thùng rác trống.'
                : filter === 'unused'
                  ? 'Mọi tài nguyên đều đang được dùng.'
                  : 'Chưa có tài nguyên. Bấm "Tải lên…" để thêm ảnh, âm, video.'}
            </p>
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
                data-focus={focus === id || undefined}
                aria-label={a.name}
              >
                {many && (
                  <input
                    type="checkbox"
                    className="al-check"
                    aria-label={`Chọn ${a.name}`}
                    checked={picked.has(id)}
                    onChange={() => toggle(id)}
                  />
                )}
                <Lazy height={view === 'rows' ? 48 : 96}>
                  <Preview a={a} />
                </Lazy>
                <span className="al-name" title={a.name}>
                  {a.name}
                </span>
                <span className="al-meta">
                  {sizeOf(a.src)}
                  {a.added ? ` · ${dateOf(a.added)}` : ''} ·{' '}
                  {a.trashed ? (
                    `Còn ${daysLeft(a)} ngày`
                  ) : places.length ? (
                    `Dùng ở ${places.length} chỗ`
                  ) : (
                    <b>Không dùng</b>
                  )}
                </span>
                <span className="al-actions">
                  {pick && !a.trashed && pick.types.includes(a.type) && (
                    <button
                      type="button"
                      className="ui-btn ui-btn--primary"
                      aria-label={`Chọn ${a.name}`}
                      onClick={() => choose(a)}
                    >
                      Chọn
                    </button>
                  )}
                  {a.trashed ? (
                    <>
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        onClick={() => restoreAssets([id])}
                      >
                        Khôi phục
                      </button>
                      <IconButton
                        icon="trash"
                        label={`Xóa hẳn ${a.name}`}
                        onClick={() => void purgeAssets([id])}
                      />
                    </>
                  ) : (
                    <>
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
                        icon="upload"
                        label={`Đổi tệp ${a.name}`}
                        onClick={() => {
                          setSwapId(id);
                          // Đợi ô chọn tệp nhận `accept` mới rồi mới mở.
                          setTimeout(() => swapRef.current?.click(), 0);
                        }}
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
                    </>
                  )}
                </span>
                {open === id && !a.trashed && (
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
