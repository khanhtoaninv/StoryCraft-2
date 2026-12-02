// Ô soạn bài đọc của Reading (SPEC §11.7): gõ trực tiếp, định dạng B, I, U, H1–H3, màu theo theme, đánh `[x]` Từ
// ẩn và `[[x]]` Từ mới. Dữ liệu là danh sách đoạn (`readingKit.ts`); mọi thao tác định dạng tính trên dữ liệu rồi
// vẽ lại, gõ chữ thì đọc lại từ ô. Ảnh minh họa hiện ngay giữa các đoạn: mỗi ảnh một nút giữ chỗ không sửa chữ được,
// React vẽ ảnh vào đó nên phím, dán trong ảnh và chú thích không lọt vào ô soạn.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  blockText,
  formatRange,
  IMAGES_MAX,
  insertText,
  normalizeBlocks,
  picturesInOrder,
  setHeading,
  TEXT_COLORS,
  toggleMark,
  type Block,
  type Mark,
  type Picture,
  type Pos,
  type Run,
  type Sel,
} from '../core/readingKit';
import { escapeHtml } from '../core/richText';
import { colorOf, DEFAULT_THEME } from '../lecture/theme';
import { toast } from '../ui/overlay';
import { afterAt, blockNodes, isHolder } from './readingDom';
import { ReadingPop } from './ReadingPop';

export const COLOR_NAME: Record<(typeof TEXT_COLORS)[number], string> = {
  accent: 'Màu nhấn',
  success: 'Xanh lá',
  danger: 'Đỏ',
  secondary: 'Màu phụ',
  muted: 'Xám',
};

const runHtml = (r: Run) => {
  let out = escapeHtml(r.t);
  if (r.u) out = `<u>${out}</u>`;
  if (r.i) out = `<i>${out}</i>`;
  if (r.b) out = `<b>${out}</b>`;
  return r.c
    ? `<span data-c="${r.c}" style="color:${colorOf(DEFAULT_THEME, r.c)}">${out}</span>`
    : out;
};
const htmlOf = (blocks: Block[]) =>
  (blocks.length ? blocks : [{ runs: [] } as Block])
    .map((b) => {
      const tag = b.h ? `h${b.h}` : 'p';
      return `<${tag}>${b.runs.map(runHtml).join('') || '<br>'}</${tag}>`;
    })
    .join('');

const clean = (t: string) => t.replace(/\u00a0/g, ' ').replace(/[\r\n]+/g, ' ');

/** Đọc lại danh sách đoạn từ ô soạn. */
function parse(root: HTMLElement): Block[] {
  const out: Block[] = [];
  blockNodes(root).forEach((node) => {
    if (!(node instanceof Element)) {
      const t = clean(node.textContent ?? '');
      if (t) out.push({ runs: [{ t }] });
      return;
    }
    const level = /^H([1-3])$/.exec(node.tagName)?.[1];
    const runs: Run[] = [];
    const walk = (n: Node, style: Omit<Run, 't'>) => {
      if (!(n instanceof Element)) {
        const t = clean(n.textContent ?? '');
        if (t) runs.push({ t, ...style });
        return;
      }
      const next = { ...style };
      if (n.tagName === 'B' || n.tagName === 'STRONG') next.b = true;
      if (n.tagName === 'I' || n.tagName === 'EM') next.i = true;
      if (n.tagName === 'U') next.u = true;
      const c = n.getAttribute('data-c');
      if (c) next.c = c;
      n.childNodes.forEach((x) => walk(x, next));
    };
    node.childNodes.forEach((x) => walk(x, {}));
    out.push(level ? { h: Number(level) as 1 | 2 | 3, runs } : { runs });
  });
  return normalizeBlocks(out);
}

/** Vị trí (đoạn, ký tự) của một điểm trong ô; điểm ở chỗ ảnh tính là cuối đoạn đứng trước. */
function posOf(root: HTMLElement, node: Node, offset: number): Pos {
  const kids = blockNodes(root);
  const endOf = (n: number): Pos =>
    n <= 0 ? { block: 0, at: 0 } : { block: n - 1, at: kids[n - 1]?.textContent?.length ?? 0 };
  const blocksBefore = (i: number) =>
    [...root.childNodes].slice(0, i).filter((x) => !isHolder(x)).length;
  if (node === root) {
    const child = root.childNodes[offset];
    if (!child || isHolder(child)) return endOf(blocksBefore(offset));
    return { block: blocksBefore(offset), at: 0 };
  }
  const top = [...root.childNodes].findIndex((k) => k.contains(node));
  if (top < 0) return { block: 0, at: 0 };
  const block = blocksBefore(top);
  if (isHolder(root.childNodes[top])) return endOf(block);
  const r = document.createRange();
  r.selectNodeContents(root.childNodes[top]);
  r.setEnd(node, offset);
  return { block, at: r.toString().length };
}

