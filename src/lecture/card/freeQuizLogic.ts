// FreeQuiz (Quiz đối tượng thứ 6, phiên 19): không có khung, không tự vẽ câu hỏi / đáp án. Người soạn
// dựng câu hỏi, đáp án bằng đối tượng thường; FreeQuiz trỏ tới các đối tượng đó và chỉ gắn tương tác
// (chọn, chấm, đánh dấu đúng / sai, đảo vị trí, mở đáp án). Hàm thuần, không đụng DOM.
import type { Grade } from '../../core/gradeText';
import type { Obj } from '../../core/types';
import { parseRich, serializeRuns } from '../rich';
import type { Question, QuizData } from './quiz';

/** Sáu kiểu câu của FreeQuiz (`questions[i].kind`). */
export type FKind = 'pickOne' | 'pickMany' | 'fill' | 'match' | 'order' | 'sort';
export const F_KINDS: { id: FKind; label: string }[] = [
  { id: 'pickOne', label: 'Chọn một' },
  { id: 'pickMany', label: 'Chọn nhiều' },
  { id: 'fill', label: 'Điền' },
  { id: 'match', label: 'Ghép cặp' },
  { id: 'order', label: 'Sắp xếp' },
  { id: 'sort', label: 'Phân loại' },
];

/** Tham chiếu tới đáp án: một đối tượng, cả một nhóm, hoặc (Điền) một ô trống trong Text. */
export interface FRef {
  obj?: string;
  group?: string;
  blank?: string;
}
export interface FQuestion {
  id: string;
  kind: FKind;
  /** Đảo vị trí các đáp án trong câu mỗi lần vào layer / làm lại. */
  shuffle?: boolean;
  /** Lượt thử (0 = không giới hạn). */
  tries?: number;
  points?: number;
  /** Vị trí nút Submit của câu (Submit theo câu), tọa độ logic của layer; vắng mặt = góc dưới phải. */
  btn?: { x: number; y: number } | null;
  /** Chọn một / Chọn nhiều: đáp án và chỉ số các đáp án đúng. */
  options?: FRef[];
  correct?: number[];
  /** Điền: các ô trống (Text + id ô). */
  blanks?: FRef[];
  caseSensitive?: boolean;
  /** Ghép cặp: mỗi cặp một vế trái, một vế phải. */
  pairs?: { left: FRef; right: FRef }[];
  /** Sắp xếp (thứ tự đúng) / Phân loại (vật kéo). */
  items?: FRef[];
  /** Phân loại: vùng đích và vùng đúng của từng vật (chỉ số trong `zones`). */
  zones?: FRef[];
  answer?: number[];
  /** Bản 10, Điền: phần bỏ qua khi chấm (`grade.ignore`). */
  grade?: Grade;
  /**
   * Bản 10, Sắp xếp: xẻ chữ của Text (`items[0]`) thành thẻ theo từ, ký tự hay dòng (mỗi dòng một câu, mốc 10
   * đợt 7); vắng mặt = sắp đối tượng.
   */
  unit?: 'word' | 'char' | 'line';
}
export interface FreeQuizConfig {
  /** Submit theo câu (mỗi câu một nút) hay toàn trang (một nút ở chỗ của đối tượng FreeQuiz). */
  submit: 'question' | 'page';
  /** Hiện nút Làm lại sau mỗi lần Submit (vắng mặt = có; phiên 20). */
  retry: boolean;
  /** Ẩn đáp án: không có biểu tượng bóng đèn "Mở đáp án" (vắng mặt = ẩn; phiên 20). */
  hideAnswer: boolean;
  questions: FQuestion[];
}

export const isFreeQuiz = (o: Obj | null | undefined): boolean => o?.type === 'freequiz';

/** Khóa của tham chiếu (dùng làm id đáp án khi chấm). */
export const refKey = (r: FRef): string =>
  r.group ? `g:${r.group}` : r.blank ? `${r.obj ?? ''}#${r.blank}` : (r.obj ?? '');
export const sameRef = (a: FRef, b: FRef) => refKey(a) === refKey(b);

const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const isRef = (v: unknown): v is FRef =>
  !!v &&
  typeof v === 'object' &&
  (typeof (v as FRef).obj === 'string' || typeof (v as FRef).group === 'string');

