// Ô lệnh nhanh Ctrl K (mốc 10 đợt 12; SPEC §8.9): ô tìm nổi giữa màn hình; gõ vài chữ tìm lệnh, nơi (slide,
// layer, Task, đối tượng theo tên) hoặc mẫu. Mũi tên chọn, Enter thực hiện / nhảy tới, Esc đóng. Khung là UI của
// app (token --ui-*).
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { lessonOf } from '../core/courseOps';
import type { InsertKind } from '../core/courseOps';
import { layerKind } from '../core/layerKinds';
import {
  addLayer,
  addSlide,
  alignSelection,
  duplicateSelection,
  groupSelection,
  insertCard,
  insertObject,
  insertQuiz,
  selectDirect,
  ungroupSelection,
  type AlignMode,
  normalizeText,
} from './commands';
import { cmdkStore, rankItems, type CmdItem } from './cmdkLogic';
import { store } from './ctx';
import { openPreview } from './interact';
import { currentLessonId, insertItem, libraryItems } from './libraryItems';
import { addTaskFromTemplate } from './taskOps';

const INSERTS: [InsertKind, string, string?][] = [
  ['text', 'Text', 'chữ'],
  ['image', 'Hình', 'ảnh'],
  ['audio', 'Audio', 'âm thanh'],
  ['video', 'Video'],
  ['button', 'Nút'],
  ['note', 'Note', 'ghi chú'],
  ['icon', 'Icon'],
  ['hotspot', 'Hotspot'],
];
const ALIGNS: [AlignMode, string][] = [
  ['left', 'Căn trái'],
  ['hcenter', 'Căn giữa (ngang)'],
  ['right', 'Căn phải'],
  ['top', 'Căn trên'],
  ['vcenter', 'Căn giữa (dọc)'],
  ['bottom', 'Căn dưới'],
];

/** Mọi mục của ô lệnh theo trạng thái đang soạn. */
export function commandItems(): CmdItem[] {
  const out: CmdItem[] = [];
  const s = store.getState();
  const course = store.course;
  const slide = store.slide;
  const locked = store.locked;
  const lesson = lessonOf(slide, store.layer);
  // Lệnh
  if (!locked) {
    for (const [k, label, kw] of INSERTS)
      out.push({
        id: `ins:${k}`,
        group: 'Lệnh',
        label: `Chèn ${label}`,
        keywords: `them ${kw ?? ''}`,
        run: () => insertObject(k),
      });
    out.push(
      {
        id: 'ins:card',
        group: 'Lệnh',
        label: 'Chèn Content Card',
        keywords: 'them the',
        run: () => insertCard('media-vertical'),
      },
      {
        id: 'ins:quiz',
        group: 'Lệnh',
        label: 'Chèn Quiz Card',
        keywords: 'them cau hoi trac nghiem',
        run: () => insertQuiz('choice-abcd'),
      },
      { id: 'add:slide', group: 'Lệnh', label: 'Thêm slide', run: () => addSlide() },
      { id: 'add:layer', group: 'Lệnh', label: 'Thêm layer', run: () => addLayer() },
      {
        id: 'normalize:layer',
        group: 'Lệnh',
        label: 'Chuẩn hóa chữ layer này',
        keywords: 'chuan hoa chu vai tro co chu',
        run: () => void normalizeText({ kind: 'layer', layerId: s.layerId }),
      },
      {
        id: 'normalize:course',
        group: 'Lệnh',
        label: 'Chuẩn hóa chữ cả course',
        keywords: 'chuan hoa chu vai tro co chu',
        run: () => void normalizeText({ kind: 'course' }),
      },
    );
    if (lesson)
      out.push({
        id: 'add:task',
        group: 'Lệnh',
        label: 'Thêm Task',
        hint: lesson.lesson?.title || lesson.name,
        keywords: 'task moi tu do',
        run: () => void addTaskFromTemplate(lesson.id),
      });
    if (s.sel.length) {
      for (const [m, label] of ALIGNS)
        out.push({
          id: `align:${m}`,
          group: 'Lệnh',
          label,
          keywords: 'can',
          run: () => alignSelection(m),
        });
      out.push(
        {
          id: 'dup',
          group: 'Lệnh',
          label: 'Nhân đôi',
          hint: 'Ctrl D',
          run: () => duplicateSelection(),
        },
        { id: 'group', group: 'Lệnh', label: 'Nhóm', hint: 'Ctrl G', run: () => groupSelection() },
        {
          id: 'ungroup',
          group: 'Lệnh',
          label: 'Bỏ nhóm',
          hint: 'Ctrl Shift G',
          run: () => ungroupSelection(),
        },
      );
    }
    if (s.canUndo)
      out.push({
        id: 'undo',
        group: 'Lệnh',
        label: 'Hoàn tác',
        hint: 'Ctrl Z',
        run: () => store.undo(),
      });
    if (s.canRedo)
      out.push({
        id: 'redo',
        group: 'Lệnh',
        label: 'Làm lại',
        hint: 'Ctrl Y',
        run: () => store.redo(),
      });
  }
  out.push({
    id: 'preview',
    group: 'Lệnh',
    label: 'Xem trước',
    keywords: 'trinh chieu day',
    run: () => openPreview(),
  });
  // Nơi: slide, layer / Task của slide đang mở, đối tượng có tên.
  for (const sc of course.scenes)
    for (const sl of sc.slides)
      out.push({
        id: `slide:${sl.id}`,
        group: 'Nơi',
        label: sl.name,
        hint: `Slide · ${sc.name}`,
        run: () => store.gotoSlide(sl.id),
      });
  for (const l of slide.layers)
    out.push({
      id: `layer:${l.id}`,
      group: 'Nơi',
      label: l.name,
      hint: l.kind === 'task' ? 'Task' : `Layer ${layerKind(l.kind).label}`,
      run: () => void store.gotoLayer(l.id),
    });
  for (const l of slide.layers)
    for (const o of l.objects) {
      if (!o.name || (l.kind === 'task' && !o.parent)) continue;
      out.push({
        id: `obj:${o.id}`,
        group: 'Nơi',
        label: o.name,
        hint: `Đối tượng · ${l.name}`,
        run: () => {
          if (store.layer.id !== l.id) store.gotoLayer(l.id);
          selectDirect(o.id);
        },
      });
    }
  // Mẫu: Thư viện mẫu (trừ mẫu đã gom); mẫu Task cần bài học đang mở.
  if (!locked) {
    const lessonId = currentLessonId();
    for (const it of libraryItems()) {
      if (it.hidden || (it.kind === 'task' && !lessonId)) continue;
      out.push({
        id: `tpl:${it.key}`,
        group: 'Mẫu',
        label: it.name,
        hint: `Mẫu ${kindLabel(it.kind)}${it.mine ? ' · của tôi' : ''}`,
        keywords: it.tags.map((t) => t.value).join(' '),
        run: () => insertItem(it),
      });
    }
  }
  return out;
}

