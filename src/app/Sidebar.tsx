// Thanh bên: Scene / Slide (trên), Layer của slide đang mở (giữa), Trash (cuối). SPEC §8.2.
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
  deleteScene,
  deleteSlide,
  duplicateLayer,
  duplicateScene,
  duplicateSlide,
  moveLayer,
  moveObjectBefore,
  moveSlide,
  purgeFromTrash,
  renameLayer,
  renameObject,
  renameScene,
  renameSlide,
  restoreFromTrash,
  selectDirect,
  trashRoots,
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

function ObjRows({ layer, parent, depth }: { layer: Layer; parent: string | null; depth: number }) {
  const sel = useEditor((s) => s.sel);
  const list = parent ? childrenOf(layer, parent) : rootObjects(layer);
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
        selected={sel.includes(o.id)}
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
        onClick={(e) => selectDirect(o.id, e.shiftKey || e.ctrlKey || e.metaKey)}
        {...dragProps('obj', o.id)}
        {...dropProps('obj', (id) => moveObjectBefore(id, o.id))}
      >
        <span className="sb-kind" style={{ color: kindVar(o.type) }} title={typeName(o.type)}>
          <Icon name={KIND_ICON[o.type]} />
        </span>
        <EditableName id={o.id} value={o.name} onCommit={(v) => renameObject(o.id, v)} />
        {o.locked && <Icon name="lock" />}
        {o.hidden && <Icon name="eyeOff" />}
      </div>
      {o.type === 'block' && <ObjRows layer={layer} parent={o.id} depth={depth + 1} />}
    </>
  );
}

export function Sidebar({ width }: { width: number }) {
  const course = useEditor((s) => s.course)!;
  const slideId = useEditor((s) => s.slideId);
  const layerId = useEditor((s) => s.layerId);
  const hidden = useEditor((s) => s.hiddenLayers);
  const lockedLayers = useEditor((s) => s.lockedLayers);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() =>
    readPref('scenes.collapsed', {}),
  );
  const slide = store.slide;
  const layer = store.layer;
  const currentScene = course.scenes.find((sc) => sc.slides.some((s) => s.id === slideId));
  const toggle = (id: string) => {
    const next = { ...collapsed, [id]: !collapsed[id] };
    setCollapsed(next);
    writePref('scenes.collapsed', next);
  };
  const trash = trashRoots(slide.trash ?? []);
  const layersTopFirst = [...slide.layers].reverse();

  return (
    <aside className="sidebar" style={{ width }} data-testid="sidebar">
      <div className="sb-part sb-part--grow" role="tree" aria-label="Scene và slide">
        <div className="sb-head">
          <h2 className="region-title">Scene / Slide</h2>
          <IconButton icon="plus" label="Thêm scene" onClick={addScene} />
        </div>
        {course.scenes.map((sc) => {
          // Scene chứa slide đang mở luôn mở (SPEC §8.2).
          const open = !collapsed[sc.id] || sc.id === currentScene?.id;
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
                  <div key={sl.id}>
                    <div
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
                    {sl.id === slideId && (
                      <div role="group" data-testid="obj-tree">
                        <ObjRows layer={layer} parent={null} depth={2} />
                      </div>
                    )}
                  </div>
                ))}
            </div>
          );
        })}
      </div>

      <div className="sb-part" aria-label="Layer">
        <div className="sb-head">
          <h2 className="region-title">Layer</h2>
          <IconButton icon="plus" label="Thêm layer" onClick={addLayer} />
        </div>
        {layersTopFirst.map((l) => {
          const index = slide.layers.indexOf(l);
          return (
            <div
              key={l.id}
              className="sb-row sb-row--layer"
              aria-current={l.id === layerId}
              data-testid="layer-row"
              data-layer-row={l.id}
              onClick={() => l.id !== layerId && store.gotoLayer(l.id)}
              {...(l.base ? {} : dragProps('layer', l.id))}
              {...dropProps('layer', (id) => moveLayer(id, index + 1))}
            >
              <Icon
                name={
                  l.kind === 'lesson'
                    ? 'card'
                    : l.kind === 'audio'
                      ? 'audio'
                      : l.kind === 'video'
                        ? 'video'
                        : l.kind === 'gallery'
                          ? 'image'
                          : 'layers'
                }
              />
              <EditableName id={l.id} value={l.name} onCommit={(v) => renameLayer(l.id, v)} />
              <span className="sb-actions sb-actions--on">
                {!l.base && (
                  <IconButton
                    icon="copy"
                    label="Nhân đôi layer"
                    onClick={(e) => {
                      e.stopPropagation();
                      duplicateLayer(l.id);
                    }}
                  />
                )}
                {!l.base && (
                  <IconButton
                    icon="trash"
                    label="Xóa layer"
                    onClick={(e) => {
                      e.stopPropagation();
                      void deleteLayer(l.id);
                    }}
                  />
                )}
                <IconButton
                  icon={hidden[l.id] ? 'eyeOff' : 'eye'}
                  label={hidden[l.id] ? 'Hiện layer khi soạn' : 'Ẩn layer khi soạn'}
                  pressed={!!hidden[l.id]}
                  onClick={(e) => {
                    e.stopPropagation();
                    store.ui({ hiddenLayers: { ...hidden, [l.id]: !hidden[l.id] } });
                  }}
                />
                <IconButton
                  icon={lockedLayers[l.id] ? 'lock' : 'unlock'}
                  label={lockedLayers[l.id] ? 'Mở khóa layer' : 'Khóa layer'}
                  pressed={!!lockedLayers[l.id]}
                  onClick={(e) => {
                    e.stopPropagation();
                    store.ui({
                      lockedLayers: { ...lockedLayers, [l.id]: !lockedLayers[l.id] },
                      sel: [],
                    });
                  }}
                />
              </span>
            </div>
          );
        })}
      </div>

      <div className="sb-part" aria-label="Trash" data-testid="trash">
        <div className="sb-head">
          <h2 className="region-title">Trash{trash.length ? ` (${trash.length})` : ''}</h2>
          {trash.length > 0 && (
            <IconButton
              icon="trash"
              label="Xóa hẳn tất cả"
              onClick={() => void purgeFromTrash(null)}
            />
          )}
        </div>
        {trash.length === 0 && <p className="empty">Trống.</p>}
        {trash.map((o) => (
          <div key={o.id} className="sb-row" data-testid="trash-row">
            <span className="sb-kind" style={{ color: kindVar(o.type) }}>
              <Icon name={KIND_ICON[o.type]} />
            </span>
            <span className="ui-name">{o.name}</span>
            <span className="sb-actions sb-actions--on">
              <IconButton
                icon="reset"
                label={`Khôi phục ${o.name}`}
                onClick={() => restoreFromTrash(o.id)}
              />
              <IconButton
                icon="trash"
                label={`Xóa hẳn ${o.name}`}
                onClick={() => void purgeFromTrash(o.id)}
              />
            </span>
          </div>
        ))}
      </div>
    </aside>
  );
}