/** `config` của FreeQuiz đã chuẩn hóa (thiếu / sai thì về mặc định). */
export function freeQuizOf(obj: Obj): FreeQuizConfig {
  const c = (obj.config ?? {}) as Record<string, unknown>;
  return {
    submit: c.submit === 'page' ? 'page' : 'question',
    retry: c.retry !== false,
    hideAnswer: c.hideAnswer !== false,
    questions: arr<FQuestion>(c.questions).filter(
      (q) => !!q && typeof q.id === 'string' && F_KINDS.some((k) => k.id === q.kind),
    ),
  };
}

/** Mọi tham chiếu của một câu. */
export function refsOf(q: FQuestion): FRef[] {
  return [
    ...arr<FRef>(q.options),
    ...arr<FRef>(q.blanks),
    ...arr<{ left: FRef; right: FRef }>(q.pairs).flatMap((p) => [p.left, p.right]),
    ...arr<FRef>(q.items),
    ...arr<FRef>(q.zones),
  ].filter(isRef);
}

/**
 * Các đáp án được đổi chỗ khi đảo ngẫu nhiên: Chọn một / nhiều và Sắp xếp: mọi đáp án; Ghép cặp: vế phải;
 * Phân loại: vật kéo. Thứ tự này khớp với `order` của trạng thái làm bài (`startQuiz`).
 */
export function shuffleRefs(q: FQuestion): FRef[] {
  switch (q.kind) {
    case 'pickOne':
    case 'pickMany':
      return arr<FRef>(q.options);
    case 'order':
      return arr<FRef>(q.items);
    case 'match':
      return arr<{ left: FRef; right: FRef }>(q.pairs).map((p) => p.right);
    case 'sort':
      return sortRefs(q);
    default:
      return [];
  }
}

/** Vật kéo của câu Phân loại theo thứ tự chấm (theo vùng đúng, như `sortItems` của Quiz Card). */
export function sortRefs(q: FQuestion): FRef[] {
  const items = arr<FRef>(q.items);
  const answer = arr<number>(q.answer);
  const zones = arr<FRef>(q.zones);
  return zones.flatMap((_, zi) => items.filter((_, ii) => answer[ii] === zi));
}

/** Ô trống trong nội dung Text: `<span data-blank="id" data-ans="đáp án 2|đáp án 3">chữ gốc</span>`. */
export interface Blank {
  id: string;
  text: string;
  /** Mọi đáp án chấp nhận; đầu tiên là chữ gốc. */
  answers: string[];
  /** Bản 10: kiểu ô (vắng mặt = gõ): chọn trong câu, hoặc bấm từ sai rồi gõ lại. */
  kind?: 'choose' | 'fix';
  /** Bản 10: chọn trong câu: các lựa chọn sai; sửa lỗi: từ sai hiện ra (mục đầu). */
  opts?: string[];
}
/** Các ô trống trong một chuỗi nội dung Text (đọc bằng mô hình chữ có định dạng `rich.ts`). */
export function blanksIn(html: string): Blank[] {
  const out: Blank[] = [];
  for (const r of parseRich(html)) {
    if (!r.blank) continue;
    const prev = out.find((b) => b.id === r.blank);
    if (prev) {
      prev.text += r.text;
      continue;
    }
    out.push({
      id: r.blank,
      text: r.text,
      answers: (r.ans ?? '').split('|'),
      ...(r.bkind ? { kind: r.bkind } : {}),
      ...(r.opts ? { opts: r.opts.split('|') } : {}),
    });
  }
  // Đáp án đầu là chữ gốc; sau đó các đáp án khác (bỏ trống, bỏ trùng).
  return out.map((b) => {
    const text = b.text.trim();
    const extra = b.answers.map((x) => x.trim()).filter((x) => x && x !== text);
    const opts = (b.opts ?? []).map((x) => x.trim()).filter(Boolean);
    return {
      id: b.id,
      text,
      answers: [text, ...new Set(extra)],
      ...(b.kind ? { kind: b.kind } : {}),
      ...(opts.length ? { opts } : {}),
    };
  });
}
/** Lựa chọn của ô "chọn trong câu": chữ gốc và các lựa chọn sai, xếp theo chữ cái. */
export const blankOptions = (b: Blank): string[] =>
  [...new Set([b.text, ...(b.opts ?? [])])].sort((x, y) => x.localeCompare(y));
