// Lõi Quiz (SPEC §5, CARD-QUIZ-CHI-TIET §3–4): kiểu câu, chấm, lượt thử, điểm, sự kiện.
// Hàm thuần, không đụng DOM: trình dạy giữ trạng thái `QuizRun` và gọi `quizStep`.
import { textMatches, type Grade } from '../../core/gradeText';
import type { Obj } from '../../core/types';
import { freeQuizToQuiz } from './freeQuizLogic';

export type QKind =
  | 'one'
  | 'many'
  | 'tf'
  | 'underline'
  | 'write'
  | 'cloze'
  | 'dnd-pairs'
  | 'dnd-topbottom'
  | 'dnd-sort'
  | 'dnd-words'
  | 'link'
  /** Sắp xếp (chỉ FreeQuiz): bấm lần lượt; câu trả lời = các id theo thứ tự bấm. */
  | 'order';
export const Q_KINDS: { id: QKind; label: string }[] = [
  { id: 'one', label: 'Chọn một' },
  { id: 'many', label: 'Chọn nhiều' },
  { id: 'tf', label: 'Đúng / Sai' },
  { id: 'underline', label: 'Gạch chân' },
  { id: 'write', label: 'Viết' },
  { id: 'cloze', label: 'Điền chỗ trống' },
  { id: 'dnd-pairs', label: 'Kéo thả ghép cặp' },
  { id: 'dnd-topbottom', label: 'Thẻ trên, đích dưới' },
  { id: 'dnd-sort', label: 'Phân loại vào nhóm' },
  { id: 'dnd-words', label: 'Kéo từ vào chỗ trống' },
  { id: 'link', label: 'Nối dây' },
];

export interface QOption {
  id: string;
  text?: string | null;
  img?: string | null;
  /** Khung cắt ảnh của đáp án (như ảnh câu hỏi): x, y = điểm neo 0–100 %, zoom 1–2,5. */
  crop?: { x: number; y: number; zoom: number } | null;
  /** Icon của bộ icon bài giảng (mẫu "chọn hình"): dùng khi chưa có ảnh. */
  icon?: string | null;
  emoji?: string | null;
  /** Video / audio của đáp án (Quiz đối tượng, đợt dùng thử C3): "asset:<id>" hoặc link. */
  video?: string | null;
  audio?: string | null;
}
export interface QPair {
  item: string;
  target: string;
  /** Vị trí ô đích trên ảnh (%), cho mẫu "Gắn nhãn lên ảnh". */
  x?: number;
  y?: number;
  /** Ảnh của mục kéo / ô đích, dùng khi bên đó là ảnh (`pairView`). */
  itemImg?: string | null;
  targetImg?: string | null;
}
export interface QGroup {
  name: string;
  items: string[];
}
export interface Question {
  id: string;
  kind: QKind;
  prompt: string;
  /** 0.10.12: Trang câu hỏi "Ngắt tay": câu này bắt đầu trang mới. */
  pageBreak?: boolean;
  media?: { img?: string | null; audio?: string | null; video?: string | null };
  options?: QOption[];
  answer?: string[];
  pairs?: QPair[];
  /** Kéo thả ghép cặp: mỗi bên (mục kéo, ô đích) là chữ hay ảnh. Chưa đặt: chữ. */
  pairView?: { item?: PairSide; target?: PairSide };
  groups?: QGroup[];
  template?: string;
  accept?: string[];
  caseSensitive?: boolean;
  hint?: string;
  why?: string;
  points?: number;
  /** Lượt thử riêng của câu (FreeQuiz); vắng mặt = theo quiz. */
  tries?: number;
  /** Đảo thứ tự riêng của câu (FreeQuiz); vắng mặt = theo quiz. */
  shuffle?: boolean;
  /** Bản 10: chấm có biến thể (Viết: đáp án thêm, từ khóa, bỏ qua; Điền: chỉ phần bỏ qua). */
  grade?: Grade;
  /** Bản 10: nhãn lựa chọn của câu Đúng / Sai, 2 hoặc 3 ô (True / False / Not Given). */
  labels?: string[];
  /** Bản 10: kiểu chỗ trống của câu Điền: gõ (mặc định), chọn trong câu, bấm từ sai rồi gõ lại. */
  blankKind?: 'type' | 'choose' | 'fix';
  /** Mốc 10 đợt 10: câu Ghép tô đoạn đích (A, B, C…) trong Task chung khi chọn; "auto" = tự nhận vế mang nhãn đoạn. */
  highlightTarget?: string;
  /** Bản 10 (FreeQuiz Sắp xếp): xẻ chữ của Text thành thẻ theo từ hay ký tự. */
  unit?: 'word' | 'char' | 'line';
}
export type QuizForm = 'choice' | 'match' | 'fill' | 'tf' | 'underline';
/** Kiểu nội dung của đáp án "Chọn một / Chọn nhiều". */
export type OptContent = 'text' | 'img' | 'imgText' | 'icon' | 'iconText';
export const OPT_CONTENTS: { id: OptContent; label: string }[] = [
  { id: 'text', label: 'Chỉ chữ' },
  { id: 'img', label: 'Chỉ ảnh' },
  { id: 'imgText', label: 'Ảnh trên, chữ dưới' },
  { id: 'icon', label: 'Chỉ icon' },
  { id: 'iconText', label: 'Icon + chữ' },
];
/** Loại media của đáp án Quiz đối tượng (đợt dùng thử C3-02): Ảnh / Video / Audio / None. */
export type OptMedia = 'img' | 'video' | 'audio' | 'none';
export const OPT_MEDIA: { id: OptMedia; label: string }[] = [
  { id: 'img', label: 'Ảnh' },
  { id: 'video', label: 'Video' },
  { id: 'audio', label: 'Audio' },
  { id: 'none', label: 'None' },
];
/** Kiểu khối đáp án của Quiz đối tượng (đợt dùng thử C3-07): nền, có viền, có bo (mặc định có). */
export interface OptStyle {
  fill?: string;
  border?: boolean;
  radius?: boolean;
}
/** Kiểu nội dung cần ô hình ở mỗi đáp án. */
export const optNeedsPic = (c: OptContent | undefined) => !!c && c !== 'text';
/** Mỗi bên của cặp kéo thả là chữ hay ảnh. */
export type PairSide = 'text' | 'img';
export type QuizPages = 'one' | 'all' | 'auto' | 'manual';
export const QUIZ_PAGES: { id: QuizPages; label: string }[] = [
  { id: 'one', label: 'Một câu một trang' },
  { id: 'all', label: 'Cùng một trang' },
  { id: 'auto', label: 'Tự ngắt khi đầy' },
  { id: 'manual', label: 'Ngắt tay' },
];
/**
 * Các trang câu hỏi (chỉ số câu). `auto` cần số câu mỗi trang đo được khi vẽ (`per`); chưa đo thì mọi câu
 * một trang.
 */
