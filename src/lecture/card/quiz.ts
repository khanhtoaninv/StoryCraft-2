// Lõi Quiz (SPEC §5, CARD-QUIZ-CHI-TIET §3–4): kiểu câu, chấm, lượt thử, điểm, sự kiện.
// Hàm thuần, không đụng DOM: trình dạy giữ trạng thái `QuizRun` và gọi `quizStep`.
import type { Obj } from '../../core/types';
import { freedomQuiz } from './freedomLogic';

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
  /** Sắp xếp (chỉ Quiz Freedom): bấm lần lượt; câu trả lời = các id theo thứ tự bấm. */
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
  /** Lượt thử riêng của câu (Quiz Freedom); vắng mặt = theo quiz. */
  tries?: number;
  /** Đảo thứ tự riêng của câu (Quiz Freedom); vắng mặt = theo quiz. */
  shuffle?: boolean;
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
export interface QuizData {
  form: QuizForm;
  preset: string;
  layout?: 'column' | 'row' | 'cover';
  scale?: number;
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
const matchBlank = (given: string | undefined, blank: string, cs?: boolean) =>
  blank.split('/').some((a) => norm(a, cs) === norm(given, cs)) && norm(given, cs) !== '';

/** Vật kéo của câu phân loại, theo thứ tự soạn, kèm nhóm đúng. */
export function sortItems(q: Question): { text: string; group: number }[] {
  return (q.groups ?? []).flatMap((g, gi) => (g.items ?? []).map((text) => ({ text, group: gi })));
}
/** Từ trong kho của câu "kéo từ vào chỗ trống" (đáp án đầu của mỗi chỗ trống). */
export const wordBank = (q: Question): string[] => blanksOf(q).map((b) => b.split('/')[0].trim());
/** Đúng / Sai dạng danh sách (nhiều dòng) hay một câu. */
export const tfList = (q: Question) => (q.options?.length ?? 0) > 0;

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
      if (!tfList(q)) return (resp[0] === 'T') === (q.answer ?? []).includes('T') && !!resp[0];
      return q.options!.every(
        (o, i) => !!resp[i] && (resp[i] === 'T') === (q.answer ?? []).includes(o.id),
      );
    case 'underline': {
      const want = tokensOf(q)
        .map((t, i) => (t.key ? String(i) : ''))
        .filter(Boolean);
      return sameSet(resp, want);
    }
    case 'write':
      return (
        (q.accept ?? []).some((a) => norm(a, cs) === norm(resp[0], cs)) && norm(resp[0]) !== ''
      );
    case 'cloze':
    case 'dnd-words': {
      const blanks = blanksOf(q);
      return blanks.length > 0 && blanks.every((b, i) => matchBlank(resp[i], b, cs));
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
      return want.length > 0 && resp.length === want.length && want.every((x, i) => resp[i] === x);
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
      if (!tfList(q)) return [(q.answer ?? []).includes('T') ? 'T' : 'F'];
      return q.options!.map((o) => ((q.answer ?? []).includes(o.id) ? 'T' : 'F'));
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
  /** Ghép cặp của Quiz Freedom: vế trái đang chờ nối. */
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
  | { t: 'submit'; q?: string }
  | { t: 'hint'; q: string }
  | { t: 'go'; at: number }
  | { t: 'pick'; q: string; key: string | null }
  /** Làm lại cả quiz, hoặc chỉ một câu (`q`, Quiz Freedom). */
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
      return (q.shuffle ?? quiz.shuffle) ? shuffled(ids, rand) : ids;
    }
    case 'link':
    case 'dnd-sort':
      // Quiz Freedom tắt đảo của câu: giữ nguyên chỗ.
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
      (q) => (action.q ? q.id === action.q : true) && qs[q.id] && !qs[q.id].done,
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
/** Loại có chấm điểm (Quiz Card, Quiz đối tượng, Quiz Freedom). */
export const isQuizType = (type: string) =>
  type === 'quizCard' || type === 'freedom' || QUIZ_OBJ_TYPES.includes(type);

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Dữ liệu quiz của một đối tượng (Quiz Card hoặc Quiz đối tượng); loại khác trả null. */
export function quizDataOf(obj: Obj, objs?: Obj[]): QuizData | null {
  if (obj.type === 'quizCard') return (obj.quiz as unknown as QuizData) ?? null;
  // Quiz Freedom: `objs` = đối tượng cùng layer (đáp án của ô trống nằm trong Text).
  if (obj.type === 'freedom') return freedomQuiz(obj, objs);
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
