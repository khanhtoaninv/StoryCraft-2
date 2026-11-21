// Trình soạn nội dung dùng chung (SPEC §3, §6.12 bản 1.9): Note của Icon Note, Lesson plan và Take
// note. Mọi khối nằm liền nhau như một trang viết. Thanh cố định một hàng, toàn icon (đợt D–L 3): kiểu
// chữ, Ảnh / Audio / Video (tải lên hoặc dán link), liên kết, bảng, danh sách, checklist, khối gập,
// ngày, đường kẻ; bôi chọn chữ thì hiện thanh nổi (đậm / nghiêng / gạch chân, màu, liên kết).
// Enter ngắt đoạn, Backspace ở đầu khối gộp với khối trên. Thành phần này không biết nội dung lưu ở
// đâu: nơi dùng đưa `body`, `fresh`, `onSave`; lớp vỏ (Panel của app hay khung bài giảng) chọn bằng
// `prefix` của lớp CSS.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import type { Course } from '../core/types';
import { useSpill } from './LessonHeader';
import {
  FIG_MAX_H,
  FIG_MIN_H,
  figCrop,
  figHeight,
  hasHtml,
  insertAtCaret,
  isAtom,
  isList,
  linesToList,
  listToLines,
  mergeBack,
  mergeForward,
  newTable,
  parseDoc,
  replaceAcross,
  resizeTable,
  serializeDoc,
  splitAcross,
  splitBlock,
  TABLE_MAX,
  type DocBlock,
  type DocCaret,
  type FigBlock,
  type FigCrop,
  type FoldBlock,
  type MediaKind,
  type TableBlock,
} from './doc';
import { assetSrc } from './ObjectView';
import { figFrameCss } from './FloatView';
import { dateChip, parseRich, plainText, safeDate, safeHref, serializeRuns } from './rich';
import { applyInline, caretSplit, contentFromDom } from './richEdit';
import { RichText } from './RichText';

/** Màu chữ (theo token theme, như thanh sửa chữ của Text). */
const COLORS = ['ink', 'primary', 'secondary', 'accent', 'success', 'danger'];

/** Kiểu chữ của ô chọn (danh sách, checklist là nút riêng trên thanh). */
/** Cách mở liên kết khi xem (đồng bộ 10): cửa sổ mới (mặc định), trong app, hỏi mỗi lần. */
const LINK_OPEN: { value: string; label: string; icon: string }[] = [
  { value: 'new', label: 'cửa sổ mới', icon: '↗' },
  { value: 'app', label: 'trong app', icon: '▣' },
  { value: 'ask', label: 'hỏi mỗi lần', icon: '?' },
];
const KINDS: { value: string; label: string }[] = [
  { value: 'p', label: 'Đoạn' },
  { value: 'h1', label: 'Tiêu đề 1' },
  { value: 'h2', label: 'Tiêu đề 2' },
  { value: 'h3', label: 'Tiêu đề 3' },
];
/** Hộp chọn kiểu khối tự vẽ (Đoạn, Tiêu đề 1–3) cho trình soạn trong khung bài giảng. */
function KindPick({
  prefix,
  value,
  disabled,
  onPick,
}: {
  prefix: string;
  value: string;
  disabled: boolean;
  onPick: (kind: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpen(false);
    };
    window.addEventListener('pointerdown', off);
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('pointerdown', off);
      window.removeEventListener('keydown', key, true);
    };
  }, [open]);
  const cur = KINDS.find((k) => k.value === value) ?? KINDS[0];
  // Bấm không cướp con trỏ của vùng soạn: đổi kiểu áp cho khối đang gõ.
  const keepCaret = (e: ReactMouseEvent) => e.preventDefault();
  return (
    <span className={`${prefix}__kindbox`} ref={box}>
      <button
        type="button"
        role="combobox"
        className={`${prefix}__kind`}
        aria-label="Kiểu khối"
        aria-haspopup="listbox"
        aria-expanded={open}
        title="Kiểu chữ của khối đang gõ"
        disabled={disabled}
        onMouseDown={keepCaret}
        onClick={() => setOpen(!open)}
      >
        <span>{cur.label}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul className={`${prefix}__kindlist`} role="listbox" aria-label="Kiểu khối">
          {KINDS.map((k) => (
            <li key={k.value} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={k.value === value}
                data-kind={k.value}
                onMouseDown={keepCaret}
                onClick={() => {
                  setOpen(false);
                  onPick(k.value);
                }}
              >
                {k.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </span>
  );
}
/** Icon SVG của thanh soạn (cỡ theo chữ của thanh: 1,15em). */
const docSvg = (d: string) => (
  <svg
    viewBox="0 0 24 24"
    width="1.15em"
    height="1.15em"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);
const DOC_ICON = {
  hr: docSvg('M3 12h18M7 7h10M7 17h10'),
  table: docSvg('M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14'),
  image: docSvg('M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M8.5 9.5h.01'),
  audio: docSvg('M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11'),
  video: docSvg('M3 6h13v12H3zM16 10l5-3v10l-5-3'),
  link: docSvg(
    'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  ),
  ul: docSvg('M9 6h12M9 12h12M9 18h12M4.5 6h.01M4.5 12h.01M4.5 18h.01'),
  ol: docSvg('M10 6h11M10 12h11M10 18h11M4 4.5l1.5-.5v4M3.5 14.5c0-1.5 3-1.5 3 0 0 1-3 2-3 3.5h3'),
  todo: docSvg('M3 5h6v6H3zM4.5 8l1.2 1.2L8 7M13 8h8M3 14h6v6H3zM13 17h8'),
  fold: docSvg('M4 6h16M4 6l3 3M4 6l3-3M8 12h12M8 18h12M4 12h.01M4 18h.01'),
  date: docSvg('M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h.01M12 14h.01M16 14h.01'),
  caret: docSvg('M7 10l5 5 5-5'),
  upload: docSvg('M12 16V5M7 10l5-5 5 5M5 19h14'),
};
const MEDIA_ACCEPT: Record<MediaKind, string> = {
  image: 'image/*',
  audio: 'audio/*',
  video: 'video/*',
};
/** Danh sách dùng lần gần nhất (• hoặc 1.), nhớ trên máy. */
const LIST_KEY = 'sc.doc.list';
function lastList(): 'ul' | 'ol' {
  try {
    return localStorage.getItem(LIST_KEY) === 'ol' ? 'ol' : 'ul';
  } catch {
    return 'ul';
  }
}
function rememberList(kind: 'ul' | 'ol') {
  try {
    localStorage.setItem(LIST_KEY, kind);
  } catch {
    /* bỏ qua */
  }
}

const MEDIA_NAME: Record<FigBlock['kind'], string> = {
  image: 'Ảnh',
  video: 'Video',
  audio: 'Audio',
};
/** Tên một khối không gõ chữ (cho nhãn nút và câu hỏi xóa). */
const atomName = (b: DocBlock) =>
  b.t === 'fig'
    ? MEDIA_NAME[b.kind]
    : b.t === 'hr'
      ? 'Đường kẻ'
      : b.t === 'fold'
        ? 'Khối gập'
        : 'Bảng';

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
    // Cả trang là một vùng sửa: sự kiện `input` phát ở vùng đó, không phải ở khối.
    const page = el.closest('ol') ?? el;
    page.addEventListener('input', run);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(run);
    ro?.observe(el);
    return () => {
      page.removeEventListener('input', run);
      ro?.disconnect();
    };
  });
  return (
    <div
      className={`${prefix}__marks`}
      ref={ref}
      aria-hidden="true"
      contentEditable={false}
      data-testid="list-marks"
    >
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
/** Đặt con trỏ trong `root` sau `chars` ký tự (`<br>` tính một ký tự); quá dài thì ở cuối. */
function placeCaretAt(root: HTMLElement, chars: number) {
  const r = document.createRange();
  r.selectNodeContents(root);
  let left = chars;
  let placed = false;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walker.nextNode(); n && !placed; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) {
      const len = n.textContent?.length ?? 0;
      if (left <= len) {
        r.setStart(n, left);
        placed = true;
      } else left -= len;
    } else if ((n as Element).tagName === 'BR') {
      if (left <= 0) {
        r.setStartBefore(n);
        placed = true;
      } else left -= 1;
    }
  }
  if (!placed) r.collapse(false);
  else r.collapse(true);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(r);
}
/**
 * Ctrl / ⌘ + A trong một vùng sửa lồng (ô bảng, tiêu đề / nội dung khối gập): chỉ chọn chữ của chính vùng đó.
 * Mặc định của trình duyệt chọn cả vùng sửa gốc (cả trang) vì các vùng này nằm trong trang.
 */
function selectOwnText(e: React.KeyboardEvent<HTMLElement>): boolean {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'a') return false;
  e.preventDefault();
  const r = document.createRange();
  r.selectNodeContents(e.currentTarget);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(r);
  return true;
}
/** Việc xóa cần hỏi: cả khối, hoặc hàng / cột cuối của bảng. */
export type DocRemove = 'block' | 'row' | 'col';
export interface DocFigTools {
  move: (d: -1 | 1) => void;
  remove: () => void;
  count: number;
  /** Đặt chiều cao khung ảnh (phần trăm bề rộng trang, 10–200). */
  setHeight: (h: number) => void;
}

