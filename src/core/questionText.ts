// Câu hỏi của Quiz Card ↔ chữ thô (mốc 10 đợt 7). Ô thay `quiz.questions` của 20 dạng Task phổ thông đọc / ghi
// cả danh sách câu bằng một ô chữ: người soạn gõ hoặc dán nội dung theo cách viết quen trong sách, số câu tùy ý.
// Đợt 8 (bộ nhận dạng) và mốc 15 (AI) chỉ cần sinh ra đúng chữ này. Hàm thuần, không đụng DOM.
//
// Mỗi câu một khối, các khối cách nhau một dòng trống. Cách viết theo kiểu câu:
// - Chọn một / nhiều: dòng đầu là câu hỏi, mỗi dòng sau một đáp án; `*` ở đầu dòng = đáp án đúng.
// - Đúng / Sai: dòng đầu (tùy chọn) là câu hỏi; mỗi dòng `T: …`, `F: …` hoặc `NG: …` (Not Given).
// - Viết: dòng đầu là câu hỏi; mỗi dòng `= …` là một đáp án được chấp nhận.
// - Điền / kéo từ / gạch chân: dòng có `[ ]` là câu mẫu (chỗ trống trong ngoặc vuông); dòng khác là câu hỏi.
// - Ghép / nối: dòng đầu là câu hỏi; mỗi dòng `vế trái = vế phải`.
// - Phân loại: dòng đầu là câu hỏi; mỗi dòng `Tên nhóm: mục, mục, …`.
import { newId } from './ids';

/** Phần câu hỏi mà bộ chuyển đọc / ghi (trùng tên trường với `Question` của Quiz Card). */
export interface QLike {
  id: string;
  kind: string;
  prompt: string;
  options?: { id: string; text?: string | null; [k: string]: unknown }[];
  answer?: string[];
  pairs?: { item: string; target: string; [k: string]: unknown }[];
  groups?: { name: string; items: string[] }[];
  template?: string;
  accept?: string[];
  labels?: string[];
  [k: string]: unknown;
}

const CHOICE = ['one', 'many'];
const TEMPLATE = ['cloze', 'dnd-words', 'underline'];
const PAIRS = ['dnd-pairs', 'dnd-topbottom', 'link'];
/** Kiểu câu mà bộ chuyển hiểu (câu kiểu khác giữ nguyên, không đọc / ghi). */
export const TEXT_KINDS = ['one', 'many', 'tf', 'write', ...TEMPLATE, ...PAIRS, 'dnd-sort'];

const strip = (html: string | null | undefined) =>
  String(html ?? '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

const TF_TAG: Record<string, string> = { T: 'T', F: 'F', N: 'NG' };

/** Chữ của một câu. */
export function questionToText(q: QLike): string {
  const out: string[] = [];
  const prompt = strip(q.prompt);
  const ans = q.answer ?? [];
  if (CHOICE.includes(q.kind)) {
    out.push(prompt);
    for (const o of q.options ?? []) out.push(`${ans.includes(o.id) ? '*' : ''}${strip(o.text)}`);
  } else if (q.kind === 'tf') {
    const opts = q.options ?? [];
    if (!opts.length) {
      const v = ans.includes('T') ? 'T' : ans.includes('N') ? 'N' : 'F';
      out.push(`${TF_TAG[v]}: ${prompt}`);
    } else {
      if (prompt) out.push(prompt);
      for (const o of opts) {
        const v = ans.includes(o.id) ? 'T' : ans.includes(`n:${o.id}`) ? 'N' : 'F';
        out.push(`${TF_TAG[v]}: ${strip(o.text)}`);
      }
    }
  } else if (q.kind === 'write') {
    out.push(prompt);
    for (const a of q.accept ?? []) out.push(`= ${a}`);
  } else if (TEMPLATE.includes(q.kind)) {
    if (prompt) out.push(prompt);
    out.push(...String(q.template ?? '').split('\n'));
  } else if (PAIRS.includes(q.kind)) {
    out.push(prompt);
    for (const p of q.pairs ?? []) out.push(`${p.item} = ${p.target}`);
  } else if (q.kind === 'dnd-sort') {
    out.push(prompt);
    for (const g of q.groups ?? []) out.push(`${g.name}: ${(g.items ?? []).join(', ')}`);
  }
  return out.filter((l, i) => i > 0 || l !== '').join('\n');
}

/** Chữ của cả danh sách câu (câu kiểu lạ bị bỏ qua). */
export function questionsToText(qs: QLike[]): string {
  return qs
    .filter((q) => TEXT_KINDS.includes(q.kind))
    .map(questionToText)
    .join('\n\n');
}

/** Tách khối câu (cách nhau dòng trống). */
export function splitBlocks(text: string): string[][] {
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((b) =>
      b
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    )
    .filter((b) => b.length > 0);
}

const TF_RE = /^(T|F|NG|N|True|False|Not\s*Given|Đ|S)\s*[:.)-]\s*(.*)$/i;
function tfValue(tag: string): 'T' | 'F' | 'N' {
  const t = tag.toLowerCase().replace(/\s+/g, '');
  if (t === 't' || t === 'true' || t === 'đ') return 'T';
  if (t === 'ng' || t === 'n' || t === 'notgiven') return 'N';
  return 'F';
}
/** Bỏ nhãn "A." / "b)" / "1." ở đầu đáp án. */
const OPT_LABEL = /^(?:[A-Ha-h]|\d{1,2})[.)]\s+/;

function blank(kind: string, id = newId('q')): QLike {
  return {
    id,
    kind,
    prompt: '',
    media: { img: null, audio: null, video: null },
    hint: '',
    why: '',
    points: 1,
  };
}