function selectionIn(root: HTMLElement): Sel | null {
  const s = window.getSelection();
  if (!s?.rangeCount) return null;
  const r = s.getRangeAt(0);
  if (!root.contains(r.startContainer) || !root.contains(r.endContainer)) return null;
  return {
    from: posOf(root, r.startContainer, r.startOffset),
    to: posOf(root, r.endContainer, r.endOffset),
  };
}

function select(root: HTMLElement, sel: Sel) {
  const point = (p: Pos): [Node, number] => {
    const kids = blockNodes(root);
    const el = kids[Math.min(p.block, kids.length - 1)];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let left = p.at;
    let last: Node | null = null;
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const len = n.textContent?.length ?? 0;
      if (left <= len) return [n, left];
      left -= len;
      last = n;
    }
    return last ? [last, last.textContent?.length ?? 0] : [el, 0];
  };
  const r = document.createRange();
  r.setStart(...point(sel.from));
  r.setEnd(...point(sel.to));
  const s = window.getSelection();
  s?.removeAllRanges();
  s?.addRange(r);
}

/** Kiểu của chữ đang chọn: B, I, U sáng khi cả vùng chọn đều có; màu: theo vùng chọn, "mixed" khi lẫn. */
interface Look {
  b: boolean;
  i: boolean;
  u: boolean;
  c: string | null | 'mixed';
  h: number;
}
function lookOf(blocks: Block[], sel: Sel): Look {
  const look: Look = { b: true, i: true, u: true, c: null, h: 0 };
  let seen = false;
  let colors: (string | null)[] = [];
  const last = Math.min(sel.to.block, blocks.length - 1);
  for (let n = sel.from.block; n <= last; n++) {
    const b = blocks[n];
    if (n === sel.from.block) look.h = b.h ?? 0;
    else if ((b.h ?? 0) !== look.h) look.h = -1;
    let at = 0;
    for (const r of b.runs) {
      const from = n === sel.from.block ? sel.from.at : 0;
      const to = n === sel.to.block ? sel.to.at : Infinity;
      const lo = Math.max(at, from);
      const hi = Math.min(at + r.t.length, to);
      at += r.t.length;
      if (hi <= lo) continue;
      seen = true;
      look.b &&= !!r.b;
      look.i &&= !!r.i;
      look.u &&= !!r.u;
      colors.push(r.c ?? null);
    }
  }
  if (!seen) return { b: false, i: false, u: false, c: null, h: look.h };
  colors = [...new Set(colors)];
  look.c = colors.length === 1 ? colors[0] : 'mixed';
  return look;
}

const collapsed = (s: Sel) => s.from.block === s.to.block && s.from.at === s.to.at;
const caret = (p: Pos): Sel => ({ from: p, to: p });

/** Vùng chọn qua nhiều đoạn hoặc chạm ảnh: để trình duyệt tự sửa thì mất ảnh, nên app tự sửa. */
function crosses(root: HTMLElement, sel: Sel): boolean {
  const r = window.getSelection()!.getRangeAt(0);
  if (r.startContainer === root || r.endContainer === root) return true;
  if (r.collapsed) return false;
  return (
    sel.from.block !== sel.to.block ||
    [...root.children].some((k) => isHolder(k) && r.intersectsNode(k))
  );
}

/** Bấm ba lần chọn cả đoạn kéo tới đầu đoạn sau: tính tới cuối đoạn đang chọn. */
function trimmed(blocks: Block[], sel: Sel): Sel {
  const { from, to } = sel;
  if (to.at > 0 || to.block <= from.block) return sel;
  const block = to.block - 1;
  return { from, to: { block, at: blockText(blocks[block]).length } };
}

