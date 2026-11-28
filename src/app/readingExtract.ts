// Lấy chữ từ tư liệu ngay trên trình duyệt (SPEC §11.7): tách phần thân bài báo bằng mã (giữ nguyên chữ, không dùng
// AI) và tách một trang khỏi tệp PDF. Thư viện chỉ tải khi dùng.

export interface Article {
  name: string;
  text: string;
  cite: string;
}

/** Thân bài ngắn hơn mức này coi như không tách được. */
const SHORT = 200;
const BLOCKS = new Set(
  'ADDRESS ARTICLE ASIDE BLOCKQUOTE BR DD DIV DL DT FIGCAPTION FIGURE FOOTER H1 H2 H3 H4 H5 H6 HEADER HR LI MAIN NAV OL P PRE SECTION TABLE TR UL'.split(
    ' ',
  ),
);

/** Chữ của một cây HTML, mỗi khối một đoạn. */
function textOf(root: Node): string {
  let out = '';
  const walk = (n: Node) => {
    if (n.nodeType === Node.TEXT_NODE) {
      out += (n.textContent ?? '').replace(/\s+/g, ' ');
      return;
    }
    if (!(n instanceof Element) || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
    const block = BLOCKS.has(n.tagName);
    if (block) out += '\n';
    else if (n.tagName === 'TD' || n.tagName === 'TH') out += ' ';
    n.childNodes.forEach(walk);
    if (block) out += '\n';
  };
  walk(root);
  return lines(out);
}
const lines = (text: string) =>
  text
    .split('\n')
    .map((l) => l.replace(/[ \t\u00a0]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n\n');

export async function articleFrom(html: string, url: string, plain: boolean): Promise<Article> {
  const host = new URL(url).hostname.replace(/^www\./, '');
  if (plain) {
    const text = lines(html);
    if (!text) throw new Error('Trang không có chữ. Hãy dán tay.');
    return { name: host, text, cite: url };
  }
  const { Readability } = await import('@mozilla/readability');
  // DOMParser không chạy mã, không tải tài nguyên của trang.
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const got = new Readability(doc).parse();
  const body = got?.content
    ? textOf(new DOMParser().parseFromString(got.content, 'text/html').body)
    : '';
  if (body.length < SHORT) throw new Error('Không tách được phần thân bài. Hãy dán tay.');
  const title = (got!.title ?? '').trim();
  const text = title && !body.startsWith(title) ? `${title}\n\n${body}` : body;
  const date = /^\d{4}-\d{2}-\d{2}/.exec(got!.publishedTime ?? '')?.[0];
  const cite = [title, got!.siteName?.trim() || host, date].filter(Boolean).join(', ');
  return { name: title || host, text, cite: `${cite} (${url})` };
}

export interface PdfFile {
  pages: number;
  /** Tệp PDF chỉ gồm trang `n` (đếm từ 1). */
  page: (n: number) => Promise<Uint8Array>;
}

export async function openPdf(file: File): Promise<PdfFile> {
  const { PDFDocument } = await import('pdf-lib');
  let doc;
  try {
    doc = await PDFDocument.load(await file.arrayBuffer());
  } catch (e) {
    throw new Error(
      /encrypt/i.test((e as Error).message)
        ? 'Tệp PDF có khóa bảo vệ nên không tách trang được. Hãy dán tay.'
        : 'Không đọc được tệp PDF này.',
      { cause: e },
    );
  }
  return {
    pages: doc.getPageCount(),
    page: async (n) => {
      const out = await PDFDocument.create();
      const [copy] = await out.copyPages(doc, [n - 1]);
      out.addPage(copy);
      return out.save();
    },
  };
}