export function quizPages(quiz: QuizData, mode: QuizPages, per = Infinity): number[][] {
  const n = quiz.questions.length;
  const idx = Array.from({ length: n }, (_, i) => i);
  if (n === 0) return [];
  if (mode === 'all') return [idx];
  if (mode === 'one') return idx.map((i) => [i]);
  if (mode === 'manual') {
    const out: number[][] = [];
    idx.forEach((i) => {
      if (i === 0 || quiz.questions[i].pageBreak) out.push([i]);
      else out[out.length - 1].push(i);
    });
    return out;
  }
  const k = Math.max(1, Math.min(n, Math.floor(per)));
  const out: number[][] = [];
  for (let i = 0; i < n; i += k) out.push(idx.slice(i, i + k));
  return out;
}

export interface QuizData {
  form: QuizForm;
  preset: string;
  /** Bản 11: nội dung dài thì cuộn trong khung, không tự ẩn phần. */
  scroll?: boolean;
  /** Bản 11: một câu một trang thì có nút câu trước / sau, không cần làm xong. */
  nav?: boolean;
  layout?: 'column' | 'row' | 'cover';
  scale?: number;
  /** Đợt 21: cỡ chữ riêng (Theo slide / A1–A4); vắng = Theo khung. */
  textSize?: 'slide' | 1 | 2 | 3 | 4;
  parts?: Record<string, boolean>;
  text?: Record<string, string>;
  questions: Question[];
  /** Lượt thử mỗi câu (0 = không giới hạn). */
  tries?: number;
  /**
   * Chế độ bài kiểm tra: mỗi câu một lượt, Submit xong hiện đúng / sai rồi sang câu sau, cuối bài có
   * bảng điểm. Chưa đặt thì Quiz Card nhiều câu bật sẵn (xem `isExam`).
   */
  exam?: boolean;
  /** Bài kiểm tra: có nút bóng đèn để xem đáp án câu vừa làm (mặc định tắt). */
  peek?: boolean;
  passPct?: number;
  shuffle?: boolean;
  /**
   * 0.10.12 (D5-11, D7-10 ý 1): cách chia câu thành trang. `one` một câu một trang; `all` mọi câu cùng một
   * trang; `auto` xếp nhiều câu, đầy khung thì sang trang; `manual` ngắt ở câu có `pageBreak`. Vắng mặt:
   * theo mẫu (mẫu "Nhiều câu cùng lúc" = `all`, còn lại `one`).
   */
  pages?: QuizPages;
  /**
   * `soundCorrect` / `soundWrong` (bản 6): âm khi đúng / sai. Vắng mặt hoặc `theme` = theo theme; `off` =
   * tắt; `sfx:<tên>` = âm có sẵn (src/lecture/sfx.ts); `asset:<id>` = tệp của course. `sound` (bản ≤ 5):
   * `false` = tắt cả hai, chỉ còn đọc để tương thích.
   */
  feedback?: {
    mode?: 'bar' | 'text';
    sound?: boolean;
    soundCorrect?: string | null;
    soundWrong?: string | null;
    confetti?: boolean;
  };
  scoring?: { decay?: boolean; hintPenalty?: number };
  look?: Record<string, unknown>;
  /**
   * Cách hiện đáp án "Chọn một / Chọn nhiều" (mọi câu của quiz): kiểu nội dung và bố cục
   * (Mẫu / Dọc / Ngang; Ngang có số cột, mặc định bằng số đáp án). Chưa đặt thì theo mẫu.
   */
  optView?: { content?: OptContent; layout?: OptLayout; cols?: number };
  /**
   * Quiz đối tượng Chọn một / Chọn nhiều (đợt dùng thử C3): nội dung câu hỏi (Text, Audio), nội dung
   * đáp án (media + Text) và kiểu khối đáp án. Có `optContent` thì đáp án vẽ theo cách mới; chưa có
   * (dữ liệu cũ) thì theo `optView`.
   */
  qContent?: { text: boolean; audio: boolean };
  optContent?: { media: OptMedia; text: boolean };
  optStyle?: OptStyle;
  /**
   * Nội dung chung cho mọi câu (Quiz Card nhiều câu), đặt trên các câu: chữ, ảnh, âm, video
   * (`asset:` ở thư viện). Hiện khi bật phần "Nội dung chung".
   */
  shared?: QuizShared;
}

