// Chữ có định dạng trong dòng (SPEC §3, Text): đậm, nghiêng, gạch chân, màu, cỡ, liên kết.
// Lưu thành chuỗi với vài thẻ cố định: <b>, <i>, <u>, <span data-color="…" data-size="…">,
// <a href="http(s)://… | mailto:…">, <time datetime="YYYY-MM-DD"> (chip ngày của trình soạn),
// <span data-blank="id" data-ans="đáp án khác|…"> (ô trống cho FreeQuiz kiểu Điền, phiên 19),
// <span data-tag="box|outline|ans|task"> (nhãn: ô số đặc, ô số viền, chữ trong vòng tròn; `task` là dữ liệu cũ, vẽ như ô đặc).
// Chuỗi không có thẻ nào là chữ thường (giữ nguyên dữ liệu cũ). Xuống dòng là ký tự "\n".
export interface Run {
  text: string;
  b?: boolean;
  i?: boolean;
  u?: boolean;
  /** Tham chiếu màu: "token:color.x" hoặc "#RRGGBB". */
  color?: string;
  /** Hệ số cỡ chữ so với cỡ của đối tượng (ví dụ 0,75 hoặc 1,5). */
  size?: number;
  /** Liên kết (SPEC §6.12): chỉ `http`, `https`, `mailto`. */
  href?: string;
  /** Cách mở liên kết khi xem (đợt D–L 6): `app` = trong app, `new` = cửa sổ mới; vắng mặt = hỏi. */
  open?: 'app' | 'new' | 'ask';
  /** Chip ngày (SPEC §6.12, đợt D–L 3): ngày dạng `YYYY-MM-DD`; chữ của đoạn là ngày đã định dạng. */
  date?: string;
  /** Ô trống (FreeQuiz kiểu Điền): id ô; chữ của đoạn là đáp án đầu tiên. */
  blank?: string;
  /** Các đáp án chấp nhận khác của ô trống, phân cách bằng "|". */
  ans?: string;
  /** Bản 10: kiểu ô trống (`data-kind`): chọn trong câu / bấm từ sai rồi gõ lại; vắng mặt = gõ. */
  bkind?: 'choose' | 'fix';
  /** Bản 10: lựa chọn sai (chọn trong câu) hoặc từ sai hiện ra (sửa lỗi), phân cách "|" (`data-opts`). */
  opts?: string;
  /** Nhãn: `box` ô số đặc, `outline` ô số viền, `ans` chữ trong vòng tròn, `task` (cũ) vẽ như `box`; chữ của đoạn là nội dung nhãn. */
  tag?: 'box' | 'outline' | 'task' | 'ans';
}

const TAG =
  /<(\/?)(b|i|u|span|a|time)((?:\s+(?:data-(?:color|size|open|blank|ans|kind|opts|tag)|href|datetime)="[^"<>]*")*)\s*>/g;
export const isRich = (s: string): boolean => /<(b|i|u|span|a|time)[\s>]/.test(s);

/** Ngày hợp lệ dạng `YYYY-MM-DD`; sai trả null. */
export function safeDate(raw: string | null | undefined): string | null {
  const s = (raw ?? '').trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]
    ? s
    : null;
}
/** Ngày hiển thị kiểu vi-VN: `DD/MM/YYYY`. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
/** Chuỗi chuẩn của một chip ngày. */
export const dateChip = (iso: string) => `<time datetime="${iso}">${formatDate(iso)}</time>`;

