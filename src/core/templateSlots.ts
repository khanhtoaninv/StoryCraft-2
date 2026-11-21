// Ô thay của mẫu (mốc 10 đợt 2; `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 9.1, T2, T5): đọc, ghi, đề xuất.
// Ô thay trỏ `obj` + `field`; `field` là đường dẫn chấm trong đối tượng, chỉ nhận các đường dẫn thuộc danh sách cố
// định dưới đây (`fieldKind`), đường dẫn lạ bị bỏ qua. Không đụng DOM.
import { newId } from './ids';
import { questionsToText, textToQuestions, type QLike } from './questionText';
import type { Obj, TemplateSlot } from './types';

type Kind = TemplateSlot['kind'];

/** Danh sách cố định các trường thay được: mẫu đường dẫn → kiểu ô. */
const FIELDS: [RegExp, Kind][] = [
  [/^text$/, 'text'],
  [/^text\.\d+$/, 'text'],
  [/^img\.items\.\d+\.src$/, 'image'],
  [/^audios\.\d+$/, 'audio'],
  [/^card\.text\.(title|sub|meta|ex|num)$/, 'text'],
  [/^card\.text\.list$/, 'answers'],
  [/^card\.media\.img$/, 'image'],
  [/^card\.media\.aud$/, 'audio'],
  [/^card\.flash\.(front|back)\.text$/, 'text'],
  [/^card\.flash\.(front|back)\.img$/, 'image'],
  [/^card\.flash\.(front|back)\.audio$/, 'audio'],
  [/^card\.compare\.cols\.\d+\.title$/, 'text'],
  [/^card\.compare\.cols\.\d+\.items$/, 'answers'],
  // Mốc 10 đợt 9: ô / chữ của từng bước card Flow (Dòng thời gian, Các bước).
  [/^card\.diagram\.nodes\.\d+\.(stage|text)$/, 'text'],
  // Cả danh sách câu của Quiz Card bằng một ô chữ (mốc 10 đợt 7, `questionText.ts`).
  [/^quiz\.questions$/, 'answers'],
  [/^quiz\.questions\.\d+\.prompt$/, 'text'],
  [/^quiz\.questions\.\d+\.options$/, 'answers'],
  [/^quiz\.questions\.\d+\.media\.img$/, 'image'],
  [/^quiz\.questions\.\d+\.media\.audio$/, 'audio'],
  [/^quiz\.text\.(shared|guide)$/, 'text'],
  // Mốc 10 đợt 7: tệp của nút Audio; nội dung khung của Icon Note (bài mẫu).
  [/^config\.src$/, 'audio'],
  [/^config\.note\.body$/, 'text'],
];

/** Trường "cả danh sách câu" của Quiz Card. */
const QUESTIONS = 'quiz.questions';

/** Kiểu ô của một trường, hoặc null khi trường không thuộc danh sách cố định. */
export function fieldKind(field: string): Kind | null {
  for (const [re, k] of FIELDS) if (re.test(field)) return k;
  return null;
}

const parts = (field: string) => field.split('.');
function getPath(o: unknown, field: string): unknown {
  let v = o;
  for (const p of parts(field)) {
    if (v === null || typeof v !== 'object') return undefined;
    v = (v as Record<string, unknown>)[p];
  }
  return v;
}
function setPath(o: Record<string, unknown>, field: string, value: unknown) {
  const ps = parts(field);
  let v: Record<string, unknown> = o;
  for (const p of ps.slice(0, -1)) {
    const next = v[p];
    if (next === null || typeof next !== 'object') return false;
    v = next as Record<string, unknown>;
  }
  v[ps[ps.length - 1]] = value;
  return true;
}