export interface QuizShared {
  text?: string;
  img?: string | null;
  audio?: string | null;
  video?: string | null;
  /** Khung cắt ảnh chung như ảnh câu hỏi: x, y = điểm neo 0–100 %, zoom 1–2,5. */
  crop?: { x: number; y: number; zoom: number } | null;
  /** Độ rộng ảnh chung (% bề ngang vùng nội dung, 20–100); thiếu = hết bề ngang, cao cố định. */
  imgPct?: number | null;
  /** Chiều cao ảnh chung (% so với bề rộng ảnh, 20–200); thiếu = theo mẫu (16:9). Kéo mép dưới ảnh trên màn thao tác. */
  imgH?: number | null;
}

export type OptLayout = 'preset' | 'col' | 'row';
/**
 * Bố cục đáp án đã đọc (SPEC §5.1, bản 1.4). Dữ liệu cũ chỉ có `cols` ("Dọc, Lưới 2, Lưới 3"):
 * 1 → Dọc, 2 / 3 → Ngang với số cột đó.
 */
export function optLayoutOf(view: QuizData['optView']): OptLayout {
  if (view?.layout) return view.layout;
  if (typeof view?.cols === 'number') return view.cols <= 1 ? 'col' : 'row';
  return 'preset';
}
/** Số cột của lưới đáp án theo bố cục; `undefined` = theo mẫu. */
export function optColsOf(view: QuizData['optView'], n: number): number | undefined {
  const layout = optLayoutOf(view);
  if (layout === 'col') return 1;
  if (layout === 'row')
    return Math.max(1, Math.round(typeof view?.cols === 'number' ? view.cols : Math.max(1, n)));
  return undefined;
}

// ---------- Câu có chỗ trống / từ gạch chân ----------