/** Nút giữ chỗ của một ảnh: React vẽ ảnh vào đây, ô soạn đặt nút vào đúng chỗ giữa các đoạn. */
function Holder({
  id,
  mount,
  children,
}: {
  id: string;
  mount: (id: string, node: HTMLElement) => () => void;
  children: ReactNode;
}) {
  const [node] = useState(() => {
    const el = document.createElement('div');
    el.className = 'rd-holder';
    el.setAttribute('contenteditable', 'false');
    el.dataset.pic = id;
    return el;
  });
  useLayoutEffect(() => mount(id, node), [id, mount, node]);
  return createPortal(children, node);
}

/** Một nút của thanh định dạng. */
function Tool({
  id,
  label,
  extra = '',
  lit,
  off,
  run,
  children,
}: {
  /** Đang áp dụng cho chữ được chọn. */
  lit?: boolean;
  id: string;
  label: string;
  extra?: string;
  off: boolean;
  run: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`rd-tool ${extra}`}
      aria-pressed={lit === undefined ? undefined : lit}
      aria-label={label}
      title={label}
      disabled={off}
      data-testid={`reading-fmt-${id}`}
      // Giữ vùng đang chọn trong ô.
      onMouseDown={(e) => e.preventDefault()}
      onClick={run}
    >
      {children}
    </button>
  );
}

