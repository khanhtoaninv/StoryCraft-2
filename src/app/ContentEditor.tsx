// Ô "Nội dung buổi học" của Trang buổi, tab Thông tin (bản phác `docs/ban-phac/mo-13a/trang-buoi-thong-tin.html`):
// thanh công cụ B, I, U, H1–H3, chữ màu; gõ `@` rồi mã hoặc tên lesson thì chèn phần Thông tin của lesson tại con
// trỏ (chèn xong sửa tiếp được). HTML lọc theo danh sách thẻ cho phép (`core/richText`). Tự lưu khi rời ô.
import { useEffect, useRef, useState } from 'react';
import { cleanHtml } from '../core/richText';
import { foldName } from './MentionArea';

/** Năm màu chữ (`data-c` 1–5) lấy từ token của app, xem `ops.css` `.rich-box [data-c]`. */
const COLORS = [
  ['1', 'Xanh'],
  ['2', 'Đỏ'],
  ['3', 'Xanh lá'],
  ['4', 'Cam'],
  ['5', 'Tím'],
] as const;

export interface LessonOption {
  key: string;
  code: string;
  name: string;
  curriculum: string;
}

function Tool({
  label,
  children,
  act,
}: {
  label: string;
  children: React.ReactNode;
  act: () => void;
}) {
  return (
    <button
      type="button"
      className="rich-tool"
      aria-label={label}
      title={label}
      // Giữ vùng chữ đang bôi đen trong ô soạn.
      onMouseDown={(e) => e.preventDefault()}
      onClick={act}
    >
      {children}
    </button>
  );
}