export interface Seg {
  text: string;
  /** Đoạn nằm trong [ngoặc vuông]: chỗ trống / cụm từ đáp án. */
  key: boolean;
}
/** Tách `template` thành các đoạn thường và đoạn trong [ngoặc vuông]. */
export function parseTemplate(template: string | undefined): Seg[] {
  const out: Seg[] = [];
  const re = /\[([^\]]*)\]/g;
  const src = template ?? '';
  let last = 0;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    if (m.index > last) out.push({ text: src.slice(last, m.index), key: false });
    out.push({ text: m[1], key: true });
    last = m.index + m[0].length;
  }
  if (last < src.length) out.push({ text: src.slice(last), key: false });
  return out;
}
/** Đáp án của từng chỗ trống (còn nguyên các đáp án phân cách bằng "/"). */
export const blanksOf = (q: Question): string[] =>
  parseTemplate(q.template)
    .filter((s) => s.key)
    .map((s) => s.text);
/** Các từ bấm được của câu gạch chân: cụm trong [ ] là một mục, phần còn lại tách theo khoảng trắng. */
export function tokensOf(q: Question): Seg[] {
  return parseTemplate(q.template).flatMap((s) =>
    s.key
      ? [s]
      : s.text
          .split(/\s+/)
          .filter(Boolean)
          .map((text) => ({ text, key: false })),
  );
}
export function norm(s: string | undefined, caseSensitive?: boolean): string {
  const t = (s ?? '').trim().replace(/\s+/g, ' ');
  return caseSensitive ? t : t.toLowerCase();
}
/**
 * Một chỗ trống: đáp án (biến thể cách nhau "/") và từ khác sau "|" (chọn trong câu: lựa chọn sai; sửa lỗi:
 * từ sai hiện ra). Chỉ tách "|" khi câu có `blankKind` chọn / sửa, để dữ liệu cũ chấm như trước.
 */
export function blankParts(q: Question, blank: string): { answers: string[]; others: string[] } {
  const split = q.blankKind === 'choose' || q.blankKind === 'fix';
  const [ans, ...others] = split ? blank.split('|') : [blank];
  return {
    answers: ans.split('/').map((a) => a.trim()),
    others: others.map((x) => x.trim()).filter(Boolean),
  };
}
/** Lựa chọn của chỗ trống "chọn trong câu": đáp án đầu và các từ khác, xếp theo chữ cái (không lộ đáp án). */
export function blankChoices(q: Question, blank: string): string[] {
  const { answers, others } = blankParts(q, blank);
  return [...new Set([answers[0], ...others])].sort((a, b) => a.localeCompare(b));
}
/** Chữ trả lời có khớp chỗ trống không (theo phần bỏ qua của câu). */
export const blankOk = (q: Question, given: string | undefined, blank: string) =>
  textMatches(given, blankParts(q, blank).answers, { ignore: q.grade?.ignore }, q.caseSensitive);
const matchBlank = (q: Question, given: string | undefined, blank: string) =>
  blankOk(q, given, blank);

/** Vật kéo của câu phân loại, theo thứ tự soạn, kèm nhóm đúng. */
export function sortItems(q: Question): { text: string; group: number }[] {
  return (q.groups ?? []).flatMap((g, gi) => (g.items ?? []).map((text) => ({ text, group: gi })));
}
/** Từ trong kho của câu "kéo từ vào chỗ trống" (đáp án đầu của mỗi chỗ trống). */
export const wordBank = (q: Question): string[] =>
  blanksOf(q).map((b) => blankParts(q, b).answers[0]);
/** Đúng / Sai dạng danh sách (nhiều dòng) hay một câu. */
export const tfList = (q: Question) => (q.options?.length ?? 0) > 0;
/** Giá trị các ô của câu Đúng / Sai: 3 nhãn thì thêm `N` (Not Given). */
export const tfValues = (q: Question): string[] =>
  (q.labels?.length ?? 0) >= 3 ? ['T', 'F', 'N'] : ['T', 'F'];
/**
 * Giá trị đúng của dòng `i` (một câu: `i` = 0). Danh sách: `answer` chứa id dòng = Đúng, `n:<id>` = Not
 * Given; một câu: `T` / `N`. Còn lại là Sai.
 */
export function tfWant(q: Question, i: number): string {
  const ans = q.answer ?? [];
  const three = tfValues(q).length === 3;
  if (!tfList(q)) return ans.includes('T') ? 'T' : three && ans.includes('N') ? 'N' : 'F';
  const id = q.options![i]?.id;
  if (ans.includes(id)) return 'T';
  return three && ans.includes(`n:${id}`) ? 'N' : 'F';
}

