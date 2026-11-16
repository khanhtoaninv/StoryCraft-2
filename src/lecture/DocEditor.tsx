// Trình soạn nội dung dùng chung (SPEC §3, §6.12 bản 1.9): Note của Icon Note, Lesson plan và Take
// note. Mọi khối nằm liền nhau như một trang viết. Thanh cố định chỉ có ít nút (kiểu khối, ảnh, menu
// "+" cho khối ít dùng); bôi chọn chữ thì hiện thanh nổi (đậm / nghiêng / gạch chân, màu, liên kết).
// Enter ngắt đoạn, Backspace ở đầu khối gộp với khối trên. Thành phần này không biết nội dung lưu ở
// đâu: nơi dùng đưa `body`, `fresh`, `onSave`; lớp vỏ (Panel của app hay khung bài giảng) chọn bằng
// `prefix` của lớp CSS.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { Course } from '../core/types';
import {
  FIG_MIN_W,
  hasHtml,
  insertAtCaret,
  isAtom,
  isList,
  linesToList,
  listToLines,
  mergeBack,
  newTable,
  parseDoc,
  resizeTable,
  serializeDoc,
  splitBlock,
  TABLE_MAX,
  type DocBlock,
  type DocCaret,
  type FigBlock,
  type TableBlock,
} from './doc';
import { assetSrc } from './ObjectView';
import { plainText, safeHref } from './rich';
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
  { value: 'todo', label: 'Checklist ☑' },
];
/** Icon SVG của các nút chèn khối (đợt dùng thử A8: thay nút chữ "+ Đường kẻ", "+ Bảng", "+"). */
const docSvg = (d: string) => (
  <svg
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);
const DOC_ICON = {
  plus: docSvg('M12 5v14M5 12h14'),
  hr: docSvg('M3 12h18M7 7h10M7 17h10'),
  table: docSvg('M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14'),
};

const MEDIA_NAME: Record<FigBlock['kind'], string> = {
  image: 'Ảnh',
  video: 'Video',
  audio: 'Audio',
};
/** Tên một khối không gõ chữ (cho nhãn nút và câu hỏi xóa). */
const atomName = (b: DocBlock) =>
  b.t === 'fig' ? MEDIA_NAME[b.kind] : b.t === 'hr' ? 'Đường kẻ' : 'Bảng';

/** Vị trí dọc (px, hệ của `el`) của đầu mỗi dòng trong vùng sửa danh sách (mỗi dòng là một mục). */
function lineTops(el: HTMLElement): number[] {
  const box = el.getBoundingClientRect();
  const k = box.width / (el.offsetWidth || 1) || 1;
  const tops: number[] = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let pending = true;
  const mark = (node: Node, at: number, len: number) => {
    range.setStart(node, at);
    range.setEnd(node, Math.min(len, at + 1));
    const r = range.getClientRects()[0] ?? range.getBoundingClientRect();
    tops.push((r.top - box.top) / k);
  };
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) {
      const t = n.textContent ?? '';
      for (let i = 0; i < t.length; i++) {
        if (pending && t[i] !== '\n') {
          mark(n, i, t.length);
          pending = false;
        }
        if (t[i] === '\n') pending = true;
      }
    } else if ((n as Element).tagName === 'BR') {
      if (pending) tops.push(((n as Element).getBoundingClientRect().top - box.top) / k);
      pending = true;
    }
  }
  return tops.length ? tops : [0];
}
/** Dấu đầu dòng (• hoặc số) cạnh vùng sửa danh sách: vẽ theo vị trí thật của từng dòng. */
function ListMarks({ prefix, kind, host }: { prefix: string; kind: 'ul' | 'ol'; host: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tops, setTops] = useState<number[]>([0]);
  useLayoutEffect(() => {
    const el = ref.current?.parentElement?.querySelector<HTMLElement>(`[data-block="${host}"]`);
    if (!el) return;
    const run = () => {
      const next = lineTops(el);
      setTops((old) =>
        old.length === next.length && old.every((v, i) => Math.abs(v - next[i]) < 0.5) ? old : next,
      );
    };
    run();
    el.addEventListener('input', run);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(run);
    ro?.observe(el);
    return () => {
      el.removeEventListener('input', run);
      ro?.disconnect();
    };
  });
  return (
    <div className={`${prefix}__marks`} ref={ref} aria-hidden="true" data-testid="list-marks">
      {tops.map((top, i) => (
        <span key={i} style={{ top }}>
          {kind === 'ul' ? '•' : `${i + 1}.`}
        </span>
      ))}
    </div>
  );
}

