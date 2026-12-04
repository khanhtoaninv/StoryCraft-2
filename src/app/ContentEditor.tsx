// Ô "Nội dung buổi học" của Trang buổi, tab Thông tin (bản phác `docs/ban-phac/mo-13a/trang-buoi-thong-tin.html`,
// `soan-thao-toan-khung-anh.html`): thanh công cụ B, I, U, H1–H3, chữ màu, nút toàn khung ở cuối; gõ `@` chọn học
// sinh, giáo viên, ngày (thẻ chip) hoặc tên / mã lesson (chèn phần Nội dung của lesson tại con trỏ, sửa tiếp được;
// gõ lại thì chèn thêm một bộ). HTML lọc theo danh sách thẻ cho phép (`core/richText`). Tự lưu khi rời ô.
import { useEffect, useRef, useState } from 'react';
import { cleanHtml } from '../core/richText';
import type { Person } from './MentionArea';
import {
  AtList,
  atItems,
  atRange,
  chipOf,
  DatePop,
  dress,
  FullTool,
  lessonFragment,
  readAt,
  useFull,
  type AtItem,
  type LessonOption,
} from './richKit';

export type { LessonOption } from './richKit';

/** Năm màu chữ (`data-c` 1–5) lấy từ token của app, xem `ops.css` `.rich-box [data-c]`. */
const COLORS = [
  ['1', 'Xanh'],
  ['2', 'Đỏ'],
  ['3', 'Xanh lá'],
  ['4', 'Cam'],
  ['5', 'Tím'],
] as const;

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
  roster = [],
  teachers = [],
  fetchInfo,
  onSave,
}: {
  value: string;
  editable: boolean;
  /** Lesson của giáo trình lớp, để gõ `@` chọn. */
  options?: LessonOption[];
  /** Học sinh, giáo viên của lớp, để gõ `@` chọn (trống: không có loại đó). */
  roster?: Person[];
  teachers?: Person[];
  /** Lấy phần Nội dung (HTML) của lesson đã chọn; `null` khi không lấy được. */
  fetchInfo?: (o: LessonOption) => Promise<string | null>;
  onSave: (html: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [full, setFull] = useFull(root);
  const [dateChip, setDateChip] = useState<HTMLElement | null>(null);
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
    dress(el);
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
  const onInput = () => {
    remember();
    setQuery(readAt(range.current));
  };
  const insert = (node: Node) => {
    const r = restore();
    r.deleteContents();
    r.insertNode(node);
    r.setStartAfter(node);
    r.collapse(true);
    const s = getSelection()!;
    s.removeAllRanges();
    s.addRange(r);
    remember();
  };
  const pick = async (it: AtItem) => {
    const cut = atRange(range.current);
    setQuery(null);
    if (!cut) return;
    if (it.kind !== 'lesson') {
      range.current = cut;
      const chip = chipOf(it);
      if (!chip) return;
      insert(chip);
      insert(document.createTextNode(' '));
      dress(box.current!);
      flush(box.current!);
      return;
    }
    const html = fetchInfo ? await fetchInfo(it.lesson) : null;
    if (!box.current) return;
    // Cắt đoạn "@tên" đã gõ rồi chèn tiêu đề lesson và phần Nội dung của nó.
    cut.deleteContents();
    cut.insertNode(lessonFragment(it.lesson, html));
    flush(box.current);
  };
  /** Bấm thẻ ngày thì mở ô chọn ngày. */
  const onClick = (e: React.MouseEvent) => {
    const d = (e.target as HTMLElement).closest<HTMLElement>('.mention--d');
    if (d && editable && box.current?.contains(d)) setDateChip(d);
  };

  const items = atItems(query ?? '', { roster, teachers, lessons: options });

  return (
    <div
      ref={root}
      className={full ? 'rich rich--full' : 'rich'}
      data-testid="content-editor"
    >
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
          <FullTool full={full} onToggle={() => setFull((v) => !v)} />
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
          'Nội dung buổi học; gõ @ để chèn học sinh, giáo viên, ngày hoặc nội dung của bài'
        }
        onInput={onInput}
        onClick={onClick}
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
      {query !== null && <AtList items={items} onPick={(it) => void pick(it)} />}
      {dateChip && (
        <DatePop
          chip={dateChip}
          onDone={(changed) => {
            if (changed && box.current) flush(box.current);
            else setDateChip(null);
          }}
        />
      )}
    </div>
  );
}