/** Đặt kiểu ô trống và các lựa chọn / từ sai của một ô trống trong một chuỗi nội dung Text. */
export function setBlankKind(
  html: string,
  id: string,
  kind: 'type' | 'choose' | 'fix',
  opts: string[],
): string {
  const runs = parseRich(html);
  if (!runs.some((r) => r.blank === id)) return html;
  const list = opts
    .map((x) => x.replace(/\|/g, ' ').trim())
    .filter(Boolean)
    .join('|');
  return serializeRuns(
    runs.map((r) =>
      r.blank === id
        ? {
            ...r,
            bkind: kind === 'type' ? undefined : kind,
            opts: kind === 'type' ? undefined : list || undefined,
          }
        : r,
    ),
  );
}
/** Chữ thô của nội dung đầu một đối tượng Text (để xẻ thẻ Sắp xếp). */
export function plainOfObj(o: Obj | undefined): string {
  if (!o || o.type !== 'text') return '';
  const t = Array.isArray(o.text) ? o.text[0] : o.text;
  return parseRich(String(t ?? ''))
    .map((r) => r.text)
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}
/** Các dòng chữ của một Text (mỗi đoạn / dòng xuống một dòng), để xẻ thẻ Sắp xếp theo dòng. */
export function linesOfObj(o: Obj | undefined): string[] {
  if (!o || o.type !== 'text') return [];
  const t = Array.isArray(o.text) ? o.text[0] : o.text;
  return String(t ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<(p|div|li|h[1-6])(\s[^>]*)?>/gi, '')
    .split('\n')
    .map((l) =>
      parseRich(l)
        .map((r) => r.text)
        .join('')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean);
}
/** Thẻ xẻ từ chữ: theo từ (tách khoảng trắng), ký tự (bỏ khoảng trắng) hoặc dòng. */
export function unitTokens(text: string, unit: 'word' | 'char' | 'line'): string[] {
  if (unit === 'line')
    return text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
  return unit === 'char' ? Array.from(text.replace(/\s+/g, '')) : text.split(/\s+/).filter(Boolean);
}
/** Đặt các đáp án khác của một ô trống trong một chuỗi nội dung Text. */
export function setBlankAnswers(html: string, id: string, extra: string[]): string {
  const runs = parseRich(html);
  if (!runs.some((r) => r.blank === id)) return html;
  const ans = extra
    .map((x) => x.replace(/\|/g, ' ').trim())
    .filter(Boolean)
    .join('|');
  return serializeRuns(runs.map((r) => (r.blank === id ? { ...r, ans: ans || undefined } : r)));
}
/** Mọi ô trống của một đối tượng Text (mọi nội dung). */
export function blanksOfObj(o: Obj): Blank[] {
  if (o.type !== 'text') return [];
  const list = Array.isArray(o.text) ? o.text : [o.text ?? ''];
  return list.flatMap((t) => blanksIn(String(t ?? '')));
}

/**
 * Dữ liệu chấm của FreeQuiz theo mô hình Quiz Card (`QuizData`): mỗi câu FreeQuiz là một câu, id đáp án
 * là khóa tham chiếu. `objs` = đối tượng cùng layer (để đọc đáp án của ô trống trong Text).
 */
