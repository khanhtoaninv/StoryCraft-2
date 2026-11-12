// Thanh bên chia hai nửa: nửa trên Scene / Slide; nửa dưới Layer của slide đang mở, mỗi layer
// chứa cây đối tượng của nó (đối tượng chỉ hiện ở layer). Trash là thanh ngang dưới màn thao tác.
import { useState, type DragEvent, type ReactNode } from 'react';
import { childrenOf, typeName } from '../core/courseOps';
import type { Layer, Obj, ObjType } from '../core/types';
import { rootObjects, SlideThumb } from '../lecture/SlideView';
import { EditableName } from '../ui/EditableName';
import { Icon, type IconName } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { readPref, writePref } from '../ui/prefs';
import {
  addLayer,
  addScene,
  addSlide,
  deleteLayer,
  deleteObject,
  deleteScene,
  deleteSlide,
  duplicateLayer,
  duplicateScene,
  duplicateSlide,
  moveLayer,
  moveObjectBefore,
  moveSlide,
  renameLayer,
  renameObject,
  renameScene,
  renameSlide,
  selectDirect,
  toggleLock,
} from './commands';
import { store, useEditor } from './ctx';
import './sidebar.css';

export const KIND_ICON: Record<ObjType, IconName> = {
  block: 'block',
  text: 'text',
  image: 'image',
  line: 'line',
  backdrop: 'backdrop',
  audio: 'audio',
  video: 'video',
  icon: 'icon',
  button: 'button',
  hotspot: 'hotspot',
  contentCard: 'card',
  quizCard: 'quiz',
  pickOne: 'quiz',
  pickMany: 'quiz',
  dragDrop: 'quiz',
  textEntry: 'quiz',
  hotspotQuiz: 'quiz',
};
/** Token màu loại đối tượng của UI app (`--ui-kind-*`). */
export const kindVar = (t: ObjType) => {
  const k =
    t === 'contentCard'
      ? 'card'
      : ['quizCard', 'pickOne', 'pickMany', 'dragDrop', 'textEntry', 'hotspotQuiz'].includes(t)
        ? 'quiz'
        : t;
  return `var(--ui-kind-${k})`;
};

// Kéo thả hàng trong thanh bên (dataTransfer không đọc được lúc dragover nên giữ ở biến).
let dragging: { type: 'slide' | 'layer' | 'obj'; id: string } | null = null;
const dragProps = (type: 'slide' | 'layer' | 'obj', id: string) => ({
  draggable: true,
  onDragStart: (e: DragEvent) => {
    dragging = { type, id };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
    e.stopPropagation();
  },
  onDragEnd: () => {
    dragging = null;
  },
});
function dropProps(type: 'slide' | 'layer' | 'obj', onDrop: (id: string) => void) {
  return {
    onDragOver: (e: DragEvent) => {
      if (dragging?.type === type) {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setAttribute('data-drop', '1');
      }
    },
    onDragLeave: (e: DragEvent) => e.currentTarget.removeAttribute('data-drop'),
    onDrop: (e: DragEvent) => {
      e.currentTarget.removeAttribute('data-drop');
      if (dragging?.type !== type) return;
      e.preventDefault();
      e.stopPropagation();
      const id = dragging.id;
      dragging = null;
      onDrop(id);
    },
  };
}

/** Chạy một lệnh trên đối tượng của `layerId`: vào layer đó trước nếu đang soạn layer khác. */
function inLayer(layerId: string, fn: () => void) {
  if (store.getState().layerId !== layerId) store.gotoLayer(layerId);
  fn();
}

function ObjRows({ layer, parent, depth }: { layer: Layer; parent: string | null; depth: number }) {
  const sel = useEditor((s) => s.sel);
  const current = useEditor((s) => s.layerId) === layer.id;
  // Cấp layer: hàng trên cùng = đối tượng nằm trên cùng ở màn thao tác (đảo thứ tự vẽ).
  // Trong Block: giữ thứ tự dàn trang (con đầu tiên ở trên).
  const list = parent ? childrenOf(layer, parent) : [...rootObjects(layer)].reverse();
  const rows: ReactNode[] = [];
  const seenGroups = new Set<string>();
  for (const o of list) {
    if (o.group && !seenGroups.has(o.group)) {
      seenGroups.add(o.group);
      const n = list.filter((x) => x.group === o.group).length;
      rows.push(
        <div
          key={`g-${o.group}`}
          className="sb-row sb-row--group"
          style={{ paddingLeft: 8 + depth * 14 }}
        >
          <Icon name="layers" />
          <span className="ui-name">
            {o.groupName ? `${o.groupName} · ` : ''}Nhóm · {n} đối tượng
          </span>
        </div>,
      );
    }
    rows.push(
      <ObjRow
        key={o.id}
        o={o}
        layer={layer}
        depth={depth + (o.group ? 1 : 0)}
        selected={current && sel.includes(o.id)}
      />,
    );
  }
  return <>{rows}</>;
}