/** Chỗ lớp vỏ vẽ phần của mình (tay cầm chỉ dùng trong lúc bấm, không đọc lúc vẽ). */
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
  barStart,
  oneRow,
  head,
  addFile,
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
  /** Phần thêm ở đầu thanh công cụ (đợt 20: hộp nhận diện của header). */
  barStart?: ReactNode;
  /** Đợt 20: công cụ một hàng, phần thừa gom vào nút "…" (bấm để hiện hết). */
  oneRow?: boolean;
  /** Đợt 20: thanh soạn là header chung của khung bài học (đặt `data-head` trên lớp vỏ). */
  head?: boolean;
  /**
   * Tải một tệp ảnh / audio / video vào nơi lưu của lớp vỏ rồi chèn khối tại con trỏ. Không đưa =
   * nội dung không chèn ảnh / audio / video (Take note): ba nút media không hiện.
   */
  addFile?: (f: File, kind: MediaKind, at: DocCaret | null) => void;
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
  const [focusAt, setFocusAt] = useState<{ i: number; end: boolean; at?: number } | null>(null);
  const skipBlur = useRef(false);
  /** Bảng nhỏ đang mở dưới thanh: chèn media (tải lên / dán link), liên kết mới, ngày, kiểu danh sách. */
  const [pop, setPop] = useState<MediaKind | 'link' | 'date' | 'list' | null>(null);
  // Đồng bộ 10, D4.1g: bảng nhỏ neo dưới nút vừa bấm; Ảnh / Audio / Video: [Tải lên] [Link].
  const [popAt, setPopAt] = useState<number | null>(null);
  const [popLink, setPopLink] = useState(false);
  // Đồng bộ 10, D4.1d: khối Dropdown soạn trong bảng nhỏ; ngoài trang chỉ còn một dòng đã gập.
  const [foldOpen, setFoldOpen] = useState<number | null>(null);
  const [popValue, setPopValue] = useState('');
  // Đợt 20: công cụ một hàng (header Take note): phần vượt bề ngang ẩn, "…" mở hết.
  const rowRef = useRef<HTMLSpanElement>(null);
  const [more, setMore] = useState(false);
  const spill = useSpill(rowRef, more);
  const [popBad, setPopBad] = useState(false);
  const [listKind, setListKind] = useState<'ul' | 'ol'>(lastList);
  /** Thanh nổi: chỗ đặt (theo trình soạn) khi đang bôi chọn chữ; `inLink` = chữ bôi nằm trong liên kết. */
  const [float, setFloat] = useState<{
    x: number;
    y: number;
    below: boolean;
    inLink: boolean;
    /** Cách mở của liên kết đang bôi: `ask` | `app` | `new`. */
    open: string;
  } | null>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  /** Đang nhập địa chỉ liên kết: chỗ chữ đã bôi và địa chỉ đang gõ. */
  const [link, setLink] = useState<{ spot: SelSpot; url: string; bad: boolean } | null>(null);
  /** Nút xóa đang chờ bấm lần hai (khi nơi dùng không có hộp hỏi). */
  const [armed, setArmed] = useState<string | null>(null);
  /** Chiều cao khung ảnh đang kéo (chưa lưu). */
  const [dragH, setDragH] = useState<{ i: number; h: number } | null>(null);
  /** Ảnh đang căn trong khung (nháy đúp): khối và vùng căn chưa lưu. */
  const [cropping, setCropping] = useState<{ i: number; crop: FigCrop } | null>(null);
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
    // Cả trang là một vùng sửa: lấy tiêu điểm ở vùng đó rồi đặt con trỏ vào khối.
    docRef.current?.focus();
    if (focusAt.at !== undefined) {
      placeCaretAt(el, focusAt.at);
      return;
    }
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
        open: node?.closest('a')?.dataset.open ?? 'new',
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
  /** Đặt chiều cao khung ảnh: ảnh rộng hết trang, bỏ độ rộng kiểu cũ. */
  const setHeight = (i: number, h: number) =>
    patch(i, (b) => {
      if (b.t !== 'fig') return b;
      const next: FigBlock = { ...b, h: figHeight(h) ?? FIG_MIN_H };
      delete next.w;
      return next;
    });
  /** Lưu vùng căn của ảnh đang căn rồi thoát chế độ căn. */
  const endCrop = () => {
    const c = cropping;
    setCropping(null);
    if (!c) return;
    patch(c.i, (b) => {
      if (b.t !== 'fig') return b;
      const next: FigBlock = { ...b };
      const crop = figCrop(c.crop);
      if (crop) next.crop = crop;
      else delete next.crop;
      return next;
    });
  };
  /** Thêm / bớt hàng, cột cuối của bảng; bớt hàng / cột đang có chữ thì hỏi trước. */
  const tableSize = (i: number, what: 'row' | 'col', d: 1 | -1) => {
    const b = freshBlocks()[i];
    if (!b || b.t !== 'table') return;
    const run = () => patch(i, (x) => (x.t === 'table' ? resizeTable(x, what, d) : x));
    const last = what === 'row' ? (b.rows.at(-1) ?? []) : b.rows.map((r) => r.at(-1) ?? '');
    if (d === -1 && last.some(cellFilled)) void askRemove(`tb:${i}:${what}`, b, what, run);
    else run();
  };
  // ----- Cả trang là một vùng sửa (ý kiến dùng thử 17/11/2026, D4): bôi chọn, sao chép, xóa xuyên đoạn -----
  /** Chỉ số khối chữ chứa điểm `node`; null nếu điểm không nằm trong khối chữ của trang. */
  const blockAt = (node: Node | null): number | null => {
    const el = (node instanceof HTMLElement ? node : node?.parentElement)?.closest<HTMLElement>(
      '[data-block]',
    );
    if (!el || !docRef.current?.contains(el)) return null;
    const n = Number(el.dataset.block);
    return Number.isInteger(n) ? n : null;
  };
  /** Khối chữ đang đặt con trỏ (đầu vùng chọn). */
  const selBlock = () => blockAt(window.getSelection()?.anchorNode ?? null);
  /** Đọc chữ hiện có trong DOM của mọi khối chữ (trừ khối `skip`) vào bản lưu; `changed` = có khối gõ dở. */
  const readDom = (skip?: (i: number) => boolean) => {
    const next = freshBlocks();
    let changed = false;
    docRef.current?.querySelectorAll<HTMLElement>('[data-block]').forEach((el) => {
      const i = Number(el.dataset.block);
      if (skip?.(i) || !next[i] || isAtom(next[i])) return;
      const v = contentFromDom(el, theme);
      if (v !== blockText(next[i])) {
        next[i] = withText(next[i], v);
        changed = true;
      }
    });
    return { next, changed };
  };
  /** Ghi các khối chữ đã gõ dở. `leaving`: rời trang (bỏ đoạn trống cuối). */
  const flushDirty = (leaving = false, skip?: (i: number) => boolean) => {
    const { next, changed } = readDom(skip);
    if (changed || leaving) save(next, leaving);
  };
  /** Vùng bôi trải qua nhiều khối chữ: khối đầu, khối cuối, chữ trước điểm đầu và sau điểm cuối. */
  const crossSel = () => {
    const sel = window.getSelection();
    if (!docRef.current || !sel || !sel.rangeCount || sel.isCollapsed) return null;
    const r = sel.getRangeAt(0);
    const a = blockAt(r.startContainer);
    const z = blockAt(r.endContainer);
    if (a === null || z === null || a === z) return null;
    const aEl = blockEl(a);
    const zEl = blockEl(z);
    if (!aEl || !zEl) return null;
    const html = (range: Range) => {
      const d = document.createElement('div');
      d.append(range.cloneContents());
      return contentFromDom(d, theme);
    };
    const pre = document.createRange();
    pre.selectNodeContents(aEl);
    pre.setEnd(r.startContainer, r.startOffset);
    const post = document.createRange();
    post.selectNodeContents(zEl);
    post.setStart(r.endContainer, r.endOffset);
    return { s: a, e: z, before: html(pre), after: html(post) };
  };
  /** Việc nhập trên vùng bôi xuyên khối (Delete, gõ đè, Enter, dán): làm ở mô hình rồi đặt lại con trỏ. */
  const editAcross = (
    cross: NonNullable<ReturnType<typeof crossSel>>,
    kind: 'enter' | 'text',
    typed: string,
  ) => {
    const { s: a, e: z, before, after } = cross;
    flushDirty(false, (i) => i >= a && i <= z);
    const run = () => {
      skipBlur.current = true;
      const cur = freshBlocks();
      if (kind === 'enter') {
        save(splitAcross(cur, a, z, before, after));
        setFocusAt({ i: a + 1, end: false });
      } else {
        save(replaceAcross(cur, a, z, before, typed, after));
        setFocusAt({ i: a, end: false, at: plainText(before + typed).length });
      }
    };
    // Vùng bôi có cả media / bảng / khối gập nằm giữa: hỏi trước khi xóa (SPEC §8.8).
    const hidden = freshBlocks()
      .slice(a + 1, z)
      .find(isAtom);
    if (hidden) void askRemove(`across:${a}:${z}`, hidden, 'block', run);
    else run();
  };
  /** `beforeinput` của cả trang (gắn ở useEffect): chặn mặc định của trình duyệt trên vùng bôi xuyên khối. */
  const onBeforeInput = (ev: InputEvent) => {
    const t = ev.inputType;
    const destructive =
      t.startsWith('delete') ||
      t === 'insertText' ||
      t === 'insertFromPaste' ||
      t === 'insertFromDrop' ||
      t === 'insertReplacementText' ||
      t === 'insertParagraph' ||
      t === 'insertLineBreak';
    if (!destructive) return;
    const sel = window.getSelection();
    const cross = crossSel();
    if (cross) {
      ev.preventDefault();
      if (t === 'insertParagraph' || t === 'insertLineBreak') editAcross(cross, 'enter', '');
      else {
        const typed =
          t === 'insertText'
            ? (ev.data ?? '')
            : t === 'insertFromPaste' || t === 'insertFromDrop'
              ? (ev.dataTransfer?.getData('text/plain') ?? '')
              : '';
        editAcross(cross, 'text', typed);
      }
      return;
    }
    // Đầu hoặc cuối vùng bôi lọt ra ngoài khối chữ (khối media, khoảng giữa các khối): trình duyệt sẽ xóa
    // lẫn cấu trúc trang, nên không làm gì. Con trỏ đứng ngoài mọi khối chữ thì đưa về khối chữ cuối.
    if (sel && sel.rangeCount && docRef.current?.contains(sel.anchorNode)) {
      const r = sel.getRangeAt(0);
      if (blockAt(r.startContainer) === null || blockAt(r.endContainer) === null) {
        ev.preventDefault();
        if (sel.isCollapsed) {
          const all = freshBlocks();
          let last = all.length - 1;
          while (last >= 0 && isAtom(all[last])) last--;
          if (last >= 0) setFocusAt({ i: last, end: true });
        }
      }
    }
  };
  /** Phím của cả trang (đích là chính vùng sửa của trang; ô bảng, khối gập tự xử lý phím của chúng). */
  const onPageKeyDown = (e: React.KeyboardEvent<HTMLOListElement>) => {
    if (e.target !== e.currentTarget || e.nativeEvent.isComposing) return;
    const i = selBlock();
    const b = i === null ? undefined : blocks[i];
    const el = i === null ? null : blockEl(i);
    if (i === null || !b || !el || isAtom(b)) return;
    const sel = window.getSelection();
    const collapsed = !!sel && sel.isCollapsed;
    if (e.key === 'Enter' && !e.shiftKey && !isList(b) && collapsed) {
      e.preventDefault();
      const at = caretSplit(el, theme);
      if (!at) return;
      skipBlur.current = true;
      flushDirty(false, (k) => k === i);
      // Enter ở mục checklist trống: thoát checklist, về đoạn thường.
      if (b.t === 'todo' && !plainText(at.before + at.after).trim()) {
        patch(i, (x) => retype(x, 'p'));
        setFocusAt({ i, end: false });
        return;
      }
      // Enter: ngắt khối tại con trỏ, phần sau thành đoạn mới (checklist: mục mới).
      save(splitBlock(freshBlocks(), i, at.before, at.after));
      setFocusAt({ i: i + 1, end: false });
    } else if (e.key === 'Enter' && isList(b) && collapsed) {
      // Danh sách: Enter là mục mới (dòng mới trong khối).
      e.preventDefault();
      document.execCommand('insertLineBreak');
    } else if (e.key === 'Backspace' && collapsed) {
      const at = caretSplit(el, theme);
      if (!at?.atStart) return;
      // Ở đầu khối luôn chặn: mặc định của trình duyệt sẽ gộp / xóa cả khối nằm ngoài vùng sửa này.
      e.preventDefault();
      skipBlur.current = true;
      flushDirty(false, (k) => k === i);
      // Backspace ở đầu mục checklist: bỏ ô đánh dấu, về đoạn thường.
      if (b.t === 'todo') {
        const v = contentFromDom(el, theme);
        patch(i, (x) => retype(withText(x, v), 'p'));
        setFocusAt({ i, end: false });
        return;
      }
      const merged = i === 0 ? null : mergeBack(freshBlocks(), i, contentFromDom(el, theme));
      if (!merged) {
        skipBlur.current = false;
        return;
      }
      save(merged);
      setFocusAt({ i: i - 1, end: true });
    } else if (e.key === 'Delete' && collapsed) {
      const at = caretSplit(el, theme);
      if (!at || at.after !== '') return;
      // Ở cuối khối: gộp khối chữ sau vào (khối sau là media / bảng thì không làm gì).
      e.preventDefault();
      skipBlur.current = true;
      flushDirty(false, (k) => k === i);
      const cur = freshBlocks();
      cur[i] = withText(cur[i], contentFromDom(el, theme));
      const merged = mergeForward(cur, i);
      if (!merged) {
        skipBlur.current = false;
        return;
      }
      save(merged);
      setFocusAt({ i, end: false, at: plainText(at.before).length });
    } else if (e.key === 'Enter' && !collapsed) {
      // Enter trên vùng bôi trong một khối: bỏ phần bôi rồi ngắt (xuyên khối do `beforeinput` lo).
      if (crossSel()) return;
      e.preventDefault();
      const at = caretSplit(el, theme);
      if (!at) return;
      skipBlur.current = true;
      flushDirty(false, (k) => k === i);
      save(splitBlock(freshBlocks(), i, at.before, at.after));
      setFocusAt({ i: i + 1, end: false });
    }
  };
  // Chuyển sang khối chữ khác thì ghi nốt khối vừa gõ; theo dõi khối đang gõ cho ô "Kiểu khối".
  // Khối chữ lần cuối đặt con trỏ: chỉ `selectionchange` ghi vào (không đọc lại từ state, tránh đua với lần vẽ).
  const curRef = useRef<number | null>(null);
  const live = useRef<{
    flush: (skip?: (i: number) => boolean) => void;
    before: ((ev: InputEvent) => void) | null;
  }>({
    flush: () => undefined,
    before: null,
  });
  useEffect(() => {
    live.current = { flush: (skip) => flushDirty(false, skip), before: onBeforeInput };
  });
  useEffect(() => {
    const page = docRef.current;
    if (!page) return;
    const onSel = () => {
      const sel = window.getSelection();
      const i = blockAt(sel?.anchorNode ?? null);
      if (i === null || i === curRef.current) return;
      // Chuyển từ khối này sang khối khác: ghi nốt các khối gõ dở, trừ khối con trỏ vừa vào (đang gõ).
      // Lần đầu con trỏ vào trang (chưa có khối trước) thì chưa có gì để ghi.
      if (curRef.current !== null) live.current.flush((k) => k === i);
      curRef.current = i;
      setCur(i);
    };
    const before = (ev: Event) => {
      if (ev.target === page) live.current.before?.(ev as InputEvent);
    };
    document.addEventListener('selectionchange', onSel);
    page.addEventListener('beforeinput', before);
    return () => {
      document.removeEventListener('selectionchange', onSel);
      page.removeEventListener('beforeinput', before);
    };
  }, []);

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
  /** Nút trên thanh: giữ chỗ con trỏ, không lấy tiêu điểm của trang. */
  const keepBar = (e: React.MouseEvent) => {
    e.preventDefault();
    insert.keep();
  };
  const openPop = (which: NonNullable<typeof pop>, from?: HTMLElement) => {
    setPopValue('');
    setPopBad(false);
    setPopLink(false);
    const root = rootRef.current?.getBoundingClientRect();
    const b = from?.getBoundingClientRect();
    const k = root && rootRef.current?.offsetWidth ? root.width / rootRef.current.offsetWidth : 1;
    setPopAt(root && b ? (b.left - root.left) / (k || 1) : null);
    setPop(pop === which ? null : which);
  };
  /** Đổi kiểu của khối đang gõ (chữ đang gõ chưa lưu đi theo khối). */
  const setKind = (kind: string) => {
    // Khối con trỏ đang đứng: đọc thẳng vùng chọn (đồng bộ); `selectionchange` và state `cur` có thể chậm.
    const at = selBlock() ?? curRef.current ?? cur;
    if (at === null) return;
    const b = freshBlocks();
    const el = blockEl(at);
    const x = b[at] ?? blocks[at];
    if (!x || isAtom(x)) return;
    const typed = el ? withText(x, contentFromDom(el, theme)) : x;
    skipBlur.current = true;
    const next = [...b];
    next[at] = retype(typed, kind);
    save(next);
    setFocusAt({ i: at, end: true });
  };
  /** Chèn một đoạn chữ có định dạng (chip ngày, liên kết mới) tại con trỏ; không có con trỏ thì thêm đoạn mới. */
  const insertInline = (html: string) => {
    const at = caret.current;
    const b = freshBlocks();
    const x = at ? b[at.i] : undefined;
    if (!at || !x || !hasHtml(x)) return save(insertAtCaret(b, at, { t: 'p', html }));
    const before = at.before ?? x.html;
    const after = at.after ?? '';
    skipBlur.current = true;
    b[at.i] = {
      ...x,
      html: serializeRuns([...parseRich(before), ...parseRich(html), ...parseRich(after)]),
    };
    save(b);
    setFocusAt({ i: at.i, end: true });
  };
  /** Tệp vừa chọn: lớp vỏ tải vào nơi lưu rồi chèn tại chỗ con trỏ lần cuối. */
  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    const kind = e.target.dataset.file as MediaKind;
    if (f) addFile?.(f, kind, caret.current);
    e.target.value = '';
    setPop(null);
  };
  /** Bấm "Chèn" của bảng nhỏ đang mở. */
  const applyPop = () => {
    const v = popValue.trim();
    if (pop === 'date') {
      const d = safeDate(v);
      if (!d) return setPopBad(true);
      insertInline(dateChip(d));
    } else if (pop === 'link') {
      const href = safeHref(v);
      if (!href) return setPopBad(true);
      insertInline(serializeRuns([{ text: v, href }]));
    } else if (pop === 'image' || pop === 'audio' || pop === 'video') {
      const href = safeHref(v);
      if (!href || href.startsWith('mailto:')) return setPopBad(true);
      insert.insert({ t: 'fig', kind: pop, src: href });
    }
    setPop(null);
  };

  /** Bắt đầu nhập liên kết: nhớ chỗ chữ đang bôi (theo số ký tự) rồi mở ô địa chỉ. */
  const startLink = () => {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const host = (
      range.commonAncestorContainer instanceof HTMLElement
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentElement
    )?.closest<HTMLElement>('[data-block], [data-cell]');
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
    // Khối chữ không tự lấy tiêu điểm: vùng sửa là cả trang; ô bảng có vùng sửa riêng.
    (host.dataset.block !== undefined ? docRef.current : host)?.focus();
    selectChars(host, link.spot.start, link.spot.end);
    applyInline({ kind: 'link', value: href });
  };

  /** Vùng sửa chữ của khối `i` (đoạn, tiêu đề, danh sách, mục checklist). */
  const textCell = (
    b: Exclude<DocBlock, FigBlock | TableBlock | FoldBlock | { t: 'hr' }>,
    i: number,
  ) => (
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

  // Các nhóm công cụ của thanh soạn (đợt 20: bọc trong một hàng khi `oneRow`).
  const tools = (
    <>
      {prefix === 'lt-noteed' ? (
        // Trong khung bài giảng (bị thu / phóng theo khung): hộp chọn tự vẽ để danh sách cùng tỉ lệ, cùng
        // cỡ chữ với ô đang hiện; danh sách của <select> hệ thống luôn vẽ cỡ thật, to gấp nhiều lần.
        <KindPick
          prefix={prefix}
          disabled={!curBlock || isAtom(curBlock)}
          value={curBlock && KINDS.some((k) => k.value === curBlock.t) ? curBlock.t : 'p'}
          onPick={setKind}
        />
      ) : (
        <select
          className={`${prefix}__kind ${selectClass}`.trim()}
          aria-label="Kiểu khối"
          title="Kiểu chữ của khối đang gõ"
          disabled={!curBlock || isAtom(curBlock)}
          value={curBlock && KINDS.some((k) => k.value === curBlock.t) ? curBlock.t : 'p'}
          onChange={(e) => setKind(e.target.value)}
        >
          {KINDS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </select>
      )}
      {addFile && (
        <span className={`${prefix}__grp`} role="group" aria-label="Chèn ảnh, audio, video">
          {(['image', 'audio', 'video'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              className={btn}
              aria-label={`Thêm ${MEDIA_NAME[kind].toLowerCase()}`}
              aria-expanded={pop === kind}
              title={`Thêm ${MEDIA_NAME[kind].toLowerCase()}: tải lên hoặc dán link`}
              data-testid={`doc-add-${kind}`}
              onMouseDown={keepBar}
              onClick={(e) => openPop(kind, e.currentTarget)}
            >
              {DOC_ICON[kind]}
            </button>
          ))}
        </span>
      )}
      <span className={`${prefix}__grp`} role="group" aria-label="Liên kết và bảng">
        <button
          type="button"
          className={btn}
          aria-label="Liên kết"
          aria-expanded={pop === 'link'}
          title="Liên kết: bôi chọn chữ rồi bấm, hoặc bấm để chèn liên kết mới"
          data-testid="doc-add-link"
          onMouseDown={keepBar}
          onClick={() => {
            const sel = window.getSelection();
            const inPage =
              !!sel &&
              !sel.isCollapsed &&
              !!sel.rangeCount &&
              !!docRef.current?.contains(sel.getRangeAt(0).commonAncestorContainer);
            if (inPage) {
              setPop(null);
              startLink();
            } else openPop('link');
          }}
        >
          {DOC_ICON.link}
        </button>
        <button
          type="button"
          className={btn}
          data-testid="doc-add-table"
          aria-label="Thêm bảng"
          title="Thêm bảng"
          onMouseDown={keepBar}
          onClick={() => insert.insert(newTable())}
        >
          {DOC_ICON.table}
        </button>
      </span>
      <span
        className={`${prefix}__grp`}
        role="group"
        aria-label="Danh sách, checklist, khối gập, ngày"
      >
        <button
          type="button"
          className={btn}
          aria-label={listKind === 'ul' ? 'Danh sách dấu chấm' : 'Danh sách đánh số'}
          aria-pressed={!!curBlock && isList(curBlock)}
          title="Danh sách (bấm lần nữa để về đoạn thường)"
          data-testid="doc-list"
          data-list={listKind}
          disabled={!curBlock || isAtom(curBlock)}
          onMouseDown={keepBar}
          onClick={() => setKind(curBlock && isList(curBlock) ? 'p' : listKind)}
        >
          {DOC_ICON[listKind]}
        </button>
        <button
          type="button"
          className={`${btn} ${prefix}__caret`}
          aria-label="Chọn kiểu danh sách"
          aria-expanded={pop === 'list'}
          title="Chọn kiểu danh sách: dấu chấm hoặc đánh số"
          data-testid="doc-list-kind"
          onMouseDown={keepBar}
          onClick={(e) => openPop('list', e.currentTarget)}
        >
          {DOC_ICON.caret}
        </button>
        <button
          type="button"
          className={btn}
          aria-label="Checklist"
          aria-pressed={curBlock?.t === 'todo'}
          title="Checklist (bấm lần nữa để về đoạn thường)"
          data-testid="doc-todo"
          disabled={!curBlock || isAtom(curBlock)}
          onMouseDown={keepBar}
          onClick={() => setKind(curBlock?.t === 'todo' ? 'p' : 'todo')}
        >
          {DOC_ICON.todo}
        </button>
        <button
          type="button"
          className={btn}
          aria-label="Thêm khối gập (Dropdown)"
          title="Dropdown: khối có tiêu đề, bấm để xổ / gập nội dung"
          data-testid="doc-add-fold"
          onMouseDown={keepBar}
          onClick={() => {
            // Dropdown mới mở luôn bảng nhỏ để nhập (đồng bộ 10, D4.1d).
            const fold: DocBlock = { t: 'fold', title: 'Tiêu đề', body: '' };
            const at = insertAtCaret(freshBlocks(), caret.current, fold).indexOf(fold);
            insert.insert(fold);
            if (at >= 0) setFoldOpen(at);
          }}
        >
          {DOC_ICON.fold}
        </button>
        <button
          type="button"
          className={btn}
          aria-label="Thêm ngày"
          aria-expanded={pop === 'date'}
          title="Chèn ngày"
          data-testid="doc-add-date"
          onMouseDown={keepBar}
          onClick={(e) => openPop('date', e.currentTarget)}
        >
          {DOC_ICON.date}
        </button>
        <button
          type="button"
          className={btn}
          data-testid="doc-add-hr"
          aria-label="Thêm đường kẻ"
          title="Thêm đường kẻ"
          onMouseDown={keepBar}
          onClick={() => insert.insert({ t: 'hr' })}
        >
          {DOC_ICON.hr}
        </button>
      </span>
    </>
  );

  return (
    <div
      className={prefix}
      style={style}
      ref={rootRef}
      data-doc-editor
      data-head={head ? '1' : undefined}
    >
      <div
        className={`${prefix}__bar`}
        role="toolbar"
        aria-label={`Thanh soạn của ${label}`}
        data-onerow={oneRow ? '' : undefined}
        data-more={oneRow && more ? '' : undefined}
      >
        {barStart}
        {oneRow ? (
          <span className={`${prefix}__strip`} ref={rowRef}>
            {tools}
          </span>
        ) : (
          tools
        )}
        {oneRow && spill && (
          <button
            type="button"
            className={btn}
            data-testid="doc-more"
            aria-label={more ? 'Thu gọn công cụ' : 'Thêm công cụ'}
            aria-expanded={more}
            title={more ? 'Thu gọn công cụ' : 'Thêm công cụ'}
            onMouseDown={keepBar}
            onClick={() => setMore((v) => !v)}
          >
            …
          </button>
        )}
        {barEnd}
      </div>
      {/* Ô chọn tệp luôn có trong trang (ẩn) để chọn tệp xong vẫn chèn được khi bảng nhỏ đã đóng. */}
      {addFile &&
        (['image', 'audio', 'video'] as const).map((kind) => (
          <input
            key={kind}
            type="file"
            data-file={kind}
            accept={MEDIA_ACCEPT[kind]}
            hidden
            data-testid={`note-add-${kind}`}
            onChange={onFileChange}
          />
        ))}
      {pop && (
        <div
          className={`${prefix}__ins`}
          role="group"
          aria-label={
            pop === 'list'
              ? 'Kiểu danh sách'
              : pop === 'date'
                ? 'Chèn ngày'
                : pop === 'link'
                  ? 'Chèn liên kết'
                  : `Thêm ${MEDIA_NAME[pop].toLowerCase()}`
          }
          data-testid="doc-pop"
          data-pop={pop}
          data-anchored={popAt !== null ? '1' : undefined}
          style={popAt !== null ? { left: popAt } : undefined}
          onKeyDown={(e) => {
            if (e.key !== 'Escape') return;
            e.preventDefault();
            e.stopPropagation();
            setPop(null);
          }}
        >
          {pop === 'list' ? (
            (['ul', 'ol'] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={btn}
                aria-pressed={listKind === k}
                data-testid={`doc-list-${k}`}
                onMouseDown={keepDown}
                onClick={() => {
                  setListKind(k);
                  rememberList(k);
                  setPop(null);
                  setKind(k);
                }}
              >
                {DOC_ICON[k]}
                <span>{k === 'ul' ? 'Dấu chấm' : 'Đánh số'}</span>
              </button>
            ))
          ) : (
            <>
              {(pop === 'image' || pop === 'audio' || pop === 'video') && (
                <>
                  <button
                    type="button"
                    className={btn}
                    data-testid="doc-upload"
                    onClick={() =>
                      rootRef.current
                        ?.querySelector<HTMLInputElement>(`input[data-file="${pop}"]`)
                        ?.click()
                    }
                  >
                    {DOC_ICON.upload}
                    <span>Tải lên</span>
                  </button>
                  <button
                    type="button"
                    className={btn}
                    aria-pressed={popLink}
                    data-testid="doc-pop-link"
                    onClick={() => setPopLink(!popLink)}
                  >
                    {DOC_ICON.link}
                    <span>Link</span>
                  </button>
                </>
              )}
              {(popLink || (pop !== 'image' && pop !== 'audio' && pop !== 'video')) && (
                <>
                  <input
                    className={`${prefix}__url ${selectClass}`.trim()}
                    type={pop === 'date' ? 'date' : 'text'}
                    aria-label={
                      pop === 'date'
                        ? 'Ngày'
                        : pop === 'link'
                          ? 'Địa chỉ liên kết mới'
                          : `Link ${MEDIA_NAME[pop].toLowerCase()}`
                    }
                    aria-invalid={popBad}
                    placeholder={pop === 'date' ? undefined : 'Dán link: https://…'}
                    data-testid="doc-pop-input"
                    autoFocus={pop === 'date' || pop === 'link' || popLink}
                    value={popValue}
                    onChange={(e) => {
                      setPopValue(e.target.value);
                      setPopBad(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter') return;
                      e.preventDefault();
                      e.stopPropagation();
                      applyPop();
                    }}
                  />
                  <button type="button" className={btn} data-testid="doc-pop-ok" onClick={applyPop}>
                    Chèn
                  </button>
                </>
              )}
              {popBad && (
                <span className={`${prefix}__warn`} role="alert">
                  {pop === 'date' ? 'Chọn một ngày' : 'Chỉ nhận link http, https'}
                </span>
              )}
            </>
          )}
        </div>
      )}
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
                // Đồng bộ 10, D4.3c: 3 icon nhỏ viền mảnh thay ô chọn; mặc định "cửa sổ mới".
                <span
                  className={`${prefix}__open`}
                  role="radiogroup"
                  aria-label="Cách mở liên kết"
                  data-testid="doc-link-open"
                >
                  {LINK_OPEN.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      role="radio"
                      className={btn}
                      aria-checked={float.open === m.value}
                      aria-label={`Mở: ${m.label}`}
                      title={`Khi xem: ${m.label}`}
                      data-open-mode={m.value}
                      onMouseDown={keepDown}
                      onClick={() => {
                        const sel = window.getSelection();
                        const node = sel?.anchorNode;
                        const a = (
                          node instanceof HTMLElement ? node : node?.parentElement
                        )?.closest('a');
                        if (!a) return;
                        if (m.value === 'new') delete a.dataset.open;
                        else a.dataset.open = m.value;
                        setFloat({ ...float, open: m.value });
                      }}
                    >
                      {m.icon}
                    </button>
                  ))}
                </span>
              )}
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
      <ol
        className={`${prefix}__page`}
        data-testid={testId}
        ref={docRef}
        // Cả trang là một vùng sửa: bôi chọn, sao chép, xóa xuyên đoạn. Khối media, bảng, khối gập là các ô
        // không sửa được nằm trong vùng này; ô bảng và khối gập tự có vùng sửa riêng.
        contentEditable
        suppressContentEditableWarning
        onKeyDown={onPageKeyDown}
        onKeyUp={(e) => {
          if (e.target !== e.currentTarget) return;
          const i = selBlock();
          if (i !== null) keepCaret(i);
        }}
        onMouseUp={(e) => {
          if (e.target !== e.currentTarget && !(e.target as HTMLElement).closest('[data-block]'))
            return;
          const i = selBlock();
          if (i !== null) keepCaret(i);
        }}
        onInput={(e) => {
          if (e.target !== e.currentTarget || !onDraft) return;
          queueDraft(readDom().next);
          const i = selBlock();
          if (i !== null) keepCaret(i);
        }}
        onBlur={(e) => {
          if (e.target !== e.currentTarget) return;
          const i = selBlock();
          if (i !== null) keepCaret(i);
          if (skipBlur.current) return;
          // Rời trang (không sang ô bảng / khối gập trong trang) thì bỏ các đoạn trống ở cuối.
          const leaving = !docRef.current?.contains(e.relatedTarget as Node | null);
          flushDirty(leaving);
          if (leaving) curRef.current = null;
        }}
      >
        {blocks.map((b, i) => {
          if (b.t === 'fig') {
            const tools: DocFigTools = {
              move: (d) => move(i, d),
              remove: () => removeAtom(i),
              count: blocks.length,
              setHeight: (h) => setHeight(i, h),
            };
            const url = b.kind === 'image' ? assetSrc(course, b.src) : null;
            const crop = cropping?.i === i ? cropping.crop : b.crop;
            const h = dragH?.i === i ? dragH.h : b.h;
            const framed = h ? figFrameCss({ h, crop }) : null;
            const inCrop = cropping?.i === i;
            /** Bề rộng trang (px màn hình) và tỉ lệ thu phóng của trang. */
            const pageMetrics = () => {
              const page = docRef.current;
              if (!page) return null;
              const cs = getComputedStyle(page);
              const k = page.getBoundingClientRect().width / (page.offsetWidth || 1) || 1;
              const full =
                (page.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) * k;
              return { full: full || 1 };
            };
            return (
              <li
                key={`f${i}:${b.src}`}
                className={`${prefix}__fig`}
                contentEditable={false}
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
                        data-h={h ?? undefined}
                        data-crop={inCrop ? '1' : undefined}
                        tabIndex={inCrop ? 0 : undefined}
                        title={inCrop ? undefined : 'Nháy đúp để căn ảnh trong khung'}
                        style={framed ? framed.frame : { width: `${b.w ?? 100}%` }}
                        onDoubleClick={(e) => {
                          if (inCrop) return;
                          // Ảnh kiểu cũ (chưa có chiều cao): lấy chiều cao đang hiển thị làm khung.
                          if (!b.h) {
                            const m = pageMetrics();
                            const r = e.currentTarget.getBoundingClientRect();
                            if (m) setHeight(i, (r.height / m.full) * 100);
                          }
                          setCropping({ i, crop: b.crop ?? { zoom: 1, cx: 50, cy: 50 } });
                        }}
                        onKeyDown={(e) => {
                          if (!inCrop || (e.key !== 'Escape' && e.key !== 'Enter')) return;
                          e.preventDefault();
                          e.stopPropagation();
                          endCrop();
                        }}
                        onWheel={(e) => {
                          if (!inCrop || !cropping) return;
                          const zoom = Math.min(
                            4,
                            Math.max(1, cropping.crop.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)),
                          );
                          setCropping({ i, crop: { ...cropping.crop, zoom } });
                        }}
                        onPointerDown={(e) => {
                          if (!inCrop || !cropping) return;
                          e.preventDefault();
                          const el = e.currentTarget;
                          el.focus();
                          el.setPointerCapture(e.pointerId);
                          const box = el.getBoundingClientRect();
                          const start = { x: e.clientX, y: e.clientY, c: cropping.crop };
                          const at = (ev: PointerEvent): FigCrop => ({
                            zoom: start.c.zoom,
                            cx: Math.min(
                              100,
                              Math.max(
                                0,
                                start.c.cx -
                                  ((ev.clientX - start.x) / box.width / start.c.zoom) * 100,
                              ),
                            ),
                            cy: Math.min(
                              100,
                              Math.max(
                                0,
                                start.c.cy -
                                  ((ev.clientY - start.y) / box.height / start.c.zoom) * 100,
                              ),
                            ),
                          });
                          const onMove = (ev: PointerEvent) => setCropping({ i, crop: at(ev) });
                          const onUp = () => {
                            el.removeEventListener('pointermove', onMove);
                            el.removeEventListener('pointerup', onUp);
                          };
                          el.addEventListener('pointermove', onMove);
                          el.addEventListener('pointerup', onUp);
                        }}
                      >
                        <img src={url} alt="" draggable={false} style={framed?.img} />
                        {inCrop && cropping ? (
                          <span
                            className={`${prefix}__croptools`}
                            role="toolbar"
                            aria-label={`Căn ảnh ở khối ${i + 1}`}
                            data-testid="doc-crop"
                            onPointerDown={(e) => e.stopPropagation()}
                            onDoubleClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="range"
                              aria-label="Thu phóng ảnh"
                              title="Thu phóng (cuộn chuột trên ảnh cũng được)"
                              min={1}
                              max={4}
                              step={0.05}
                              value={cropping.crop.zoom}
                              data-testid="doc-crop-zoom"
                              onChange={(e) =>
                                setCropping({
                                  i,
                                  crop: { ...cropping.crop, zoom: Number(e.target.value) },
                                })
                              }
                            />
                            <button
                              type="button"
                              className={btn}
                              data-testid="doc-crop-fit"
                              title="Khung theo đúng tỉ lệ ảnh, không cắt"
                              onClick={(e) => {
                                const img =
                                  e.currentTarget.parentElement?.parentElement?.querySelector(
                                    'img',
                                  );
                                const ratio =
                                  img?.naturalWidth && img.naturalHeight
                                    ? (img.naturalHeight / img.naturalWidth) * 100
                                    : null;
                                setCropping(null);
                                patch(i, (x) => {
                                  if (x.t !== 'fig') return x;
                                  const next: FigBlock = {
                                    ...x,
                                    h: figHeight(ratio ?? x.h) ?? FIG_MIN_H,
                                  };
                                  delete next.w;
                                  delete next.crop;
                                  return next;
                                });
                              }}
                            >
                              Vừa ảnh
                            </button>
                            <button
                              type="button"
                              className={btn}
                              data-testid="doc-crop-done"
                              onClick={endCrop}
                            >
                              Xong
                            </button>
                          </span>
                        ) : (
                          <span
                            className={`${prefix}__handle`}
                            role="slider"
                            tabIndex={0}
                            aria-orientation="vertical"
                            aria-label={`Chiều cao ảnh ở khối ${i + 1} (% bề rộng trang)`}
                            aria-valuemin={FIG_MIN_H}
                            aria-valuemax={FIG_MAX_H}
                            aria-valuenow={h ?? 0}
                            title="Kéo để đổi chiều cao ảnh"
                            data-testid="doc-pic-handle"
                            onDoubleClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => {
                              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
                              e.preventDefault();
                              const m = pageMetrics();
                              const pic = e.currentTarget.parentElement;
                              const now =
                                h ??
                                (m && pic
                                  ? (pic.getBoundingClientRect().height / m.full) * 100
                                  : 56);
                              setHeight(i, now + (e.key === 'ArrowUp' ? -5 : 5));
                            }}
                            onPointerDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const pic = e.currentTarget.parentElement;
                              const m = pageMetrics();
                              if (!m || !pic) return;
                              e.currentTarget.setPointerCapture(e.pointerId);
                              const top = pic.getBoundingClientRect().top;
                              const at = (y: number) =>
                                Math.min(
                                  FIG_MAX_H,
                                  Math.max(FIG_MIN_H, Math.round(((y - top) / m.full) * 100)),
                                );
                              const el = e.currentTarget;
                              const onMove = (ev: PointerEvent) =>
                                setDragH({ i, h: at(ev.clientY) });
                              const onUp = (ev: PointerEvent) => {
                                el.removeEventListener('pointermove', onMove);
                                el.removeEventListener('pointerup', onUp);
                                setDragH(null);
                                setHeight(i, at(ev.clientY));
                              };
                              el.addEventListener('pointermove', onMove);
                              el.addEventListener('pointerup', onUp);
                            }}
                          />
                        )}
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
          if (b.t === 'fold')
            return (
              <li
                key={`fold${i}`}
                className={`${prefix}__atom`}
                contentEditable={false}
                data-kind="fold"
                data-current={cur === i ? '1' : undefined}
                onMouseDown={() => {
                  setCur(i);
                  caret.current = { i };
                }}
              >
                <button
                  type="button"
                  className={`${prefix}__foldrow`}
                  data-testid="doc-fold-row"
                  aria-expanded={foldOpen === i}
                  title="Bấm để sửa Dropdown"
                  onClick={() => setFoldOpen(foldOpen === i ? null : i)}
                >
                  <span aria-hidden="true">▸</span>
                  <RichText content={b.title || 'Tiêu đề'} theme={theme} />
                </button>
                {foldOpen === i && (
                  <div
                    className={`${prefix}__fold ${prefix}__foldpop`}
                    data-testid="doc-fold-edit"
                    role="dialog"
                    aria-label="Sửa Dropdown"
                    onKeyDown={(e) => {
                      if (e.key !== 'Escape') return;
                      e.preventDefault();
                      e.stopPropagation();
                      (document.activeElement as HTMLElement | null)?.blur();
                      setFoldOpen(null);
                    }}
                  >
                    <button
                      type="button"
                      className={`${btn} ${prefix}__foldclose`}
                      aria-label="Đóng"
                      data-testid="doc-fold-close"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        (document.activeElement as HTMLElement | null)?.blur();
                        setFoldOpen(null);
                      }}
                    >
                      ✕
                    </button>
                    {(['title', 'body'] as const).map((part) => (
                      <div
                        key={part}
                        className={`${prefix}__fold${part}`}
                        data-fold={`${i}:${part}`}
                        data-placeholder={part === 'title' ? 'Tiêu đề' : 'Nội dung khi xổ ra…'}
                        data-empty={!plainText(b[part]).trim() ? '1' : undefined}
                        role="textbox"
                        aria-multiline={part === 'body'}
                        aria-label={`${part === 'title' ? 'Tiêu đề' : 'Nội dung'} khối gập ở khối ${i + 1}`}
                        contentEditable
                        suppressContentEditableWarning
                        onFocus={() => setCur(i)}
                        onKeyDown={(e) => {
                          if (selectOwnText(e)) return;
                          // Tiêu đề một dòng: Enter xuống phần nội dung.
                          if (part !== 'title' || e.key !== 'Enter') return;
                          e.preventDefault();
                          (e.currentTarget.nextElementSibling as HTMLElement | null)?.focus();
                        }}
                        onBlur={(e) => {
                          const v = contentFromDom(e.currentTarget, theme);
                          if (v === b[part]) return;
                          patch(i, (x) => (x.t === 'fold' ? { ...x, [part]: v } : x));
                        }}
                      >
                        <RichText key={b[part]} content={b[part]} theme={theme} />
                      </div>
                    ))}
                  </div>
                )}
                {atomTools(b, i)}
              </li>
            );
          if (b.t === 'hr')
            return (
              <li
                key={`hr${i}`}
                className={`${prefix}__atom`}
                data-kind="hr"
                contentEditable={false}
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
                contentEditable={false}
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
                            onKeyDown={selectOwnText}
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
                  contentEditable={false}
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
