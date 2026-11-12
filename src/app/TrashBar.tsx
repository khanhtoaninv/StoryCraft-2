// Thanh Trash nằm ngang dưới màn thao tác (SPEC §8.8): hiện đối tượng đã xóa của layer đang soạn.
// Bấm một mục = khôi phục; nút ✕ ở góc = xóa hẳn (luôn hỏi). Kéo đối tượng thả vào thanh = đưa vào Trash.
import { typeName } from '../core/courseOps';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { purgeFromTrash, restoreFromTrash, trashOfLayer } from './commands';
import { store, useEditor } from './ctx';
import { KIND_ICON, kindVar } from './Sidebar';
import './trashbar.css';

export function TrashBar() {
  useEditor((s) => s.course);
  useEditor((s) => s.slideId);
  const layerId = useEditor((s) => s.layerId);
  const hot = useEditor((s) => s.trashHot);
  const layer = store.layer;
  const items = trashOfLayer(store.slide, layerId);
  return (
    <div
      className="trashbar"
      data-testid="trash"
      data-trash-drop
      data-hot={hot ? '1' : undefined}
      role="region"
      aria-label={`Trash của ${layer.name}`}
    >
      <span className="trashbar__title" title={`Đối tượng đã xóa của "${layer.name}"`}>
        <Icon name="trash" />
        Trash{items.length ? ` (${items.length})` : ''}
      </span>
      <div className="trashbar__items">
        {items.length === 0 && (
          <span className="trashbar__hint">
            {hot
              ? 'Thả vào đây để đưa vào Trash.'
              : 'Trống. Kéo đối tượng xuống đây, hoặc Ctrl X / Delete, để đưa vào Trash.'}
          </span>
        )}
        {items.map((o) => (
          <span key={o.id} className="trashbar__item" data-testid="trash-row">
            <button
              type="button"
              className="trashbar__restore"
              aria-label={`Khôi phục ${o.name}`}
              title={`${typeName(o.type)} "${o.name}": bấm để khôi phục về chỗ cũ`}
              onClick={() => restoreFromTrash(o.id)}
            >
              <span style={{ color: kindVar(o.type) }}>
                <Icon name={KIND_ICON[o.type]} />
              </span>
              <span className="trashbar__name">{o.name}</span>
            </button>
            <IconButton
              icon="close"
              className="trashbar__purge"
              label={`Xóa hẳn ${o.name}`}
              onClick={() => void purgeFromTrash(o.id)}
            />
          </span>
        ))}
      </div>
      {items.length > 0 && (
        <button
          type="button"
          className="ui-btn ui-btn--line trashbar__all"
          onClick={() => void purgeFromTrash(items.map((o) => o.id))}
        >
          Xóa hẳn tất cả
        </button>
      )}
    </div>
  );
}