/** Số ô phải trả lời (để biết đã trả lời đủ chưa). */
function slots(q: Question): number {
  switch (q.kind) {
    case 'tf':
      return tfList(q) ? q.options!.length : 1;
    case 'cloze':
    case 'dnd-words':
      return blanksOf(q).length;
    case 'dnd-pairs':
    case 'dnd-topbottom':
    case 'link':
      return q.pairs?.length ?? 0;
    case 'dnd-sort':
      return sortItems(q).length;
    case 'order':
      return q.options?.length ?? 0;
    default:
      return 1;
  }
}

/** Đã trả lời đủ để bấm Submit chưa. */
export function isAnswered(q: Question, resp: string[]): boolean {
  switch (q.kind) {
    case 'one':
      return resp.length === 1;
    case 'many':
    case 'underline':
      return resp.length > 0;
    case 'write':
      return norm(resp[0]) !== '';
    default: {
      const n = slots(q);
      return n > 0 && Array.from({ length: n }, (_, i) => resp[i]).every((v) => norm(v) !== '');
    }
  }
}

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && new Set(a).size === a.length && a.every((x) => b.includes(x));

/** Chấm một câu theo bảng CARD-QUIZ-CHI-TIET §3.4. */
export function grade(q: Question, resp: string[]): boolean {
  const cs = q.caseSensitive;
  switch (q.kind) {
    case 'one':
      return resp.length === 1 && (q.answer ?? []).includes(resp[0]);
    case 'many':
      return sameSet(resp, q.answer ?? []);
    case 'tf':
      if (!tfList(q)) return !!resp[0] && resp[0] === tfWant(q, 0);
      return q.options!.every((_, i) => !!resp[i] && resp[i] === tfWant(q, i));
    case 'underline': {
      const want = tokensOf(q)
        .map((t, i) => (t.key ? String(i) : ''))
        .filter(Boolean);
      return sameSet(resp, want);
    }
    case 'write':
      return textMatches(resp[0], q.accept ?? [], q.grade, cs);
    case 'cloze':
    case 'dnd-words': {
      const blanks = blanksOf(q);
      return blanks.length > 0 && blanks.every((b, i) => matchBlank(q, resp[i], b));
    }
    case 'dnd-pairs':
    case 'dnd-topbottom':
    case 'link': {
      const pairs = q.pairs ?? [];
      return (
        pairs.length > 0 &&
        pairs.every(
          (p, i) => resp[i] !== undefined && pairs[Number(resp[i])]?.target === p.target,
        ) &&
        new Set(resp.slice(0, pairs.length)).size === pairs.length
      );
    }
    case 'dnd-sort': {
      const items = sortItems(q);
      return (
        items.length > 0 &&
        items.every(
          (it, i) =>
            !!resp[i] && resp[i] !== '' && q.groups?.[Number(resp[i])]?.items.includes(it.text),
        )
      );
    }
    case 'order': {
      const want = q.answer ?? [];
      // Thẻ xẻ từ chữ (đơn vị từ / ký tự): so chữ của thẻ, vì hai thẻ cùng chữ đổi chỗ vẫn đúng.
      const txt = (id: string) => q.options?.find((o) => o.id === id)?.text ?? id;
      const same = q.unit
        ? (a: string, b: string) => txt(a) === txt(b)
        : (a: string, b: string) => a === b;
      return (
        want.length > 0 && resp.length === want.length && want.every((x, i) => same(resp[i], x))
      );
    }
  }
}

/** Câu trả lời đúng (để đánh dấu đáp án khi hết lượt). */
export function correctResp(q: Question): string[] {
  switch (q.kind) {
    case 'one':
      return (q.answer ?? []).slice(0, 1);
    case 'many':
      return [...(q.answer ?? [])];
    case 'tf':
      return (tfList(q) ? q.options! : [null]).map((_, i) => tfWant(q, i));
    case 'underline':
      return tokensOf(q)
        .map((t, i) => (t.key ? String(i) : ''))
        .filter(Boolean);
    case 'write':
      return [(q.accept ?? [])[0] ?? ''];
    case 'cloze':
    case 'dnd-words':
      return wordBank(q);
    case 'dnd-pairs':
    case 'dnd-topbottom':
    case 'link':
      return (q.pairs ?? []).map((_, i) => String(i));
    case 'dnd-sort':
      return sortItems(q).map((it) => String(it.group));
    case 'order':
      return [...(q.answer ?? [])];
  }
}

