// Thư mục trong Thư viện (SPEC §11.6 "Thư mục"; kế hoạch docs/KE-HOACH-THU-MUC-THU-VIEN.md): thẻ thư mục, hộp "Chuyển vào thư mục". Thư mục chỉ để sắp xếp: không đổi quyền xem, khóa, chia sẻ.
import { useState, type DragEvent } from 'react';
import { childFolders, type FolderNode } from '../core/folderKit';
import type { FolderInfo } from '../core/serverLib';
import { Icon } from '../ui/Icon';
import { MoreMenu } from './OpsKit';

/** Kiểu dữ liệu kéo thả: mã các mục đang kéo. */
export const DRAG_ITEMS = 'application/x-sc-items';

const asNodes = (list: FolderInfo[]): FolderNode[] => list;

/** Đọc mã mục từ một lần thả; rỗng nếu không phải mục thư viện. */
export function droppedIds(e: DragEvent): string[] {
  try {
    const v = JSON.parse(e.dataTransfer.getData(DRAG_ITEMS) || '[]') as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Vùng nhận thả: tô viền khi mục đang kéo qua. */
export function useDropTarget(onDrop: (ids: string[]) => void) {
  const [over, setOver] = useState(false);
  return {
    over,
    props: {
      onDragOver: (e: DragEvent) => {
        if (!e.dataTransfer.types.includes(DRAG_ITEMS)) return;
        e.preventDefault();
        setOver(true);
      },
      onDragLeave: () => setOver(false),
      onDrop: (e: DragEvent) => {
        setOver(false);
        const ids = droppedIds(e);
        if (!ids.length) return;
        e.preventDefault();
        onDrop(ids);
      },
    },
  };
}

function FolderCard({
  f,
  onOpen,
  onDrop,
  menu,
}: {
  f: FolderInfo;
  onOpen: () => void;
  onDrop: (ids: string[]) => void;
  menu: { rename: () => void; move: () => void; remove: () => void };
}) {
  const drop = useDropTarget(onDrop);
  return (
    <article
      className={`lib-folder${drop.over ? ' is-over' : ''}`}
      data-testid="lib-folder"
      data-id={f.id}
      {...drop.props}
    >
      <button
        type="button"
        className="lib-folder__open"
        aria-label={`Mở thư mục ${f.name}`}
        data-testid="lib-folder-open"
        onClick={onOpen}
      >
        <Icon name="folder" size={20} />
        <span className="lib-folder__name">{f.name}</span>
        <span className="acc-muted">{f.items} mục</span>
      </button>
      <MoreMenu label={`Thao tác thư mục: ${f.name}`} testId="lib-folder-more">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="folder-act-rename"
          onClick={menu.rename}
        >
          Đổi tên
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="folder-act-move"
          onClick={menu.move}
        >
          Chuyển vào…
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--danger-line"
          data-testid="folder-act-delete"
          onClick={menu.remove}
        >
          Xóa…
        </button>
      </MoreMenu>
    </article>
  );
}

/** Thẻ thư mục con của thư mục đang mở (đường dẫn ở thanh đầu). */
export function FolderStrip({
  view,
  folders,
  at,
  onGo,
  onDropItems,
  onRename,
  onMove,
  onRemove,
}: {
  /** Dạng hiển thị của danh sách: thư mục cùng bề rộng với thẻ. */
  view: 'grid' | 'list';
  folders: FolderInfo[];
  at: string | null;
  onGo: (id: string | null) => void;
  onDropItems: (folder: string | null, ids: string[]) => void;
  onRename: (f: FolderInfo) => void;
  onMove: (f: FolderInfo) => void;
  onRemove: (f: FolderInfo) => void;
}) {
  const kids = childFolders(asNodes(folders), at) as FolderInfo[];
  if (!kids.length) return null;
  return (
    <div className="lib-folders" data-testid="lib-folders" data-view={view}>
      <div className="lib-folder-grid">
        {kids.map((f) => (
          <FolderCard
            key={f.id}
            f={f}
            onOpen={() => onGo(f.id)}
            onDrop={(ids) => onDropItems(f.id, ids)}
            menu={{
              rename: () => onRename(f),
              move: () => onMove(f),
              remove: () => onRemove(f),
            }}
          />
        ))}
      </div>
    </div>
  );
}

/** Cây thư mục dạng phẳng, thụt theo cấp. */
function flat(
  list: FolderNode[],
  parent: string | null = null,
  depth = 0,
): { f: FolderNode; depth: number }[] {
  return childFolders(list, parent).flatMap((f) => [{ f, depth }, ...flat(list, f.id, depth + 1)]);
}

/**
 * Hộp "Chuyển vào thư mục" (hộp giữa màn, SPEC §9): chọn gốc hoặc một thư mục. `allowed` là các nơi hợp lệ
 * (gốc là `null`); nơi khác hiện mờ.
 */
export function MoveDialog({
  title,
  root,
  folders,
  allowed,
  current,
  onPick,
  onClose,
}: {
  title: string;
  root: string;
  folders: FolderInfo[];
  allowed: (string | null)[];
  current: string | null;
  onPick: (folder: string | null) => void;
  onClose: () => void;
}) {
  const [chosen, setChosen] = useState<string | null | undefined>(undefined);
  const rows: { id: string | null; label: string; depth: number }[] = [
    { id: null, label: root, depth: 0 },
    ...flat(asNodes(folders)).map(({ f, depth }) => ({
      id: f.id,
      label: f.name,
      depth: depth + 1,
    })),
  ];
  return (
    <div
      className="ui-backdrop"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') onClose();
      }}
    >
      <div
        className="ui-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mv-dlg-title"
        data-testid="folder-move"
      >
        <h2 id="mv-dlg-title" className="ui-dialog__title">
          {title}
        </h2>
        <ul className="lib-mv" role="listbox" aria-label="Thư mục đích">
          {rows.map((r) => {
            const ok = allowed.includes(r.id);
            return (
              <li key={r.id ?? 'root'} style={{ paddingLeft: `${r.depth * 16}px` }}>
                <button
                  type="button"
                  role="option"
                  aria-selected={chosen === r.id}
                  className="lib-mv__row"
                  disabled={!ok}
                  data-testid="folder-move-row"
                  data-id={r.id ?? ''}
                  onClick={() => setChosen(r.id)}
                >
                  <Icon name="folder" />
                  <span>{r.label}</span>
                  {r.id === current && <span className="acc-muted">đang ở đây</span>}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="ui-dialog__actions">
          <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
            Hủy
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={chosen === undefined}
            data-testid="folder-move-ok"
            onClick={() => chosen !== undefined && onPick(chosen)}
          >
            Chuyển
          </button>
        </div>
      </div>
    </div>
  );
}
