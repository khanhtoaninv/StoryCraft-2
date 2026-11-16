// Chữ có định dạng trong dòng (SPEC §3, Text): đậm, nghiêng, gạch chân, màu, cỡ, liên kết.
// Lưu thành chuỗi với vài thẻ cố định: <b>, <i>, <u>, <span data-color="…" data-size="…">,
// <a href="http(s)://… | mailto:…">.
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
}

const TAG = /<(\/?)(b|i|u|span|a)((?:\s+(?:data-(?:color|size)|href)="[^"<>]*")*)\s*>/g;
export const isRich = (s: string): boolean => /<(b|i|u|span|a)[\s>]/.test(s);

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
const unesc = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const sameFormat = (a: Run, b: Run) =>
  !!a.b === !!b.b &&
  !!a.i === !!b.i &&
  !!a.u === !!b.u &&
  a.color === b.color &&
  (a.size ?? 1) === (b.size ?? 1) &&
  (a.href ?? '') === (b.href ?? '');
const formatted = (r: Run) =>
  !!(r.b || r.i || r.u || r.color || (r.size && r.size !== 1) || r.href);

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
      if (r.href) t = `<a href="${esc(r.href).replace(/"/g, '&quot;')}">${t}</a>`;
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