// ---------- Trạng thái làm bài ----------

export interface QState {
  resp: string[];
  /** Số lần đã Submit. */
  tries: number;
  done: boolean;
  ok: boolean | null;
  /** Phản hồi của lần chấm gần nhất. */
  last: 'ok' | 'no' | 'fail' | null;
  hint: boolean;
  score: number;
  /** Thứ tự hiện của đáp án / thẻ / từ (id hoặc chỉ số), đã xáo nếu cần. */
  order: string[];
  /** Ghép cặp của FreeQuiz: vế trái đang chờ nối. */
  pick?: string | null;
}
export interface QuizRun {
  /** Câu đang hiện. */
  at: number;
  qs: Record<string, QState>;
  complete: boolean;
  score: number;
  max: number;
  passed: boolean;
}
export type QuizAction =
  | { t: 'set'; q: string; resp: string[] }
  /** Submit một câu (`q`), các câu của một trang (`ids`), hoặc mọi câu đã trả lời đủ. */
  | { t: 'submit'; q?: string; ids?: string[] }
  | { t: 'hint'; q: string }
  | { t: 'go'; at: number }
  | { t: 'pick'; q: string; key: string | null }
  /** Làm lại cả quiz, hoặc chỉ một câu (`q`, FreeQuiz). */
  | { t: 'reset'; q?: string };
export interface QuizEvent {
  name: 'correct' | 'wrong' | 'complete';
  q?: string;
  score?: number;
  max?: number;
  passed?: boolean;
}

