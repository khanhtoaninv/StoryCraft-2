// Panel của Layer Bài học và Task (SPEC §6.8). Các mục chung của layer (Nền, Thuộc tính, Khung nội
// dung) vẫn do LayerPanel vẽ theo sổ đăng ký kiểu layer; tệp này thêm các mục riêng của bài học / Task.
import { useState, useSyncExternalStore } from 'react';
import {
  childrenOf,
  LESSON_GAP,
  LESSON_PAD,
  lessonOf,
  ownedLayersOf,
  rootBlockOf,
  tasksOf,
  typeName,
} from '../core/courseOps';
import { ROOT_PRESETS, rootPanes, rootPresetOf } from '../core/taskLayout';
import {
  activeLayout,
  hasBlocks,
  type ImgSize,
  hiddenBlocks,
  IMG_SIZES,
  imgSizeNow,
  liveBlocks,
  ROLE_LABEL,
  layoutsFor,
  taskLayoutDef,
} from '../core/taskBlocks';
import type { Layer, Obj } from '../core/types';
import { gapOf, paddingOf } from '../lecture/ObjectView';
import { colorOf } from '../lecture/theme';
import {
  ColorField,
  NumberField,
  OverrideMark,
  Row,
  Section,
  Segmented,
  Switch,
} from '../ui/fields';
import { Icon } from '../ui/Icon';
import { markText, roleLabel, taskMarks } from '../core/sharedTask';
import { LectureIcon } from '../lecture/icons';
import { hintObject } from './panelHint';
import { readPref, writePref } from '../ui/prefs';
import {
  deleteLayer,
  duplicateLayer,
  insertCard,
  insertObject,
  insertQuiz,
  selectDirect,
  setLayout,
} from './commands';
import { store } from './ctx';
import { SourceTriggers } from './PanelInteract';
import { PlanEditor, TakeNoteEditor } from './PanelNote';
import { useCtx } from './panelKit';
import { KIND_ICON, kindVar } from './Sidebar';
import {
  addTaskFromTemplate,
  addTaskSubLayer,
  applyTaskTemplate,
  changeImgSize,
  changeTaskLayout,
  gotoTask,
  infoTabStore,
  moveToTask,
  saveTaskTemplate,
  setRootLayout,
  setShell,
  setTask,
  swapPanes,
  taskType,
  toggleTaskCaption,
  toggleTaskHidden,
  type InfoTab,
} from './taskOps';
import { TaskTemplateGrid } from './TaskTemplateGrid';
import { ContentTaskDialog } from './ContentTaskDialog';
import { MarkSection, SharedSections } from './PanelShared';
import { pickFile } from './quickItems';
import { exportTask, importTaskFile, saveLessonTemplate } from './transferOps';
import { TemplateLibrary } from './TemplateLibrary';
import { TaskCodeDialog } from './TaskCodeDialog';

