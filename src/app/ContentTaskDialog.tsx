// Ô "Tạo Task từ nội dung" (mốc 10 đợt 8; `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 8.1–8.3, T13, T15): người soạn
// dán / gõ nội dung thô; app so với dấu vân tay của 20 dạng phổ thông, gợi ý 1–3 dạng kèm ảnh thu nhỏ và thẻ.
// Chọn một dạng thì mở hộp "Điền nội dung" đã điền sẵn (ô không khớp để trống, thẻ là ô tích); Xong mới chèn.
// Luật chạy trên máy, không gửi nội dung ra ngoài. Khung là UI của app (token --ui-*); chỉ ảnh thu nhỏ dùng
// theme bài giảng.
import { useMemo, useState } from 'react';
import { detectContent, guessLevel, type Detected } from '../core/contentDetect';
import { findLayer } from '../core/courseOps';
import type { TemplateTag } from '../core/types';
import { IconButton } from '../ui/IconButton';
import { store, useEditor } from './ctx';
import { taskForm } from './taskForms';
import { addTaskFromTemplate, FORM, taskTemplatePreview } from './taskOps';
import { TemplateThumb } from './TaskTemplateGrid';

export interface Suggestion extends Detected {
  n: number;
  label: string;
  tags: TemplateTag[];
}

/** Gợi ý dạng cho nội dung: dạng khớp, thẻ của dạng (kỹ năng, dạng bài, hành trình) và cấp ước lượng. */
export function suggestTasks(text: string): Suggestion[] {
  const level = guessLevel(text);
  return detectContent(text).flatMap((d) => {
    const f = taskForm(d.form);
    if (!f) return [];
    const tags = [...f.tags, { group: 'level' as const, value: level }];
    return [{ ...d, n: f.n, label: f.label, tags }];
  });
}

export function ContentTaskDialog({
  lessonId,
  onClose,
}: {
  lessonId: string;
  onClose: () => void;
}) {
  const course = useEditor((s) => s.course);
  const [text, setText] = useState('');
  const list = useMemo(() => suggestTasks(text), [text]);
  const lesson = findLayer(store.slide, lessonId);
  const pick = (s: Suggestion) => {
    onClose();
    void addTaskFromTemplate(lessonId, FORM + s.form, { values: s.values, tags: s.tags });
  };
  return (
    <div className="ui-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="ui-dialog ct"
        role="dialog"
        aria-modal="true"
        aria-label="Tạo Task từ nội dung"
        data-testid="content-task"
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
        }}
      >
        <div className="cl-head">
          <h2 className="ui-dialog__title">Tạo Task từ nội dung</h2>
          <IconButton icon="close" label="Đóng" onClick={onClose} />
        </div>
        <textarea
          className="ui-input ui-dialog__area ct-input"
          aria-label="Nội dung"
          data-testid="content-input"
          rows={8}
          autoFocus
          placeholder="Dán đề bài, câu hỏi, đáp án… App nhận ra dạng bài (A / B / C / D, ___, (a / b), T / F, hai cột…)."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <p className="empty">Nhận dạng chạy trên máy này, không gửi nội dung đi đâu.</p>
        {text.trim() && list.length === 0 && (
          <p className="empty" data-testid="content-none">
            Chưa nhận ra dạng nào. Chọn dạng ở "+ Task từ mẫu".
          </p>
        )}
        {list.length > 0 && (
          <div
            className="ct-list"
            role="list"
            aria-label="Dạng gợi ý"
            data-testid="content-suggest"
          >
            {list.map((s, i) => {
              const task = lesson ? taskTemplatePreview(lessonId, FORM + s.form) : null;
              return (
                <button
                  key={s.form}
                  type="button"
                  role="listitem"
                  className="ct-item"
                  data-testid="content-pick"
                  data-form={s.form}
                  aria-label={`${s.n}. ${s.label}`}
                  onClick={() => pick(s)}
                >
                  {task && lesson && course && (
                    <TemplateThumb course={course} lesson={lesson} task={task} />
                  )}
                  <span className="ct-item__text">
                    <b>
                      {s.n}. {s.label}
                    </b>
                    <span className="ct-item__why">
                      {i === 0 ? 'Khớp nhất · ' : ''}
                      {s.why}
                    </span>
                    <span className="tl-tags">
                      {s.tags.map((t) => (
                        <span key={`${t.group}:${t.value}`} className="tl-tag">
                          {t.value}
                        </span>
                      ))}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
