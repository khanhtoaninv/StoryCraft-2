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
