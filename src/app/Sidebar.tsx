// Thanh bên chia hai nửa: nửa trên Scene / Slide; nửa dưới Layer của slide đang mở, mỗi layer
// chứa cây đối tượng của nó (đối tượng chỉ hiện ở layer). Trash là thanh ngang dưới màn thao tác.
import {
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { childrenOf, ownedLayersOf, tasksOf, typeName } from '../core/courseOps';
import { layerKind } from '../core/layerKinds';
import type { Layer, Obj, ObjType } from '../core/types';
import { SlideThumb } from '../lecture/SlideView';
import { EditableName } from '../ui/EditableName';
import { Icon, type IconName } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { readPref, writePref } from '../ui/prefs';
import { TaskTemplateGrid } from './TaskTemplateGrid';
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
  dropInTree,
  moveSlide,
  renameLayer,
  renameObject,
  renameScene,
  renameSlide,
  selectDirect,
  toggleLock,
} from './commands';
import { store, useEditor } from './ctx';
import { addTaskFromTemplate, gotoTask, taskType, toggleTaskHidden, openInfo } from './taskOps';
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
  freequiz: 'quiz',
  audioBar: 'audio',
  stageVideo: 'video',
  imageStage: 'image',
  mapTour: 'image',
  script: 'text',
};
/** Token màu loại đối tượng của UI app (`--ui-kind-*`). */
export const kindVar = (t: ObjType) => {
  const k =
    t === 'contentCard'
      ? 'card'
      : [
            'quizCard',
            'pickOne',
            'pickMany',
            'dragDrop',
            'textEntry',
            'hotspotQuiz',
            'freequiz',
          ].includes(t)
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

/** Vùng thả trên một hàng đối tượng: trước, sau, hoặc vào trong (chỉ khi hàng là Block). */
type DropZone = 'before' | 'after' | 'inside';
function zoneOf(e: DragEvent, isBlock: boolean): DropZone {
  const r = e.currentTarget.getBoundingClientRect();
  const t = (e.clientY - r.top) / (r.height || 1);
  if (isBlock) return t < 0.25 ? 'before' : t > 0.75 ? 'after' : 'inside';
  return t < 0.5 ? 'before' : 'after';
}
/** Thả lên hàng đối tượng (SPEC §8.2): đổi thứ tự, chuyển sang Block khác, hoặc đưa vào trong Block. */
function objDropProps(isBlock: boolean, onDrop: (id: string, zone: DropZone) => void) {
  return {
    onDragOver: (e: DragEvent) => {
      if (dragging?.type !== 'obj') return;
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setAttribute('data-drop', zoneOf(e, isBlock));
    },
    onDragLeave: (e: DragEvent) => e.currentTarget.removeAttribute('data-drop'),
    onDrop: (e: DragEvent) => {
      e.currentTarget.removeAttribute('data-drop');
      if (dragging?.type !== 'obj') return;
      e.preventDefault();
      e.stopPropagation();
      const id = dragging.id;
      dragging = null;
      onDrop(id, zoneOf(e, isBlock));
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
  const list = parent ? childrenOf(layer, parent) : [...childrenOf(layer, null)].reverse();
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
        {...objDropProps(o.type === 'block', (id, zone) =>
          inLayer(layer.id, () => {
            // Hàng đang kéo thuộc vùng chọn thì kéo cả vùng chọn.
            const sel = store.getState().sel;
            dropInTree(sel.includes(id) ? sel : [id], o.id, zone);
          }),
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
      {(o.type === 'block' || childrenOf(layer, o.id).length > 0) && (
        <ObjRows layer={layer} parent={o.id} depth={depth + 1} />
      )}
    </>
  );
}

/** Thụt lề của một dòng layer theo cấp trong cây (Task và layer phụ của Task nằm dưới bài học). */
const layerPad = (depth: number) => (depth ? { paddingLeft: 8 + depth * 14 } : undefined);

/**
 * Một layer trong cây: dòng layer, rồi (khi mở) cây đối tượng. Layer bài học hiện cây riêng
 * (SPEC §6.7): Lesson plan, Take note, các Task theo thứ tự menu, layer phụ của Task dưới Task đó.
 */
function LayerNode({
  l,
  depth,
  open: openMap,
  setOpen,
  number,
}: {
  l: Layer;
  depth: number;
  open: Record<string, boolean>;
  setOpen: (id: string, open: boolean) => void;
  /** Số thứ tự trên menu phải (chỉ Task). */
  number?: number;
}) {
  const layerId = useEditor((s) => s.layerId);
  const slide = store.slide;
  const index = slide.layers.indexOf(l);
  const current = l.id === layerId;
  const isTask = l.kind === 'task';
  const isLesson = l.kind === 'lesson';
  const tasks = isLesson ? tasksOf(slide, l.id) : [];
  const owned = isTask ? ownedLayersOf(slide, l) : [];
  // Chưa bấm: layer đang soạn mở cây đối tượng; bài học luôn mở cây Task.
  const open = openMap[l.id] ?? (current || isLesson);
  const [menu, setMenu] = useState(false);
  const what = isTask ? 'Task' : 'layer';
  return (
    <div>
      <div
        className="sb-row sb-row--layer"
        aria-current={current}
        data-testid="layer-row"
        data-layer-row={l.id}
        data-task-row={isTask ? number : undefined}
        style={layerPad(depth)}
        onClick={() => !current && (isTask ? gotoTask(l.id) : store.gotoLayer(l.id))}
        {...(l.base ? {} : dragProps('layer', l.id))}
        {...dropProps('layer', (id) => moveLayer(id, isTask ? index : index + 1))}
      >
        <button
          type="button"
          className="sb-twist"
          aria-label={open ? `Thu gọn ${what}` : `Mở ${what}`}
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(l.id, !open);
          }}
        >
          <Icon name={open ? 'chevronDown' : 'chevronRight'} />
        </button>
        {isTask ? (
          <span className="sb-num" title={`Task ${number} trên menu`}>
            {number}
          </span>
        ) : (
          <Icon name={layerKind(l.kind).icon as IconName} />
        )}
        <EditableName id={l.id} value={l.name} onCommit={(v) => renameLayer(l.id, v)} />
        {isTask && <span className="sb-type">{taskType(l)}</span>}
        {isTask && l.task?.hidden && (
          <span className="sb-flag" title="Ẩn khỏi menu khi dạy">
            <Icon name="eyeOff" />
          </span>
        )}
        {!isTask && (
          <span className="sb-count" title="Số đối tượng của layer">
            {l.objects.length}
          </span>
        )}
        {/* Layer nền (Base layer) không xóa, không nhân đôi, không dời được. Dòng Task hẹp nên nút
            thao tác chỉ hiện khi rê chuột / có tiêu điểm. */}
        {!l.base && (
          <span className={isTask ? 'sb-actions' : 'sb-actions sb-actions--on'}>
            {isTask && (
              <IconButton
                icon={l.task?.hidden ? 'eyeOff' : 'eye'}
                label={l.task?.hidden ? 'Hiện Task trên menu' : 'Ẩn Task khỏi menu'}
                pressed={!!l.task?.hidden}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleTaskHidden(l.id);
                }}
              />
            )}
            <IconButton
              icon="copy"
              label={`Nhân đôi ${what}`}
              onClick={(e) => {
                e.stopPropagation();
                duplicateLayer(l.id);
              }}
            />
            <IconButton
              icon="trash"
              label={`Xóa ${what}`}
              onClick={(e) => {
                e.stopPropagation();
                void deleteLayer(l.id);
              }}
            />
          </span>
        )}
      </div>
      {open && isLesson && (
        <div role="group" data-testid="lesson-tree">
          {(
            [
              ['plan', 'Lesson plan'],
              ['note', 'Take note'],
            ] as const
          ).map(([which, name]) => (
            <div
              key={name}
              className="sb-row sb-row--info"
              data-testid="info-row"
              style={layerPad(depth + 1)}
              onClick={() => openInfo(l.id, which)}
            >
              <Icon name="text" />
              <span className="ui-name">{name}</span>
            </div>
          ))}
          {tasks.map((t, i) => (
            <LayerNode
              key={t.id}
              l={t}
              depth={depth + 1}
              open={openMap}
              setOpen={setOpen}
              number={i + 1}
            />
          ))}
          <div
            className="sb-row sb-row--add"
            style={layerPad(depth + 1)}
            {...dropProps('layer', (id) =>
              moveLayer(
                id,
                tasks.length ? slide.layers.indexOf(tasks[tasks.length - 1]) + 1 : index + 1,
              ),
            )}
          >
            <button
              type="button"
              className="ui-btn ui-btn--line sb-add"
              data-testid="add-task"
              aria-haspopup="menu"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              <Icon name="plus" />
              Task
            </button>
            {menu && (
              <TaskTemplateGrid
                lessonId={l.id}
                title="Thêm Task từ mẫu"
                onPick={(key) => void addTaskFromTemplate(l.id, key)}
                onClose={() => setMenu(false)}
              />
            )}
          </div>
        </div>
      )}
      {open && !isLesson && (
        <div role="group" data-testid={current ? 'obj-tree' : 'obj-tree-other'}>
          <ObjRows layer={l} parent={null} depth={depth + 2} />
          {l.objects.length === 0 && <p className="empty sb-empty">Chưa có đối tượng.</p>}
        </div>
      )}
      {/* Layer phụ của Task hiện dưới Task đó, kể cả khi cây đối tượng của Task đang thu. */}
      {owned.map((x) => (
        <LayerNode key={x.id} l={x} depth={depth + 1} open={openMap} setOpen={setOpen} />
      ))}
    </div>
  );
}