/** Chữ của khối khi sửa: danh sách là các dòng. */
const blockText = (b: DocBlock) => (isAtom(b) ? '' : isList(b) ? listToLines(b.items) : b.html);
/** Đổi kiểu khối, giữ nội dung. */
function retype(b: DocBlock, t: string): DocBlock {
  if (isAtom(b)) return b;
  const text = blockText(b);
  if (t === 'ul' || t === 'ol')
    return { t, items: linesToList(text).length ? linesToList(text) : [''] };
  const html = isList(b) ? text.replace(/\n/g, ' ') : text;
  if (t === 'todo') return { t: 'todo', html, on: b.t === 'todo' ? b.on : false };
  return { t: t as 'h1' | 'h2' | 'h3' | 'p', html: isList(b) ? text : html };
}
/** Thêm đoạn trống để gõ khi trang trống hoặc cuối trang là media / đường kẻ / bảng. */
function withTail(b: DocBlock[]): DocBlock[] {
  return !b.length || isAtom(b[b.length - 1]) ? [...b, { t: 'p', html: '' }] : b;
}
/** Khối chữ từ chữ đang gõ trong vùng sửa. */
const withText = (b: DocBlock, v: string): DocBlock =>
  isAtom(b) ? b : isList(b) ? { t: b.t, items: linesToList(v) } : { ...b, html: v };