/** Chữ thường của một giá trị HTML (thẻ bỏ, `<br>` / hết đoạn thành xuống dòng). */
export function htmlToPlain(html: string): string {
  if (!html.includes('<') && !html.includes('&')) return html;
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>\s*(?=.)/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Giá trị chữ mới cho trường đang chứa `old`: trường cũ là HTML thì ghi HTML (thoát ký tự, xuống dòng = `<br>`). */
function plainToField(value: string, old: unknown): string {
  if (typeof old !== 'string' || !/<[a-z/]/i.test(old)) return value;
  if (htmlToPlain(old) === value) return old;
  const body = value.split('\n').map(escapeHtml).join('<br>');
  const m = /^<(p|h[1-6]|div)(\s[^>]*)?>/i.exec(old.trim());
  return m ? `<${m[1]}${m[2] ?? ''}>${body}</${m[1]}>` : body;
}

const optText = (op: unknown) =>
  op && typeof op === 'object' ? htmlToPlain(String((op as { text?: unknown }).text ?? '')) : '';

/** Giá trị đang có của ô thay trong các đối tượng (chữ; ô `answers` = mỗi dòng một mục; ảnh / âm = tham chiếu). */
export function readSlot(objs: Obj[], slot: TemplateSlot): string {
  if (!('obj' in slot.target)) return '';
  const { obj, field } = slot.target;
  const o = objs.find((x) => x.id === obj);
  if (!o || !fieldKind(field)) return '';
  const v = getPath(o, field);
  if (slot.kind === 'answers') {
    if (!Array.isArray(v)) return '';
    if (field === QUESTIONS) return questionsToText(v as QLike[]);
    return v.map((x) => (typeof x === 'string' ? htmlToPlain(x) : optText(x))).join('\n');
  }
  if (typeof v !== 'string') return '';
  return slot.kind === 'text' ? htmlToPlain(v) : v;
}

/**
 * Ghi giá trị vào ô thay (sửa thẳng `objs`, người gọi đưa bản nháp hoặc bản sao). Ô `answers` của câu hỏi:
 * dòng thứ n thay chữ đáp án n, dòng thừa thêm đáp án mới, đáp án thừa bị bỏ (kèm khỏi danh sách đáp án đúng).
 * Trả về false khi ô trỏ tới đối tượng / trường không có.
 */
export function writeSlot(objs: Obj[], slot: TemplateSlot, value: string): boolean {
  if (!('obj' in slot.target)) return false;
  const { obj, field } = slot.target;
  const o = objs.find((x) => x.id === obj) as unknown as Record<string, unknown> | undefined;
  if (!o || fieldKind(field) !== slot.kind) return false;
  const old = getPath(o, field);
  if (slot.kind === 'answers') {
    if (!Array.isArray(old)) return false;
    if (field === QUESTIONS) {
      const qs = old as QLike[];
      return setPath(o, field, textToQuestions(value, qs, qs[0]?.kind));
    }
    const lines = value
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (old.every((x) => typeof x === 'string')) return setPath(o, field, lines);
    const next = lines.map((text, i) => {
      const prev = old[i] as Record<string, unknown> | undefined;
      if (prev && typeof prev === 'object') return { ...prev, text: plainToField(text, prev.text) };
      return { id: newId('op'), text, img: null, emoji: null };
    });
    setPath(o, field, next);
    // Đáp án đúng trỏ tới đáp án đã bỏ thì gỡ.
    const q = getPath(o, field.replace(/\.options$/, '')) as Record<string, unknown> | undefined;
    if (q && Array.isArray(q.answer)) {
      const ids = new Set(next.map((x) => x.id));
      q.answer = (q.answer as unknown[]).filter((a) => typeof a !== 'string' || ids.has(a));
    }
    return true;
  }
  if (old !== undefined && old !== null && typeof old !== 'string') return false;
  return setPath(o, field, slot.kind === 'text' ? plainToField(value, old) : value || null);
}

const CARD_TEXT: Record<string, string> = {
  title: 'Tiêu đề',
  sub: 'Mô tả',
  meta: 'Dòng phụ',
  ex: 'Ví dụ',
  num: 'Con số',
  list: 'Danh sách',
};
function fieldLabel(field: string): string {
  const ps = parts(field);
  const n = (i: number) => Number(ps[i]) + 1;
  if (ps[0] === 'text') return ps.length > 1 ? `Chữ ${n(1)}` : 'Chữ';
  if (ps[0] === 'img') return `Hình ${n(2)}`;
  if (ps[0] === 'audios') return `Âm ${n(1)}`;
  if (field.startsWith('card.text.')) return CARD_TEXT[ps[2]] ?? ps[2];
  if (field === 'config.src') return 'Tệp âm';
  if (field === 'config.note.body') return 'Nội dung ghi chú';
  if (field === 'card.media.img') return 'Ảnh';
  if (field === 'card.media.aud') return 'Âm';
  if (ps[1] === 'flash') {
    const side = ps[2] === 'front' ? 'Mặt trước' : 'Mặt sau';
    return `${side} · ${{ text: 'chữ', img: 'ảnh', audio: 'âm' }[ps[3]] ?? ps[3]}`;
  }
  if (ps[1] === 'compare') return `Cột ${n(3)} · ${ps[4] === 'title' ? 'tiêu đề' : 'các ý'}`;
  if (field === QUESTIONS) return 'Các câu hỏi';
  if (ps[0] === 'quiz' && ps[1] === 'text')
    return ps[2] === 'guide' ? 'Hướng dẫn' : 'Nội dung chung';
  if (ps[0] === 'quiz') {
    const what =
      ps[3] === 'prompt'
        ? 'câu hỏi'
        : ps[3] === 'options'
          ? 'đáp án'
          : ps[4] === 'img'
            ? 'ảnh'
            : 'âm';
    return `Câu ${n(2)} · ${what}`;
  }
  return field;
}

/** Mọi trường có nội dung của một đối tượng (theo danh sách cố định), theo thứ tự gặp. */
function filledFields(o: Obj): string[] {
  const out: string[] = [];
  const walk = (v: unknown, path: string) => {
    // Ô "cả danh sách câu" không đề xuất khi lưu mẫu (đề xuất từng câu như trước).
    if (path && path !== QUESTIONS && fieldKind(path)) {
      const k = fieldKind(path)!;
      const ok =
        k === 'answers'
          ? Array.isArray(v) && v.length > 0
          : typeof v === 'string' && htmlToPlain(v).trim() !== '';
      // Phần card đang tắt thì không đề xuất.
      const off = /^card\.(text|media)\.(\w+)$/.exec(path);
      const parts = (o.card as { parts?: Record<string, boolean> } | undefined)?.parts;
      if (ok && !(off && parts?.[off[2]] === false)) out.push(path);
      return;
    }
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, path ? `${path}.${i}` : String(i)));
    else if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v as Record<string, unknown>))
        walk(x, path ? `${path}.${k}` : k);
    else if (typeof v === 'string' && path === 'text' && v.trim()) out.push(path);
  };
  for (const key of ['text', 'img', 'audios', 'card', 'quiz'] as const)
    if (o[key] !== undefined) walk(o[key], key);
  return out;
}

/**
 * Ô thay app đề xuất khi lưu Mẫu của tôi (T5): mỗi trường có nội dung của các đối tượng trong mẫu (chữ, ảnh,
 * âm, danh sách đáp án). Người dùng bỏ tích ô không cần.
 */
export function suggestSlots(objs: Obj[]): TemplateSlot[] {
  const out: TemplateSlot[] = [];
  const many = objs.filter((o) => filledFields(o).length > 0).length > 1;
  for (const o of objs)
    for (const field of filledFields(o)) {
      const kind = fieldKind(field)!;
      const label = fieldLabel(field);
      out.push({
        id: `s${out.length + 1}`,
        label: many ? `${o.name} · ${label}` : label,
        kind,
        target: { obj: o.id, field },
      });
    }
  return out;
}

/** Ô thay sau khi đổi id đối tượng (chèn mẫu cấp id mới); ô trỏ đối tượng không còn thì bỏ. */
export function remapSlots(slots: TemplateSlot[], idMap: Map<string, string>): TemplateSlot[] {
  return slots.flatMap((s) => {
    if (!('obj' in s.target)) return [s];
    const to = idMap.get(s.target.obj);
    return to ? [{ ...s, target: { ...s.target, obj: to } }] : [];
  });
}