export function ContentEditor({
  value,
  editable,
  options = [],
  fetchInfo,
  onSave,
}: {
  value: string;
  editable: boolean;
  /** Lesson của giáo trình lớp, để gõ `@` chọn. */
  options?: LessonOption[];
  /** Lấy phần Thông tin (HTML) của lesson đã chọn; `null` khi không lấy được. */
  fetchInfo?: (o: LessonOption) => Promise<string | null>;
  onSave: (html: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const range = useRef<Range | null>(null);
  const saved = useRef(cleanHtml(value));
  const save = useRef(onSave);
  const [query, setQuery] = useState<string | null>(null);
  const [palette, setPalette] = useState(false);
  useEffect(() => {
    save.current = onSave;
  });
  const flush = (el: HTMLElement) => {
    const html = cleanHtml(el.innerHTML);
    if (html === saved.current) return;
    saved.current = html;
    save.current(html);
  };
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.innerHTML = saved.current;
    return () => {
      if (editable) flush(el);
    };
    // Nội dung chỉ đặt một lần; sau đó ô tự giữ.
  }, [editable]);

  const remember = () => {
    const s = getSelection();
    if (s?.rangeCount && box.current?.contains(s.anchorNode)) range.current = s.getRangeAt(0);
  };
  const restore = () => {
    const el = box.current!;
    el.focus();
    const s = getSelection()!;
    s.removeAllRanges();
    if (range.current && el.contains(range.current.startContainer)) s.addRange(range.current);
    else {
      const r = document.createRange();
      r.selectNodeContents(el);
      r.collapse(false);
      s.addRange(r);
    }
    return s.getRangeAt(0);
  };
  const run = (command: string, arg?: string) => {
    restore();
    document.execCommand(command, false, arg);
    remember();
    flush(box.current!);
  };
  const paint = (c: string | null) => {
    const r = restore();
    setPalette(false);
    const el = box.current!;
    if (c === null) {
      // Bỏ màu: gỡ thẻ màu bao quanh con trỏ / vùng chọn.
      const from = r.commonAncestorContainer;
      const node = from.nodeType === Node.TEXT_NODE ? from.parentElement : (from as HTMLElement);
      const span = node?.closest<HTMLElement>('[data-c]');
      if (span && el.contains(span)) span.replaceWith(...span.childNodes);
    } else if (!r.collapsed) {
      const span = document.createElement('span');
      span.dataset.c = c;
      span.append(r.extractContents());
      r.insertNode(span);
    }
    flush(el);
  };
  const readAt = () => {
    remember();
    const r = range.current;
    const t = r?.startContainer;
    const m =
      options.length && t?.nodeType === Node.TEXT_NODE
        ? /@([^@]{0,40})$/.exec((t.textContent ?? '').slice(0, r!.startOffset))
        : null;
    setQuery(m ? m[1] : null);
  };
  const pick = async (o: LessonOption) => {
    const r = range.current;
    setQuery(null);
    const html = fetchInfo ? await fetchInfo(o) : null;
    if (!r || r.startContainer.nodeType !== Node.TEXT_NODE || !box.current) return;
    // Cắt đoạn "@tên" đã gõ rồi chèn tiêu đề lesson và phần Thông tin của nó.
    const at = (r.startContainer.textContent ?? '').slice(0, r.startOffset).lastIndexOf('@');
    if (at < 0) return;
    const cut = r.cloneRange();
    cut.setStart(r.startContainer, at);
    cut.deleteContents();
    const wrap = document.createElement('div');
    wrap.innerHTML = cleanHtml(
      `<h2>${o.code ? `${o.code} · ` : ''}${o.name.replace(/</g, '&lt;')}</h2>${html ?? ''}`,
    );
    const frag = document.createDocumentFragment();
    frag.append(...wrap.childNodes);
    cut.insertNode(frag);
    flush(box.current);
  };

  const needle = foldName(query ?? '');
  const list = options
    .filter((o) => !needle || foldName(`${o.code} ${o.name}`).includes(needle))
    .slice(0, 8);

  return (
    <div className="rich" data-testid="content-editor">
      {editable && (
        <div className="rich-tools" role="toolbar" aria-label="Định dạng nội dung buổi học">
          <Tool label="Chữ đậm" act={() => run('bold')}>
            <b>B</b>
          </Tool>
          <Tool label="Chữ nghiêng" act={() => run('italic')}>
            <i>I</i>
          </Tool>
          <Tool label="Gạch chân" act={() => run('underline')}>
            <u>U</u>
          </Tool>
          <span className="rich-sep" aria-hidden="true" />
          <Tool label="Tiêu đề 1" act={() => run('formatBlock', 'h1')}>
            H1
          </Tool>
          <Tool label="Tiêu đề 2" act={() => run('formatBlock', 'h2')}>
            H2
          </Tool>
          <Tool label="Tiêu đề 3" act={() => run('formatBlock', 'h3')}>
            H3
          </Tool>
          <Tool label="Đoạn thường" act={() => run('formatBlock', 'p')}>
            ¶
          </Tool>
          <span className="rich-sep" aria-hidden="true" />
          <span className="rich-colors">
            <Tool label="Màu chữ" act={() => setPalette((v) => !v)}>
              <span className="rich-dot" data-c="1" />
            </Tool>
            {palette && (
              <span className="rich-palette" role="menu">
                {COLORS.map(([c, name]) => (
                  <button
                    key={c}
                    type="button"
                    role="menuitem"
                    className="rich-tool"
                    aria-label={name}
                    title={name}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => paint(c)}
                  >
                    <span className="rich-dot" data-c={c} />
                  </button>
                ))}
                <button
                  type="button"
                  role="menuitem"
                  className="rich-tool"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => paint(null)}
                >
                  Bỏ màu
                </button>
              </span>
            )}
          </span>
        </div>
      )}
      <div
        ref={box}
        className="rich-box"
        role="textbox"
        aria-multiline="true"
        aria-label="Nội dung buổi học"
        aria-readonly={!editable}
        contentEditable={editable}
        suppressContentEditableWarning
        data-testid="sb-content-note"
        data-placeholder={
          options.length
            ? 'Nội dung buổi học; gõ @ rồi tên hoặc mã bài để lấy phần Thông tin của bài'
            : 'Nội dung buổi học'
        }
        onInput={readAt}
        onKeyUp={remember}
        onMouseUp={remember}
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
        }}
        onBlur={(e) => {
          remember();
          setPalette(false);
          setQuery(null);
          if (editable) flush(e.currentTarget);
        }}
      />
      {query !== null && (
        <ul className="mention-list" data-testid="lesson-at-list">
          {list.map((o) => (
            <li key={o.key}>
              <button
                type="button"
                // Giữ con trỏ trong ô đang gõ.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void pick(o)}
              >
                <span className="gt-node__code">{o.code}</span>
                {o.name} <span className="acc-muted">{o.curriculum}</span>
              </button>
            </li>
          ))}
          {!list.length && <li className="acc-muted">Không có lesson khớp.</li>}
        </ul>
      )}
    </div>
  );
}
