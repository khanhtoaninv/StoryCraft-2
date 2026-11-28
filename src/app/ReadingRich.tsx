// Ô soạn bài đọc của Reading (SPEC §11.7): gõ trực tiếp, định dạng B, I, U, H1–H3, màu theo theme, đánh `[x]` Từ
// ẩn và `[[x]]` Từ mới. Dữ liệu là danh sách đoạn (`readingKit.ts`); mọi thao tác định dạng tính trên dữ liệu rồi
// vẽ lại, gõ chữ thì đọc lại từ ô.
import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import {
  blockText,
  formatRange,
  insertText,
  normalizeBlocks,
  setHeading,
  TEXT_COLORS,
  toggleMark,
  type Block,
  type Mark,
  type Pos,
  type Run,
  type Sel,
} from '../core/readingKit';
import { escapeHtml } from '../core/richText';
import { colorOf, DEFAULT_THEME } from '../lecture/theme';
import { toast } from '../ui/overlay';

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
  root.childNodes.forEach((node) => {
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

/** Vị trí (đoạn, ký tự) của một điểm trong ô. */
function posOf(root: HTMLElement, node: Node, offset: number): Pos {
  const kids = [...root.childNodes];
  if (node === root) {
    const i = Math.min(offset, kids.length - 1);
    const end = offset >= kids.length;
    return { block: Math.max(0, i), at: end ? (kids[i]?.textContent?.length ?? 0) : 0 };
  }
  const block = kids.findIndex((k) => k.contains(node));
  if (block < 0) return { block: 0, at: 0 };
  const r = document.createRange();
  r.selectNodeContents(kids[block]);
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
    const el = root.childNodes[Math.min(p.block, root.childNodes.length - 1)];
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

const collapsed = (s: Sel) => s.from.block === s.to.block && s.from.at === s.to.at;
const caret = (p: Pos): Sel => ({ from: p, to: p });

/** Một nút của thanh định dạng. */
function Tool({
  id,
  label,
  extra = '',
  off,
  run,
  children,
}: {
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
  pictures,
  onPicture,
}: {
  /** Số đoạn đứng trước từng ảnh minh họa (để đánh dấu chỗ có ảnh). */
  pictures: number[];
  /** "Chèn ảnh" dưới đoạn đang có con trỏ. */
  onPicture: (after: number) => void;
  blocks: Block[];
  disabled: boolean;
  onChange: (next: Block[], drop?: string[]) => void;
  /** Hỏi trước khi áp một lần đánh dấu (giới hạn số từ, bỏ dòng từ mới đã có nội dung). */
  allow: (next: Block[]) => Promise<string[] | null>;
}) {
  const root = useRef<HTMLDivElement>(null);
  /** Vùng chọn đặt lại sau khi vẽ. */
  const after = useRef<Sel | null>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    if (
      el.childNodes.length &&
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

  // Đánh dấu đoạn có ảnh đứng trước / sau (chỉ là thuộc tính, không đổi chữ của ô).
  useLayoutEffect(() => {
    root.current?.childNodes.forEach((n, i) => {
      if (!(n instanceof Element)) return;
      n.toggleAttribute('data-pic-before', i === 0 && pictures.includes(0));
      n.toggleAttribute('data-pic-after', pictures.includes(i + 1));
    });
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
    const now = parse(el);
    const cut = (from: Pos, to: Pos) => {
      e.preventDefault();
      const out = insertText(now, { from, to }, '');
      apply(out.blocks, caret(out.at));
    };
    if (!collapsed(sel)) {
      if (sel.from.block !== sel.to.block) cut(sel.from, sel.to);
      return;
    }
    const { block, at } = sel.from;
    if (e.key === 'Backspace' && at === 0 && block > 0)
      cut({ block: block - 1, at: blockText(now[block - 1]).length }, sel.from);
    else if (e.key === 'Delete' && now[block + 1] && at === blockText(now[block]).length)
      cut(sel.from, { block: block + 1, at: 0 });
  };

  return (
    <div className="rd-rich">
      <div className="rd-tools" role="toolbar" aria-label="Trình bày bài đọc">
        <Tool id="b" label="Đậm" extra="rd-tool--b" off={disabled} run={() => inline('b')}>
          B
        </Tool>
        <Tool id="i" label="Nghiêng" extra="rd-tool--i" off={disabled} run={() => inline('i')}>
          I
        </Tool>
        <Tool id="u" label="Gạch chân" extra="rd-tool--u" off={disabled} run={() => inline('u')}>
          U
        </Tool>
        <span className="rd-tools__line" />
        {([1, 2, 3] as const).map((h) => (
          <Tool key={h} id={`h${h}`} label={`Tiêu đề ${h}`} off={disabled} run={() => heading(h)}>
            H{h}
          </Tool>
        ))}
        <span className="rd-tools__line" />
        <span className="rd-colors" role="group" aria-label="Màu chữ">
          {TEXT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className="rd-color"
              aria-label={COLOR_NAME[c]}
              title={COLOR_NAME[c]}
              disabled={disabled}
              data-testid={`reading-color-${c}`}
              style={{ background: colorOf(DEFAULT_THEME, c) }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => inline({ c })}
            />
          ))}
          <Tool id="color-none" label="Màu mặc định" off={disabled} run={() => inline({ c: null })}>
            Bỏ màu
          </Tool>
        </span>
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
          extra="rd-tool--mark"
          off={disabled}
          run={() => {
            const got = read();
            if (got) onPicture(got.sel.to.block + 1);
          }}
        >
          Chèn ảnh
        </Tool>
      </div>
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
        onPaste={(e) => {
          e.preventDefault();
          put(e.clipboardData.getData('text/plain'));
        }}
        onDrop={(e) => e.preventDefault()}
      />
    </div>
  );
}
