// Thư viện mẫu chung (mốc 10 đợt 3; `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 8.4, 10 đợt 3, T6): cột loại, ô tìm
// (tên, thẻ, nội dung), thanh lọc theo nhóm thẻ, hai nhóm "Mẫu có sẵn" / "Mẫu của tôi"; ảnh thu nhỏ vẽ theo
// theme khi cuộn tới; bấm, Enter hoặc kéo vào khung để chèn; Mẫu của tôi đổi tên, gắn thẻ, xóa (hỏi).
// Lối vào cũ (Content Card, Quiz Card, Block) mở hộp này đã lọc sẵn loại. Khung là UI của app (token --ui-*);
// chỉ ảnh thu nhỏ dùng theme bài giảng.
import { useEffect, useMemo, useRef, useState } from 'react';
import { TAG_GROUPS, distinctTags, hasTags, matchesQuery, tagKey } from '../core/templateTags';
import type { Course, Layer, Obj } from '../core/types';
import { CARD_FORMS } from '../lecture/card/model';
import { QUIZ_FORMS } from '../lecture/card/quizModel';
import { LayerView } from '../lecture/SlideView';
import { colorOf } from '../lecture/theme';
import { IconButton } from '../ui/IconButton';
import { Lazy } from '../ui/Lazy';
import { BlockThumb } from './BlockThumb';
import { builtinTemplate } from './builtinTemplates';
import { CardThumb, PresetThumb } from './CardLibrary';
import { deleteTemplate, renameTemplate, tagTemplate, type BlockTemplate } from './commands';
import { myRoles, serverTemplates, store, useEditor } from './ctx';
import {
  LIB_KINDS,
  currentLessonId,
  insertItem,
  libraryItems,
  shownWhenHidden,
  type LibItem,
  type LibKind,
} from './libraryItems';
import { INSERT_MIME } from './Stage';
import { TemplateThumb } from './TaskTemplateGrid';
import { taskTemplatePreview } from './taskOps';
import { shareTemplate, useTemplateLib } from './templateLib';
import { pickFile } from './quickItems';
import { exportMyTemplates, importTemplatesFile } from './transferOps';

const THUMB_W = 168;

const NO_LAYER: Layer = { id: '', name: '', base: false, kind: 'normal', objects: [] };
/** Ảnh thu nhỏ của mẫu nhiều đối tượng (Block, đối tượng): vẽ thật, dời gốc về 0, thu lại. */
function ObjectsThumb({ course, objects }: { course: Course; objects: Obj[] }) {
  const root = objects.find((o) => !o.parent) ?? objects[0];
  if (!root) return null;
  const k = THUMB_W / Math.max(root.w, 1);
  const layer: Layer = { ...NO_LAYER, objects };
  return (
    <span
      className="cl-thumb"
      aria-hidden="true"
      data-lecture="thumb"
      style={{ width: THUMB_W, height: Math.round(root.h * k) }}
    >
      <span
        style={{
          display: 'block',
          width: course.frame.w,
          height: course.frame.h,
          transformOrigin: '0 0',
          transform: `scale(${k}) translate(${-root.x}px, ${-root.y}px)`,
          pointerEvents: 'none',
        }}
      >
        <LayerView layer={layer} ctx={{ course, play: true }} />
      </span>
    </span>
  );
}

/** Ảnh thu nhỏ của mẫu slide: cả khung slide trên nền giấy của theme. */
function SlideThumb({ course, objects }: { course: Course; objects: Obj[] }) {
  const k = THUMB_W / course.frame.w;
  const layer: Layer = { ...NO_LAYER, base: true, objects };
  return (
    <span
      className="cl-thumb"
      aria-hidden="true"
      data-lecture="thumb"
      style={{
        width: THUMB_W,
        height: Math.round(course.frame.h * k),
        background: colorOf(course.theme, 'token:color.paper', 'paper'),
      }}
    >
      <span
        style={{
          display: 'block',
          width: course.frame.w,
          height: course.frame.h,
          transformOrigin: '0 0',
          transform: `scale(${k})`,
          pointerEvents: 'none',
        }}
      >
        <LayerView layer={layer} ctx={{ course, play: true }} />
      </span>
    </span>
  );
}

function Thumb({
  item,
  course,
  lessonId,
}: {
  item: LibItem;
  course: Course;
  lessonId: string | null;
}) {
  const id = item.key.slice(item.key.indexOf(':') + 1);
  if (item.preset)
    return (
      <PresetThumb
        kind={item.kind as 'contentCard' | 'quizCard'}
        presetId={item.preset.id}
        size={item.preset.size}
      />
    );
  if (item.key.startsWith('block:')) return <BlockThumb id={id as BlockTemplate} />;
  if (item.key.startsWith('bt:')) {
    const t = builtinTemplate(id);
    if (!t) return null;
    const { objects } = t.build(course.frame);
    return t.kind === 'slide' ? (
      <SlideThumb course={course} objects={objects} />
    ) : (
      <ObjectsThumb course={course} objects={objects} />
    );
  }
  if (item.kind === 'task') {
    const lesson = lessonId ? store.slide.layers.find((l) => l.id === lessonId) : null;
    const task = lessonId ? taskTemplatePreview(lessonId, item.key) : null;
    return lesson && task ? <TemplateThumb course={course} lesson={lesson} task={task} /> : null;
  }
  const objs = item.template?.objects ?? [];
  if (objs.length === 1 && (objs[0].type === 'contentCard' || objs[0].type === 'quizCard'))
    return <CardThumb course={course} obj={objs[0]} />;
  return objs.length ? <ObjectsThumb course={course} objects={objs} /> : null;
}