export function freeQuizToQuiz(obj: Obj, objs: Obj[] = []): QuizData {
  const cfg = freeQuizOf(obj);
  const keys = (list: FRef[] | undefined) => arr<FRef>(list).filter(isRef).map(refKey);
  const questions: Question[] = cfg.questions.map((f) => {
    const base = {
      id: f.id,
      prompt: '',
      points: typeof f.points === 'number' ? f.points : 1,
      tries: typeof f.tries === 'number' ? f.tries : 2,
      shuffle: !!f.shuffle,
    };
    switch (f.kind) {
      case 'pickOne':
      case 'pickMany': {
        const ids = keys(f.options);
        return {
          ...base,
          kind: f.kind === 'pickOne' ? 'one' : 'many',
          options: ids.map((id) => ({ id })),
          answer: arr<number>(f.correct)
            .map((i) => ids[i])
            .filter((x): x is string => !!x),
        };
      }
      case 'fill': {
        const blanks = arr<FRef>(f.blanks).filter(isRef);
        const found = (r: FRef) => {
          const t = objs.find((o) => o.id === r.obj);
          return (t ? blanksOfObj(t) : []).find((b) => b.id === r.blank);
        };
        // Mỗi ô trống thành một chỗ trống "[đáp án 1/đáp án 2]" của câu điền (cloze).
        const template = blanks
          .map(
            (r) =>
              `[${(found(r)?.answers ?? ['']).map((a) => a.replace(/[[\]/]/g, ' ')).join('/')}]`,
          )
          .join(' ');
        return {
          ...base,
          kind: 'cloze',
          template,
          caseSensitive: !!f.caseSensitive,
          ...(f.grade?.ignore ? { grade: { ignore: f.grade.ignore } } : {}),
        };
      }
      case 'match':
        return {
          ...base,
          kind: 'link',
          pairs: arr<{ left: FRef; right: FRef }>(f.pairs)
            .filter((p) => isRef(p?.left) && isRef(p?.right))
            .map((p) => ({ item: refKey(p.left), target: refKey(p.right) })),
        };
      case 'order': {
        if (f.unit) {
          // Xẻ chữ của Text thành thẻ; thẻ luôn xáo khi dạy.
          const r = arr<FRef>(f.items).find(isRef);
          const src = objs.find((o) => o.id === r?.obj);
          const toks = f.unit === 'line' ? linesOfObj(src) : unitTokens(plainOfObj(src), f.unit);
          const options = toks.map((text, i) => ({ id: `t${i}`, text }));
          return {
            ...base,
            kind: 'order',
            unit: f.unit,
            options,
            answer: options.map((o) => o.id),
          };
        }
        const ids = keys(f.items);
        return { ...base, kind: 'order', options: ids.map((id) => ({ id })), answer: ids };
      }
      case 'sort': {
        const zones = arr<FRef>(f.zones).filter(isRef);
        const items = arr<FRef>(f.items);
        const answer = arr<number>(f.answer);
        return {
          ...base,
          kind: 'dnd-sort',
          groups: zones.map((z, zi) => ({
            name: refKey(z),
            items: items.filter((r, ii) => isRef(r) && answer[ii] === zi).map(refKey),
          })),
        };
      }
    }
  });
  return {
    form: 'choice',
    preset: 'freequiz',
    questions,
    tries: 2,
    exam: false,
    passPct: 80,
    shuffle: false,
    feedback: { mode: 'text', confetti: false },
  };
}

/** Khóa đáp án mà một đối tượng trên layer có thể là: chính nó, và nhóm chứa nó. */
export const keysOfObj = (o: Obj): string[] => [o.id, ...(o.group ? [`g:${o.group}`] : [])];

/** Câu và khóa đáp án mà một lần bấm vào đối tượng này chạm tới (Chọn một / nhiều, Sắp xếp, Ghép cặp). */
export function clickHits(fd: Obj, target: Obj): { q: FQuestion; key: string }[] {
  const mine = keysOfObj(target);
  const out: { q: FQuestion; key: string }[] = [];
  for (const q of freeQuizOf(fd).questions) {
    if (q.kind === 'fill' || q.kind === 'sort') continue;
    const refs =
      q.kind === 'match'
        ? arr<{ left: FRef; right: FRef }>(q.pairs).flatMap((p) => [p.left, p.right])
        : q.kind === 'order'
          ? arr<FRef>(q.items)
          : arr<FRef>(q.options);
    const key = refs
      .filter(isRef)
      .map(refKey)
      .find((k) => mine.includes(k));
    if (key) out.push({ q, key });
  }
  return out;
}

/** Câu trả lời mới sau khi bấm một đáp án (Chọn một / nhiều, Sắp xếp). */
export function clickResp(kind: FKind, resp: string[], key: string): string[] {
  const has = resp.includes(key);
  if (kind === 'pickOne') return has ? [] : [key];
  if (kind === 'pickMany' || kind === 'order')
    return has ? resp.filter((k) => k !== key) : [...resp, key];
  return resp;
}

/**
 * Ghép cặp: bấm một đầu. `pick` = vế trái đang chờ nối. Trả về câu trả lời mới (`resp[i]` = chỉ số cặp có
 * vế phải được nối với vế trái i, "" = chưa nối) và vế trái đang chờ.
 */
