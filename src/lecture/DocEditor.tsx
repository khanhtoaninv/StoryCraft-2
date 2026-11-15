// Trình soạn nội dung kiểu blog dùng chung (SPEC §3, §6.12): Note của Icon Note, Lesson plan và Take
// note. Mọi khối nằm liền nhau như một trang viết; một thanh công cụ chung (kiểu khối đang gõ, đậm /
// nghiêng / gạch chân, màu); Enter ngắt đoạn, Backspace ở đầu khối gộp với khối trên. Thành phần này
// không biết nội dung lưu ở đâu: nơi dùng đưa `body`, `fresh`, `onSave`; lớp vỏ (Panel của app hay
// khung bài giảng) chọn bằng `prefix` của lớp CSS.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Course } from '../core/types';
import {
  insertAtCaret,
  isList,
  linesToList,
  listToLines,
  mergeBack,
  parseDoc,
  serializeDoc,
  splitBlock,
  type DocBlock,
  type DocCaret,
  type FigBlock,
} from './doc';
import { plainText } from './rich';
import { applyInline, caretSplit, contentFromDom } from './richEdit';
import { RichText } from './RichText';

/** Màu chữ (theo token theme, như thanh sửa chữ của Text). */
const COLORS = ['ink', 'primary', 'secondary', 'accent', 'success', 'danger'];

const KINDS: { value: string; label: string }[] = [
  { value: 'h1', label: 'Tiêu đề 1' },
  { value: 'h2', label: 'Tiêu đề 2' },
  { value: 'h3', label: 'Tiêu đề 3' },
  { value: 'p', label: 'Đoạn' },
  { value: 'ul', label: 'Danh sách •' },
  { value: 'ol', label: 'Danh sách 1.' },
];

/** Chữ của khối khi sửa: danh sách là các dòng. */
const blockText = (b: DocBlock) => (b.t === 'fig' ? '' : isList(b) ? listToLines(b.items) : b.html);
/** Đổi kiểu khối, giữ nội dung. */
function retype(b: DocBlock, t: string): DocBlock {
  if (b.t === 'fig') return b;
  const text = blockText(b);
  if (t === 'ul' || t === 'ol')
    return { t, items: linesToList(text).length ? linesToList(text) : [''] };
  return { t: t as 'h1' | 'h2' | 'h3' | 'p', html: text };
}
/** Thêm đoạn trống để gõ khi trang trống hoặc cuối trang là media. */
function withTail(b: DocBlock[]): DocBlock[] {
  return !b.length || b[b.length - 1].t === 'fig' ? [...b, { t: 'p', html: '' }] : b;
}
/** Khối chữ từ chữ đang gõ trong vùng sửa. */
const withText = (b: DocBlock, v: string): DocBlock =>
  b.t === 'fig' ? b : isList(b) ? { t: b.t, items: linesToList(v) } : { t: b.t, html: v };
const emptyP = (b: DocBlock | undefined) => !!b && b.t === 'p' && !plainText(b.html).trim();
/** Chuỗi lưu của các khối. `trim`: bỏ các đoạn trống ở cuối trang. */
function toBody(blocks: DocBlock[], trim: boolean): string {
  const out = [...blocks];
  if (trim) while (emptyP(out[out.length - 1])) out.pop();
  else if (out.length === 1 && emptyP(out[0])) out.pop();
  return serializeDoc(out);
}

/** Tay cầm cho nút chèn media của lớp vỏ. */
export interface DocInsert {
  /** Ghi chỗ con trỏ trước khi tiêu điểm rời trang (gọi ở onMouseDown của nút chèn). */
  keep: () => void;
  /** Chỗ con trỏ lần cuối. */
  caret: () => DocCaret | null;
  /** Chèn một khối tại con trỏ rồi lưu. */
  insert: (fig: DocBlock) => void;
}
export interface DocFigTools {
  move: (d: -1 | 1) => void;
  remove: () => void;
  count: number;
}

