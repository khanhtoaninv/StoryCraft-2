// Chữ có định dạng cơ bản của UI app (ô Nội dung của Giáo trình): đậm, nghiêng, gạch chân, gạch đầu dòng, liên kết.
// Lưu dạng HTML đã lọc: chỉ giữ thẻ trong danh sách cho phép, bỏ mọi thuộc tính trừ `href` (http, https, mailto) của
// liên kết. Chạy được ở máy chủ lẫn trình duyệt (không dùng DOM), nên máy chủ lọc lại mọi bản ghi.

export const RICH_MAX = 20000;

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeHtml = (t: string) => t.replace(/[&<>"]/g, (c) => ESC[c]);

/** Thẻ đổi sang dạng chuẩn (trình duyệt hay sinh `strong`, `em`, `div`). */
const ALIAS: Record<string, string> = {
  strong: 'b',
  em: 'i',
  div: 'p',
};
const KEEP = new Set(['b', 'i', 'u', 'ul', 'li', 'p', 'br', 'a']);
const VOID = new Set(['br']);
const SAFE_HREF = /^(https?:\/\/|mailto:)[^\s"'<>]{1,500}$/i;

const decode = (t: string) =>
  t
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');

/** Lọc HTML về tập thẻ cho phép; thẻ lạ bị bỏ nhưng giữ chữ bên trong; thẻ mở thiếu đóng được đóng lại. */
export function cleanHtml(raw: unknown, max = RICH_MAX): string {
  if (typeof raw !== 'string') return '';
  const src = raw.slice(0, max * 2);
  const out: string[] = [];
  const stack: string[] = [];
  // Bỏ hẳn nội dung script, style.
  const text = src.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, '');
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>|([^<]+)|</g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m[4] !== undefined) {
      // Chữ: giải mã rồi mã hóa lại để thực thể về một dạng.
      out.push(escapeHtml(decode(m[4])));
      continue;
    }
    if (!m[2]) {
      out.push('&lt;');
      continue;
    }
    const tag = ALIAS[m[2].toLowerCase()] ?? m[2].toLowerCase();
    if (!KEEP.has(tag)) continue;
    if (m[1]) {
      const at = stack.lastIndexOf(tag);
      if (at < 0) continue;
      while (stack.length > at) out.push(`</${stack.pop()}>`);
      continue;
    }
    if (VOID.has(tag)) {
      out.push(`<${tag}>`);
      continue;
    }
    if (tag === 'a') {
      const href = /href\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[3] ?? '');
      const url = decode(href?.[1] ?? href?.[2] ?? '').trim();
      if (!SAFE_HREF.test(url)) continue;
      out.push(`<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">`);
    } else out.push(`<${tag}>`);
    stack.push(tag);
  }
  while (stack.length) out.push(`</${stack.pop()}>`);
  const html = out.join('');
  return html.length > max ? htmlTrim(html, max) : html.trim();
}

/** Cắt quá dài: bỏ định dạng, giữ chữ. */
function htmlTrim(html: string, max: number): string {
  return `<p>${escapeHtml(htmlText(html).slice(0, max))}</p>`;
}

/** Chữ thuần của một đoạn HTML (đoạn, dòng, mục xuống dòng). */
export function htmlText(html: string): string {
  return decode(
    html
      .replace(/<(br|\/p|\/li)>/gi, '\n')
      .replace(/<[^>]*>/g, '')
      .replace(/\n{3,}/g, '\n\n'),
  ).trim();
}

/** Trống nếu không còn chữ. */
export const htmlEmpty = (html: string | undefined) => !html || htmlText(html) === '';

/** Chữ thường nhiều dòng thành HTML (mỗi dòng một đoạn). */
export const textToHtml = (t: string) =>
  t
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => `<p>${escapeHtml(l)}</p>`)
    .join('');