function ObjRow({
  o,
  layer,
  depth,
  selected,
}: {
  o: Obj;
  layer: Layer;
  depth: number;
  selected: boolean;
}) {
  return (
    <>
      <div
        className="sb-row sb-row--obj"
        role="treeitem"
        aria-selected={selected}
        data-testid="obj-row"
        data-oid-row={o.id}
        style={{ paddingLeft: 8 + depth * 14 }}
        onClick={(e) => {
          const additive = e.shiftKey || e.ctrlKey || e.metaKey;
          inLayer(layer.id, () => selectDirect(o.id, additive));
        }}
        {...dragProps('obj', o.id)}
        {...dropProps('obj', (id) =>
          inLayer(layer.id, () => moveObjectBefore(id, o.id, !o.parent)),
        )}
      >
        <span className="sb-kind" style={{ color: kindVar(o.type) }} title={typeName(o.type)}>
          <Icon name={KIND_ICON[o.type]} />
        </span>
        <EditableName
          id={o.id}
          value={o.name}
          onCommit={(v) => inLayer(layer.id, () => renameObject(o.id, v))}
        />
        {o.hidden && (
          <span className="sb-flag" title="Ẩn lúc bắt đầu (đổi ở Panel)">
            <Icon name="eyeOff" />
          </span>
        )}
        {/* Mỗi đối tượng có nút Khóa và Xóa ngay trên hàng. */}
        <span className="sb-actions sb-actions--on">
          <IconButton
            icon={o.locked ? 'lock' : 'unlock'}
            label={o.locked ? `Mở khóa ${o.name}` : `Khóa ${o.name}`}
            pressed={!!o.locked}
            onClick={(e) => {
              e.stopPropagation();
              inLayer(layer.id, () => toggleLock(o.id));
            }}
          />
          <IconButton
            icon="trash"
            label={`Xóa ${o.name}`}
            onClick={(e) => {
              e.stopPropagation();
              inLayer(layer.id, () => void deleteObject(o.id));
            }}
          />
        </span>
      </div>
      {o.type === 'block' && <ObjRows layer={layer} parent={o.id} depth={depth + 1} />}
    </>
  );
}

const LAYER_ICON: Partial<Record<Layer['kind'], IconName>> = {
  lesson: 'card',
  audio: 'audio',
  video: 'video',
  gallery: 'image',
};