export function matchClick(
  pairs: { item: string; target: string }[],
  resp: string[],
  pick: string | null,
  key: string,
): { resp: string[]; pick: string | null } {
  const next = pairs.map((_, i) => resp[i] ?? '');
  const li = pairs.findIndex((p) => p.item === key);
  const ri = pairs.findIndex((p) => p.target === key);
  if (li >= 0) {
    // Vế trái đang nối: bấm lại thì gỡ. Chưa nối: chọn làm đầu chờ (bấm lại đầu chờ thì bỏ).
    if (next[li] !== '') {
      next[li] = '';
      return { resp: next, pick: null };
    }
    return { resp: next, pick: pick === key ? null : key };
  }
  if (ri >= 0) {
    const from = pick ? pairs.findIndex((p) => p.item === pick) : -1;
    if (from >= 0) {
      // Một vế phải chỉ nối với một vế trái.
      for (let i = 0; i < next.length; i++) if (next[i] === String(ri)) next[i] = '';
      next[from] = String(ri);
      return { resp: next, pick: null };
    }
    const at = next.indexOf(String(ri));
    if (at >= 0) next[at] = '';
    return { resp: next, pick: null };
  }
  return { resp: next, pick };
}

// ---------- Soạn ----------

/** Tham chiếu còn trỏ tới thứ có thật trên layer không. */
export function refAlive(r: FRef, objs: Obj[]): boolean {
  if (r.group) return objs.some((o) => o.group === r.group);
  const o = objs.find((x) => x.id === r.obj);
  if (!o) return false;
  if (r.blank) return blanksOfObj(o).some((b) => b.id === r.blank);
  return true;
}

/** Bỏ khỏi danh sách các mục không còn; giữ chỉ số đi kèm (đáp án đúng, vùng đúng) cho khớp. */
function keepAlive<T>(list: T[], alive: (x: T) => boolean): { list: T[]; map: number[] } {
  const map: number[] = [];
  const out: T[] = [];
  list.forEach((x, i) => {
    if (alive(x)) {
      map[i] = out.length;
      out.push(x);
    } else map[i] = -1;
  });
  return { list: out, map };
}

/** Bỏ tham chiếu tới đối tượng / nhóm / ô trống đã mất (xóa, bỏ nhóm). Trả về true nếu có đổi. */
export function pruneFreeQuiz(fd: Obj, objs: Obj[]): boolean {
  const c = fd.config as Record<string, unknown> | undefined;
  if (!c || !Array.isArray(c.questions)) return false;
  let changed = false;
  const ok = (r: FRef) => isRef(r) && refAlive(r, objs);
  for (const q of c.questions as FQuestion[]) {
    if (Array.isArray(q.options)) {
      const k = keepAlive(q.options, ok);
      if (k.list.length !== q.options.length) {
        changed = true;
        q.options = k.list;
        q.correct = arr<number>(q.correct)
          .map((i) => k.map[i])
          .filter((i) => i >= 0);
      }
    }
    if (Array.isArray(q.blanks)) {
      const k = keepAlive(q.blanks, ok);
      if (k.list.length !== q.blanks.length) {
        changed = true;
        q.blanks = k.list;
      }
    }
    if (Array.isArray(q.pairs)) {
      const k = keepAlive(q.pairs, (p) => ok(p.left) && ok(p.right));
      if (k.list.length !== q.pairs.length) {
        changed = true;
        q.pairs = k.list;
      }
    }
    if (Array.isArray(q.zones)) {
      const k = keepAlive(q.zones, ok);
      if (k.list.length !== q.zones.length) {
        changed = true;
        q.zones = k.list;
        q.answer = arr<number>(q.answer).map((i) => (i >= 0 ? (k.map[i] ?? -1) : -1));
      }
    }
    if (Array.isArray(q.items)) {
      const k = keepAlive(q.items, ok);
      if (k.list.length !== q.items.length) {
        changed = true;
        q.items = k.list;
        if (Array.isArray(q.answer)) q.answer = q.answer.filter((_, i) => k.map[i] >= 0);
      }
    }
  }
  return changed;
}

