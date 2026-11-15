// Nội dung kiểu blog của Icon Note (SPEC §3, §10.4): các khối tiêu đề, đoạn, danh sách và
// ảnh / video / audio. Chữ trong mỗi khối là chữ có định dạng trong dòng như Text (src/lecture/rich.ts).
// Lưu thành chuỗi với vài thẻ cố định: <h1> <h2> <h3> <p> <ul><li> <ol><li>
// và <figure data-kind="image|video|audio" data-src="asset:…|link"></figure>.

export type TextKind = 'h1' | 'h2' | 'h3' | 'p';
export type ListKind = 'ul' | 'ol';
export type MediaKind = 'image' | 'video' | 'audio';

export type TextBlock = { t: TextKind; html: string };
export type ListBlock = { t: ListKind; items: string[] };
export type FigBlock = { t: 'fig'; kind: MediaKind; src: string };
export type DocBlock = TextBlock | ListBlock | FigBlock;

export const isList = (b: DocBlock): b is ListBlock => b.t === 'ul' || b.t === 'ol';

const BLOCK =
  /<(h1|h2|h3|p|ul|ol)>([\s\S]*?)<\/\1>|<figure data-kind="(image|video|audio)" data-src="([^"<>]*)"><\/figure>/g;
const LI = /<li>([\s\S]*?)<\/li>/g;
const escAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const unescAttr = (s: string) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&');

/** Đọc nội dung thành các khối. Chuỗi không có thẻ khối (dữ liệu cũ, chữ thường) thì mỗi dòng một đoạn. */
export function parseDoc(body: string | null | undefined): DocBlock[] {
  const s = body ?? '';
  if (!s.trim()) return [];
  const out: DocBlock[] = [];
  let found = false;
  for (const m of s.matchAll(BLOCK)) {
    found = true;
    const [, tag, inner, kind, src] = m;
    if (kind) out.push({ t: 'fig', kind: kind as MediaKind, src: unescAttr(src) });
    else if (tag === 'ul' || tag === 'ol')
      out.push({ t: tag, items: [...inner.matchAll(LI)].map((x) => x[1]) });
    else out.push({ t: tag as TextKind, html: inner });
  }
  if (!found) return s.split('\n').map((line) => ({ t: 'p' as const, html: line }));
  return out;
}

/** Chuỗi chuẩn của các khối. */
export function serializeDoc(blocks: DocBlock[]): string {
  return blocks
    .map((b) => {
      if (b.t === 'fig')
        return `<figure data-kind="${b.kind}" data-src="${escAttr(b.src)}"></figure>`;
      if (isList(b)) return `<${b.t}>${b.items.map((i) => `<li>${i}</li>`).join('')}</${b.t}>`;
      return `<${b.t}>${b.html}</${b.t}>`;
    })
    .join('');
}

/** Danh sách lưu từng mục; khi sửa, các mục là các dòng của một vùng chữ. */
export const listToLines = (items: string[]) => items.join('\n');
export const linesToList = (html: string) => html.split('\n').filter((l) => l.trim() !== '');

/** Chỗ chèn trong nội dung: khối `i`; khối chữ có thể ngắt tại con trỏ thành `before` / `after`. */
export interface DocCaret {
  i: number;
  before?: string;
  after?: string;
}

/**
 * Chèn khối (ảnh / video / audio) tại con trỏ (SPEC §3, kiểm tay lần 4 F18): con trỏ giữa một đoạn /
 * tiêu đề thì ngắt khối đó làm hai, khối mới nằm giữa; con trỏ ở đầu khối thì chèn trước, cuối khối
 * hoặc khối danh sách / media thì chèn sau; không có con trỏ thì thêm vào cuối.
 */
export function insertAtCaret(blocks: DocBlock[], at: DocCaret | null, fig: DocBlock): DocBlock[] {
  const cur = at ? blocks[at.i] : undefined;
  if (!at || !cur) return [...blocks, fig];
  const head = blocks.slice(0, at.i);
  const tail = blocks.slice(at.i + 1);
  if (cur.t === 'fig' || isList(cur) || at.before === undefined || at.after === undefined)
    return [...head, cur, fig, ...tail];
  if (at.after.trim() === '') return [...head, { t: cur.t, html: at.before }, fig, ...tail];
  if (at.before.trim() === '') return [...head, fig, { t: cur.t, html: at.after }, ...tail];
  return [...head, { t: cur.t, html: at.before }, fig, { t: 'p', html: at.after }, ...tail];
}

/** Ngắt khối chữ `i` tại con trỏ (Enter): phần sau thành một đoạn mới. */
export function splitBlock(
  blocks: DocBlock[],
  i: number,
  before: string,
  after: string,
): DocBlock[] {
  const cur = blocks[i];
  if (!cur || cur.t === 'fig' || isList(cur)) return blocks;
  return [
    ...blocks.slice(0, i),
    { t: cur.t, html: before },
    { t: 'p', html: after },
    ...blocks.slice(i + 1),
  ];
}

/**
 * Gộp khối chữ `i` vào khối ngay trước (Backspace ở đầu khối). Khối trước là danh sách thì nối vào
 * mục cuối; khối trước là media thì không gộp (trả về null).
 */
export function mergeBack(blocks: DocBlock[], i: number, html: string): DocBlock[] | null {
  const prev = blocks[i - 1];
  const cur = blocks[i];
  if (!prev || !cur || prev.t === 'fig' || cur.t === 'fig') return null;
  const text = isList(cur) ? html.replace(/\n/g, ' ') : html;
  const merged: DocBlock = isList(prev)
    ? { t: prev.t, items: [...prev.items.slice(0, -1), (prev.items.at(-1) ?? '') + text] }
    : { t: prev.t, html: prev.html + text };
  return [...blocks.slice(0, i - 1), merged, ...blocks.slice(i + 1)];
}
