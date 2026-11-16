// Nội dung kiểu blog của Icon Note, Lesson plan, Take note (SPEC §3, §6.12, §10.4): các khối tiêu đề,
// đoạn, danh sách, checklist, đường kẻ, bảng tối giản và ảnh / video / audio. Chữ trong mỗi khối là
// chữ có định dạng trong dòng như Text (src/lecture/rich.ts).
// Lưu thành chuỗi với vài thẻ cố định: <h1> <h2> <h3> <p> <ul><li> <ol><li>,
// <p data-todo="0|1"> (một mục checklist), <hr>, <table><tr><td>…</td></tr></table>
// và <figure data-kind="image|video|audio" data-src="asset:…|link" data-w="20–100"></figure>.
// Thẻ lạ được bỏ qua, không làm hỏng các khối khác.

export type TextKind = 'h1' | 'h2' | 'h3' | 'p';
export type ListKind = 'ul' | 'ol';
export type MediaKind = 'image' | 'video' | 'audio';

export type TextBlock = { t: TextKind; html: string };
/** Một mục checklist: `on` = đã đánh dấu. */
export type TodoBlock = { t: 'todo'; html: string; on: boolean };
export type ListBlock = { t: ListKind; items: string[] };
/** `w`: độ rộng ảnh theo phần trăm của trang (20–100); vắng mặt = 100. */
export type FigBlock = { t: 'fig'; kind: MediaKind; src: string; w?: number };
export type HrBlock = { t: 'hr' };
/** Bảng tối giản: mọi hàng cùng số ô, không gộp ô; mỗi ô là chữ có định dạng trong dòng. */
export type TableBlock = { t: 'table'; rows: string[][] };
export type DocBlock = TextBlock | TodoBlock | ListBlock | FigBlock | HrBlock | TableBlock;

export const isList = (b: DocBlock): b is ListBlock => b.t === 'ul' || b.t === 'ol';
/** Khối có một dòng chữ sửa được (tiêu đề, đoạn, mục checklist). */
export const hasHtml = (b: DocBlock): b is TextBlock | TodoBlock =>
  b.t === 'h1' || b.t === 'h2' || b.t === 'h3' || b.t === 'p' || b.t === 'todo';
/** Khối không gõ chữ thẳng vào (media, đường kẻ, bảng). */
export const isAtom = (b: DocBlock): b is FigBlock | HrBlock | TableBlock =>
  b.t === 'fig' || b.t === 'hr' || b.t === 'table';

export const FIG_MIN_W = 20;
/** Độ rộng ảnh hợp lệ (20–100, làm tròn); 100 hoặc sai thì bỏ (mặc định). */
export function figWidth(w: unknown): number | undefined {
  const n = Math.round(Number(w));
  if (!Number.isFinite(n) || n >= 100) return undefined;
  return Math.max(FIG_MIN_W, n);
}
export const TABLE_MAX = 12;
/** Bảng trống `rows` × `cols`. */
export const newTable = (rows = 2, cols = 2): TableBlock => ({
  t: 'table',
  rows: Array.from({ length: rows }, () => Array.from({ length: cols }, () => '')),
});
/** Thêm / bớt hàng hoặc cột cuối của bảng (ít nhất 1 × 1, nhiều nhất 12 × 12). */
export function resizeTable(b: TableBlock, what: 'row' | 'col', d: 1 | -1): TableBlock {
  const cols = b.rows[0]?.length ?? 1;
  if (what === 'row') {
    if (d === 1)
      return b.rows.length >= TABLE_MAX
        ? b
        : { t: 'table', rows: [...b.rows, Array.from({ length: cols }, () => '')] };
    return b.rows.length <= 1 ? b : { t: 'table', rows: b.rows.slice(0, -1) };
  }
  if (d === 1) return cols >= TABLE_MAX ? b : { t: 'table', rows: b.rows.map((r) => [...r, '']) };
  return cols <= 1 ? b : { t: 'table', rows: b.rows.map((r) => r.slice(0, -1)) };
}

const BLOCK =
  /<(h1|h2|h3|p|ul|ol)>([\s\S]*?)<\/\1>|<p data-todo="([01])">([\s\S]*?)<\/p>|<figure data-kind="(image|video|audio)" data-src="([^"<>]*)"(?: data-w="(\d{1,3})")?><\/figure>|<(hr)>|<table>([\s\S]*?)<\/table>/g;