/** Chỗ lớp vỏ vẽ phần của mình (tay cầm chỉ dùng trong lúc bấm, không đọc lúc vẽ). */
function InsertSlot({ render, h }: { render: (h: DocInsert) => ReactNode; h: DocInsert }) {
  return <>{render(h)}</>;
}
function FigSlot({
  render,
  b,
  i,
  tools,
}: {
  render: (b: FigBlock, i: number, tools: DocFigTools) => ReactNode;
  b: FigBlock;
  i: number;
  tools: DocFigTools;
}) {
  return <>{render(b, i, tools)}</>;
}

export function DocEditor({
  course,
  body,
  fresh,
  onSave,
  onDraft,
  prefix,
  btnClass = '',
  selectClass = '',
  label,
  placeholder,
  testId,
  style,
  barEnd,
  insertBar,
  figRow,
  confirmRemove,
}: {
  course: Course;
  /** Nội dung đang lưu. */
  body: string;
  /** Đọc lại nội dung đang lưu (để không dùng bản cũ khi nhiều thao tác nối nhau). */
  fresh: () => string;
  onSave: (body: string) => void;
  /** Bản nháp trong lúc gõ (chưa rời khối): nơi dùng có thể ghi tạm để không mất khi đóng trang. */
  onDraft?: (body: string) => void;
  /** Tiền tố lớp CSS của lớp vỏ. */
  prefix: string;
  btnClass?: string;
  selectClass?: string;
  /** Tên nội dung, dùng cho nhãn trợ năng ("Note", "Lesson plan"…). */
  label: string;
  placeholder: string;
  testId?: string;
  style?: CSSProperties;
  /** Phần thêm ở cuối thanh công cụ (ví dụ trạng thái lưu). */
  barEnd?: ReactNode;
  /** Hàng nút chèn media (không đưa = nội dung chỉ có chữ). */
  insertBar?: (h: DocInsert) => ReactNode;
  /** Nội dung của một hàng media. */
  figRow?: (b: FigBlock, i: number, tools: DocFigTools) => ReactNode;
  /** Hỏi trước khi xóa một khối media (mọi thao tác xóa phải hỏi, SPEC §8.8). */
  confirmRemove?: (b: FigBlock) => Promise<boolean>;
}) {
  const theme = course.theme;
  // Trang luôn có chỗ gõ: trang trống có một đoạn trống, cuối trang là media thì có thêm một đoạn
  // trống sau nó (chỉ lưu khi có chữ).
  const blocks = withTail(parseDoc(body));
  const docRef = useRef<HTMLOListElement>(null);
  /** Khối đang gõ (cho ô "Kiểu khối") và chỗ con trỏ lần cuối (chèn media tại đó). */
  const [cur, setCur] = useState<number | null>(null);
  const caret = useRef<DocCaret | null>(null);
  /** Sau khi ngắt / gộp: đặt con trỏ vào khối `i` (đầu hoặc cuối). */
  const [focusAt, setFocusAt] = useState<{ i: number; end: boolean } | null>(null);
  const skipBlur = useRef(false);
  /** Bản nháp chờ ghi và hàm ghi mới nhất (đọc lúc gỡ thành phần). */
  const draft = useRef<{ body: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  const draftFn = useRef(onDraft);
  useEffect(() => {
    draftFn.current = onDraft;
  });
  const dropDraft = () => {
    if (draft.current) clearTimeout(draft.current.timer);
    draft.current = null;
  };
  // Gỡ trình soạn khi bản nháp còn chờ: ghi nốt.
  useEffect(
    () => () => {
      const d = draft.current;
      if (!d) return;
      clearTimeout(d.timer);
      draft.current = null;
      draftFn.current?.(d.body);
    },
    [],
  );

  const freshBlocks = (): DocBlock[] => withTail(parseDoc(fresh()));
  /** Lưu. `trim`: bỏ các đoạn trống ở cuối trang (khi rời trang; lúc đang gõ thì giữ). */
  const save = (next: DocBlock[], trim = false) => {
    dropDraft();
    const out = toBody(next, trim);
    if (out !== fresh()) onSave(out);
  };

  useEffect(() => {
    if (!focusAt) return;
    skipBlur.current = false;
    const el = docRef.current?.querySelector<HTMLElement>(`[data-block="${focusAt.i}"]`);
    if (!el) return;
    el.focus();
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(!focusAt.end);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
  }, [focusAt]);

  const blockEl = (i: number) =>
    docRef.current?.querySelector<HTMLElement>(`[data-block="${i}"]`) ?? null;
  /** Ghi lại chỗ con trỏ trong khối chữ `i` (trước khi tiêu điểm rời trang). */
  const keepCaret = (i: number) => {
    const el = blockEl(i);
    const at = el && caretSplit(el, theme);
    caret.current = at ? { i, before: at.before, after: at.after } : { i };
  };

  const move = (i: number, d: -1 | 1) => {
    const b = freshBlocks();
    const j = i + d;
    if (j < 0 || j >= b.length) return;
    [b[i], b[j]] = [b[j], b[i]];
    save(b);
  };
  const removeFig = async (i: number) => {
    const b = freshBlocks()[i];
    if (!b || b.t !== 'fig') return;
    if (confirmRemove && !(await confirmRemove(b))) return;
    save(freshBlocks().filter((_, j) => j !== i));
  };
  /** Nút định dạng: không lấy tiêu điểm của trang (giữ chữ đang bôi). */
  const keepDown = (e: React.MouseEvent) => e.preventDefault();
  const insert: DocInsert = {
    keep: () => {
      if (cur !== null && blocks[cur]?.t !== 'fig') keepCaret(cur);
    },
    caret: () => caret.current,
    insert: (fig) => save(insertAtCaret(freshBlocks(), caret.current, fig)),
  };
  const curBlock = cur !== null ? blocks[cur] : undefined;
  const btn = `${prefix}__btn ${btnClass}`.trim();

  return (
    <div className={prefix} style={style}>
      <div className={`${prefix}__bar`} role="toolbar" aria-label={`Định dạng chữ của ${label}`}>
        <select
          className={`${prefix}__kind ${selectClass}`.trim()}
          aria-label="Kiểu khối"
          title="Kiểu của khối đang gõ"
          disabled={!curBlock || curBlock.t === 'fig'}
          value={curBlock && curBlock.t !== 'fig' ? curBlock.t : 'p'}
          onChange={(e) => {
            if (cur === null) return;
            const b = freshBlocks();
            const el = blockEl(cur);
            const x = b[cur] ?? blocks[cur];
            if (!x || x.t === 'fig') return;
            // Chữ đang gõ (chưa lưu) đi theo khối khi đổi kiểu.
            const typed = el ? withText(x, contentFromDom(el, theme)) : x;
            skipBlur.current = true;
            const next = [...b];
            next[cur] = retype(typed, e.target.value);
            save(next);
            setFocusAt({ i: cur, end: true });
          }}
        >
          {KINDS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={btn}
          aria-label="Đậm"
          title="Đậm"
          onMouseDown={keepDown}
          onClick={() => applyInline({ kind: 'bold' })}
        >
          B
        </button>
        <button
          type="button"
          className={btn}
          aria-label="Nghiêng"
          title="Nghiêng"
          onMouseDown={keepDown}
          onClick={() => applyInline({ kind: 'italic' })}
        >
          I
        </button>
        <button
          type="button"
          className={btn}
          aria-label="Gạch chân"
          title="Gạch chân"
          onMouseDown={keepDown}
          onClick={() => applyInline({ kind: 'underline' })}
        >
          U
        </button>
        <span
          className={`${prefix}__colors`}
          role="group"
          aria-label="Màu chữ"
          data-lecture="swatches"
        >
          {COLORS.filter((k) => theme.tokens.color[k]).map((k) => (
            <button
              key={k}
              type="button"
              className={`${prefix}__sw`}
              aria-label={`Màu chữ ${k}`}
              title={`Màu chữ: ${k}`}
              style={{ background: String(theme.tokens.color[k]) }}
              onMouseDown={keepDown}
              onClick={() => applyInline({ kind: 'color', value: String(theme.tokens.color[k]) })}
            />
          ))}
        </span>
        {barEnd}
      </div>
      {insertBar && (
        <div className={`${prefix}__ins`} role="group" aria-label={`Chèn vào ${label} tại con trỏ`}>
          <InsertSlot render={insertBar} h={insert} />
        </div>
      )}
      <ol className={`${prefix}__page`} data-testid={testId} ref={docRef}>
        {blocks.map((b, i) =>
          b.t === 'fig' ? (
            <li
              key={`f${i}:${b.src}`}
              className={`${prefix}__fig`}
              data-kind={b.kind}
              data-current={cur === i ? '1' : undefined}
              onMouseDown={() => {
                setCur(i);
                caret.current = { i };
              }}
            >
              {figRow ? (
                <FigSlot
                  render={figRow}
                  b={b}
                  i={i}
                  tools={{
                    move: (d) => move(i, d),
                    remove: () => void removeFig(i),
                    count: blocks.length,
                  }}
                />
              ) : (
                <span className={`${prefix}__chip`}>{b.kind}</span>
              )}
            </li>
          ) : (
            <li key={`t${i}:${b.t}:${blockText(b)}`} className={`${prefix}__row`}>
              <div
                className={`${prefix}__text`}
                data-kind={b.t}
                data-block={i}
                data-empty={!plainText(blockText(b)).trim() ? '1' : undefined}
                data-placeholder={
                  i === blocks.length - 1 && !blockText(b)
                    ? i === 0
                      ? placeholder
                      : 'Viết tiếp…'
                    : undefined
                }
                role="textbox"
                aria-multiline="true"
                aria-label={`Khối ${i + 1}`}
                contentEditable
                suppressContentEditableWarning
                onFocus={() => setCur(i)}
                onKeyUp={() => keepCaret(i)}
                onMouseUp={() => keepCaret(i)}
                onInput={(e) => {
                  if (!onDraft) return;
                  const next = freshBlocks();
                  if (!next[i]) return;
                  next[i] = withText(next[i], contentFromDom(e.currentTarget, theme));
                  if (draft.current) clearTimeout(draft.current.timer);
                  const text = toBody(next, true);
                  draft.current = {
                    body: text,
                    timer: setTimeout(() => {
                      draft.current = null;
                      draftFn.current?.(text);
                    }, 500),
                  };
                }}
                onKeyDown={(e) => {
                  const el = e.currentTarget;
                  if (e.key === 'Enter' && !e.shiftKey && !isList(b)) {
                    // Enter: ngắt khối tại con trỏ, phần sau thành đoạn mới.
                    e.preventDefault();
                    const at = caretSplit(el, theme);
                    if (!at) return;
                    skipBlur.current = true;
                    save(splitBlock(freshBlocks(), i, at.before, at.after));
                    setFocusAt({ i: i + 1, end: false });
                  } else if (e.key === 'Enter' && isList(b)) {
                    // Danh sách: Enter là mục mới (dòng mới trong khối).
                    e.preventDefault();
                    document.execCommand('insertLineBreak');
                  } else if (e.key === 'Backspace' && i > 0) {
                    const at = caretSplit(el, theme);
                    if (!at?.atStart) return;
                    const merged = mergeBack(freshBlocks(), i, contentFromDom(el, theme));
                    if (!merged) return;
                    e.preventDefault();
                    skipBlur.current = true;
                    save(merged);
                    setFocusAt({ i: i - 1, end: true });
                  }
                }}
                onBlur={(e) => {
                  keepCaret(i);
                  if (skipBlur.current) return;
                  // Rời trang (không sang khối khác) thì bỏ các đoạn trống ở cuối.
                  const leaving = !docRef.current?.contains(e.relatedTarget as Node | null);
                  const v = contentFromDom(e.currentTarget, theme);
                  if (v === blockText(b)) {
                    if (leaving) save(freshBlocks(), true);
                    return;
                  }
                  const next = freshBlocks();
                  if (!next[i]) return;
                  next[i] = withText(next[i], v);
                  save(next, leaving);
                }}
              >
                <RichText content={blockText(b)} theme={theme} />
              </div>
            </li>
          ),
        )}
      </ol>
    </div>
  );
}