export function ReadingRich({
  blocks,
  disabled,
  onChange,
  allow,
  images,
  picture,
  onPicture,
  onFiles,
  quick = false,
  onCaret,
}: {
  /** Menu nhanh: thanh định dạng chỉ hiện (nổi trên chữ) khi đang bôi chọn, nút sáng theo chữ đang chọn. */
  quick?: boolean;
  /** Con trỏ (đầu vùng chọn) đổi chỗ trong ô; null: ra khỏi ô. */
  onCaret?: (at: Pos | null) => void;
  /** Ảnh minh họa của bài. */
  images: Picture[];
  /** Phần vẽ của một ảnh trong ô; `n` đếm từ 1. */
  picture: (p: Picture, n: number) => ReactNode;
  /** "Chèn ảnh" dưới đoạn đang có con trỏ. */
  onPicture: (after: number) => void;
  /** Dán hoặc thả tệp vào bài: chèn dưới `after` đoạn. */
  onFiles: (files: File[], after: number) => void;
  blocks: Block[];
  disabled: boolean;
  onChange: (next: Block[], drop?: string[]) => void;
  /** Hỏi trước khi áp một lần đánh dấu (giới hạn số từ, bỏ dòng từ mới đã có nội dung). */
  allow: (next: Block[]) => Promise<string[] | null>;
}) {
  const root = useRef<HTMLDivElement>(null);
  /** Menu nhanh: chỗ đặt (theo ô ngoài, đơn vị chưa thu) và kiểu chữ đang chọn. */
  const [pill, setPill] = useState<{ x: number; y: number; look: Look } | null>(null);
  const tools = useRef<HTMLDivElement>(null);
  // Thanh không tràn ra ngoài màn: dời vào theo bề rộng thật của thanh.
  useLayoutEffect(() => {
    const el = tools.current;
    if (!el || !pill) return;
    const half = el.offsetWidth / 2 + 8;
    el.style.left = `${Math.min(Math.max(pill.x, half), window.innerWidth - half)}px`;
  }, [pill]);
  const caretCb = useRef(onCaret);
  useEffect(() => {
    caretCb.current = onCaret;
  });
  useEffect(() => {
    const on = () => {
      const el = root.current;
      if (!el) return;
      const sel = selectionIn(el);
      caretCb.current?.(sel ? sel.from : null);
      if (!quick) return;
      const r = window.getSelection()?.rangeCount ? window.getSelection()!.getRangeAt(0) : null;
      if (!sel || !r || collapsed(sel)) return setPill(null);
      // Menu nhanh nằm ngoài khung dạy (không bị thu), đặt theo tọa độ màn.
      const at = r.getBoundingClientRect();
      setPill({ x: at.left + at.width / 2, y: at.top, look: lookOf(parse(el), sel) });
    };
    document.addEventListener('selectionchange', on);
    return () => document.removeEventListener('selectionchange', on);
  }, [quick]);
  /** Vùng chọn đặt lại sau khi vẽ. */
  const after = useRef<Sel | null>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    if (
      blockNodes(el).length &&
      JSON.stringify(parse(el)) === JSON.stringify(normalizeBlocks(blocks))
    )
      return;
    el.innerHTML = htmlOf(blocks);
    if (after.current) {
      el.focus();
      select(el, after.current);
      after.current = null;
    }
  }, [blocks]);

  const holders = useRef(new Map<string, HTMLElement>());
  const mount = useCallback((id: string, node: HTMLElement) => {
    const map = holders.current;
    map.set(id, node);
    return () => {
      map.delete(id);
      // Gỡ sau: StrictMode chạy lại hiệu ứng ngay (gắn lại cùng nút), gỡ liền thì ảnh vừa thêm biến khỏi ô.
      queueMicrotask(() => {
        if (map.get(id) !== node) node.remove();
      });
    };
  }, []);
  const ordered = picturesInOrder(images);
  // Đặt ảnh vào đúng chỗ. Chỉ chuyển nút giữ chỗ, không đụng đoạn văn nên con trỏ ở nguyên.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const paragraphs = blockNodes(el);
    for (let after = 0; after <= paragraphs.length; after++) {
      let next: ChildNode | null = paragraphs[after] ?? null;
      const row = ordered.filter((p) => Math.min(p.after, paragraphs.length) === after);
      for (let i = row.length - 1; i >= 0; i--) {
        const node = holders.current.get(row[i].id);
        if (!node) continue;
        if (node.parentNode !== el || node.nextSibling !== next) {
          // Chuyển nút làm mất tiêu điểm: đặt lại cho ảnh đang thao tác bằng phím.
          const focus = document.activeElement;
          const held = focus instanceof HTMLElement && node.contains(focus) ? focus : null;
          el.insertBefore(node, next);
          if (held) {
            held.focus({ preventScroll: true });
            node.scrollIntoView({ block: 'nearest' });
          }
        }
        next = node;
      }
    }
  });

  /** Dữ liệu đang hiện và vùng chọn; chưa bấm vào ô thì null. */
  const read = () => {
    const el = root.current;
    if (!el || disabled) return null;
    const sel = selectionIn(el);
    if (!sel) {
      toast('Bấm vào bài đọc, bôi chọn chữ rồi bấm nút.', 'warn');
      return null;
    }
    const now = parse(el);
    return { now: now.length ? now : [{ runs: [] }], sel };
  };
  const apply = (next: Block[], sel: Sel, drop?: string[]) => {
    after.current = sel;
    onChange(next, drop);
  };
  const inline = (what: 'b' | 'i' | 'u' | { c: string | null }) => {
    const got = read();
    if (!got) return;
    if (collapsed(got.sel)) return toast('Bôi chọn chữ trước.', 'warn');
    apply(formatRange(got.now, got.sel, what), got.sel);
  };
  const heading = (h: 1 | 2 | 3) => {
    const got = read();
    if (got) apply(setHeading(got.now, got.sel, h), got.sel);
  };
  const mark = async (kind: Mark['kind']) => {
    const got = read();
    if (!got) return;
    const out = toggleMark(got.now, got.sel, kind);
    if ('error' in out) return toast(out.error, 'warn');
    const drop = await allow(out.blocks);
    if (drop) apply(out.blocks, out.sel, drop);
  };
  const put = (text: string) => {
    const got = read();
    if (!got) return;
    const out = insertText(got.now, got.sel, text);
    apply(out.blocks, caret(out.at));
  };

  const cut = (now: Block[], from: Pos, to: Pos, text = '') => {
    const out = insertText(now, { from, to }, text);
    apply(out.blocks, caret(out.at));
  };
  /** Xóa lùi / xóa tới ở mép đoạn: gộp hai đoạn (ảnh ở giữa được giữ). true: đã xử lý. */
  const edge = (el: HTMLElement, sel: Sel, back: boolean) => {
    const now = parse(el);
    const { block, at } = sel.from;
    if (back ? at > 0 : at < blockText(now[block] ?? { runs: [] }).length) return false;
    if (back && block > 0)
      cut(now, { block: block - 1, at: blockText(now[block - 1]).length }, sel.from);
    else if (!back && now[block + 1]) cut(now, sel.from, { block: block + 1, at: 0 });
    // Mép đầu, cuối bài: không làm gì, tránh trình duyệt xóa ảnh đứng đó.
    return true;
  };
  /** Dữ liệu và vùng cần sửa khi vùng chọn đi qua nhiều đoạn. */
  const wide = (el: HTMLElement, sel: Sel) => {
    const parsed = parse(el);
    const now: Block[] = parsed.length ? parsed : [{ runs: [] }];
    return { now, ...trimmed(now, sel) };
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'b' || k === 'i' || k === 'u')) {
      e.preventDefault();
      return inline(k);
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      return put('\n');
    }
    if (e.key !== 'Backspace' && e.key !== 'Delete') return;
    const el = e.currentTarget;
    const sel = selectionIn(el);
    if (!sel) return;
    if (!collapsed(sel)) {
      if (!crosses(el, sel)) return;
      e.preventDefault();
      const all = wide(el, sel);
      return cut(all.now, all.from, all.to);
    }
    // Con trỏ đứng ngoài đoạn văn (cạnh ảnh): đưa vào đoạn trước, tránh trình duyệt xóa ảnh.
    if (window.getSelection()?.getRangeAt(0).startContainer === el) {
      e.preventDefault();
      return select(el, sel);
    }
    if (edge(el, sel, e.key === 'Backspace')) e.preventDefault();
  };

  // Gõ đè, xóa qua menu hoặc bàn phím cảm ứng không đi qua phím: chặn ở `beforeinput`.
  const before = useRef<(e: InputEvent) => void>(() => {});
  useEffect(() => {
    before.current = (e) => {
      const el = root.current;
      // Ô chú thích của ảnh nằm trong ô soạn nhưng tự lo chữ của nó.
      if (!el || disabled || e.target !== el) return;
      const sel = selectionIn(el);
      if (!sel) return;
      const gone = e.inputType.startsWith('delete');
      if (crosses(el, sel)) {
        e.preventDefault();
        const newline = e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak';
        const typed = e.inputType.startsWith('insert')
          ? (e.data ?? e.dataTransfer?.getData('text/plain') ?? '')
          : '';
        const text = newline ? '\n' : typed;
        if (!gone && !text) return;
        const all = wide(el, sel);
        cut(all.now, all.from, all.to, text);
      } else if (gone && collapsed(sel) && edge(el, sel, e.inputType.endsWith('Backward')))
        e.preventDefault();
    };
  });
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const on = (e: InputEvent) => before.current(e);
    el.addEventListener('beforeinput', on);
    return () => el.removeEventListener('beforeinput', on);
  }, []);

  /** Cắt vùng chạm ảnh: chép chữ rồi tự xóa. */
  const onCut = (e: ClipboardEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const sel = selectionIn(el);
    if (!sel || window.getSelection()?.isCollapsed || !crosses(el, sel)) return;
    e.preventDefault();
    const { now, from, to } = wide(el, sel);
    const text = now
      .slice(from.block, to.block + 1)
      .map((b, i) =>
        blockText(b).slice(i === 0 ? from.at : 0, from.block + i === to.block ? to.at : undefined),
      )
      .join('\n');
    e.clipboardData.setData('text/plain', text);
    cut(now, from, to);
  };
  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    // Có chữ thì chỉ lấy chữ; chỉ có ảnh thì chèn ảnh.
    const text = e.clipboardData.getData('text/plain');
    if (text) return put(text);
    const files = [...e.clipboardData.files];
    if (!files.length) return;
    const got = read();
    if (got) onFiles(files, got.sel.to.block + 1);
  };
  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    // Chữ kéo thả không nhận; tệp thì chèn dưới đoạn đang ở dưới con trỏ.
    e.preventDefault();
    const el = root.current;
    const files = [...e.dataTransfer.files];
    if (el && !disabled && files.length) onFiles(files, afterAt(el, e.clientY));
  };

  /** Menu nhanh vẽ ra ngoài khung dạy (không bị thu theo khung). */
  const wrapTools = (node: ReactNode) => (quick ? createPortal(node, document.body) : node);
  return (
    <div
      className={quick ? 'rd-rich rd-rich--quick' : 'rd-rich'}
      // Đặt ở lớp ngoài để thả tệp lên một ảnh cũng nhận.
      onDragOver={(e) => e.dataTransfer.types.includes('Files') && e.preventDefault()}
      onDrop={onDrop}
    >
      {wrapTools(
        <div
          ref={tools}
          className={quick ? 'rd-tools rd-tools--quick' : 'rd-tools'}
          role="toolbar"
          aria-label="Trình bày bài đọc"
          hidden={quick && !pill}
          style={quick && pill ? { top: pill.y } : undefined}
          // Bấm vào thanh không làm mất vùng đang chọn.
          onMouseDown={quick ? (e) => e.preventDefault() : undefined}
        >
          <Tool
            id="b"
            label="Đậm"
            extra="rd-tool--b"
            lit={pill?.look.b}
            off={disabled}
            run={() => inline('b')}
          >
            B
          </Tool>
          <Tool
            id="i"
            label="Nghiêng"
            extra="rd-tool--i"
            lit={pill?.look.i}
            off={disabled}
            run={() => inline('i')}
          >
            I
          </Tool>
          <Tool
            id="u"
            label="Gạch chân"
            extra="rd-tool--u"
            lit={pill?.look.u}
            off={disabled}
            run={() => inline('u')}
          >
            U
          </Tool>
          <span className="rd-tools__line" />
          {([1, 2, 3] as const).map((h) => (
            <Tool
              key={h}
              id={`h${h}`}
              label={`Tiêu đề ${h}`}
              lit={pill?.look.h === h}
              off={disabled}
              run={() => heading(h)}
            >
              H{h}
            </Tool>
          ))}
          <ReadingPop
            name="Màu chữ"
            face={
              quick ? (
                <>
                  <span
                    className="rd-dot"
                    style={{
                      background:
                        pill?.look.c && pill.look.c !== 'mixed'
                          ? colorOf(DEFAULT_THEME, pill.look.c)
                          : 'currentColor',
                    }}
                  />
                  ▾
                </>
              ) : (
                'Màu ▾'
              )
            }
            button={{
              className: 'rd-tool',
              disabled,
              'data-testid': 'reading-fmt-color',
              // Giữ vùng đang chọn trong ô.
              onMouseDown: (e) => e.preventDefault(),
            }}
          >
            {(close) => (
              <span className="rd-colors">
                {TEXT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="rd-color"
                    aria-label={COLOR_NAME[c]}
                    title={COLOR_NAME[c]}
                    data-testid={`reading-color-${c}`}
                    style={{ background: colorOf(DEFAULT_THEME, c) }}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      inline({ c });
                      close();
                    }}
                  />
                ))}
                <Tool
                  id="color-none"
                  label="Màu mặc định"
                  off={disabled}
                  run={() => {
                    inline({ c: null });
                    close();
                  }}
                >
                  Bỏ màu
                </Tool>
              </span>
            )}
          </ReadingPop>
          <span className="rd-tools__line" />
          <Tool
            id="hidden"
            label="Từ ẩn"
            extra="rd-tool--mark"
            off={disabled}
            run={() => void mark('hidden')}
          >
            [x] Từ ẩn
          </Tool>
          <span className="rd-tools__line" />
          <Tool
            id="vocab"
            label="Từ mới"
            extra="rd-tool--mark"
            off={disabled}
            run={() => void mark('vocab')}
          >
            [[x]] Từ mới
          </Tool>
          <span className="rd-tools__line" />
          <Tool
            id="picture"
            label="Chèn ảnh"
            extra="rd-tool--line"
            off={disabled}
            run={() => {
              const got = read();
              if (got) onPicture(got.sel.to.block + 1);
            }}
          >
            Chèn ảnh
          </Tool>
          {!quick && (
            <>
              <span className="aud-grow" />
              <span className="rd-tools__hint">
                Dán ảnh: Ctrl+V ·{' '}
                <span data-testid="reading-picture-count">
                  {images.length} / {IMAGES_MAX} ảnh
                </span>
              </span>
            </>
          )}
        </div>,
      )}
      <div
        ref={root}
        className="rd-text"
        // Nền và chữ theo theme bài giảng để màu chữ trong bài đọc được ở cả hai chế độ của app.
        style={{
          background: colorOf(DEFAULT_THEME, 'card'),
          color: colorOf(DEFAULT_THEME, 'ink'),
        }}
        role="textbox"
        aria-multiline="true"
        aria-label="Bài đọc"
        data-testid="reading-editor-text"
        contentEditable={!disabled}
        suppressContentEditableWarning
        spellCheck={false}
        onInput={(e) => onChange(parse(e.currentTarget))}
        onKeyDown={onKey}
        onPaste={onPaste}
        onCut={onCut}
      />
      {ordered.map((p, i) => (
        <Holder key={p.id} id={p.id} mount={mount}>
          {picture(p, i + 1)}
        </Holder>
      ))}
    </div>
  );
}