const LI = /<li>([\s\S]*?)<\/li>/g;
const TR = /<tr>([\s\S]*?)<\/tr>/g;
const TD = /<td>([\s\S]*?)<\/td>/g;
const escAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const unescAttr = (s: string) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&');

/** Các hàng của bảng: hàng thiếu ô được thêm ô trống cho đủ cột; bảng không có ô nào thì bỏ. */
function parseTable(inner: string): TableBlock | null {
  const rows = [...inner.matchAll(TR)].map((r) => [...r[1].matchAll(TD)].map((c) => c[1]));
  const cols = Math.min(TABLE_MAX, Math.max(0, ...rows.map((r) => r.length)));
  if (!cols) return null;
  return {
    t: 'table',
    rows: rows.slice(0, TABLE_MAX).map((r) => Array.from({ length: cols }, (_, i) => r[i] ?? '')),
  };
}

/** Đọc nội dung thành các khối. Chuỗi không có thẻ khối (dữ liệu cũ, chữ thường) thì mỗi dòng một đoạn. */
export function parseDoc(body: string | null | undefined): DocBlock[] {
  const s = body ?? '';
  if (!s.trim()) return [];
  const out: DocBlock[] = [];
  let found = false;
  for (const m of s.matchAll(BLOCK)) {
    found = true;
    const [, tag, inner, todo, todoHtml, kind, src, w, hr, table] = m;
    if (kind) {
      const fig: FigBlock = { t: 'fig', kind: kind as MediaKind, src: unescAttr(src) };
      const fw = kind === 'image' ? figWidth(w) : undefined;
      if (fw) fig.w = fw;
      out.push(fig);
    } else if (todo) out.push({ t: 'todo', html: todoHtml, on: todo === '1' });
    else if (hr) out.push({ t: 'hr' });
    else if (table !== undefined) {
      const tb = parseTable(table);
      if (tb) out.push(tb);
    } else if (tag === 'ul' || tag === 'ol')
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
      if (b.t === 'fig') {
        const w = b.kind === 'image' ? figWidth(b.w) : undefined;
        return `<figure data-kind="${b.kind}" data-src="${escAttr(b.src)}"${w ? ` data-w="${w}"` : ''}></figure>`;
      }
      if (b.t === 'hr') return '<hr>';
      if (b.t === 'table')
        return `<table>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
      if (b.t === 'todo') return `<p data-todo="${b.on ? 1 : 0}">${b.html}</p>`;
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
  if (!hasHtml(cur) || at.before === undefined || at.after === undefined)
    return [...head, cur, fig, ...tail];
  if (at.after.trim() === '') return [...head, { ...cur, html: at.before }, fig, ...tail];
  if (at.before.trim() === '') return [...head, fig, { ...cur, html: at.after }, ...tail];
  return [...head, { ...cur, html: at.before }, fig, { t: 'p', html: at.after }, ...tail];
}

/**
 * Ngắt khối chữ `i` tại con trỏ (Enter): phần sau thành một đoạn mới. Mục checklist thì phần sau là
 * một mục mới chưa đánh dấu.
 */
export function splitBlock(
  blocks: DocBlock[],
  i: number,
  before: string,
  after: string,
): DocBlock[] {
  const cur = blocks[i];
  if (!cur || !hasHtml(cur)) return blocks;
  return [
    ...blocks.slice(0, i),
    { ...cur, html: before },
    cur.t === 'todo' ? { t: 'todo', html: after, on: false } : { t: 'p', html: after },
    ...blocks.slice(i + 1),
  ];
}

/**
 * Gộp khối chữ `i` vào khối ngay trước (Backspace ở đầu khối). Khối trước là danh sách thì nối vào
 * mục cuối; khối trước là media, đường kẻ hoặc bảng thì không gộp (trả về null).
 */
export function mergeBack(blocks: DocBlock[], i: number, html: string): DocBlock[] | null {
  const prev = blocks[i - 1];
  const cur = blocks[i];
  if (!prev || !cur || isAtom(prev) || isAtom(cur)) return null;
  const text = isList(cur) ? html.replace(/\n/g, ' ') : html;
  const merged: DocBlock = isList(prev)
    ? { t: prev.t, items: [...prev.items.slice(0, -1), (prev.items.at(-1) ?? '') + text] }
    : { ...prev, html: prev.html + text };
  return [...blocks.slice(0, i - 1), merged, ...blocks.slice(i + 1)];
}
