// Sửa Task bằng code (mốc 10 đợt 13; SPEC §12.3): hai thẻ "Nội dung" (JSON của layer Task) và "Trình bày" (CSS
// riêng của Task). Áp dụng qua store.edit (hoàn tác được). Khung là UI của app (token --ui-*).
import { useState } from 'react';
import { findLayer } from '../core/courseOps';
import { checkTaskCode, taskCodeText } from '../core/taskCode';
import { cleanTaskCss, taskScope, type CssIssue } from '../core/taskCss';
import { draftLayer } from '../core/store';
import { IconButton } from '../ui/IconButton';
import { toast } from '../ui/overlay';
import { store, useEditor } from './ctx';

type Tab = 'content' | 'style';

/** Ghi code đã kiểm vào Task (một bước hoàn tác). */
export function applyTaskCode(taskId: string, text: string): string[] {
  const { slideId } = store.getState();
  const r = checkTaskCode(store.course, slideId, taskId, text);
  if (!r.ok) return r.errors;
  const { code } = r;
  const ok = store.edit('Sửa Task bằng code', (d) => {
    const l = draftLayer(d, slideId, taskId);
    l.name = code.name;
    l.objects = structuredClone(code.objects);
    if (code.task === undefined) delete l.task;
    else l.task = structuredClone(code.task);
    if (code.media === undefined) delete l.media;
    else l.media = structuredClone(code.media);
  });
  return ok ? [] : ['Không áp dụng được (course đang khóa hoặc dữ liệu không hợp lệ).'];
}

/** Ghi CSS riêng của Task; trả về các dòng bị bỏ (vượt luật). Chuỗi rỗng = gỡ CSS. */
export function applyTaskCss(taskId: string, css: string): CssIssue[] {
  const { slideId } = store.getState();
  const { issues } = cleanTaskCss(css, taskScope(taskId));
  const text = css.trim();
  store.edit('Sửa CSS của Task', (d) => {
    const l = draftLayer(d, slideId, taskId);
    const t = { ...(l.task ?? {}) };
    if (text) t.css = text;
    else delete t.css;
    l.task = t;
  });
  return issues;
}

export function TaskCodeDialog({ taskId, onClose }: { taskId: string; onClose: () => void }) {
  useEditor((s) => s.course);
  const task = findLayer(store.slide, taskId);
  const [tab, setTab] = useState<Tab>('content');
  const [json, setJson] = useState(() => (task ? taskCodeText(task) : ''));
  const [css, setCss] = useState(() => task?.task?.css ?? '');
  const [errors, setErrors] = useState<string[]>([]);
  const [issues, setIssues] = useState<CssIssue[]>(() =>
    task?.task?.css ? cleanTaskCss(task.task.css, taskScope(taskId)).issues : [],
  );
  if (!task) return null;
  const apply = () => {
    if (tab === 'content') {
      const errs = applyTaskCode(taskId, json);
      setErrors(errs);
      if (!errs.length) toast('Đã áp dụng nội dung Task. Ctrl Z để hoàn tác.');
    } else {
      const bad = applyTaskCss(taskId, css);
      setIssues(bad);
      toast(
        bad.length
          ? `Đã áp dụng CSS; bỏ ${bad.length} dòng vượt luật.`
          : 'Đã áp dụng CSS của Task. Ctrl Z để hoàn tác.',
        bad.length ? 'warn' : 'info',
      );
    }
  };
  return (
    <div className="ui-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="ui-dialog ct tc"
        role="dialog"
        aria-modal="true"
        aria-label="Sửa Task bằng code"
        data-testid="task-code-dialog"
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) apply();
        }}
      >
        <div className="cl-head">
          <h2 className="ui-dialog__title">Code: {task.name}</h2>
          <IconButton icon="close" label="Đóng" onClick={onClose} />
        </div>
        <div className="cl-tabs" role="tablist" aria-label="Thẻ code">
          {(
            [
              ['content', 'Nội dung'],
              ['style', 'Trình bày'],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              className="cl-tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === 'content' ? (
          <>
            <textarea
              className="ui-input ui-dialog__area ct-input tc-code"
              aria-label="JSON của Task"
              data-testid="task-code-json"
              spellCheck={false}
              value={json}
              onChange={(e) => setJson(e.target.value)}
            />
            <p className="empty">
              JSON của Task: name, task, media, objects. Áp dụng thì kiểm cấu trúc như khi nhập tệp;
              sai thì báo và không đổi gì.
            </p>
            {errors.length > 0 && (
              <ul className="tc-errors" role="alert" data-testid="task-code-errors">
                {errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <>
            <textarea
              className="ui-input ui-dialog__area ct-input tc-code"
              aria-label="CSS của Task"
              data-testid="task-code-css"
              spellCheck={false}
              placeholder={
                '.lt-obj { border-radius: 24px; }\n:scope { background: var(--t-card); }'
              }
              value={css}
              onChange={(e) => setCss(e.target.value)}
            />
            <p className="empty">
              CSS chỉ tác dụng trong khung Task, khi Task hiện. Màu chỉ dùng biến theme:
              var(--t-ink), var(--t-paper), var(--t-card), var(--t-primary), var(--t-accent)… Cấm
              @import, url(), position: fixed / sticky, !important: dòng vượt luật bị bỏ.
            </p>
            {issues.length > 0 && (
              <ul className="tc-errors" role="alert" data-testid="task-css-issues">
                {issues.map((x, i) => (
                  <li key={i}>
                    Dòng {x.line}: {x.reason} (<code>{x.text}</code>), đã bỏ.
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <div className="ui-dialog__actions">
          <button type="button" className="ui-btn" onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            data-testid="task-code-apply"
            disabled={store.locked}
            onClick={apply}
          >
            Áp dụng
          </button>
        </div>
      </div>
    </div>
  );
}
