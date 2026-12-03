// Ô Nội dung của đơn vị giảng dạy (Giáo trình): chữ đậm, nghiêng, gạch chân, gạch đầu dòng, liên kết. Lưu HTML đã
// lọc (`core/richHtml.ts`); ghi khi rời ô. Người chỉ xem thấy bản đã lọc, không sửa được.
import { useRef } from 'react';
import { cleanHtml, htmlEmpty } from '../core/richHtml';
import { Icon } from '../ui/Icon';
import { confirmDialog, toast } from '../ui/overlay';

const TOOLS = [
  { cmd: 'bold', label: 'Đậm', text: 'B' },
  { cmd: 'italic', label: 'Nghiêng', text: 'I' },
  { cmd: 'underline', label: 'Gạch chân', text: 'U' },
  { cmd: 'insertUnorderedList', label: 'Gạch đầu dòng', text: '•' },
] as const;

export function NoteEditor({
  value,
  canEdit,
  onSave,
}: {
  value: string;
  canEdit: boolean;
  onSave: (html: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const range = useRef<Range | null>(null);
  const clean = cleanHtml(value);
  if (!canEdit)
    return htmlEmpty(clean) ? (
      <p className="acc-muted">Chưa có nội dung.</p>
    ) : (
      <div
        className="gt-note-view"
        data-testid="gt-note-view"
        // Đã lọc: chỉ thẻ b, i, u, p, br, ul, li, a (http, https, mailto).
        dangerouslySetInnerHTML={{ __html: clean }}
      />
    );
  const commit = () => {
    const el = box.current;
    if (!el) return;
    const next = cleanHtml(el.innerHTML);
    if (next !== clean && !(htmlEmpty(next) && htmlEmpty(clean)))
      onSave(htmlEmpty(next) ? '' : next);
  };
  const run = (cmd: string, arg?: string) => {
    box.current?.focus();
    document.execCommand(cmd, false, arg);
  };
  const link = async () => {
    const el = box.current;
    const sel = getSelection();
    if (!el || !sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) {
      toast('Bôi chữ cần gắn liên kết trước.', 'info');
      return;
    }
    range.current = sel.getRangeAt(0).cloneRange();
    const r = await confirmDialog({
      title: 'Gắn liên kết',
      input: { label: 'Địa chỉ (https://…)', value: 'https://', required: true },
      confirmLabel: 'Gắn',
    });
    if (!r.ok) return;
    const url = r.value.trim();
    if (!/^(https?:\/\/|mailto:)\S+$/i.test(url)) {
      toast('Chỉ nhận địa chỉ http, https hoặc mailto.', 'warn');
      return;
    }
    el.focus();
    const back = getSelection();
    back?.removeAllRanges();
    if (range.current) back?.addRange(range.current);
    document.execCommand('createLink', false, url);
    commit();
  };
  return (
    <div className="gt-note" data-testid="gt-note">
      <div className="gt-note__bar" role="toolbar" aria-label="Định dạng nội dung">
        {TOOLS.map((t) => (
          <button
            key={t.cmd}
            type="button"
            className="gt-note__btn"
            aria-label={t.label}
            title={t.label}
            data-testid={`gt-note-${t.cmd}`}
            // Giữ vùng bôi: không để nút lấy tiêu điểm.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(t.cmd)}
          >
            <span className={`gt-note__glyph gt-note__glyph--${t.cmd}`}>{t.text}</span>
          </button>
        ))}
        <button
          type="button"
          className="gt-note__btn"
          aria-label="Liên kết"
          title="Liên kết"
          data-testid="gt-note-link"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => void link()}
        >
          <Icon name="link" />
        </button>
      </div>
      <div
        ref={box}
        className="gt-note__body"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Nội dung"
        data-testid="gt-note-body"
        onBlur={commit}
        // Dán chỉ lấy chữ thường.
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
        }}
        dangerouslySetInnerHTML={{ __html: clean }}
      />
    </div>
  );
}
