// Tô chỗ trong Task chung khi dạy (mốc 10 đợt 10; kế hoạch mục 4.3): bằng chứng, từ khóa, câu đang đọc.
// Dùng CSS Custom Highlight API (`::highlight(...)`) nên không sửa DOM của chữ (React vẫn giữ DOM của mình); trình
// duyệt chưa có API thì chỉ tô khung cả đoạn. Câu đếm theo `sentenceSpans` (src/core/sharedTask.ts), giống Panel.
import { paragraphLabel, sentenceSpans, targetObj, targetSentence } from '../core/sharedTask';

interface TextIndex {
  text: string;
  /** Nút chữ và vị trí đầu của nó trong `text`. */
  nodes: { node: Text; start: number }[];
}

/** Chữ của một phần tử như người đọc thấy: `<br>` và hết khối là xuống dòng. */
export function indexText(root: Element): TextIndex {
  const nodes: TextIndex['nodes'] = [];
  let text = '';
  const walk = (el: Node) => {
    for (const c of Array.from(el.childNodes)) {
      if (c.nodeType === Node.TEXT_NODE) {
        nodes.push({ node: c as Text, start: text.length });
        text += (c as Text).data;
      } else if (c.nodeType === Node.ELEMENT_NODE) {
        const tag = (c as Element).tagName;
        if (tag === 'BR') text += '\n';
        else {
          walk(c);
          if (/^(P|DIV|LI|H[1-6])$/.test(tag)) text += '\n';
        }
      }
    }
  };
  walk(root);
  return { text, nodes };
}

/** Khoảng chữ [a, b) của chỉ mục thành Range (null khi rỗng). */
export function rangeOf(idx: TextIndex, a: number, b: number): Range | null {
  const find = (pos: number, end: boolean) => {
    for (const n of idx.nodes) {
      const len = n.node.data.length;
      const inside = end
        ? pos > n.start && pos <= n.start + len
        : pos >= n.start && pos < n.start + len;
      if (inside) return { node: n.node, off: pos - n.start };
    }
    return null;
  };
  const s = find(a, false);
  const e = find(b, true);
  if (!s || !e) return null;
  const r = document.createRange();
  r.setStart(s.node, s.off);
  r.setEnd(e.node, e.off);
  return r.collapsed ? null : r;
}

const textEl = (root: Element, obj: string) => {
  const host = root.querySelector<HTMLElement>(`[data-oid="${CSS.escape(obj)}"]`);
  return host?.querySelector<HTMLElement>('.lt-text__inner') ?? host;
};

/** Câu của mọi Text trong Task chung, theo thứ tự hiện: (id Text, câu thứ n, chữ, Range). */
export function sentencesIn(
  root: Element,
): { obj: string; n: number; text: string; range: Range | null }[] {
  const out: { obj: string; n: number; text: string; range: Range | null }[] = [];
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('[data-oid][data-type="text"]'))) {
    const obj = el.dataset.oid!;
    const inner = textEl(root, obj);
    if (!inner) continue;
    const idx = indexText(inner);
    sentenceSpans(idx.text).forEach(([a, b], n) =>
      out.push({ obj, n, text: idx.text.slice(a, b), range: rangeOf(idx, a, b) }),
    );
  }
  return out;
}

type HighlightReg = { set(name: string, h: unknown): void; delete(name: string): void };
const registry = (): HighlightReg | null => {
  const c = (globalThis as unknown as { CSS?: { highlights?: HighlightReg } }).CSS;
  return c?.highlights ?? null;
};
const HighlightCtor = () =>
  (globalThis as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;

/** Đăng ký (hoặc bỏ) một nhóm tô theo tên. */
export function paint(name: string, ranges: Range[]) {
  const reg = registry();
  const H = HighlightCtor();
  if (!reg || !H) return;
  if (ranges.length) reg.set(name, new H(...ranges));
  else reg.delete(name);
}

/**
 * Tô bằng chứng trong Task chung `root`: đích cả đoạn thì tô khung đoạn (`data-mark`), đích câu thì tô câu.
 * Trả về phần tử đầu tiên được tô (để cuộn tới).
 */
export function paintTargets(root: Element, targets: string[]): Element | null {
  root.querySelectorAll('[data-mark]').forEach((el) => el.removeAttribute('data-mark'));
  const ranges: Range[] = [];
  let first: Element | null = null;
  for (const t of targets) {
    // Đoạn có nhãn trong một Text (`<id>@A`, chỉ khi dạy: câu Ghép tô đoạn đích).
    const at = t.indexOf('@');
    if (at > 0) {
      const host = root.querySelector(`[data-oid="${CSS.escape(t.slice(0, at))}"]`);
      const p = host
        ? labelledParagraphs(host, (line) => paragraphLabel(line)).find(
            (x) => x.label === t.slice(at + 1),
          )
        : null;
      if (host && p) {
        host.setAttribute('data-mark', 'sentence');
        if (p.range) ranges.push(p.range);
        first ??= host;
      }
      continue;
    }
    const obj = targetObj(t);
    const n = targetSentence(t);
    const host = root.querySelector(`[data-oid="${CSS.escape(obj)}"]`);
    if (!host) continue;
    if (n === null) {
      host.setAttribute('data-mark', 'para');
      first ??= host;
      continue;
    }
    const inner = textEl(root, obj);
    if (!inner) continue;
    const idx = indexText(inner);
    const span = sentenceSpans(idx.text)[n];
    const r = span ? rangeOf(idx, span[0], span[1]) : null;
    if (r) {
      ranges.push(r);
      host.setAttribute('data-mark', 'sentence');
      first ??= host;
    }
  }
  paint('lt-evidence', ranges);
  return first;
}

/** Tô từ khóa (không phân biệt hoa thường, trọn từ) trong mọi Text của Task chung. */
export function paintKeywords(root: Element, words: string[]) {
  const ranges: Range[] = [];
  const list = words.map((w) => w.trim()).filter(Boolean);
  if (list.length)
    for (const el of Array.from(
      root.querySelectorAll<HTMLElement>('[data-oid][data-type="text"]'),
    )) {
      const inner = textEl(root, el.dataset.oid!);
      if (!inner) continue;
      const idx = indexText(inner);
      for (const w of list) {
        const re = new RegExp(
          `(^|[^\\p{L}\\p{N}])(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=$|[^\\p{L}\\p{N}])`,
          'giu',
        );
        let m: RegExpExecArray | null;
        while ((m = re.exec(idx.text))) {
          const a = m.index + m[1].length;
          const r = rangeOf(idx, a, a + m[2].length);
          if (r) ranges.push(r);
        }
      }
    }
  paint('lt-keyword', ranges);
}

/** Đoạn có nhãn (A, B, C…) trong Task chung: nhãn → Range đầu dòng của đoạn. */
export function labelledParagraphs(
  root: Element,
  labelOf: (line: string) => string | null,
): { label: string; range: Range | null; el: Element }[] {
  const out: { label: string; range: Range | null; el: Element }[] = [];
  const sel = '[data-oid][data-type="text"]';
  const els = root.matches(sel)
    ? [root as HTMLElement]
    : Array.from(root.querySelectorAll<HTMLElement>(sel));
  for (const el of els) {
    const inner = textEl(root, el.dataset.oid!);
    if (!inner) continue;
    const idx = indexText(inner);
    let at = 0;
    for (const line of idx.text.split('\n')) {
      const label = labelOf(line);
      if (label && !out.some((p) => p.label === label))
        out.push({ label, range: rangeOf(idx, at, at + line.length), el });
      at += line.length + 1;
    }
  }
  return out;
}