/** Ô của bảng có chữ không. */
const cellFilled = (c: string) => !!plainText(c).trim();
/** Chỗ chữ đang bôi trong một vùng sửa, tính theo số ký tự (giữ được khi vùng vẽ lại). */
interface SelSpot {
  el: string;
  start: number;
  end: number;
}
/** Đặt lại vùng bôi `start`–`end` (số ký tự) trong `root`. */
function selectChars(root: HTMLElement, start: number, end: number) {
  const r = document.createRange();
  r.selectNodeContents(root);
  let at = 0;
  let setStart = false;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const len = n.textContent?.length ?? 0;
    if (!setStart && start <= at + len) {
      r.setStart(n, start - at);
      setStart = true;
    }
    if (setStart && end <= at + len) {
      r.setEnd(n, end - at);
      break;
    }
    at += len;
  }
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(r);
}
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
/** Việc xóa cần hỏi: cả khối, hoặc hàng / cột cuối của bảng. */
export type DocRemove = 'block' | 'row' | 'col';
export interface DocFigTools {
  move: (d: -1 | 1) => void;
  remove: () => void;
  count: number;
  /** Đặt độ rộng ảnh (phần trăm của trang, 20–100). */
  setWidth: (w: number) => void;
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
  quickBar,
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
  /** Nút chèn ảnh ở thanh cố định (không đưa = nội dung không chèn ảnh). */
  quickBar?: (h: DocInsert) => ReactNode;
  /** Các nút chèn media khác (video, audio), nằm trong menu "+". */
  insertBar?: (h: DocInsert) => ReactNode;
  /** Nội dung của một hàng media (không đưa = vẽ ảnh thật, kéo tay cầm để đổi cỡ). */
  figRow?: (b: FigBlock, i: number, tools: DocFigTools) => ReactNode;
  /**
   * Hỏi trước khi xóa một khối media / đường kẻ / bảng, hoặc bớt hàng / cột đang có chữ của bảng
   * (mọi thao tác xóa phải hỏi, SPEC §8.8). Không đưa thì nút xóa hỏi lại tại chỗ (bấm lần hai mới
   * xóa).
   */
  confirmRemove?: (b: DocBlock, what: DocRemove) => Promise<boolean>;
}) {
  const theme = course.theme;
  // Trang luôn có chỗ gõ: trang trống có một đoạn trống, cuối trang là media thì có thêm một đoạn
  // trống sau nó (chỉ lưu khi có chữ).
  const blocks = withTail(parseDoc(body));
  const rootRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<HTMLOListElement>(null);
  /** Khối đang gõ (cho ô "Kiểu khối") và chỗ con trỏ lần cuối (chèn media tại đó). */
  const [cur, setCur] = useState<number | null>(null);
  const caret = useRef<DocCaret | null>(null);
  /** Sau khi ngắt / gộp: đặt con trỏ vào khối `i` (đầu hoặc cuối). */
  const [focusAt, setFocusAt] = useState<{ i: number; end: boolean } | null>(null);
  const skipBlur = useRef(false);
  /** Menu "+" đang mở. */
  const [menu, setMenu] = useState(false);
  /** Thanh nổi: chỗ đặt (theo trình soạn) khi đang bôi chọn chữ; `inLink` = chữ bôi nằm trong liên kết. */
  const [float, setFloat] = useState<{
    x: number;
    y: number;
    below: boolean;
    inLink: boolean;
  } | null>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  /** Đang nhập địa chỉ liên kết: chỗ chữ đã bôi và địa chỉ đang gõ. */
  const [link, setLink] = useState<{ spot: SelSpot; url: string; bad: boolean } | null>(null);
  /** Nút xóa đang chờ bấm lần hai (khi nơi dùng không có hộp hỏi). */
  const [armed, setArmed] = useState<string | null>(null);
  /** Độ rộng ảnh đang kéo (chưa lưu). */
  const [dragW, setDragW] = useState<{ i: number; w: number } | null>(null);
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
  /** Ghi tạm bản đang gõ sau 0,5 giây ngừng gõ (chỉ khi nơi dùng nhận bản nháp). */
  const queueDraft = (next: DocBlock[]) => {
    if (!onDraft) return;
    if (draft.current) clearTimeout(draft.current.timer);
    const text = toBody(next, true);
    draft.current = {
      body: text,
      timer: setTimeout(() => {
        draft.current = null;
        draftFn.current?.(text);
      }, 500),
    };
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

  // Thanh nổi: hiện khi đang bôi chọn chữ trong một vùng sửa của trang, đặt ngay trên chữ đang bôi.
  const linking = !!link;
  useEffect(() => {
    const onSel = () => {
      if (linking) return;
      const root = rootRef.current;
      const page = docRef.current;
      const sel = window.getSelection();
      if (!root || !page || !sel || !sel.rangeCount || sel.isCollapsed) return setFloat(null);
      const range = sel.getRangeAt(0);
      const host = (
        range.commonAncestorContainer instanceof HTMLElement
          ? range.commonAncestorContainer
          : range.commonAncestorContainer.parentElement
      )?.closest<HTMLElement>('[contenteditable="true"]');
      if (!host || !page.contains(host)) return setFloat(null);
      const r = range.getBoundingClientRect();
      const box = root.getBoundingClientRect();
      // Trình soạn có thể nằm trong khung bài giảng đang thu phóng: đổi về đơn vị của trình soạn.
      const k = box.width / (root.offsetWidth || 1) || 1;
      const x = (r.left + r.width / 2 - box.left) / k;
      const node =
        sel.anchorNode instanceof HTMLElement ? sel.anchorNode : sel.anchorNode?.parentElement;
      // Không đủ chỗ phía trên chữ đang bôi (sát thanh cố định) thì đặt thanh nổi phía dưới.
      const top = (r.top - box.top) / k;
      const below = top < page.offsetTop + 48;
      setFloat({
        x: Math.min(Math.max(x, 0), root.offsetWidth),
        y: below ? (r.bottom - box.top) / k : top,
        below,
        inLink: !!node?.closest('a'),
      });
    };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  }, [linking]);

  // Thanh nổi không tràn ra ngoài hai mép trình soạn: đo bề rộng thật rồi dời vào trong.
  useLayoutEffect(() => {
    const el = floatRef.current;
    const root = rootRef.current;
    if (!el || !root || !float) return;
    const half = el.offsetWidth / 2;
    const x = Math.min(Math.max(float.x, half), Math.max(half, root.offsetWidth - half));
    el.style.left = `${x}px`;
  }, [float, link]);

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
  /** Hỏi rồi mới làm một việc xóa: hộp hỏi của nơi dùng, hoặc bấm lần hai tại chỗ. */
  const askRemove = async (key: string, b: DocBlock, what: DocRemove, run: () => void) => {
    if (confirmRemove) {
      if (await confirmRemove(b, what)) run();
      return;
    }
    if (armed !== key) return setArmed(key);
    setArmed(null);
    run();
  };
  const removeAtom = (i: number) => {
    const b = freshBlocks()[i];
    if (!b || !isAtom(b)) return;
    void askRemove(`rm:${i}`, b, 'block', () => save(freshBlocks().filter((_, j) => j !== i)));
  };
  /** Sửa một khối đang lưu rồi lưu lại. */
  const patch = (i: number, fn: (b: DocBlock) => DocBlock) => {
    const next = freshBlocks();
    if (!next[i]) return;
    next[i] = fn(next[i]);
    save(next);
  };
  const setWidth = (i: number, w: number) =>
    patch(i, (b) =>
      b.t === 'fig' ? { ...b, w: Math.min(100, Math.max(FIG_MIN_W, Math.round(w))) } : b,
    );
  /** Thêm / bớt hàng, cột cuối của bảng; bớt hàng / cột đang có chữ thì hỏi trước. */
  const tableSize = (i: number, what: 'row' | 'col', d: 1 | -1) => {
    const b = freshBlocks()[i];
    if (!b || b.t !== 'table') return;
    const run = () => patch(i, (x) => (x.t === 'table' ? resizeTable(x, what, d) : x));
    const last = what === 'row' ? (b.rows.at(-1) ?? []) : b.rows.map((r) => r.at(-1) ?? '');
    if (d === -1 && last.some(cellFilled)) void askRemove(`tb:${i}:${what}`, b, what, run);
    else run();
  };
  /** Nút định dạng: không lấy tiêu điểm của trang (giữ chữ đang bôi). */
  const keepDown = (e: React.MouseEvent) => e.preventDefault();
  const insert: DocInsert = {
    keep: () => {
      if (cur !== null && blocks[cur] && hasHtml(blocks[cur])) keepCaret(cur);
    },
    caret: () => caret.current,
    insert: (fig) => save(insertAtCaret(freshBlocks(), caret.current, fig)),
  };
  const curBlock = cur !== null ? blocks[cur] : undefined;
  const btn = `${prefix}__btn ${btnClass}`.trim();

  /** Bắt đầu nhập liên kết: nhớ chỗ chữ đang bôi (theo số ký tự) rồi mở ô địa chỉ. */
  const startLink = () => {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const host = (
      range.commonAncestorContainer instanceof HTMLElement
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentElement
    )?.closest<HTMLElement>('[contenteditable="true"]');
    const el = host?.dataset.block ?? host?.dataset.cell;
    if (!host || el === undefined) return;
    const pre = document.createRange();
    pre.selectNodeContents(host);
    pre.setEnd(range.startContainer, range.startOffset);
    const start = pre.toString().length;
    setLink({
      spot: {
        el: host.dataset.block !== undefined ? `[data-block="${el}"]` : `[data-cell="${el}"]`,
        start,
        end: start + range.toString().length,
      },
      url: '',
      bad: false,
    });
  };
  const applyLink = () => {
    if (!link) return;
    const href = safeHref(link.url);
    if (!href) return setLink({ ...link, bad: true });
    const host = docRef.current?.querySelector<HTMLElement>(link.spot.el);
    setLink(null);
    setFloat(null);
    if (!host) return;
    host.focus();
    selectChars(host, link.spot.start, link.spot.end);
    applyInline({ kind: 'link', value: href });
  };

  /** Vùng sửa chữ của khối `i` (đoạn, tiêu đề, danh sách, mục checklist). */
  const textCell = (b: Exclude<DocBlock, FigBlock | TableBlock | { t: 'hr' }>, i: number) => (
    <div
      className={`${prefix}__text`}
      data-kind={b.t}
      data-block={i}
      data-on={b.t === 'todo' && b.on ? '1' : undefined}
      data-empty={!plainText(blockText(b)).trim() ? '1' : undefined}
      data-placeholder={
        i === blocks.length - 1 && !blockText(b)
          ? i === 0
            ? placeholder
            : 'Viết tiếp…'
          : b.t === 'todo' && !blockText(b)
            ? 'Việc cần làm'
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
        queueDraft(next);
      }}
      onKeyDown={(e) => {
        const el = e.currentTarget;
        if (e.key === 'Enter' && !e.shiftKey && !isList(b)) {
          e.preventDefault();
          const at = caretSplit(el, theme);
          if (!at) return;
          skipBlur.current = true;
          // Enter ở mục checklist trống: thoát checklist, về đoạn thường.
          if (b.t === 'todo' && !plainText(at.before + at.after).trim()) {
            patch(i, (x) => retype(x, 'p'));
            setFocusAt({ i, end: false });
            return;
          }
          // Enter: ngắt khối tại con trỏ, phần sau thành đoạn mới (checklist: mục mới).
          save(splitBlock(freshBlocks(), i, at.before, at.after));
          setFocusAt({ i: i + 1, end: false });
        } else if (e.key === 'Enter' && isList(b)) {
          // Danh sách: Enter là mục mới (dòng mới trong khối).
          e.preventDefault();
          document.execCommand('insertLineBreak');
        } else if (e.key === 'Backspace') {
          const at = caretSplit(el, theme);
          if (!at?.atStart) return;
          // Backspace ở đầu mục checklist: bỏ ô đánh dấu, về đoạn thường.
          if (b.t === 'todo') {
            e.preventDefault();
            skipBlur.current = true;
            const v = contentFromDom(el, theme);
            patch(i, (x) => retype(withText(x, v), 'p'));
            setFocusAt({ i, end: false });
            return;
          }
          if (i === 0) return;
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
  );

  /** Nút dời / xóa của một khối không gõ chữ (đường kẻ, bảng, media vẽ mặc định). */
  const atomTools = (b: DocBlock, i: number) => (
    <span className={`${prefix}__tools`}>
      <button
        type="button"
        className={btn}
        aria-label={`Đưa khối ${i + 1} lên`}
        title="Đưa lên"
        disabled={i === 0}
        onClick={() => move(i, -1)}
      >
        ↑
      </button>
      <button
        type="button"
        className={btn}
        aria-label={`Đưa khối ${i + 1} xuống`}
        title="Đưa xuống"
        disabled={i === blocks.length - 1}
        onClick={() => move(i, 1)}
      >
        ↓
      </button>
      <button
        type="button"
        className={btn}
        aria-label={`Xóa khối ${i + 1}`}
        title={`Xóa ${atomName(b).toLowerCase()}`}
        data-armed={armed === `rm:${i}` ? '1' : undefined}
        onClick={() => removeAtom(i)}
        onBlur={() => setArmed(null)}
      >
        {armed === `rm:${i}` ? 'Xóa?' : '✕'}
      </button>
    </span>
  );

  return (
    <div className={prefix} style={style} ref={rootRef} data-doc-editor>
      <div className={`${prefix}__bar`} role="toolbar" aria-label={`Thanh soạn của ${label}`}>
        <select
          className={`${prefix}__kind ${selectClass}`.trim()}
          aria-label="Kiểu khối"
          title="Kiểu của khối đang gõ"
          disabled={!curBlock || isAtom(curBlock)}
          value={curBlock && !isAtom(curBlock) ? curBlock.t : 'p'}
          onChange={(e) => {
            if (cur === null) return;
            const b = freshBlocks();
            const el = blockEl(cur);
            const x = b[cur] ?? blocks[cur];
            if (!x || isAtom(x)) return;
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
        {quickBar && <InsertSlot render={quickBar} h={insert} />}
        <button
          type="button"
          className={btn}
          aria-label="Thêm khối"
          aria-expanded={menu}
          title="Thêm khối: đường kẻ, bảng…"
          data-testid="doc-more"
          onMouseDown={(e) => {
            e.preventDefault();
            insert.keep();
          }}
          onClick={() => setMenu(!menu)}
        >
          {DOC_ICON.plus}
        </button>
        {barEnd}
      </div>
      {/* Menu "+": luôn có trong trang (chỉ ẩn) để ô chọn tệp của nút media không mất khi menu đóng. */}
      <div
        className={`${prefix}__ins`}
        role="group"
        aria-label={`Chèn vào ${label} tại con trỏ`}
        data-testid="doc-menu"
        hidden={!menu}
        onClick={() => setMenu(false)}
      >
        <button
          type="button"
          className={btn}
          data-testid="doc-add-hr"
          aria-label="Thêm đường kẻ"
          title="Thêm đường kẻ"
          onMouseDown={keepDown}
          onClick={() => insert.insert({ t: 'hr' })}
        >
          {DOC_ICON.hr}
        </button>
        <button
          type="button"
          className={btn}
          data-testid="doc-add-table"
          aria-label="Thêm bảng"
          title="Thêm bảng"
          onMouseDown={keepDown}
          onClick={() => insert.insert(newTable())}
        >
          {DOC_ICON.table}
        </button>
        {insertBar && <InsertSlot render={insertBar} h={insert} />}
      </div>
      {(float || link) && (
        <div
          className={`${prefix}__float`}
          role="toolbar"
          aria-label={`Định dạng chữ của ${label}`}
          data-testid="doc-float"
          data-below={float?.below ? '1' : undefined}
          ref={floatRef}
          style={{ left: float?.x ?? 0, top: float?.y ?? 0 }}
        >
          {link ? (
            <>
              <input
                className={`${prefix}__url ${selectClass}`.trim()}
                aria-label="Địa chỉ liên kết"
                aria-invalid={link.bad}
                placeholder="https://…"
                autoFocus
                value={link.url}
                onChange={(e) => setLink({ ...link, url: e.target.value, bad: false })}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    applyLink();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setLink(null);
                    setFloat(null);
                  }
                }}
              />
              <button type="button" className={btn} onClick={applyLink}>
                Gắn
              </button>
              <button
                type="button"
                className={btn}
                aria-label="Thôi gắn liên kết"
                onClick={() => {
                  setLink(null);
                  setFloat(null);
                }}
              >
                ✕
              </button>
              {link.bad && (
                <span className={`${prefix}__warn`} role="alert">
                  Chỉ nhận http, https, mailto
                </span>
              )}
            </>
          ) : (
            <>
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
                    onClick={() =>
                      applyInline({ kind: 'color', value: String(theme.tokens.color[k]) })
                    }
                  />
                ))}
              </span>
              <button
                type="button"
                className={btn}
                aria-label="Liên kết"
                title="Gắn liên kết vào chữ đang bôi"
                onMouseDown={keepDown}
                onClick={startLink}
              >
                🔗
              </button>
              {float?.inLink && (
                <button
                  type="button"
                  className={btn}
                  aria-label="Bỏ liên kết"
                  title="Bỏ liên kết"
                  onMouseDown={keepDown}
                  onClick={() => applyInline({ kind: 'unlink' })}
                >
                  Bỏ 🔗
                </button>
              )}
            </>
          )}
        </div>
      )}
      <ol className={`${prefix}__page`} data-testid={testId} ref={docRef}>
        {blocks.map((b, i) => {
          if (b.t === 'fig') {
            const tools: DocFigTools = {
              move: (d) => move(i, d),
              remove: () => removeAtom(i),
              count: blocks.length,
              setWidth: (w) => setWidth(i, w),
            };
            const url = b.kind === 'image' ? assetSrc(course, b.src) : null;
            const w = dragW?.i === i ? dragW.w : (b.w ?? 100);
            return (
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
                  <FigSlot render={figRow} b={b} i={i} tools={tools} />
                ) : (
                  <>
                    {url ? (
                      <span
                        className={`${prefix}__pic`}
                        data-testid="doc-pic"
                        data-w={w}
                        style={{ width: `${w}%` }}
                      >
                        <img src={url} alt="" draggable={false} />
                        <span
                          className={`${prefix}__handle`}
                          role="slider"
                          tabIndex={0}
                          aria-label={`Độ rộng ảnh ở khối ${i + 1} (%)`}
                          aria-valuemin={FIG_MIN_W}
                          aria-valuemax={100}
                          aria-valuenow={w}
                          data-testid="doc-pic-handle"
                          onKeyDown={(e) => {
                            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                            e.preventDefault();
                            setWidth(i, w + (e.key === 'ArrowLeft' ? -5 : 5));
                          }}
                          onPointerDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const page = docRef.current;
                            const pic = e.currentTarget.parentElement;
                            if (!page || !pic) return;
                            e.currentTarget.setPointerCapture(e.pointerId);
                            const left = pic.getBoundingClientRect().left;
                            const cs = getComputedStyle(page);
                            const k =
                              page.getBoundingClientRect().width / (page.offsetWidth || 1) || 1;
                            const full =
                              (page.clientWidth -
                                parseFloat(cs.paddingLeft) -
                                parseFloat(cs.paddingRight)) *
                              k;
                            const at = (x: number) =>
                              Math.min(
                                100,
                                Math.max(FIG_MIN_W, Math.round(((x - left) / (full || 1)) * 100)),
                              );
                            const el = e.currentTarget;
                            const onMove = (ev: PointerEvent) => setDragW({ i, w: at(ev.clientX) });
                            const onUp = (ev: PointerEvent) => {
                              el.removeEventListener('pointermove', onMove);
                              el.removeEventListener('pointerup', onUp);
                              setDragW(null);
                              setWidth(i, at(ev.clientX));
                            };
                            el.addEventListener('pointermove', onMove);
                            el.addEventListener('pointerup', onUp);
                          }}
                        />
                      </span>
                    ) : (
                      <span className={`${prefix}__chip`}>{MEDIA_NAME[b.kind]}</span>
                    )}
                    {atomTools(b, i)}
                  </>
                )}
              </li>
            );
          }
          if (b.t === 'hr')
            return (
              <li
                key={`hr${i}`}
                className={`${prefix}__atom`}
                data-kind="hr"
                data-current={cur === i ? '1' : undefined}
                onMouseDown={() => {
                  setCur(i);
                  caret.current = { i };
                }}
              >
                <hr className={`${prefix}__hr`} />
                {atomTools(b, i)}
              </li>
            );
          if (b.t === 'table') {
            const cols = b.rows[0]?.length ?? 0;
            return (
              <li
                key={`tb${i}:${b.rows.length}x${cols}`}
                className={`${prefix}__atom`}
                data-kind="table"
                data-current={cur === i ? '1' : undefined}
                onMouseDown={() => {
                  setCur(i);
                  caret.current = { i };
                }}
              >
                <table className={`${prefix}__table`} data-testid="doc-table">
                  <tbody>
                    {b.rows.map((r, y) => (
                      <tr key={y}>
                        {r.map((c, x) => (
                          <td
                            key={`${x}:${c}`}
                            className={`${prefix}__cell`}
                            data-cell={`${i}:${y}:${x}`}
                            role="textbox"
                            aria-label={`Bảng ở khối ${i + 1}, hàng ${y + 1}, cột ${x + 1}`}
                            contentEditable
                            suppressContentEditableWarning
                            onFocus={() => setCur(i)}
                            onInput={(e) => {
                              if (!onDraft) return;
                              const v = contentFromDom(e.currentTarget, theme);
                              const next = freshBlocks();
                              const t = next[i];
                              if (t?.t !== 'table' || t.rows[y]?.[x] === undefined) return;
                              next[i] = {
                                t: 'table',
                                rows: t.rows.map((row, yy) =>
                                  yy === y ? row.map((cell, xx) => (xx === x ? v : cell)) : row,
                                ),
                              };
                              queueDraft(next);
                            }}
                            onBlur={(e) => {
                              const v = contentFromDom(e.currentTarget, theme);
                              if (v === c) return;
                              patch(i, (t) =>
                                t.t === 'table' && t.rows[y]?.[x] !== undefined
                                  ? {
                                      t: 'table',
                                      rows: t.rows.map((row, yy) =>
                                        yy === y
                                          ? row.map((cell, xx) => (xx === x ? v : cell))
                                          : row,
                                      ),
                                    }
                                  : t,
                              );
                            }}
                          >
                            <RichText content={c} theme={theme} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <span className={`${prefix}__tools`}>
                  <button
                    type="button"
                    className={btn}
                    aria-label={`Thêm hàng vào bảng ở khối ${i + 1}`}
                    disabled={b.rows.length >= TABLE_MAX}
                    onClick={() => tableSize(i, 'row', 1)}
                  >
                    + Hàng
                  </button>
                  <button
                    type="button"
                    className={btn}
                    aria-label={`Bớt hàng cuối của bảng ở khối ${i + 1}`}
                    disabled={b.rows.length <= 1}
                    onClick={() => tableSize(i, 'row', -1)}
                    onBlur={() => setArmed(null)}
                  >
                    {armed === `tb:${i}:row` ? 'Bớt hàng?' : '− Hàng'}
                  </button>
                  <button
                    type="button"
                    className={btn}
                    aria-label={`Thêm cột vào bảng ở khối ${i + 1}`}
                    disabled={cols >= TABLE_MAX}
                    onClick={() => tableSize(i, 'col', 1)}
                  >
                    + Cột
                  </button>
                  <button
                    type="button"
                    className={btn}
                    aria-label={`Bớt cột cuối của bảng ở khối ${i + 1}`}
                    disabled={cols <= 1}
                    onClick={() => tableSize(i, 'col', -1)}
                    onBlur={() => setArmed(null)}
                  >
                    {armed === `tb:${i}:col` ? 'Bớt cột?' : '− Cột'}
                  </button>
                </span>
                {atomTools(b, i)}
              </li>
            );
          }
          if (b.t === 'todo')
            return (
              <li
                key={`t${i}:todo:${b.on ? 1 : 0}:${b.html}`}
                className={`${prefix}__row ${prefix}__todo`}
              >
                <button
                  type="button"
                  className={`${prefix}__check`}
                  role="checkbox"
                  aria-checked={b.on}
                  aria-label={`Đánh dấu xong mục ở khối ${i + 1}`}
                  data-testid="doc-check"
                  onClick={() => patch(i, (x) => (x.t === 'todo' ? { ...x, on: !x.on } : x))}
                >
                  {b.on ? '☑' : '☐'}
                </button>
                {textCell(b, i)}
              </li>
            );
          return (
            <li
              key={`t${i}:${b.t}:${blockText(b)}`}
              className={`${prefix}__row`}
              data-list={isList(b) ? b.t : undefined}
            >
              {isList(b) && <ListMarks prefix={prefix} kind={b.t} host={String(i)} />}
              {textCell(b, i)}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
