// Bảng chọn mẫu Task dạng lưới ảnh thu nhỏ (đợt D–L 4, SPEC §6.6): dùng cho "+ Task", "+ Task từ mẫu"
// và "Áp mẫu". Hai nhóm: Mẫu hệ thống, Mẫu của tôi. Ảnh thu nhỏ vẽ lúc mở từ chính cây Block gốc của
// mẫu trong khung bài học (không lưu ảnh).
import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Course, Layer } from '../core/types';
import { LayerView } from '../lecture/SlideView';
import { colorOf } from '../lecture/theme';
import { store, useEditor } from './ctx';
import { taskTemplateItems, taskTemplatePreview } from './taskOps';
import { useTemplateLib } from './templateLib';

const THUMB_W = 176;

/** Ảnh thu nhỏ của một mẫu: Task dựng thử, cắt theo khung bài học. */
export function TemplateThumb({
  course,
  lesson,
  task,
}: {
  course: Course;
  lesson: Layer;
  task: Layer;
}) {
  const box = lesson.box ?? { x: 0, y: 0, w: course.frame.w, h: course.frame.h };
  const k = THUMB_W / box.w;
  const tokens = (course.theme.tokens.lesson ?? {}) as { frameBg?: string };
  return (
    <span
      className="tpl-thumb"
      aria-hidden="true"
      data-lecture="thumb"
      style={{
        width: THUMB_W,
        height: Math.round(box.h * k),
        background: colorOf(course.theme, tokens.frameBg, 'card'),
      }}
    >
      <span
        className="lt-frame"
        style={{
          display: 'block',
          width: course.frame.w,
          height: course.frame.h,
          transformOrigin: '0 0',
          transform: `scale(${k}) translate(${-box.x}px, ${-box.y}px)`,
          pointerEvents: 'none',
        }}
      >
        <LayerView layer={task} ctx={{ course, play: true }} />
      </span>
    </span>
  );
}

export function TaskTemplateGrid({
  lessonId,
  title = 'Chọn mẫu Task',
  onPick,
  onClose,
}: {
  lessonId: string;
  title?: string;
  onPick: (key: string) => void;
  onClose: () => void;
}) {
  const course = useEditor((s) => s.course)!;
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      closeRef.current();
    };
    window.addEventListener('keydown', key, true);
    ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => window.removeEventListener('keydown', key, true);
  }, []);
  const lesson = store.slide.layers.find((l) => l.id === lessonId) ?? null;
  const libVersion = useTemplateLib();
  const items = useMemo(
    () => taskTemplateItems().map((it) => ({ ...it, task: taskTemplatePreview(lessonId, it.id) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- vẽ lại khi Mẫu của tôi nạp xong / đổi
    [lessonId, libVersion],
  );
  const groups = [...new Set(items.map((it) => it.group ?? ''))];
  return createPortal(
    <div
      className="tpl-backdrop"
      data-testid="task-template-backdrop"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="tpl-dialog ui-pop"
        role="menu"
        aria-label={title}
        ref={ref}
        data-testid="task-template-grid"
      >
        <div className="tpl-head">
          <h2 className="region-title">{title}</h2>
          <button type="button" className="ui-btn ui-btn--line" onClick={onClose}>
            Đóng
          </button>
        </div>
        {groups.map((g) => (
          <div key={g} role="group" aria-label={g}>
            {g && <div className="ui-menu__group">{g}</div>}
            <div className="tpl-grid">
              {items
                .filter((it) => (it.group ?? '') === g)
                .map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    role="menuitem"
                    className="tpl-item"
                    data-testid="task-template"
                    data-key={it.id}
                    title={it.hint ?? it.label}
                    onClick={() => {
                      onClose();
                      onPick(it.id);
                    }}
                  >
                    {lesson && it.task && (
                      <TemplateThumb course={course} lesson={lesson} task={it.task} />
                    )}
                    <span className="tpl-name">{it.label}</span>
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>,
    document.body,
  );
}