/** Ghi một khối chữ vào câu `base` (bản sao); id đáp án cũ giữ theo thứ tự để đáp án đúng còn trỏ đúng. */
export function textToQuestion(lines: string[], base: QLike): QLike {
  const q: QLike = { ...base };
  const kind = q.kind;
  const oldOpts = q.options ?? [];
  const optAt = (i: number, text: string) => {
    const prev = oldOpts[i];
    return prev ? { ...prev, text } : { id: newId('op'), text, img: null, emoji: null };
  };
  if (CHOICE.includes(kind)) {
    const [prompt, ...rest] = lines;
    q.prompt = prompt ?? '';
    if (rest.length) {
      const opts = rest.map((l, i) => {
        const star = l.startsWith('*');
        const text = (star ? l.slice(1).trim() : l).replace(OPT_LABEL, '');
        return { o: optAt(i, text), star };
      });
      q.options = opts.map((x) => x.o);
      const stars = opts.filter((x) => x.star).map((x) => x.o.id);
      if (stars.length) q.answer = stars;
      else {
        const ids = new Set(q.options.map((o) => o.id));
        q.answer = (q.answer ?? []).filter((a) => ids.has(a));
        if (!q.answer.length && q.options[0]) q.answer = [q.options[0].id];
      }
      if (kind === 'one' && q.answer.length > 1) q.kind = 'many';
    }
  } else if (kind === 'tf') {
    const rows = lines.map((l) => TF_RE.exec(l));
    const prompt = lines.filter((_, i) => !rows[i]).join(' ');
    const stmts = rows.flatMap((m) => (m ? [{ v: tfValue(m[1]), text: m[2].trim() }] : []));
    const single = !oldOpts.length && stmts.length === 1 && !prompt;
    if (single) {
      q.prompt = stmts[0].text;
      q.answer = [stmts[0].v === 'F' ? '' : stmts[0].v].filter(Boolean);
      delete q.options;
    } else {
      if (prompt || !stmts.length) q.prompt = prompt;
      if (stmts.length) {
        q.options = stmts.map((s, i) => optAt(i, s.text));
        q.answer = stmts.flatMap((s, i) =>
          s.v === 'T' ? [q.options![i].id] : s.v === 'N' ? [`n:${q.options![i].id}`] : [],
        );
      }
    }
    if (stmts.some((s) => s.v === 'N') && (q.labels?.length ?? 0) < 3)
      q.labels = [...(q.labels ?? ['True', 'False']).slice(0, 2), 'Not Given'];
  } else if (kind === 'write') {
    const acc = lines.filter((l) => l.startsWith('='));
    const other = lines.filter((l) => !l.startsWith('='));
    q.prompt = other[0] ?? '';
    const more = acc.length ? acc.map((l) => l.slice(1).trim()) : other.slice(1);
    if (more.length) q.accept = more.filter(Boolean);
  } else if (TEMPLATE.includes(kind)) {
    const tpl = lines.filter((l) => l.includes('['));
    const other = lines.filter((l) => !l.includes('['));
    // Câu mẫu đã có chỗ trống thì câu hỏi riêng là tùy chọn: không gõ thì bỏ (không giữ chữ mẫu cũ).
    q.prompt = tpl.length ? other.join(' ') : other.join(' ') || q.prompt;
    if (tpl.length) q.template = tpl.join('\n');
  } else if (PAIRS.includes(kind)) {
    const rows = lines.filter((l) => l.includes('='));
    const other = lines.filter((l) => !l.includes('='));
    if (other.length) q.prompt = other.join(' ');
    if (rows.length) {
      const old = q.pairs ?? [];
      q.pairs = rows.map((l, i) => {
        const at = l.indexOf('=');
        return { ...(old[i] ?? {}), item: l.slice(0, at).trim(), target: l.slice(at + 1).trim() };
      });
    }
  } else if (kind === 'dnd-sort') {
    const rows = lines.filter((l) => l.includes(':'));
    const other = lines.filter((l) => !l.includes(':'));
    if (other.length) q.prompt = other.join(' ');
    if (rows.length)
      q.groups = rows.map((l) => {
        const at = l.indexOf(':');
        return {
          name: l.slice(0, at).trim(),
          items: l
            .slice(at + 1)
            .split(/[,;]/)
            .map((s) => s.trim())
            .filter(Boolean),
        };
      });
  }
  return q;
}

/**
 * Danh sách câu mới từ chữ. Khối thứ n ghi vào câu thứ n (giữ id, ảnh, âm, giải thích); khối thừa thành câu
 * mới cùng kiểu với câu cuối (hoặc `kind`); câu thừa bị bỏ. Chữ rỗng thì giữ nguyên danh sách cũ.
 */
export function textToQuestions(text: string, old: QLike[], kind = 'one'): QLike[] {
  const blocks = splitBlocks(text);
  if (!blocks.length) return old;
  const known = old.filter((q) => TEXT_KINDS.includes(q.kind));
  const last = known[known.length - 1];
  return blocks.map((lines, i) => {
    const base: QLike = known[i]
      ? known[i]
      : last
        ? {
            ...blank(last.kind),
            ...(last.labels ? { labels: [...last.labels] } : {}),
            ...(last.blankKind ? { blankKind: last.blankKind } : {}),
            ...(last.grade ? { grade: JSON.parse(JSON.stringify(last.grade)) as unknown } : {}),
            // Đúng / Sai một câu thì câu mới cũng một câu.
            ...(last.kind === 'tf' && !last.options?.length ? {} : { options: [] }),
          }
        : { ...blank(kind), options: [] };
    if (!known[i] && base.kind === 'tf' && !last?.options?.length) delete base.options;
    return textToQuestion(lines, base);
  });
}