/** Địa chỉ liên kết được phép: `http`, `https`, `mailto`; còn lại (kể cả `javascript:`) trả null. */
export function safeHref(raw: string | null | undefined): string | null {
  const s = (raw ?? '').trim();
  if (!s || /[\s<>"]/.test(s)) return null;
  if (/^(https?:\/\/|mailto:)[^\s]+$/i.test(s)) return s;
  // Người dùng gõ thiếu giao thức ("example.com/a"): coi là https.
  if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(s)) return `https://${s}`;
  return null;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unesc = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
const escAttr = (s: string) => esc(s).replace(/"/g, '&quot;');
const sameFormat = (a: Run, b: Run) =>
  !!a.b === !!b.b &&
  !!a.i === !!b.i &&
  !!a.u === !!b.u &&
  a.color === b.color &&
  (a.size ?? 1) === (b.size ?? 1) &&
  (a.href ?? '') === (b.href ?? '') &&
  (a.open ?? '') === (b.open ?? '') &&
  (a.blank ?? '') === (b.blank ?? '') &&
  (a.ans ?? '') === (b.ans ?? '') &&
  (a.bkind ?? '') === (b.bkind ?? '') &&
  (a.opts ?? '') === (b.opts ?? '') &&
  // Hai nhãn liền nhau không gộp vào nhau.
  !a.tag &&
  !b.tag &&
  // Hai chip ngày liền nhau không gộp vào nhau.
  !a.date &&
  !b.date;
const formatted = (r: Run) =>
  !!(
    r.b ||
    r.i ||
    r.u ||
    r.color ||
    (r.size && r.size !== 1) ||
    r.href ||
    r.date ||
    r.blank ||
    r.tag
  );

/** Gộp các đoạn liền nhau cùng định dạng, bỏ đoạn rỗng. */
export function normalizeRuns(runs: Run[]): Run[] {
  const out: Run[] = [];
  for (const r of runs) {
    if (!r.text) continue;
    const last = out[out.length - 1];
    if (last && sameFormat(last, r)) last.text += r.text;
    else out.push({ ...r, size: r.size === 1 ? undefined : r.size });
  }
  return out;
}

export function parseRich(s: string): Run[] {
  if (!isRich(s)) return s ? [{ text: s }] : [];
  const runs: Run[] = [];
  const stack: Run[] = [{ text: '' }];
  let at = 0;
  const push = (raw: string) => raw && runs.push({ ...stack[stack.length - 1], text: unesc(raw) });
  for (const m of s.matchAll(TAG)) {
    push(s.slice(at, m.index));
    at = m.index + m[0].length;
    const [, close, tag, attrs] = m;
    if (close) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const cur: Run = { ...stack[stack.length - 1] };
    if (tag === 'b') cur.b = true;
    else if (tag === 'i') cur.i = true;
    else if (tag === 'u') cur.u = true;
    else if (tag === 'a') {
      const href = safeHref(unesc(/href="([^"]*)"/.exec(attrs)?.[1] ?? '').replace(/&quot;/g, '"'));
      if (href) cur.href = href;
      const open = /data-open="(app|new|ask)"/.exec(attrs)?.[1];
      if (href && open) cur.open = open as 'app' | 'new' | 'ask';
    } else if (tag === 'time') {
      const date = safeDate(/datetime="([^"]*)"/.exec(attrs)?.[1]);
      if (date) cur.date = date;
    } else if (/data-tag="/.test(attrs)) {
      const tag = /data-tag="(box|outline|task|ans)"/.exec(attrs)?.[1];
      if (tag) cur.tag = tag as NonNullable<Run['tag']>;
    } else if (/data-blank="/.test(attrs)) {
      const id = /data-blank="([\w-]+)"/.exec(attrs)?.[1];
      if (id) cur.blank = id;
      const ans = /data-ans="([^"]*)"/.exec(attrs)?.[1];
      if (id && ans) cur.ans = unesc(ans);
      const kind = /data-kind="(choose|fix)"/.exec(attrs)?.[1];
      if (id && kind) cur.bkind = kind as 'choose' | 'fix';
      const opts = /data-opts="([^"]*)"/.exec(attrs)?.[1];
      if (id && kind && opts) cur.opts = unesc(opts);
    } else {
      const color = /data-color="([^"]*)"/.exec(attrs)?.[1];
      const size = Number(/data-size="([^"]*)"/.exec(attrs)?.[1]);
      if (color && /^(token:color\.[\w-]+|#[0-9a-fA-F]{6})$/.test(color)) cur.color = color;
      if (Number.isFinite(size) && size >= 0.25 && size <= 4) cur.size = size;
    }
    stack.push(cur);
  }
  push(s.slice(at));
  return normalizeRuns(runs);
}

/** Chuỗi chuẩn của các đoạn. Không đoạn nào có định dạng thì trả chữ thường. */
export function serializeRuns(input: Run[]): string {
  const runs = normalizeRuns(input);
  if (!runs.some(formatted)) return runs.map((r) => r.text).join('');
  return runs
    .map((r) => {
      let t = esc(r.text);
      if (r.u) t = `<u>${t}</u>`;
      if (r.i) t = `<i>${t}</i>`;
      if (r.b) t = `<b>${t}</b>`;
      if (r.color || (r.size && r.size !== 1)) {
        const a = `${r.color ? ` data-color="${r.color}"` : ''}${r.size && r.size !== 1 ? ` data-size="${r.size}"` : ''}`;
        t = `<span${a}>${t}</span>`;
      }
      if (r.blank)
        t = `<span data-blank="${r.blank}"${r.ans ? ` data-ans="${escAttr(r.ans)}"` : ''}${r.bkind ? ` data-kind="${r.bkind}"` : ''}${r.bkind && r.opts ? ` data-opts="${escAttr(r.opts)}"` : ''}>${t}</span>`;
      if (r.tag) t = `<span data-tag="${r.tag}">${t}</span>`;
      if (r.date) t = `<time datetime="${r.date}">${t}</time>`;
      if (r.href)
        t = `<a href="${esc(r.href).replace(/"/g, '&quot;')}"${r.open ? ` data-open="${r.open}"` : ''}>${t}</a>`;
      return t;
    })
    .join('');
}

/** Chữ thuần (bỏ định dạng) của một nội dung. */
export function plainText(s: string): string {
  return parseRich(s)
    .map((r) => r.text)
    .join('');
}

/** Thay `%tên%` bằng giá trị biến khi dạy (SPEC §2.7). Tên không phải biến thì giữ nguyên. */
export function substVars(text: string, vars: Record<string, unknown>): string {
  if (!text.includes('%')) return text;
  return text.replace(/%([A-Za-z_][A-Za-z0-9_]*)%/g, (m, name: string) =>
    name in vars ? String(vars[name]) : m,
  );
}