export function Sidebar({ width }: { width: number }) {
  const course = useEditor((s) => s.course)!;
  const slideId = useEditor((s) => s.slideId);
  const layerId = useEditor((s) => s.layerId);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() =>
    readPref('scenes.collapsed', {}),
  );
  // Layer mở / thu cây đối tượng: chưa bấm thì layer đang soạn mở, các layer khác thu.
  const [layerOpen, setLayerOpen] = useState<Record<string, boolean>>({});
  const slide = store.slide;
  const toggle = (id: string) => {
    const next = { ...collapsed, [id]: !collapsed[id] };
    setCollapsed(next);
    writePref('scenes.collapsed', next);
  };
  const layersTopFirst = [...slide.layers].reverse();

  return (
    <aside className="sidebar" style={{ width }} data-testid="sidebar">
      <div className="sb-part" role="tree" aria-label="Scene và slide" data-testid="sb-slides">
        <div className="sb-head">
          <h2 className="region-title">Scene / Slide</h2>
          <IconButton icon="plus" label="Thêm scene" onClick={addScene} />
        </div>
        {course.scenes.map((sc) => {
          const open = !collapsed[sc.id];
          return (
            <div key={sc.id} data-testid="scene" data-scene={sc.id}>
              <div
                className="sb-row sb-row--scene"
                {...dropProps('slide', (id) => moveSlide(id, sc.id, sc.slides.length))}
              >
                <button
                  type="button"
                  className="sb-twist"
                  aria-label={open ? 'Thu gọn scene' : 'Mở scene'}
                  aria-expanded={open}
                  onClick={() => toggle(sc.id)}
                >
                  <Icon name={open ? 'chevronDown' : 'chevronRight'} />
                </button>
                <EditableName id={sc.id} value={sc.name} onCommit={(v) => renameScene(sc.id, v)} />
                <span className="sb-actions">
                  <IconButton
                    icon="plus"
                    label="Thêm slide vào scene"
                    onClick={() => addSlide(sc.id)}
                  />
                  <IconButton
                    icon="copy"
                    label="Nhân đôi scene"
                    onClick={() => duplicateScene(sc.id)}
                  />
                  <IconButton
                    icon="trash"
                    label="Xóa scene"
                    onClick={() => void deleteScene(sc.id)}
                  />
                </span>
              </div>
              {open &&
                sc.slides.map((sl, i) => (
                  <div
                    key={sl.id}
                    className="sb-row sb-row--slide"
                    role="treeitem"
                    aria-selected={sl.id === slideId}
                    data-testid="slide-row"
                    data-slide={sl.id}
                    onClick={() => sl.id !== slideId && store.gotoSlide(sl.id)}
                    {...dragProps('slide', sl.id)}
                    {...dropProps('slide', (id) => moveSlide(id, sc.id, i))}
                  >
                    <SlideThumb course={course} slide={sl} width={56} />
                    <EditableName
                      id={sl.id}
                      value={sl.name}
                      onCommit={(v) => renameSlide(sl.id, v)}
                    />
                    <span className="sb-actions">
                      <IconButton
                        icon="copy"
                        label="Nhân đôi slide"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateSlide(sl.id);
                        }}
                      />
                      <IconButton
                        icon="trash"
                        label="Xóa slide"
                        onClick={(e) => {
                          e.stopPropagation();
                          void deleteSlide(sl.id);
                        }}
                      />
                    </span>
                  </div>
                ))}
            </div>
          );
        })}
      </div>

      <div className="sb-part" role="tree" aria-label="Layer và đối tượng" data-testid="sb-layers">
        <div className="sb-head">
          <h2 className="region-title">Layer / Đối tượng</h2>
          <IconButton icon="plus" label="Thêm layer" onClick={addLayer} />
        </div>
        {layersTopFirst.map((l) => {
          const index = slide.layers.indexOf(l);
          const current = l.id === layerId;
          const open = layerOpen[l.id] ?? current;
          return (
            <div key={l.id}>
              <div
                className="sb-row sb-row--layer"
                aria-current={current}
                data-testid="layer-row"
                data-layer-row={l.id}
                onClick={() => !current && store.gotoLayer(l.id)}
                {...(l.base ? {} : dragProps('layer', l.id))}
                {...dropProps('layer', (id) => moveLayer(id, index + 1))}
              >
                <button
                  type="button"
                  className="sb-twist"
                  aria-label={open ? 'Thu gọn layer' : 'Mở layer'}
                  aria-expanded={open}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLayerOpen({ ...layerOpen, [l.id]: !open });
                  }}
                >
                  <Icon name={open ? 'chevronDown' : 'chevronRight'} />
                </button>
                <Icon name={LAYER_ICON[l.kind] ?? 'layers'} />
                <EditableName id={l.id} value={l.name} onCommit={(v) => renameLayer(l.id, v)} />
                <span className="sb-count" title="Số đối tượng của layer">
                  {l.objects.length}
                </span>
                {/* Layer nền (Base layer) không xóa, không nhân đôi, không dời được. */}
                {!l.base && (
                  <span className="sb-actions sb-actions--on">
                    <IconButton
                      icon="copy"
                      label="Nhân đôi layer"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateLayer(l.id);
                      }}
                    />
                    <IconButton
                      icon="trash"
                      label="Xóa layer"
                      onClick={(e) => {
                        e.stopPropagation();
                        void deleteLayer(l.id);
                      }}
                    />
                  </span>
                )}
              </div>
              {open && (
                <div role="group" data-testid={current ? 'obj-tree' : 'obj-tree-other'}>
                  <ObjRows layer={l} parent={null} depth={2} />
                  {l.objects.length === 0 && <p className="empty sb-empty">Chưa có đối tượng.</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