/** Nút mở menu chọn mẫu Task. */
function TemplateButton({
  label,
  testId,
  lessonId,
  onPick,
}: {
  label: string;
  testId: string;
  /** Bài học chứa Task (khung để vẽ ảnh thu nhỏ của mẫu). */
  lessonId: string;
  onPick: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="pn-menuhost">
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        data-testid={testId}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {label}
      </button>
      {open && (
        <TaskTemplateGrid
          lessonId={lessonId}
          title={label.replace(/^\+ /, '').replace(/…$/, '')}
          onPick={onPick}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

/** Các mục riêng của Layer Bài học: Task, Task thông tin, Khung chung (đợt D–L 2: bỏ mục Bài). */
export function LessonSections({ layer }: { layer: Layer }) {
  const { theme, swatches } = useCtx();
  const slide = store.slide;
  const data = layer.lesson ?? { title: '' };
  const shell = data.shell ?? {};
  const info = useSyncExternalStore(infoTabStore.subscribe, infoTabStore.get);
  const tasks = tasksOf(slide, layer.id);
  const marks = taskMarks(tasks);
  const tk = (theme.tokens.lesson ?? {}) as { menuBg?: string };
  const [fromContent, setFromContent] = useState(false);
  const [lessonLib, setLessonLib] = useState(false);
  return (
    <>
      <Section title="Task">
        {tasks.length === 0 && (
          <p className="empty">Chưa có Task. Khi dạy bài học hiện màn rỗng.</p>
        )}
        <div className="pn-list" data-testid="task-list">
          {tasks.map((t, i) => (
            <button
              key={t.id}
              type="button"
              className="pn-list__row"
              data-task={t.id}
              onClick={() => gotoTask(t.id)}
            >
              <b className="pn-list__num" title={markText(marks[i])}>
                {marks[i].kind === 'num' ? marks[i].n : <LectureIcon name={marks[i].icon} />}
              </b>
              <span className="pn-static">{t.name}</span>
              <span className="pn-list__meta">
                {t.task?.shared ? `Task chung · ${roleLabel(t.task.shared.role)}` : taskType(t)}
                {t.task?.hidden ? ' · ẩn' : ''}
              </span>
            </button>
          ))}
        </div>
        <TemplateButton
          label="+ Task từ mẫu"
          testId="panel-add-task"
          lessonId={layer.id}
          onPick={(key) => void addTaskFromTemplate(layer.id, key)}
        />
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="task-from-content"
          disabled={store.locked}
          onClick={() => setFromContent(true)}
        >
          + Task từ nội dung…
        </button>
        {fromContent && (
          <ContentTaskDialog lessonId={layer.id} onClose={() => setFromContent(false)} />
        )}
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="import-task"
          disabled={store.locked}
          onClick={() =>
            pickFile('.json,application/json', (f) => void importTaskFile(layer.id, f))
          }
        >
          Nhập Task từ tệp…
        </button>
      </Section>
      <Section title="Mẫu bài học" defaultOpen={false}>
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="insert-lesson-template"
          disabled={store.locked}
          onClick={() => setLessonLib(true)}
        >
          Thêm Task từ mẫu bài học…
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="save-lesson-template"
          onClick={() => void saveLessonTemplate(layer.id)}
        >
          Lưu bài học vào Mẫu của tôi…
        </button>
        <p className="empty">Mẫu bài học gồm Task chung và các Task; khi chèn chọn Task giữ lại.</p>
        {lessonLib && <TemplateLibrary kind="lesson" onClose={() => setLessonLib(false)} />}
      </Section>
      <Section title="Task thông tin">
        <Segmented
          label="Task thông tin đang soạn"
          value={info}
          options={[
            { value: 'plan', label: 'Lesson plan' },
            { value: 'note', label: 'Take note' },
          ]}
          onChange={(v) => infoTabStore.set(v as InfoTab)}
        />
        {info === 'plan' ? (
          <PlanEditor key={layer.id} layer={layer} />
        ) : (
          <TakeNoteEditor key={layer.id} layer={layer} />
        )}
      </Section>
      <Section title="Khung chung">
        <Row
          label="Màu menu"
          mark={
            <OverrideMark
              on={!!shell.menuColor}
              name="Màu menu"
              onReset={() => setShell(layer.id, { menuColor: undefined })}
            />
          }
        >
          <ColorField
            label="Màu menu"
            value={shell.menuColor ?? null}
            shown={colorOf(theme, shell.menuColor ?? tk.menuBg, 'card')}
            swatches={swatches}
            onChange={(ref) => setShell(layer.id, { menuColor: ref })}
          />
        </Row>
        <Row label="Nút số">
          <Segmented
            label="Nút số Task"
            value={shell.numbers ?? 'round'}
            options={[
              { value: 'round', label: 'Tròn' },
              { value: 'square', label: 'Vuông' },
            ]}
            onChange={(v) => setShell(layer.id, { numbers: v })}
          />
        </Row>
        <Row label="Họa tiết nền">
          <select
            className="ui-input"
            aria-label="Họa tiết nền"
            value={shell.decor ?? 'none'}
            onChange={(e) =>
              setShell(layer.id, { decor: e.target.value as 'none' | 'dots' | 'waves' })
            }
          >
            <option value="none">Không</option>
            <option value="dots">Chấm</option>
            <option value="waves">Sóng</option>
          </select>
        </Row>
        {/* Đồng bộ 10, D2.2: lề trong khung bài học (4 cạnh) và khoảng hở giữa các khối của Block gốc. */}
        <Row label="Lề">
          <NumberField
            label="Lề trong khung bài học"
            value={shell.pad ?? LESSON_PAD}
            min={0}
            max={120}
            suffix="px"
            onChange={(v) => setShell(layer.id, { pad: v }, 'pad')}
          />
        </Row>
        <Row label="Khoảng hở">
          <NumberField
            label="Khoảng hở giữa các khối"
            value={shell.gap ?? LESSON_GAP}
            min={0}
            max={120}
            suffix="px"
            onChange={(v) => setShell(layer.id, { gap: v }, 'gap')}
          />
        </Row>
        <Row label="Nền khung">
          <Switch
            label="Nền của khung nội dung"
            checked={shell.frame?.bg !== false}
            onChange={(v) => setShell(layer.id, { frame: { ...(shell.frame ?? {}), bg: v } })}
          />
        </Row>
        <Row label="Viền khung">
          <Switch
            label="Viền của khung nội dung"
            checked={!!shell.frame?.border}
            onChange={(v) => setShell(layer.id, { frame: { ...(shell.frame ?? {}), border: v } })}
          />
        </Row>
        <Row label="Focus bật sẵn">
          <Switch
            label="Focus bật sẵn khi mở bài học"
            checked={!!shell.focus?.default}
            onChange={(v) => setShell(layer.id, { focus: { ...(shell.focus ?? {}), default: v } })}
          />
        </Row>
        <Row label="Độ phủ Focus">
          <NumberField
            label="Độ phủ Focus"
            value={shell.focus?.dim ?? 0.8}
            min={0.5}
            max={0.95}
            step={0.05}
            onChange={(v) =>
              setShell(layer.id, { focus: { ...(shell.focus ?? {}), dim: v } }, 'focusDim')
            }
          />
        </Row>
        <p className="empty">
          Họa tiết nền và Focus thấy được khi dạy. Viền tắt thì chỉ Task có viền chỉnh riêng mới có
          viền.
        </p>
      </Section>
    </>
  );
}

const INSERTS: { label: string; run: () => void }[] = [
  { label: 'Text', run: () => insertObject('text') },
  { label: 'Hình', run: () => insertObject('image') },
  { label: 'Audio', run: () => insertObject('audio') },
  { label: 'Video', run: () => insertObject('video') },
  { label: 'Nút', run: () => insertObject('button') },
  { label: 'Note', run: () => insertObject('note') },
  { label: 'Content Card', run: () => insertCard('media-vertical') },
  { label: 'Quiz Card', run: () => insertQuiz('choice-abcd') },
];

/** Hình nhỏ của một mẫu bố cục (các màn theo tỉ lệ). */
export function PresetGlyph({ id }: { id: string }) {
  const spec = ROOT_PRESETS.find((p) => p.id === id)!;
  const grid = spec.layout.mode === 'grid';
  return (
    <span
      className="pn-glyph"
      aria-hidden="true"
      style={{
        display: grid ? 'grid' : 'flex',
        gridTemplateColumns: grid ? '1fr 1fr' : undefined,
        flexDirection: spec.layout.dir === 'column' ? 'column' : 'row',
      }}
    >
      {spec.grow.map((g, i) => (
        <i key={i} style={{ flex: `${g} 1 0` }} />
      ))}
    </span>
  );
}

/** Các mục riêng của Task đứng trước các mục chung của layer. */
export function TaskSections({ layer }: { layer: Layer }) {
  const { theme, swatches, u } = useCtx();
  const slide = store.slide;
  const root = rootBlockOf(layer);
  const [free, setFree] = useState<boolean>(() => readPref('task.insertFree', false));
  const preset = rootPresetOf(layer);
  const panes = rootPanes(layer);
  // Task dạng có khối (mốc 10 đợt 6): đổi bố cục theo khối thay cho mẫu bố cục Block gốc.
  const blocks = hasBlocks(layer);
  const owned = ownedLayersOf(slide, layer);
  const kids = root ? childrenOf(layer, root.id) : [];
  const look = layer.task?.look ?? {};
  const tk = (theme.tokens.lesson ?? {}) as { frameBg?: string };
  const locked = store.locked;
  const [code, setCode] = useState(false);
  return (
    <>
      <Section title="Thêm đối tượng">
        <div className="pn-chips">
          {INSERTS.map((it) => (
            <button
              key={it.label}
              type="button"
              className="ui-btn ui-btn--line"
              disabled={locked}
              onClick={it.run}
            >
              {it.label}
            </button>
          ))}
        </div>
        <Row label="Chèn dạng tự do">
          <Switch
            label="Chèn dạng tự do"
            checked={free}
            onChange={(v) => {
              setFree(v);
              writePref('task.insertFree', v);
            }}
          />
        </Row>
        <p className="empty">
          Tắt: đối tượng mới vào luồng của Block đang chọn (hoặc màn cuối). Bật: đặt tự do giữa
          khung. Dạng card khác có ở thư viện card trên thanh công cụ.
        </p>
      </Section>
      {blocks && <BlockLayoutSection layer={layer} />}
      {root && (
        <Section title="Bố cục Block gốc" defaultOpen={!blocks}>
          {!blocks && (
            <div className="pn-presets" role="group" aria-label="Mẫu bố cục">
              {ROOT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="ui-btn ui-btn--line pn-preset"
                  data-testid="root-preset"
                  data-preset={p.id}
                  aria-pressed={preset === p.id}
                  title={p.label}
                  aria-label={p.label}
                  disabled={locked}
                  onClick={() => void setRootLayout(layer.id, p.id)}
                >
                  <PresetGlyph id={p.id} />
                </button>
              ))}
            </div>
          )}
          {!blocks && (
            <button
              type="button"
              className="ui-btn ui-btn--line pn-wide"
              data-testid="swap-panes"
              disabled={locked || panes?.length !== 2}
              title="Đổi chỗ hai màn (chỉ khi Task có 2 màn)"
              onClick={() => swapPanes(layer.id)}
            >
              ⇄ Đổi bên
            </button>
          )}
          <Row label="Khoảng">
            <NumberField
              label="Khoảng cách giữa các phần"
              value={Math.round(gapOf(theme, root.layout!, u))}
              min={0}
              onChange={(v) => setLayout(root.id, { gap: v }, `gap:${root.id}`)}
            />
          </Row>
          <Row label="Lề">
            <NumberField
              label="Lề của Block gốc"
              value={Math.round(paddingOf(theme, root.layout!, u)[0])}
              min={0}
              onChange={(v) => setLayout(root.id, { padding: v }, `padding:${root.id}`)}
            />
          </Row>
          {preset === null && !blocks && (
            <p className="empty">Bố cục tự dựng (không khớp mẫu nào).</p>
          )}
        </Section>
      )}
      <Section title="Đối tượng">
        {kids.length === 0 && <p className="empty">Task chưa có đối tượng.</p>}
        <div className="pn-list" data-testid="task-objects">
          {kids.map((o) => (
            <button
              key={o.id}
              type="button"
              className="pn-list__row"
              onMouseEnter={() => hintObject(o.id)}
              onMouseLeave={() => hintObject(null)}
              onFocus={() => hintObject(o.id)}
              onBlur={() => hintObject(null)}
              onClick={() => selectDirect(o.id)}
            >
              <span style={{ color: kindVar(o.type) }}>
                <Icon name={KIND_ICON[o.type]} />
              </span>
              <span className="pn-static">{o.name}</span>
              <span className="pn-list__meta">
                {typeName(o.type)}
                {o.free ? ' · tự do' : ''}
              </span>
            </button>
          ))}
        </div>
        {root && (
          <button
            type="button"
            className="ui-btn ui-btn--line pn-wide"
            onClick={() => selectDirect(root.id)}
          >
            Chọn Block gốc
          </button>
        )}
      </Section>
      <Section title="Mẫu Task" defaultOpen={false}>
        <TemplateButton
          label="Áp mẫu…"
          testId="apply-task-template"
          lessonId={layer.parent ?? ''}
          onPick={(key) => void applyTaskTemplate(layer.id, key)}
        />
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="save-task-template"
          onClick={() => void saveTaskTemplate(layer.id)}
        >
          Lưu vào Mẫu của tôi…
        </button>
        <p className="empty">Áp mẫu thay toàn bộ nội dung của Task (có hỏi trước).</p>
      </Section>
      <Section title="Xuất / Code" defaultOpen={false}>
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="export-task"
          onClick={() => exportTask(layer.id)}
        >
          Xuất Task ra tệp…
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="task-code"
          disabled={locked}
          onClick={() => setCode(true)}
        >
          Sửa bằng code…
        </button>
        <p className="empty">
          Tệp Task kèm Task chung theo vai trò, layer phụ, trigger và tài nguyên; nhập ở Panel bài
          học.
        </p>
        {code && <TaskCodeDialog taskId={layer.id} onClose={() => setCode(false)} />}
      </Section>
      <Section title="Layer phụ của Task" defaultOpen={false}>
        {owned.length === 0 && <p className="empty">Chưa có layer phụ.</p>}
        <div className="pn-list">
          {owned.map((l) => (
            <button
              key={l.id}
              type="button"
              className="pn-list__row"
              onClick={() => store.gotoLayer(l.id)}
            >
              <Icon name="layers" />
              <span className="pn-static">{l.name}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="ui-btn ui-btn--line pn-wide"
          data-testid="add-sub-layer"
          disabled={locked}
          onClick={() => addTaskSubLayer(layer.id)}
        >
          + Layer phụ kèm nút mở
        </button>
        <p className="empty">
          Khi dạy, layer phụ của Task hiện như khung nổi trong khung bài học và đóng khi đổi Task.
        </p>
      </Section>
      <SourceTriggers
        title="Tương tác"
        sourceId={layer.id}
        events={['enterTask', 'leaveTask']}
        addLabel="+ Trigger khi vào / rời Task"
      />
      <MarkSection layer={layer} />
      <SharedSections layer={layer} />
      <Section title="Đáp án">
        <Row label="Nút Hiện đáp án">
          <Switch
            label="Nút Hiện đáp án"
            checked={!!layer.task?.showAnswer}
            onChange={(v) => setTask(layer.id, { showAnswer: v })}
          />
        </Row>
        <p className="empty">
          Bật: menu Task khi dạy có nút Hiện đáp án cho mọi quiz trong Task (không áp cho Quiz Card
          ở chế độ bài kiểm tra). Task không tính điểm, không đánh dấu hoàn thành.
        </p>
      </Section>
      <Section title="Kiểu" defaultOpen={false}>
        <Row
          label="Nền khung"
          mark={
            <OverrideMark
              on={!!look.bg}
              name="Nền khung"
              onReset={() => setTask(layer.id, { look: { ...look, bg: null } })}
            />
          }
        >
          <ColorField
            label="Nền khung của Task"
            value={look.bg ?? null}
            shown={colorOf(theme, look.bg ?? tk.frameBg, 'card')}
            swatches={swatches}
            onChange={(ref) => setTask(layer.id, { look: { ...look, bg: ref } })}
          />
        </Row>
        <Row
          label="Viền khung"
          mark={
            <OverrideMark
              on={!!look.border}
              name="Viền khung"
              onReset={() => setTask(layer.id, { look: { ...look, border: null } })}
            />
          }
        >
          <ColorField
            label="Viền khung của Task"
            value={look.border ?? null}
            shown={look.border ? colorOf(theme, look.border, 'line') : null}
            swatches={swatches}
            onChange={(ref) => setTask(layer.id, { look: { ...look, border: ref } })}
          />
        </Row>
      </Section>
    </>
  );
}

/** Mục "Thao tác" ở cuối Panel của bài học / Task. */
export function LessonActions({ layer }: { layer: Layer }) {
  const isTask = layer.kind === 'task';
  return (
    <Section title="Thao tác">
      <Row label="Thao tác">
        {isTask && (
          <>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => duplicateLayer(layer.id)}
            >
              Nhân đôi
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              onClick={() => toggleTaskHidden(layer.id)}
            >
              {layer.task?.hidden ? 'Hiện trên menu' : 'Ẩn khỏi menu'}
            </button>
          </>
        )}
        <button
          type="button"
          className="ui-btn ui-btn--line pn-danger"
          data-testid="delete-layer"
          onClick={() => void deleteLayer(layer.id)}
        >
          {isTask ? 'Xóa Task' : 'Xóa bài học'}
        </button>
      </Row>
      {!isTask && (
        <p className="empty">
          Mỗi slide chỉ có một bài học: muốn có bản sao thì dùng "Nhân đôi slide".
        </p>
      )}
    </Section>
  );
}

/** Ghi chú của Block gốc (SPEC §6.8): khóa, phủ khung; nút về Panel Task. */
export function RootBlockNote() {
  return (
    <Section title="Block gốc của Task">
      <p className="empty" data-testid="root-note">
        Block gốc khóa vị trí và phủ đúng khung nội dung của bài học. Đổi khung ở Panel của layer
        bài học; đổi bố cục, khoảng và lề ở Panel của Task.
      </p>
      <button
        type="button"
        className="ui-btn ui-btn--line pn-wide"
        onClick={() => store.select([], { scope: null, groupScope: null })}
      >
        Về Panel Task
      </button>
    </Section>
  );
}

/** "Chuyển sang Task…" cho các đối tượng đang chọn trong một Task (SPEC §6.7). */
export function MoveToTask({ layer, objs }: { layer: Layer; objs: Obj[] }) {
  const lesson = lessonOf(store.slide, layer);
  const others = lesson ? tasksOf(store.slide, lesson.id) : [];
  if (layer.kind !== 'task' || others.length < 2) return null;
  return (
    <Row label="Chuyển sang">
      <select
        className="ui-input"
        aria-label="Chuyển sang Task"
        data-testid="move-to-task"
        value=""
        onChange={(e) =>
          e.target.value &&
          moveToTask(
            objs.map((o) => o.id),
            e.target.value,
          )
        }
      >
        <option value="">Task…</option>
        {others.map((t, i) => (
          <option key={t.id} value={t.id} disabled={t.id === layer.id}>
            {i + 1} · {t.name}
          </option>
        ))}
      </select>
    </Row>
  );
}

/**
 * Bố cục của Task dạng có khối (mốc 10 đợt 6): đổi bố cục giữ nội dung và cách xếp của từng bố cục; khối
 * không có chỗ thì ẩn, không xóa. Ảnh câu hỏi, ảnh đáp án chỉnh ở Quiz Card.
 */
function BlockLayoutSection({ layer }: { layer: Layer }) {
  const active = activeLayout(layer);
  const def = taskLayoutDef(active);
  const hidden = hiddenBlocks(layer);
  const blocks = liveBlocks(layer);
  const hasImg = def.panes.some((p) => p.includes('image'));
  const cap = blocks.find((b) => b.role === 'caption');
  const locked = store.locked;
  const size = imgSizeNow(layer);
  return (
    <Section title="Bố cục">
      <Row label="Bố cục">
        <Segmented<string>
          label="Bố cục của Task"
          value={active}
          options={layoutsFor(layer).map((l) => ({ value: l.id, label: l.label }))}
          onChange={(v) => !locked && changeTaskLayout(layer.id, v)}
        />
      </Row>
      {hasImg && (
        <>
          <Row label="Cỡ ảnh">
            <Segmented<ImgSize>
              label="Cỡ ảnh toàn bài"
              value={size}
              options={IMG_SIZES.map((x) => ({ value: x.id, label: x.label }))}
              onChange={(v) => !locked && changeImgSize(layer.id, v)}
            />
          </Row>
          {size === null && (
            <p className="empty" data-testid="img-size-manual">
              Cỡ ảnh đang chỉnh tay (kéo chia vùng hoặc kéo cỡ ảnh). Bấm Nhỏ / Vừa / Lớn để về mức
              có sẵn; Ctrl Z lấy lại cỡ đã kéo.
            </p>
          )}
          <Row label="Chú thích">
            <Switch
              label="Chú thích ảnh"
              checked={!!cap && !cap.obj.hidden}
              onChange={() => !locked && toggleTaskCaption(layer.id)}
            />
          </Row>
        </>
      )}
      <p className="empty" data-testid="hidden-blocks">
        {hidden.length
          ? `${hidden.length} khối đang ẩn ở bố cục này: ${hidden.map((b) => ROLE_LABEL[b.role]).join(', ')}. Đổi bố cục khác thì hiện lại.`
          : 'Mọi khối đều đang hiện.'}
      </p>
      <p className="empty">Ảnh của từng câu hỏi, ảnh đáp án: chỉnh ở Quiz Card.</p>
    </Section>
  );
}