const FORMS: Partial<Record<LibKind, { id: string; label: string }[]>> = {
  contentCard: CARD_FORMS,
  quizCard: QUIZ_FORMS,
};

export function TemplateLibrary({ kind: start, onClose }: { kind: LibKind; onClose: () => void }) {
  const course = useEditor((s) => s.course)!;
  useEditor((s) => s.layerId);
  const libVersion = useTemplateLib();
  const [kind, setKind] = useState<LibKind>(start);
  const [sub, setSub] = useState<string>(() => FORMS[start]?.[0].id ?? '');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const all = useMemo(
    () => libraryItems(),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dựng lại khi Mẫu của tôi đổi (course / trên máy)
    [libVersion, course.templates],
  );
  const lessonId = currentLessonId();
  const searchRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    searchRef.current?.focus();
    const key = (e: KeyboardEvent) => {
      // Hộp hỏi (đổi tên, gắn thẻ, xóa) đang mở thì Esc đóng hộp hỏi, không đóng thư viện.
      if (e.key !== 'Escape' || document.querySelector('[role="alertdialog"]')) return;
      e.stopPropagation();
      closeRef.current();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);

  const ofKind = all.filter((it) => kind === 'all' || it.kind === kind);
  const tags = distinctTags(ofKind.map((it) => it.tags));
  const filtering = query.trim() !== '' || picked.length > 0;
  const forms = FORMS[kind];
  const mineCount = ofKind.filter((it) => it.mine).length;
  const shown = ofKind.filter((it) => {
    if (!matchesQuery(query, it) || !hasTags(it.tags, picked)) return false;
    // Mẫu đã gom (đợt 8): chỉ hiện khi gõ đúng tên, kèm lời chỉ tới mẫu đại diện.
    if (!shownWhenHidden(it, query)) return false;
    if (forms && !filtering) return sub === 'mine' ? it.mine : !it.mine && it.form === sub;
    return true;
  });
  const builtin = shown.filter((it) => !it.mine);
  const mine = shown.filter((it) => it.mine);
  const showMineGroup = !(forms && !filtering && sub !== 'mine');
  const showBuiltinGroup = !(forms && !filtering && sub === 'mine');

  const choose = (it: LibItem) => {
    if (it.kind === 'task' && !lessonId) return;
    onClose();
    insertItem(it);
  };
  const pickKind = (k: LibKind) => {
    setKind(k);
    setSub(FORMS[k]?.[0].id ?? '');
    setPicked([]);
  };
  const toggleTag = (k: string) =>
    setPicked(picked.includes(k) ? picked.filter((x) => x !== k) : [...picked, k]);

  const card = (it: LibItem) => {
    const disabled = it.kind === 'task' && !lessonId;
    const btn = (
      <button
        type="button"
        className="cl-item"
        data-testid="lib-item"
        data-key={it.key}
        {...(it.preset ? { 'data-preset': it.preset.id } : {})}
        {...(it.template ? { 'data-template': it.template.id } : {})}
        aria-disabled={disabled || undefined}
        title={
          disabled
            ? 'Mở một Layer Bài học (hoặc Task của nó) để thêm Task từ mẫu'
            : `${it.hidden ?? it.hint ?? it.name}${it.drag ? ' (bấm hoặc Enter để chèn, kéo vào khung để đặt)' : ''}`
        }
        draggable={!!it.drag}
        onDragStart={(e) => {
          if (!it.drag) return;
          e.dataTransfer.setData(INSERT_MIME, it.drag);
          e.dataTransfer.effectAllowed = 'copy';
          // Ẩn hộp sau khi trình duyệt chụp ảnh kéo, để thả được vào khung phía dưới.
          setTimeout(() => setDragging(true), 0);
        }}
        onDragEnd={onClose}
        onClick={() => choose(it)}
      >
        <Lazy height={96}>
          <Thumb item={it} course={course} lessonId={lessonId} />
        </Lazy>
        <span className="cl-item__name">{it.name}</span>
        {it.hidden && (
          <span className="tl-moved" data-testid="lib-moved">
            {it.hidden}
          </span>
        )}
        {it.tags.length > 0 && (
          <span className="tl-tags">
            {it.tags.map((t) => (
              <span key={tagKey(t)} className="tl-tag">
                {t.value}
              </span>
            ))}
          </span>
        )}
      </button>
    );
    if (!it.mine || !it.template) return <div key={it.key}>{btn}</div>;
    const t = it.template;
    // Mẫu trên máy chủ (đợt 7): mẫu của trường do người khác chia sẻ thì chỉ dùng, không sửa (trừ quản trị
    // trường); người soạn chia sẻ / thôi chia sẻ mẫu của mình.
    const meta = serverTemplates()?.metaOf(t.id) ?? null;
    const admin = myRoles().includes('school_admin');
    const editable = !meta || meta.mine || (meta.scope === 'school' && admin);
    const canShare = !!meta?.mine && (admin || myRoles().includes('author'));
    return (
      <div key={it.key} className="cl-mine">
        {btn}
        {meta?.scope === 'school' && (
          <span className="tl-moved" data-testid="lib-school">
            {meta.mine ? 'Đã chia sẻ cho trường' : `Của trường · ${meta.ownerName}`}
          </span>
        )}
        {editable && (
          <span className="tl-actions">
            {canShare && (
              <IconButton
                icon={meta.scope === 'school' ? 'unlink' : 'link'}
                label={
                  meta.scope === 'school'
                    ? `Thôi chia sẻ mẫu ${t.name} với trường`
                    : `Chia sẻ mẫu ${t.name} với trường`
                }
                onClick={() => void shareTemplate(t.id, meta.scope !== 'school')}
              />
            )}
            <IconButton
              icon="edit"
              label={`Đổi tên mẫu ${t.name}`}
              onClick={() => void renameTemplate(t.id)}
            />
            <IconButton
              icon="tag"
              label={`Gắn thẻ mẫu ${t.name}`}
              onClick={() => void tagTemplate(t.id)}
            />
            <IconButton
              icon="trash"
              label={`Xóa mẫu ${t.name}`}
              onClick={() => void deleteTemplate(t.id)}
            />
          </span>
        )}
      </div>
    );
  };

  return (
    <div
      className={`ui-backdrop${dragging ? ' tl-dragging' : ''}`}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="ui-dialog cl tl"
        role="dialog"
        aria-modal="true"
        aria-label="Thư viện mẫu"
        data-testid="template-library"
      >
        <div className="cl-head">
          <h2 className="ui-dialog__title">Thư viện mẫu</h2>
          <span className="tl-io">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="import-templates"
              onClick={() => pickFile('.json,application/json', (f) => void importTemplatesFile(f))}
            >
              Nhập mẫu…
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              data-testid="export-templates"
              disabled={!all.some((it) => it.mine)}
              onClick={() => exportMyTemplates()}
            >
              Xuất Mẫu của tôi…
            </button>
          </span>
          <IconButton icon="close" label="Đóng thư viện" onClick={onClose} />
        </div>
        <div className="tl-body">
          <div className="tl-kinds" role="tablist" aria-label="Loại" aria-orientation="vertical">
            {LIB_KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                role="tab"
                aria-selected={kind === k.id}
                className="cl-tab"
                onClick={() => pickKind(k.id)}
              >
                {k.label}
              </button>
            ))}
          </div>
          <div className="tl-main">
            <input
              ref={searchRef}
              type="search"
              className="ui-input tl-search"
              aria-label="Tìm mẫu"
              placeholder="Tìm theo tên, thẻ, nội dung"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {tags.length > 0 && (
              <div className="tl-filter" role="group" aria-label="Lọc theo thẻ">
                {TAG_GROUPS.filter((g) => tags.some((t) => t.group === g.id)).map((g) => (
                  <span key={g.id} className="tl-filter__group">
                    <span className="tl-filter__label">{g.label}</span>
                    {tags
                      .filter((t) => t.group === g.id)
                      .map((t) => (
                        <button
                          key={tagKey(t)}
                          type="button"
                          className="tl-chip"
                          aria-pressed={picked.includes(tagKey(t))}
                          onClick={() => toggleTag(tagKey(t))}
                        >
                          {t.value}
                        </button>
                      ))}
                  </span>
                ))}
              </div>
            )}
            {forms && !filtering && (
              <div className="cl-tabs" role="tablist" aria-label="Dạng">
                {[...forms, { id: 'mine', label: `Mẫu của tôi (${mineCount})` }].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={sub === f.id}
                    className="cl-tab"
                    onClick={() => setSub(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
            <div className="tl-scroll">
              {showBuiltinGroup && (
                <section aria-label="Mẫu có sẵn">
                  {!forms || filtering ? <h3 className="tl-group">Mẫu có sẵn</h3> : null}
                  <div className="cl-grid">{builtin.map(card)}</div>
                  {builtin.length === 0 && (!forms || filtering) && (
                    <p className="empty">Không có mẫu có sẵn khớp.</p>
                  )}
                </section>
              )}
              {showMineGroup && (
                <section aria-label="Mẫu của tôi">
                  {!forms || filtering ? <h3 className="tl-group">Mẫu của tôi</h3> : null}
                  <div className="cl-grid">{mine.map(card)}</div>
                  {mine.length === 0 && (
                    <p className="empty">
                      {filtering
                        ? 'Không có mẫu của tôi khớp.'
                        : 'Chưa có mẫu. Chọn đối tượng hoặc Task rồi bấm "Lưu vào Mẫu của tôi" ở Panel.'}
                    </p>
                  )}
                </section>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