/** Phần nhỏ nhất của một nửa thanh bên (tỉ lệ), và ít nhất khoảng 3 hàng khi biết chiều cao. */
const SPLIT_MIN = 0.15;
function clampSplit(v: unknown, height?: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : 0.5;
  const min = height ? Math.max(SPLIT_MIN, Math.min(0.45, 110 / height)) : SPLIT_MIN;
  return Math.min(1 - min, Math.max(min, n));
}

export function Sidebar({ width }: { width: number }) {
  const course = useEditor((s) => s.course)!;
  const slideId = useEditor((s) => s.slideId);
  useEditor((s) => s.layerId);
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
  // Cấp slide, lớp trên cùng đứng đầu. Task và layer phụ của Task hiện trong cây của bài học.
  const nested = new Set(
    slide.layers
      .filter((l) => l.kind === 'task')
      .flatMap((t) => ownedLayersOf(slide, t).map((x) => x.id)),
  );
  const topLayers = [...slide.layers]
    .reverse()
    .filter((l) => l.kind !== 'task' && !nested.has(l.id));
  const setOpen = (id: string, open: boolean) => setLayerOpen({ ...layerOpen, [id]: open });
  // Chia hai nửa (SPEC §8.1): mặc định bằng nhau, kéo chia lại được; nhớ theo tỉ lệ.
  const [split, setSplitState] = useState<number>(() => clampSplit(readPref('sidebar.split', 0.5)));
  const asideRef = useRef<HTMLElement>(null);
  const setSplit = (v: number) => {
    const next = clampSplit(v, asideRef.current?.clientHeight);
    setSplitState(next);
    writePref('sidebar.split', next);
  };
  const splitDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const box = asideRef.current?.getBoundingClientRect();
    if (!box) return;
    const move = (ev: PointerEvent) => setSplit((ev.clientY - box.top) / (box.height || 1));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <aside className="sidebar" style={{ width }} data-testid="sidebar" ref={asideRef}>
      <div
        className="sb-part"
        role="tree"
        aria-label="Scene và slide"
        data-testid="sb-slides"
        style={{ flexGrow: split }}
      >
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

      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Chia vùng Scene / Slide và Layer / Đối tượng"
        aria-valuemin={Math.round(SPLIT_MIN * 100)}
        aria-valuemax={Math.round((1 - SPLIT_MIN) * 100)}
        aria-valuenow={Math.round(split * 100)}
        title="Kéo để chia lại; nháy đúp để chia đôi"
        tabIndex={0}
        className="sb-split"
        data-testid="sb-split"
        onPointerDown={splitDown}
        onDoubleClick={() => setSplit(0.5)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 0.1 : 0.02;
          if (e.key === 'ArrowUp') setSplit(split - step);
          else if (e.key === 'ArrowDown') setSplit(split + step);
          else return;
          e.preventDefault();
        }}
      />
      <div
        className="sb-part"
        role="tree"
        aria-label="Layer và đối tượng"
        data-testid="sb-layers"
        style={{ flexGrow: 1 - split }}
      >
        <div className="sb-head">
          <h2 className="region-title">Layer / Đối tượng</h2>
          <IconButton icon="plus" label="Thêm layer" onClick={addLayer} />
        </div>
        {topLayers.map((l) => (
          <LayerNode key={l.id} l={l} depth={0} open={layerOpen} setOpen={setOpen} />
        ))}
      </div>
    </aside>
  );
}