/** FreeQuiz trên layer có tham chiếu tới một trong các đối tượng này (để hỏi trước khi xóa). */
export function freeQuizUsing(objs: Obj[], ids: Set<string>): Obj[] {
  const gone = objs.filter((o) => !ids.has(o.id));
  return objs.filter(
    (o) =>
      isFreeQuiz(o) &&
      !ids.has(o.id) &&
      freeQuizOf(o).questions.some((q) => refsOf(q).some((r) => !refAlive(r, gone))),
  );
}

/**
 * Cách 2 tạo FreeQuiz: các đối tượng đang chọn thành đáp án của một câu Chọn một (mỗi nhóm đang chọn là
 * một đáp án), thứ tự theo vị trí: trên → dưới, trái → phải (cùng hàng khi lệch nhau dưới nửa chiều cao).
 */
export function refsFromSelection(sel: Obj[]): FRef[] {
  const seen = new Set<string>();
  const items: { ref: FRef; x: number; y: number; h: number }[] = [];
  for (const o of sel) {
    if (!canBeAnswer(o)) continue;
    const ref: FRef = o.group ? { group: o.group } : { obj: o.id };
    const key = refKey(ref);
    if (seen.has(key)) continue;
    seen.add(key);
    const members = o.group ? sel.filter((x) => x.group === o.group) : [o];
    const x = Math.min(...members.map((m) => m.x));
    const y = Math.min(...members.map((m) => m.y));
    const h = Math.max(...members.map((m) => m.y + m.h)) - y;
    items.push({ ref, x, y, h });
  }
  items.sort((a, b) => {
    const row = Math.min(a.h, b.h) / 2;
    if (Math.abs(a.y - b.y) > row) return a.y - b.y;
    return a.x - b.x;
  });
  return items.map((i) => i.ref);
}

/** Loại đối tượng làm đáp án được: mọi loại trừ quiz (Content Card được; phiên 20). */
export const canBeAnswer = (o: Obj): boolean =>
  !['quizCard', 'pickOne', 'pickMany', 'dragDrop', 'textEntry', 'hotspotQuiz', 'freequiz'].includes(
    o.type,
  );

/** Tên hiện của một tham chiếu (Panel). */
export function refLabel(r: FRef, objs: Obj[]): string {
  if (r.group) {
    const m = objs.find((o) => o.group === r.group);
    return m ? `Nhóm ${m.groupName || r.group}` : 'Nhóm đã mất';
  }
  const o = objs.find((x) => x.id === r.obj);
  if (!o) return 'Đối tượng đã mất';
  if (r.blank) {
    const b = blanksOfObj(o).find((x) => x.id === r.blank);
    return `${o.name} › ${b ? `[${b.text}]` : 'ô đã mất'}`;
  }
  return o.name;
}

export function newFQuestion(kind: FKind, id: string): FQuestion {
  const base = { id, kind, shuffle: false, tries: 2, points: 1 };
  switch (kind) {
    case 'pickOne':
    case 'pickMany':
      return { ...base, options: [], correct: [] };
    case 'fill':
      return { ...base, blanks: [], caseSensitive: false };
    case 'match':
      return { ...base, pairs: [] };
    case 'order':
      return { ...base, items: [] };
    case 'sort':
      return { ...base, zones: [], items: [], answer: [] };
  }
}

/**
 * Đổi kiểu câu: giữ các đáp án đang có khi hợp (Chọn một ↔ Chọn nhiều ↔ Sắp xếp: danh sách đáp án;
 * Phân loại: thành vật kéo), còn lại về câu trống.
 */
export function withFKind(q: FQuestion, kind: FKind): FQuestion {
  const fresh = {
    ...newFQuestion(kind, q.id),
    shuffle: q.shuffle,
    tries: q.tries,
    points: q.points,
    btn: q.btn,
  };
  const list = q.kind === 'order' || q.kind === 'sort' ? arr<FRef>(q.items) : arr<FRef>(q.options);
  if (kind === 'pickOne' || kind === 'pickMany') {
    const correct = q.kind === 'pickOne' || q.kind === 'pickMany' ? arr<number>(q.correct) : [];
    return { ...fresh, options: list, correct: kind === 'pickOne' ? correct.slice(0, 1) : correct };
  }
  if (kind === 'order') return { ...fresh, items: list };
  if (kind === 'sort') return { ...fresh, items: list, answer: list.map(() => -1) };
  return fresh;
}
