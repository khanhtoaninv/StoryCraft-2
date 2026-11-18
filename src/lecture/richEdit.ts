// Sửa chữ có định dạng tại chỗ: đọc DOM của vùng đang gõ thành chuỗi chuẩn (src/lecture/rich.ts)
// và áp định dạng cho phần chữ đang bôi.
import type { Theme } from '../core/types';
import { formatDate, normalizeRuns, safeDate, safeHref, serializeRuns, type Run } from './rich';
import { paintTag, tagStyle } from './RichText';
import { colorOf } from './theme';

type Fmt = Omit<Run, 'text'>;

function toHex(css: string): string | null {
  const s = css.trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toUpperCase();
  const m = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(s);
  if (!m) return null;
  return `#${[m[1], m[2], m[3]].map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

/** Màu người dùng chọn cho chữ trong dòng là chỉnh riêng: lưu mã màu cố định (đổi theme không đổi theo). */
function colorRef(css: string): string | undefined {
  return toHex(css) ?? undefined;
}
/** Tham chiếu màu cũ (token) còn đúng với màu đang vẽ thì giữ nguyên, không đổi ngầm thành mã màu. */
function sameAsData(dataColor: string | undefined, css: string, theme: Theme): boolean {
  if (!dataColor) return false;
  return toHex(colorOf(theme, dataColor)) === toHex(css);
}

const FONT_SIZE: Record<string, number> = { '1': 0.75, '2': 0.75, '5': 1.5, '6': 1.5, '7': 1.5 };
const BLOCKS = new Set(['DIV', 'P', 'LI']);

/** Đọc nội dung vùng đang sửa thành chuỗi chuẩn (chữ thường nếu không còn định dạng). */
export function contentFromDom(root: HTMLElement, theme: Theme): string {
  const runs: Run[] = [];
  const walk = (node: Node, fmt: Fmt) => {
    if (node.nodeType === Node.TEXT_NODE) {
      runs.push({ ...fmt, text: node.textContent ?? '' });
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === 'BR') {
      runs.push({ ...fmt, text: '\n' });
      return;
    }
    const f: Fmt = { ...fmt };
    const st = node.style;
    if (
      node.tagName === 'B' ||
      node.tagName === 'STRONG' ||
      Number(st.fontWeight) >= 600 ||
      st.fontWeight === 'bold'
    )
      f.b = true;
    if (node.tagName === 'I' || node.tagName === 'EM' || st.fontStyle === 'italic') f.i = true;
    if (
      node.tagName === 'U' ||
      st.textDecoration.includes('underline') ||
      st.textDecorationLine.includes('underline')
    )
      f.u = true;
    // Nhãn ký hiệu tắt: một khối liền, chữ là nội dung nhãn (0.7.32).
    const tagKind = node.dataset.tag;
    if (tagKind === 'box' || tagKind === 'task' || tagKind === 'ans') {
      runs.push({ ...fmt, tag: tagKind, text: node.textContent ?? '' });
      return;
    }
    if (node.tagName === 'TIME') {
      const date = safeDate(node.getAttribute('datetime'));
      if (date) {
        // Chip ngày là một khối liền: chữ luôn là ngày đã định dạng, không đọc chữ gõ bên trong.
        runs.push({ ...fmt, date, text: formatDate(date) });
        return;
      }
    }
    if (node.tagName === 'A') {
      const href = safeHref(node.getAttribute('href'));
      if (href) f.href = href;
      const open = node.dataset.open;
      if (href && (open === 'app' || open === 'new' || open === 'ask')) f.open = open;
    }
    // Ô trống (FreeQuiz kiểu Điền).
    if (node.dataset.blank && /^[\w-]+$/.test(node.dataset.blank)) {
      f.blank = node.dataset.blank;
      f.ans = node.dataset.ans || undefined;
    }
    const dataColor = node.dataset.color;
    const fontColor = node.tagName === 'FONT' ? node.getAttribute('color') : null;
    if (fontColor) f.color = colorRef(fontColor) ?? f.color;
    else if (st.color && sameAsData(dataColor, st.color, theme)) f.color = dataColor;
    else if (st.color && !(dataColor && toHex(st.color) === null))
      f.color = colorRef(st.color) ?? f.color;
    else if (dataColor) f.color = dataColor;
    const fontSize = node.tagName === 'FONT' ? node.getAttribute('size') : null;
    if (fontSize) f.size = FONT_SIZE[fontSize];
    else if (node.dataset.size) f.size = Number(node.dataset.size) || undefined;
    if (
      BLOCKS.has(node.tagName) &&
      node !== root &&
      runs.length &&
      !runs[runs.length - 1].text.endsWith('\n')
    ) {
      runs.push({ text: '\n' });
    }
    node.childNodes.forEach((c) => walk(c, f));
  };
  walk(root, {});
  const clean = normalizeRuns(runs);
  // Trình duyệt hay thêm một dấu xuống dòng thừa ở cuối vùng đang sửa.
  const last = clean[clean.length - 1];
  if (last?.text.endsWith('\n')) last.text = last.text.slice(0, -1);
  return serializeRuns(clean);
}

export type InlineCommand =
  | { kind: 'bold' | 'italic' | 'underline' | 'clear' | 'unlink' | 'blank' }
  | { kind: 'link'; value: string }
  | { kind: 'color'; value: string }
  | { kind: 'size'; value: 'small' | 'normal' | 'large' };

/** Áp định dạng cho phần chữ đang bôi trong vùng đang sửa. */
export function applyInline(cmd: InlineCommand): void {
  const exec = (name: string, value?: string) => document.execCommand(name, false, value);
  exec('styleWithCSS', 'false');
  if (cmd.kind === 'clear') {
    exec('removeFormat');
    uncolorChips();
    // removeFormat có thể để sót thẻ còn mang màu / cỡ: gỡ nốt ở phần đang bôi.
    const range = window.getSelection()?.rangeCount ? window.getSelection()!.getRangeAt(0) : null;
    document.activeElement
      ?.querySelectorAll<HTMLElement>('[data-color], [data-size], [style]')
      .forEach((el) => {
        if (range && !range.intersectsNode(el)) return;
        delete el.dataset.color;
        delete el.dataset.size;
        el.removeAttribute('style');
      });
  } else if (cmd.kind === 'blank') toggleBlank();
  else if (cmd.kind === 'link') {
    const href = safeHref(cmd.value);
    if (href) exec('createLink', href);
  } else if (cmd.kind === 'color') {
    exec('foreColor', cmd.value);
    colorChips(cmd.value);
  } else if (cmd.kind === 'size') {
    exec('fontSize', { small: '2', normal: '3', large: '5' }[cmd.value]);
    // Trình duyệt đặt cỡ tuyệt đối (<font size>): đổi ngay sang cỡ tương đối so với cỡ chữ của đối tượng.
    const k = { small: 0.75, normal: 1, large: 1.5 }[cmd.value];
    document.activeElement?.querySelectorAll<HTMLElement>('font[size]').forEach((el) => {
      el.removeAttribute('size');
      el.dataset.size = String(k);
      el.style.fontSize = `${k}em`;
    });
  } else exec(cmd.kind);
}

/**
 * Trình duyệt không tô màu vào nhãn ký hiệu tắt (khối không sửa được), nên bọc từng nhãn nằm trong vùng đang
 * bôi bằng thẻ màu như phần chữ quanh nó: nhãn đổi màu theo chữ.
 */
function colorChips(value: string): void {
  const sel = window.getSelection();
  const root = document.activeElement as HTMLElement | null;
  if (!sel?.rangeCount || !root) return;
  const range = sel.getRangeAt(0);
  root.querySelectorAll<HTMLElement>('[data-tag]').forEach((chip) => {
    if (!range.intersectsNode(chip)) return;
    const holder = chip.parentElement;
    if (holder?.tagName === 'FONT' && holder.childNodes.length === 1) {
      holder.setAttribute('color', value);
      return;
    }
    const font = document.createElement('font');
    font.setAttribute('color', value);
    chip.replaceWith(font);
    font.append(chip);
  });
}

/** "Bỏ định dạng": tháo thẻ màu chỉ bọc đúng một nhãn trong vùng đang bôi. */
function uncolorChips(): void {
  const sel = window.getSelection();
  const root = document.activeElement as HTMLElement | null;
  if (!sel?.rangeCount || !root) return;
  const range = sel.getRangeAt(0);
  root.querySelectorAll<HTMLElement>('font[color]').forEach((f) => {
    const only = f.childNodes.length === 1 ? (f.firstChild as HTMLElement) : null;
    if (only?.dataset?.tag && range.intersectsNode(f)) f.replaceWith(only);
  });
}

/**
 * "Ô trống" (FreeQuiz kiểu Điền, phiên 19): phần chữ đang bôi thành ô trống có id (chữ gốc là đáp
 * án đầu tiên); con trỏ / vùng bôi đang ở trong ô trống thì bỏ ô trống (giữ chữ).
 */
function toggleBlank() {
  const sel = window.getSelection();
  if (!sel?.rangeCount) return;
  const range = sel.getRangeAt(0);
  const root = document.activeElement as HTMLElement | null;
  const anc = range.commonAncestorContainer;
  const inside = (anc instanceof Element ? anc : anc.parentElement)?.closest<HTMLElement>(
    '[data-blank]',
  );
  const hits = [...(root?.querySelectorAll<HTMLElement>('[data-blank]') ?? [])].filter(
    (el) => el === inside || (!range.collapsed && range.intersectsNode(el)),
  );
  if (inside && !hits.includes(inside)) hits.push(inside);
  if (hits.length) {
    for (const el of hits) el.replaceWith(...el.childNodes);
    return;
  }
  if (range.collapsed || !root?.contains(range.commonAncestorContainer)) return;
  const span = document.createElement('span');
  span.dataset.blank = `b${Math.random().toString(36).slice(2, 8)}`;
  span.className = 'lt-blank';
  span.appendChild(range.extractContents());
  range.insertNode(span);
  const r = document.createRange();
  r.selectNodeContents(span);
  sel.removeAllRanges();
  sel.addRange(r);
}

/** Chữ (định dạng chuẩn) trước và sau con trỏ trong vùng sửa `root`; null nếu con trỏ không ở đó. */
export function caretSplit(
  root: HTMLElement,
  theme: Theme,
): { before: string; after: string; atStart: boolean } | null {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return null;
  const range = sel.getRangeAt(0);
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
  // Con trỏ lọt vào trong chip ngày thì coi như đứng ngay sau chip (chip không bị cắt đôi).
  const chipOf = (n: Node) =>
    (n instanceof HTMLElement ? n : n.parentElement)?.closest<HTMLElement>('time[datetime]') ??
    null;
  const pre = document.createRange();
  pre.selectNodeContents(root);
  const startChip = chipOf(range.startContainer);
  if (startChip && root.contains(startChip)) pre.setEndAfter(startChip);
  else pre.setEnd(range.startContainer, range.startOffset);
  const post = document.createRange();
  post.selectNodeContents(root);
  const endChip = chipOf(range.endContainer);
  if (endChip && root.contains(endChip)) post.setStartAfter(endChip);
  else post.setStart(range.endContainer, range.endOffset);
  const a = document.createElement('div');
  a.append(pre.cloneContents());
  const b = document.createElement('div');
  b.append(post.cloneContents());
  return {
    before: contentFromDom(a, theme),
    after: contentFromDom(b, theme),
    atStart: range.collapsed && pre.toString() === '',
  };
}

// ---------- Ký hiệu tắt (SPEC §8.5, 0.7.32) ----------

/** `[1]` → ô số, `[T1]` → ô "Task 1", `(a)` → chữ trong vòng tròn. */
const TAG_RE = /\[(T?)(\d{1,3})\]$|\(([A-Za-z])\)$/;
let lastAuto: HTMLElement | null = null;

type TagKind = 'box' | 'task' | 'ans';
const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** HTML của một nhãn để chèn bằng `execCommand` (không có màu riêng: nhãn theo màu chữ, `paintTag` chọn chữ trong ô). */
function chipHtml(kind: TagKind, text: string): string {
  const css = Object.entries(tagStyle(kind))
    .map(([k, v]) => `${kebab(k)}:${v}`)
    .join(';');
  const safe = text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return `<span class="lt-tag" data-tag="${kind}" contenteditable="false" style="${css}">${safe}</span>`;
}

/** Tô lại chữ trong ô của mọi nhãn trong vùng sửa (sau khi chèn hoặc đổi màu chữ). */
export function paintTags(root: ParentNode | null, theme: Theme): void {
  root?.querySelectorAll<HTMLElement>('[data-tag]').forEach((el) => paintTag(el, theme));
}

const AUTO_INPUT = new Set([
  'insertText',
  'insertFromPaste',
  'insertFromDrop',
  'insertCompositionText',
  'insertReplacementText',
]);

/**
 * Sau mỗi lần nhập kết thúc bằng `]` hoặc `)`: nếu ngay trước con trỏ là ký hiệu tắt thì đổi thành nhãn (một bước
 * hoàn tác của trình duyệt; Ctrl Z hoặc Backspace ngay sau đó trả về chữ thô). Nhận mọi kiểu nhập (gõ từng phím,
 * dán, bộ gõ); đang trong lúc ghép chữ của bộ gõ thì chờ `compositionend`. Trả true nếu đã đổi.
 */
export function autoTag(
  root: HTMLElement,
  theme: Theme,
  e: { inputType?: string; isComposing?: boolean },
): boolean {
  lastAuto = null;
  if (e.isComposing || (e.inputType && !AUTO_INPUT.has(e.inputType))) return false;
  const sel = window.getSelection();
  const node = sel?.anchorNode;
  if (!sel || !sel.isCollapsed || !node || node.nodeType !== Node.TEXT_NODE) return false;
  if (!root.contains(node)) return false;
  const el = node.parentElement;
  if (el?.closest('[data-tag], [data-blank], time, a')) return false;
  const before = (node.textContent ?? '').slice(0, sel.anchorOffset);
  const m = TAG_RE.exec(before);
  if (!m) return false;
  const kind: TagKind = m[3] ? 'ans' : m[1] ? 'task' : 'box';
  const text = m[3] ? m[3].toLowerCase() : m[1] ? `Task ${m[2]}` : m[2];
  const range = document.createRange();
  range.setStart(node, sel.anchorOffset - m[0].length);
  range.setEnd(node, sel.anchorOffset);
  sel.removeAllRanges();
  sel.addRange(range);
  const ok = document.execCommand('insertHTML', false, `${chipHtml(kind, text)}&nbsp;`);
  if (ok) {
    lastAuto = root;
    paintTags(root, theme);
  }
  return ok;
}

/** Nội dung nhãn kế tiếp của một loại trong vùng sửa: số lớn nhất + 1, "Task n" lớn nhất + 1, chữ cái kế tiếp (z rồi a). */
function nextTagText(root: HTMLElement, kind: TagKind): string {
  const list = [...root.querySelectorAll<HTMLElement>(`[data-tag="${kind}"]`)].map(
    (el) => el.textContent ?? '',
  );
  if (kind === 'ans') {
    const last = list
      .map((t) => t.trim().toLowerCase())
      .filter((t) => /^[a-z]$/.test(t))
      .map((t) => t.charCodeAt(0) - 97);
    return String.fromCharCode(97 + (last.length ? (Math.max(...last) + 1) % 26 : 0));
  }
  const nums = list.map((t) => Number(/(\d+)\s*$/.exec(t)?.[1])).filter((n) => Number.isFinite(n));
  const n = nums.length ? Math.max(...nums) + 1 : 1;
  return kind === 'task' ? `Task ${n}` : String(n);
}

/**
 * Nút trên thanh định dạng chữ: chèn nhãn tại con trỏ (đang bôi đen chữ thì chữ đó thành nội dung nhãn).
 * Một bước hoàn tác của trình duyệt. Trả true nếu đã chèn.
 */
export function insertTag(kind: TagKind, theme: Theme): boolean {
  const root = document.activeElement as HTMLElement | null;
  const sel = window.getSelection();
  if (!root?.isContentEditable || !sel?.rangeCount) return false;
  if (!root.contains(sel.getRangeAt(0).commonAncestorContainer)) return false;
  const picked = sel.isCollapsed ? '' : sel.toString().replace(/\s+/g, ' ').trim();
  const text = picked || nextTagText(root, kind);
  lastAuto = null;
  const ok = document.execCommand('insertHTML', false, `${chipHtml(kind, text)}&nbsp;`);
  if (ok) paintTags(root, theme);
  return ok;
}

/** Backspace ngay sau khi vừa đổi ký hiệu tắt thành nhãn: hoàn tác lần đổi (về chữ thô). */
export function undoAutoTag(root: HTMLElement, e: KeyboardEvent): boolean {
  if (e.key !== 'Backspace' || lastAuto !== root) return false;
  lastAuto = null;
  e.preventDefault();
  return document.execCommand('undo');
}

/** Mọi phím khác với Backspace làm mất cơ hội hoàn tác bằng Backspace. */
export function forgetAutoTag(e: KeyboardEvent): void {
  if (e.key !== 'Backspace') lastAuto = null;
}