export function shuffled<T>(list: T[], rand: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Thứ tự hiện lúc đầu. Đáp án chọn: xáo theo `shuffle`. Thẻ kéo / đích / từ: luôn xáo (không thì lộ đáp án). */
function orderOf(quiz: QuizData, q: Question, rand: () => number): string[] {
  const idx = (n: number) => Array.from({ length: n }, (_, i) => String(i));
  switch (q.kind) {
    case 'one':
    case 'many':
    case 'order': {
      const ids = (q.options ?? []).map((o) => o.id);
      // Thẻ xẻ từ chữ luôn xáo (không thì lộ đáp án).
      return (q.unit ?? q.shuffle ?? quiz.shuffle) ? shuffled(ids, rand) : ids;
    }
    case 'link':
    case 'dnd-sort':
      // FreeQuiz tắt đảo của câu: giữ nguyên chỗ.
      if (q.shuffle === false)
        return idx(q.kind === 'link' ? (q.pairs?.length ?? 0) : sortItems(q).length);
      return shuffled(idx(q.kind === 'link' ? (q.pairs?.length ?? 0) : sortItems(q).length), rand);
    case 'dnd-pairs':
    case 'dnd-topbottom':
      return shuffled(idx(q.pairs?.length ?? 0), rand);
    case 'dnd-words':
      return shuffled(idx(blanksOf(q).length), rand);
    default:
      return [];
  }
}

/** Quiz chạy theo chế độ bài kiểm tra: đặt rõ thì theo đó; chưa đặt thì bật khi có từ 2 câu. */
export const isExam = (quiz: QuizData): boolean => quiz.exam ?? quiz.questions.length > 1;
/** Số lượt thử thực của mỗi câu (bài kiểm tra: luôn 1 lượt; 0 = không giới hạn). */
export const triesLimit = (quiz: QuizData): number => (isExam(quiz) ? 1 : (quiz.tries ?? 0));

const points = (q: Question) => (typeof q.points === 'number' ? q.points : 1);
export const maxScore = (quiz: QuizData) => quiz.questions.reduce((s, q) => s + points(q), 0);

export function startQuiz(quiz: QuizData, rand: () => number = Math.random): QuizRun {
  const qs: Record<string, QState> = {};
  for (const q of quiz.questions)
    qs[q.id] = {
      resp: [],
      tries: 0,
      done: false,
      ok: null,
      last: null,
      hint: false,
      score: 0,
      order: orderOf(quiz, q, rand),
    };
  return { at: 0, qs, complete: false, score: 0, max: maxScore(quiz), passed: false };
}

/** Điểm của câu đúng ở lượt `tries` (CARD-QUIZ §3.4: giảm theo bậc khi `scoring.decay`). */
export function scoreFor(quiz: QuizData, q: Question, tries: number, hint: boolean): number {
  const factor = quiz.scoring?.decay ? (tries <= 1 ? 1 : tries === 2 ? 0.5 : 0.25) : 1;
  const penalty = hint ? (quiz.scoring?.hintPenalty ?? 0) : 0;
  return Math.max(0, points(q) * factor - penalty);
}

/** Một bước làm bài. Trả về trạng thái mới và các sự kiện phát ra (`correct` / `wrong` / `complete`). */
export function quizStep(
  quiz: QuizData,
  run: QuizRun,
  action: QuizAction,
  rand: () => number = Math.random,
): { run: QuizRun; events: QuizEvent[] } {
  const events: QuizEvent[] = [];
  if (action.t === 'reset') {
    if (!action.q) return { run: startQuiz(quiz, rand), events };
    const one = quiz.questions.filter((q) => q.id === action.q);
    if (!one.length) return { run, events };
    const qs = { ...run.qs, ...startQuiz({ ...quiz, questions: one }, rand).qs };
    const score = quiz.questions.reduce((sum, q) => sum + (qs[q.id]?.score ?? 0), 0);
    return { run: { ...run, qs, score, complete: false, passed: false }, events };
  }
  if (action.t === 'go') {
    const at = Math.min(quiz.questions.length - 1, Math.max(0, Math.round(action.at)));
    return { run: at === run.at ? run : { ...run, at }, events };
  }
  const qs = { ...run.qs };
  const edit = (id: string, patch: Partial<QState>) => {
    qs[id] = { ...qs[id], ...patch };
  };
  if (action.t === 'set') {
    const s = qs[action.q];
    if (!s || s.done) return { run, events };
    edit(action.q, { resp: action.resp, last: null });
  } else if (action.t === 'pick') {
    const s = qs[action.q];
    if (!s || s.done || (s.pick ?? null) === action.key) return { run, events };
    edit(action.q, { pick: action.key });
  } else if (action.t === 'hint') {
    const s = qs[action.q];
    if (!s || s.done || s.hint) return { run, events };
    edit(action.q, { hint: true });
  } else {
    // Submit một câu, hoặc mọi câu đã trả lời đủ (mẫu "nhiều câu": hiện tất cả cùng lúc).
    const targets = quiz.questions.filter(
      (q) =>
        (action.q ? q.id === action.q : action.ids ? action.ids.includes(q.id) : true) &&
        qs[q.id] &&
        !qs[q.id].done,
    );
    const quizLimit = triesLimit(quiz);
    for (const q of targets) {
      const s = qs[q.id];
      if (!isAnswered(q, s.resp)) continue;
      const limit = typeof q.tries === 'number' ? q.tries : quizLimit;
      const tries = s.tries + 1;
      if (grade(q, s.resp)) {
        edit(q.id, {
          tries,
          done: true,
          ok: true,
          last: 'ok',
          score: scoreFor(quiz, q, tries, s.hint),
        });
        events.push({ name: 'correct', q: q.id });
      } else {
        const out = limit > 0 && tries >= limit;
        edit(q.id, { tries, done: out, ok: out ? false : null, last: out ? 'fail' : 'no' });
        events.push({ name: 'wrong', q: q.id });
      }
    }
    if (!events.length) return { run, events };
  }
  const score = quiz.questions.reduce((sum, q) => sum + (qs[q.id]?.score ?? 0), 0);
  const complete = quiz.questions.every((q) => qs[q.id]?.done);
  const max = maxScore(quiz);
  const passed = complete && score >= ((quiz.passPct ?? 80) / 100) * max;
  if (complete && !run.complete) events.push({ name: 'complete', score, max, passed });
  return { run: { ...run, qs, score, max, complete, passed }, events };
}

// ---------- Quiz đối tượng (SPEC §5.2): đưa `config` về cùng mô hình với Quiz Card ----------

export const QUIZ_OBJ_TYPES = ['pickOne', 'pickMany', 'dragDrop', 'textEntry', 'hotspotQuiz'];
/** Loại có chấm điểm (Quiz Card, Quiz đối tượng, FreeQuiz). */
export const isQuizType = (type: string) =>
  type === 'quizCard' || type === 'freequiz' || QUIZ_OBJ_TYPES.includes(type);

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Dữ liệu quiz của một đối tượng (Quiz Card hoặc Quiz đối tượng); loại khác trả null. */
export function quizDataOf(obj: Obj, objs?: Obj[]): QuizData | null {
  if (obj.type === 'quizCard') return (obj.quiz as unknown as QuizData) ?? null;
  // FreeQuiz: `objs` = đối tượng cùng layer (đáp án của ô trống nằm trong Text).
  if (obj.type === 'freequiz') return freeQuizToQuiz(obj, objs);
  if (!QUIZ_OBJ_TYPES.includes(obj.type)) return null;
  const c = obj.config ?? {};
  const base = {
    id: 'q',
    prompt: typeof c.prompt === 'string' ? c.prompt : '',
    points: typeof c.points === 'number' ? c.points : 1,
  };
  let q: Question;
  if (obj.type === 'pickOne' || obj.type === 'pickMany') {
    q = {
      ...base,
      media:
        typeof c.promptAudio === 'string' && c.promptAudio ? { audio: c.promptAudio } : undefined,
      kind: obj.type === 'pickOne' ? 'one' : 'many',
      options: arr(c.options).map((text, i) => ({
        id: String(i),
        text: String(text),
        ...picOf((c.optPics as Record<string, unknown> | undefined)?.[i]),
      })),
      answer: arr(c.answer).map(String),
    };
  } else if (obj.type === 'dragDrop') {
    q = {
      ...base,
      kind: 'dnd-pairs',
      pairs: arr(c.pairs).map((p) => {
        const x = (p ?? {}) as Record<string, unknown>;
        const img = (k: string) => (typeof x[k] === 'string' && x[k] ? (x[k] as string) : null);
        return {
          item: String(x.item ?? ''),
          target: String(x.target ?? ''),
          itemImg: img('itemImg'),
          targetImg: img('targetImg'),
        };
      }),
      pairView: (c.pairView as Question['pairView']) ?? undefined,
    };
  } else if (obj.type === 'textEntry') {
    q = {
      ...base,
      kind: 'write',
      accept: arr(c.answers).map(String),
      caseSensitive: !!c.caseSensitive,
      ...(c.grade && typeof c.grade === 'object' ? { grade: c.grade as Grade } : {}),
    };
  } else {
    q = {
      ...base,
      kind: 'one',
      options: arr(c.zones).map((id) => ({ id: String(id) })),
      answer: arr(c.correct).map(String),
    };
  }
  return {
    form: 'choice',
    preset: obj.type,
    questions: [q],
    tries: typeof c.tries === 'number' ? c.tries : 0,
    exam: false,
    passPct: 80,
    shuffle: false,
    feedback: { mode: 'text', confetti: false },
    optView: (c.optView as QuizData['optView']) ?? undefined,
    ...(obj.type === 'pickOne' || obj.type === 'pickMany' ? objContent(c) : {}),
  };
}
/** Nội dung câu hỏi / đáp án và kiểu đáp án của Quiz đối tượng (`config.qContent / optContent / optStyle`). */
function objContent(
  c: Record<string, unknown>,
): Pick<QuizData, 'qContent' | 'optContent' | 'optStyle'> {
  const out: Pick<QuizData, 'qContent' | 'optContent' | 'optStyle'> = {};
  const qc = c.qContent as { text?: unknown; audio?: unknown } | undefined;
  if (qc && typeof qc === 'object') out.qContent = { text: qc.text !== false, audio: !!qc.audio };
  const oc = c.optContent as { media?: unknown; text?: unknown } | undefined;
  if (oc && typeof oc === 'object') {
    const media = OPT_MEDIA.some((m) => m.id === oc.media) ? (oc.media as OptMedia) : 'img';
    // Không media thì phải có chữ (đáp án không được rỗng).
    out.optContent = { media, text: media === 'none' ? true : oc.text !== false };
  }
  const os = c.optStyle as OptStyle | undefined;
  if (os && typeof os === 'object') out.optStyle = os;
  return out;
}
/** Hình của một đáp án Quiz đối tượng (`config.optPics[i]`). */
function picOf(v: unknown): Pick<QOption, 'img' | 'icon' | 'emoji' | 'video' | 'audio'> {
  if (!v || typeof v !== 'object') return {};
  const x = v as Record<string, unknown>;
  const str = (k: string) => (typeof x[k] === 'string' && x[k] ? (x[k] as string) : null);
  return {
    img: str('img'),
    icon: str('icon'),
    emoji: str('emoji'),
    video: str('video'),
    audio: str('audio'),
  };
}