const KIND_LABEL: Record<string, string> = {
  slide: 'slide',
  lesson: 'bài học',
  task: 'Task',
  contentCard: 'Content Card',
  quizCard: 'Quiz Card',
  object: 'đối tượng',
  block: 'Block',
};
const kindLabel = (k: string) => KIND_LABEL[k] ?? k;

export function CommandBox() {
  const open = useSyncExternalStore(cmdkStore.subscribe, cmdkStore.get);
  return open ? <CommandBoxInner onClose={() => cmdkStore.set(false)} /> : null;
}

function CommandBoxInner({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const all = useMemo(() => commandItems(), []);
  const shown = useMemo(() => rankItems(all, query), [all, query]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => inputRef.current?.focus(), []);
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);
  const run = (it: CmdItem | undefined) => {
    if (!it) return;
    onClose();
    it.run();
  };
  const at = Math.min(active, Math.max(0, shown.length - 1));
  return (
    <div
      className="ui-backdrop ck-backdrop"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="ui-dialog ck"
        role="dialog"
        aria-modal="true"
        aria-label="Ô lệnh nhanh"
        data-testid="cmdk"
      >
        <input
          ref={inputRef}
          className="ui-input ck-input"
          role="combobox"
          aria-expanded="true"
          aria-controls="ck-list"
          aria-activedescendant={shown.length ? `ck-${at}` : undefined}
          aria-label="Tìm lệnh, nơi, mẫu"
          placeholder="Tìm lệnh, slide, Task, đối tượng, mẫu…"
          data-testid="cmdk-input"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive(shown.length ? (at + 1) % shown.length : 0);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive(shown.length ? (at - 1 + shown.length) % shown.length : 0);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              run(shown[at]);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }
          }}
        />
        <div className="ck-list" id="ck-list" role="listbox" ref={listRef} aria-label="Kết quả">
          {shown.length === 0 && <p className="empty">Không có kết quả.</p>}
          {shown.map((it, i) => {
            const head = i === 0 || shown[i - 1].group !== it.group;
            return (
              <div key={it.id} role="presentation">
                {head && (
                  <div className="ck-group" role="presentation" data-testid="cmdk-group">
                    {it.group}
                  </div>
                )}
                <div
                  id={`ck-${i}`}
                  role="option"
                  aria-selected={i === at}
                  className="ck-item"
                  data-index={i}
                  data-testid="cmdk-item"
                  data-group={it.group}
                  onPointerMove={() => i !== at && setActive(i)}
                  onClick={() => run(it)}
                >
                  <span className="ck-item__label">{it.label}</span>
                  {it.hint && <span className="ck-item__hint">{it.hint}</span>}
                </div>
              </div>
            );
          })}
        </div>
        <p className="ck-foot">↑ ↓ chọn · Enter thực hiện · Esc đóng</p>
      </div>
    </div>
  );
}
