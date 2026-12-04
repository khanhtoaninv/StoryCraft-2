// Lesson Plan của buổi: lọc HTML theo danh sách thẻ cho phép (dùng chung máy chủ lúc ghi và app lúc hiện), đổi
// chữ thường ↔ HTML. Logic thuần, không cần DOM. Mọi thứ ngoài danh sách bị bỏ; chữ bên trong thẻ lạ giữ lại.

export const RICH_MAX = 40_000;

const BLOCK = new Set(['p', 'div', 'h1', 'h2', 'h3', 'ul', 'ol', 'li']);
const TAGS = new Set([
  ...BLOCK,
  'br',
  'b',
  'u',
  'strong',
  'i',
  'em',
  'mark',
  'span',
  'a',
  'img',
  'audio',
  'video',
]);
const VOID = new Set(['br', 'img']);
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
/** Số nguyên trong khoảng; thiếu hoặc sai thì lấy mặc định. */
const whole = (v: string | undefined, lo: number, hi: number, d: number) => {
  const n = v === undefined || v === '' ? NaN : Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d;
};
/** Khung ảnh (cao, thu phóng %, tâm x / y %); app đặt kiểu từ các số đã kiểm, không nhận `style` từ ngoài. */
function frameOpen(a: Map<string, string>) {
  const h = whole(a.get('data-h'), 80, 900, 280);
  const z = whole(a.get('data-z'), 100, 400, 100);
  const x = whole(a.get('data-x'), 0, 100, 50);
  const y = whole(a.get('data-y'), 0, 100, 50);
  return `<span class="pimg" data-frame="1" data-h="${h}" data-z="${z}" data-x="${x}" data-y="${y}" style="--h:${h}px;--s:${z / 100};--x:${x}%;--y:${y}%" contenteditable="false">`;
}
/** Thẻ bỏ cả nội dung bên trong. */
const DROP = /<(script|style|template|iframe|object|svg|math)\b[\s\S]*?(<\/\1\s*>|$)/gi;
const TOKEN =
  /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;
const ATTR = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
};

const decode = (t: string) =>
  t.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, e: string) => {
    if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? m;
    const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  });

export const escapeHtml = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Chữ giữa các thẻ: giữ thực thể sẵn có, thoát dấu ngoặc nhọn. */
const text = (t: string) => escapeHtml(decode(t)).replace(/\u00a0/g, '&nbsp;');

/** Chỉ nhận link http(s) hoặc đường mở tệp của app. */
export function safeUrl(v: string): string | null {
  const u = v.trim();
  // Khoảng trắng, ký tự điều khiển trong địa chỉ: từ chối.
  if ([...u].some((c) => c.charCodeAt(0) <= 32)) return null;
  if (/^https?:\/\//i.test(u)) return u;
  return /^\/api\/v1\/[\w\-./]+$/.test(u) && !u.includes('..') ? u : null;
}

function attrsOf(raw: string) {
  const out = new Map<string, string>();
  for (const m of raw.matchAll(ATTR))
    out.set(m[1].toLowerCase(), decode(m[2] ?? m[3] ?? m[4] ?? ''));
  return out;
}

/** HTML an toàn để lưu và hiện. */
export function cleanHtml(input: string): string {
  const src = input.slice(0, RICH_MAX).replace(DROP, '');
  let out = '';
  let last = 0;
  const stack: string[] = [];
  /** Vị trí (độ sâu ngăn xếp) của các khung ảnh đang mở. */
  const frames: number[] = [];
  const pop = () => {
    const n = stack.pop();
    if (frames.at(-1) === stack.length) frames.pop();
    return n;
  };
  for (const m of src.matchAll(TOKEN)) {
    out += text(src.slice(last, m.index));
    last = m.index + m[0].length;
    const name = m[2]?.toLowerCase();
    if (!name || !TAGS.has(name)) continue;
    if (m[1]) {
      const k = stack.lastIndexOf(name);
      if (k < 0) continue;
      while (stack.length > k) out += `</${pop()}>`;
      continue;
    }
    const a = attrsOf(m[3] ?? '');
    let attrs = '';
    if (name === 'a') {
      const href = safeUrl(a.get('href') ?? '');
      if (href) attrs = ` href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer"`;
    } else if (name === 'img' || name === 'audio' || name === 'video') {
      const url = safeUrl(a.get('src') ?? '');
      if (!url) continue;
      attrs = ` src="${escapeHtml(url)}"`;
      attrs +=
        name === 'img'
          ? ` alt="${escapeHtml(a.get('alt') ?? '')}"`
          : ' controls preload="metadata"';
      // Ảnh lẻ (chưa có khung) tự vào khung mặc định: vừa ngang, cao cố định.
      if (name === 'img' && !frames.length) {
        out += `${frameOpen(new Map())}<img${attrs}></span>`;
        continue;
      }
    } else if (name === 'span') {
      // Giữ thẻ nhắc tên học sinh (`@tên`) và chữ màu.
      const id = a.get('data-student') ?? '';
      const tid = a.get('data-teacher') ?? '';
      const day = DAY.exec(a.get('data-date') ?? '');
      if (/^[\w-]{1,64}$/.test(id))
        attrs = ` class="mention" data-student="${id}" contenteditable="false"`;
      // Thẻ giáo viên và thẻ ngày (icon Lịch).
      else if (/^[\w-]{1,64}$/.test(tid))
        attrs = ` class="mention mention--t" data-teacher="${tid}" contenteditable="false"`;
      else if (day && Number(day[2]) >= 1 && Number(day[2]) <= 12 && Number(day[3]) >= 1 && Number(day[3]) <= 31)
        attrs = ` class="mention mention--d" data-date="${day[0]}" contenteditable="false"`;
      else if (a.get('data-frame') === '1') {
        frames.push(stack.length);
        out += `${frameOpen(a)}`;
        stack.push('span');
        continue;
      }
      // Chữ màu của ô Nội dung buổi học: một trong năm màu theme (`data-c` 1–5).
      else if (/^[1-5]$/.test(a.get('data-c') ?? '')) attrs = ` data-c="${a.get('data-c')}"`;
    }
    out += `<${name}${attrs}>`;
    if (!VOID.has(name)) stack.push(name);
  }
  out += text(src.slice(last));
  while (stack.length) out += `</${pop()}>`;
  // Khung ảnh không còn ảnh thì bỏ.
  return out.replace(/<span class="pimg"[^>]*><\/span>/g, '');
}

/** Chữ thường thành HTML (ghi chú nhập dạng chữ). */
export const textToHtml = (t: string) =>
  t.trim() ? `<p>${escapeHtml(t.trim()).replace(/\r?\n/g, '<br>')}</p>` : '';

/** HTML thành chữ thường (dòng tóm tắt, "Buổi trước"). */
export function plainText(html: string): string {
  return decode(
    html
      .replace(DROP, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|h1|h2|h3|li)\s*>/gi, '\n')
      .replace(/<[^>]*>/g, ''),
  )
    .replace(/\u00a0/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Lesson Plan còn gì để lưu không (chữ hoặc ảnh / audio / video). */
export const isEmptyRich = (html: string) =>
  !plainText(html) && !/<(img|audio|video)\b/i.test(html);
