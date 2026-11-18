// Liên kết "bậc 1" (ý kiến dùng thử 17/11/2026): xem riêng nội dung lõi của liên kết, không kèm giao diện, thanh
// điều hướng của trang gốc, và không cần máy chủ:
//  - tệp trực tiếp (ảnh, PDF, video, âm thanh): mở thẳng bằng thẻ tương ứng;
//  - Wikipedia và các trang Wikimedia: lấy riêng nội dung bài qua API công khai (cho phép trình duyệt gọi trực
//    tiếp), lọc lấy phần chữ, bảng, ảnh;
//  - còn lại: khung nhúng như trước (`embedHref`). Trang cấm nhúng thì không xem được trong app.

export type LinkKind =
  | { kind: 'image' | 'pdf' | 'video' | 'audio'; src: string }
  | { kind: 'wiki'; host: string; title: string }
  | { kind: 'page'; src: string };

const EXT: Record<string, 'image' | 'pdf' | 'video' | 'audio'> = {
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  gif: 'image',
  webp: 'image',
  svg: 'image',
  avif: 'image',
  pdf: 'pdf',
  mp4: 'video',
  webm: 'video',
  ogv: 'video',
  m4v: 'video',
  mp3: 'audio',
  wav: 'audio',
  ogg: 'audio',
  m4a: 'audio',
  aac: 'audio',
  flac: 'audio',
};
/** Các dự án Wikimedia có API HTML công khai (`/api/rest_v1/page/html/<tên bài>`). */
const WIKI_HOST =
  /^([a-z-]+\.)?(m\.)?(wikipedia|wikibooks|wiktionary|wikiversity|wikivoyage|wikinews)\.org$/;

/** Phân loại liên kết để chọn cách xem lõi nội dung. */
export function linkKind(href: string): LinkKind {
  let u: URL;
  try {
    u = new URL(href);
  } catch {
    return { kind: 'page', src: href };
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return { kind: 'page', src: href };
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  if (WIKI_HOST.test(host)) {
    const m = u.pathname.match(/^\/wiki\/(.+)$/);
    const title = m ? safeDecode(m[1]) : (u.searchParams.get('title') ?? '');
    if (title) return { kind: 'wiki', host: host.replace('.m.', '.'), title };
  }
  const ext = u.pathname.match(/\.([a-z0-9]{2,4})$/i)?.[1]?.toLowerCase();
  const direct = ext ? EXT[ext] : undefined;
  if (direct) return { kind: direct, src: href };
  return { kind: 'page', src: href };
}
const safeDecode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** Địa chỉ lấy HTML của bài Wikimedia. */
export const wikiApiUrl = (host: string, title: string) =>
  `https://${host}/api/rest_v1/page/html/${encodeURIComponent(title.replace(/ /g, '_'))}`;

const KEEP = new Set(
  (
    'section p h1 h2 h3 h4 h5 h6 ul ol li dl dt dd a b i u em strong sup sub br hr blockquote table thead ' +
    'tbody tfoot tr th td caption figure figcaption img span div small code pre cite abbr'
  ).split(' '),
);
/** Phần tử bỏ cả cụm (điều hướng, hộp thông báo, nút sửa, tham khảo…). */
const DROP =
  '.mw-editsection, .navbox, .navbox-styles, .metadata, .noprint, .ambox, .hatnote, .mw-empty-elt, ' +
  '.shortdescription, .mw-references-wrap, sup.mw-ref, .reference, [role="navigation"], .sidebar, ' +
  '.vertical-navbox, .mw-authority-control, style, script, link, meta, base, iframe, object, embed, ' +
  'form, input, button, nav, noscript, audio, video, template';

/**
 * Lọc HTML của một bài Wikimedia thành nội dung lõi an toàn: chỉ giữ thẻ chữ, bảng, ảnh; bỏ mọi thuộc tính
 * trừ `href`, `src`, `alt`, `colspan`, `rowspan`; liên kết thành địa chỉ đầy đủ, mở cửa sổ mới.
 */
export function cleanWikiHtml(html: string, host: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.body.querySelectorAll(DROP).forEach((el) => el.remove());
  const abs = (raw: string | null): string | null => {
    if (!raw) return null;
    try {
      const u = new URL(raw, `https://${host}/wiki/`);
      return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
    } catch {
      return null;
    }
  };
  const out = document.createElement('div');
  const copy = (from: Node, into: Node) => {
    from.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) {
        into.appendChild(document.createTextNode(n.textContent ?? ''));
        return;
      }
      if (!(n instanceof Element)) return;
      const tag = n.tagName.toLowerCase();
      if (!KEEP.has(tag)) {
        // Thẻ lạ: bỏ thẻ, giữ phần chữ bên trong.
        copy(n, into);
        return;
      }
      const el = document.createElement(tag);
      if (tag === 'a') {
        const href = n.getAttribute('href');
        const full = href && !href.startsWith('#') ? abs(href) : null;
        if (full) {
          el.setAttribute('href', full);
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener noreferrer');
        }
      } else if (tag === 'img') {
        const src = abs(n.getAttribute('src'));
        if (!src) return;
        el.setAttribute('src', src);
        el.setAttribute('alt', n.getAttribute('alt') ?? '');
        el.setAttribute('loading', 'lazy');
      } else if (tag === 'td' || tag === 'th') {
        for (const k of ['colspan', 'rowspan']) {
          const v = Number(n.getAttribute(k));
          if (Number.isInteger(v) && v > 1 && v <= 50) el.setAttribute(k, String(v));
        }
      }
      copy(n, el);
      into.appendChild(el);
    });
  };
  copy(doc.body, out);
  return out.innerHTML;
}
