// Mẫu và phần của Quiz Card (SPEC §5.1, CARD-QUIZ-CHI-TIET §3). Không đụng DOM.
import { newId } from '../../core/ids';
import { DEFAULT_SCALE, type PartDef } from './model';
import type { QKind, Question, QuizData, QuizForm } from './quiz';

export const QUIZ_FORMS: { id: QuizForm; label: string }[] = [
  { id: 'choice', label: 'Chọn đáp án' },
  { id: 'match', label: 'Ghép và kéo thả' },
  { id: 'fill', label: 'Điền, gõ, viết' },
  { id: 'tf', label: 'Đúng / Sai' },
  { id: 'underline', label: 'Gạch chân' },
];

export const QUIZ_PARTS: PartDef[] = [
  { key: 'chip', label: 'Nhãn', kind: 'chip', pri: 8, on: true },
  { key: 'num', label: 'Số câu', kind: 'text', pri: 7, on: true },
  { key: 'score', label: 'Điểm và lượt thử', kind: 'text', pri: 6 },
  { key: 'prog', label: 'Tiến độ', kind: 'progress', pri: 7 },
  // Nội dung chung cho mọi câu (chữ, ảnh, âm, video), đặt trên các câu (SPEC §5.1, bản 1.4).
  { key: 'shared', label: 'Nội dung chung', kind: 'text', pri: 5 },
  // Đồng bộ 10, C2: Câu hỏi lên trên; Khung Hình và Nút Audio (của câu) nằm dưới Câu hỏi một cấp.
  { key: 'q', label: 'Câu hỏi', kind: 'text', pri: 0, on: true },
  { key: 'img', label: 'Khung Hình', kind: 'img', pri: 5, under: 'q' },
  { key: 'aud', label: 'Nút Audio', kind: 'audio', pri: 6, under: 'q' },
  { key: 'guide', label: 'Hướng dẫn', kind: 'text', pri: 6 },
  { key: 'opts', label: 'Đáp án', kind: 'list', pri: 0, on: true },
  { key: 'check', label: 'Nút Submit', kind: 'button', pri: 0, on: true },
  { key: 'hint', label: 'Gợi ý', kind: 'text', pri: 4 },
  { key: 'expl', label: 'Giải thích', kind: 'text', pri: 3 },
];
export function quizPartOn(quiz: Pick<QuizData, 'parts'>, key: string): boolean {
  const v = quiz.parts?.[key];
  return v !== undefined ? v : !!QUIZ_PARTS.find((p) => p.key === key)?.on;
}

/** Giá trị riêng của mẫu: cách vẽ đáp án / ô gõ, hiện mọi câu cùng lúc. */
export interface QuizVariant {
  opts?: 'list' | 'tiles' | 'image';
  input?: 'box' | 'line' | 'below';
  tf?: 'big' | 'list';
  /** Ô đích đặt trên ảnh ("Gắn nhãn lên ảnh"). */
  label?: boolean;
  /** Hiện mọi câu cùng lúc, một nút Submit chung. */
  all?: boolean;
}
export interface QuizPreset {
  id: string;
  form: QuizForm;
  name: string;
  /** Kiểu câu mẫu dùng được; kiểu đầu là mặc định. */
  kinds: QKind[];
  parts: string[];
  variant: QuizVariant;
  guide: string;
  /** Số câu mẫu lúc tạo. */
  count?: number;
  size: [number, number];
}

const BASE = ['chip', 'num', 'q', 'opts', 'check', 'expl'];
export const QUIZ_PRESETS: QuizPreset[] = [
  {
    id: 'choice-abcd',
    form: 'choice',
    name: 'Trắc nghiệm A B C D',
    kinds: ['one', 'many'],
    parts: BASE,
    variant: { opts: 'list' },
    guide: 'Chọn một đáp án',
    size: [900, 720],
  },
  {
    id: 'choice-tiles',
    form: 'choice',
    name: 'Ô màu 2 × 2',
    kinds: ['one', 'many'],
    parts: BASE,
    variant: { opts: 'tiles' },
    guide: 'Chọn một đáp án',
    size: [900, 720],
  },
  {
    id: 'choice-image',
    form: 'choice',
    name: 'Chọn hình đúng',
    kinds: ['one', 'many'],
    parts: BASE,
    variant: { opts: 'image' },
    guide: 'Chọn hình đúng',
    size: [1000, 720],
  },
  {
    id: 'choice-listen',
    form: 'choice',
    name: 'Nghe và chọn',
    kinds: ['one', 'many'],
    parts: [...BASE, 'aud'],
    variant: { opts: 'list' },
    guide: 'Nghe rồi chọn',
    size: [900, 720],
  },
  {
    id: 'choice-picture',
    form: 'choice',
    name: 'Nhìn ảnh trả lời',
    kinds: ['one', 'many'],
    parts: [...BASE, 'img'],
    variant: { opts: 'list' },
    guide: 'Nhìn ảnh rồi chọn',
    size: [900, 860],
  },
  {
    id: 'choice-many',
    form: 'choice',
    name: 'Chọn nhiều đáp án',
    kinds: ['many', 'one'],
    parts: [...BASE, 'guide'],
    variant: { opts: 'list' },
    guide: 'Chọn mọi đáp án đúng',
    size: [900, 760],
  },
  {
    id: 'choice-hint',
    form: 'choice',
    name: 'Câu hỏi có gợi ý',
    kinds: ['one', 'many'],
    parts: [...BASE, 'hint'],
    variant: { opts: 'list' },
    guide: 'Chọn một đáp án',
    size: [900, 760],
  },
  {
    id: 'choice-multi',
    form: 'choice',
    name: 'Trắc nghiệm nhiều câu',
    kinds: ['one', 'many'],
    parts: [...BASE, 'prog', 'score'],
    variant: { opts: 'list' },
    guide: 'Chọn một đáp án',
    count: 3,
    size: [900, 760],
  },
  {
    id: 'choice-all',
    form: 'choice',
    name: 'Nhiều câu cùng lúc',
    kinds: ['one', 'many'],
    parts: [...BASE, 'score'],
    variant: { opts: 'list', all: true },
    guide: 'Trả lời mọi câu rồi bấm Submit',
    count: 3,
    size: [1200, 900],
  },
  {
    id: 'match-pairs',
    form: 'match',
    name: 'Ghép cặp hai cột',
    kinds: ['dnd-pairs'],
    parts: BASE,
    variant: {},
    guide: 'Kéo thẻ vào ô đúng',
    size: [1000, 720],
  },
  {
    id: 'match-topbottom',
    form: 'match',
    name: 'Thẻ trên, đích dưới',
    kinds: ['dnd-topbottom'],
    parts: BASE,
    variant: {},
    guide: 'Kéo thẻ xuống ô đúng',
    size: [1100, 640],
  },
  {
    id: 'match-label',
    form: 'match',
    name: 'Gắn nhãn lên ảnh',
    kinds: ['dnd-pairs'],
    parts: [...BASE, 'img'],
    variant: { label: true },
    guide: 'Kéo nhãn vào đúng chỗ trên ảnh',
    size: [1000, 860],
  },
  {
    id: 'match-sort',
    form: 'match',
    name: 'Phân loại vào nhóm',
    kinds: ['dnd-sort'],
    parts: BASE,
    variant: {},
    guide: 'Kéo từng thẻ vào đúng nhóm',
    size: [1000, 720],
  },
  {
    id: 'match-words',
    form: 'match',
    name: 'Kéo từ vào chỗ trống',
    kinds: ['dnd-words'],
    parts: BASE,
    variant: {},
    guide: 'Kéo từ vào chỗ trống',
    size: [1000, 600],
  },
  {
    id: 'match-link',
    form: 'match',
    name: 'Nối dây',
    kinds: ['link'],
    parts: BASE,
    variant: {},
    guide: 'Nối mỗi ô bên trái với một ô bên phải',
    size: [1000, 720],
  },
  {
    id: 'fill-type',
    form: 'fill',
    name: 'Gõ đáp án',
    kinds: ['write', 'cloze'],
    parts: BASE,
    variant: { input: 'box' },
    guide: 'Gõ câu trả lời',
    size: [900, 560],
  },
  {
    id: 'fill-cloze',
    form: 'fill',
    name: 'Điền từ còn thiếu',
    kinds: ['cloze', 'write'],
    parts: BASE,
    variant: { input: 'box' },
    guide: 'Điền từ còn thiếu',
    size: [1000, 560],
  },
  {
    id: 'fill-line-inline',
    form: 'fill',
    name: 'Viết trên đường kẻ trong dòng',
    kinds: ['cloze', 'write'],
    parts: BASE,
    variant: { input: 'line' },
    guide: 'Viết vào chỗ trống',
    size: [1000, 560],
  },
  {
    id: 'fill-line-below',
    form: 'fill',
    name: 'Viết trên đường kẻ dưới câu',
    kinds: ['write', 'cloze'],
    parts: BASE,
    variant: { input: 'below' },
    guide: 'Viết câu trả lời',
    size: [1000, 600],
  },
  {
    id: 'tf-big',
    form: 'tf',
    name: 'Một câu hai ô lớn',
    kinds: ['tf'],
    parts: BASE,
    variant: { tf: 'big' },
    guide: 'Đúng hay sai?',
    size: [900, 640],
  },
  {
    id: 'tf-list',
    form: 'tf',
    name: 'Danh sách T / F',
    kinds: ['tf'],
    parts: BASE,
    variant: { tf: 'list' },
    guide: 'Chọn T hoặc F cho từng câu',
    count: 1,
    size: [1000, 720],
  },
  {
    id: 'underline-words',
    form: 'underline',
    name: 'Bấm từ để gạch chân',
    kinds: ['underline'],
    parts: BASE,
    variant: {},
    guide: 'Bấm vào từ cần gạch chân',
    size: [1000, 560],
  },
];
export const quizPreset = (id: string) => QUIZ_PRESETS.find((p) => p.id === id) ?? null;
export const quizPresetsOf = (form: QuizForm) => QUIZ_PRESETS.filter((p) => p.form === form);
export const variantOf = (quiz: Pick<QuizData, 'preset'>): QuizVariant =>
  quizPreset(quiz.preset)?.variant ?? {};

const opt = (text: string, emoji: string | null = null) => ({
  id: newId('op'),
  text,
  img: null,
  emoji,
});

/** Dữ liệu mẫu của từng kiểu câu. */
function sample(kind: QKind, presetId = ''): Partial<Question> {
  switch (kind) {
    case 'one': {
      const options =
        presetId === 'choice-image'
          ? [opt('cat', '🐱'), opt('dog', '🐶'), opt('bird', '🐦'), opt('fish', '🐟')]
          : [opt('cat'), opt('dog'), opt('bird'), opt('fish')];
      return { prompt: 'Which one is a cat?', options, answer: [options[0].id] };
    }
    case 'many': {
      const options = [opt('apple'), opt('banana'), opt('car'), opt('pear')];
      return {
        prompt: 'Which ones are fruits?',
        options,
        answer: [options[0].id, options[1].id, options[3].id],
      };
    }
    case 'tf': {
      const options =
        presetId === 'tf-list'
          ? [opt('A cat can fly.'), opt('A dog can run.'), opt('A fish can swim.')]
          : [opt('A cat can fly.')];
      return {
        prompt: 'True or false?',
        options,
        answer: options.slice(1).map((o) => o.id),
      };
    }
    case 'underline':
      return {
        prompt: 'Underline the verbs.',
        template: 'The cat [sits] on the mat and [sleeps].',
      };
    case 'write':
      return { prompt: 'What animal says "meow"?', accept: ['cat', 'a cat'] };
    case 'cloze':
      return { prompt: 'Complete the sentence.', template: 'A [cat] says meow.' };
    case 'dnd-words':
      return { prompt: 'Drag the words.', template: 'I like [apples] and [pears].' };
    case 'dnd-sort':
      return {
        prompt: 'Sort the words.',
        groups: [
          { name: 'Fruit', items: ['apple', 'pear'] },
          { name: 'Animal', items: ['cat', 'dog'] },
        ],
      };
    default:
      return {
        prompt: kind === 'link' ? 'Connect the pairs.' : 'Match the words.',
        pairs:
          presetId === 'match-label'
            ? [
                { item: 'sun', target: '1', x: 75, y: 27 },
                { item: 'mountain', target: '2', x: 55, y: 62 },
                { item: 'hill', target: '3', x: 20, y: 80 },
              ]
            : [
                { item: 'cat', target: 'con mèo' },
                { item: 'dog', target: 'con chó' },
                { item: 'bird', target: 'con chim' },
              ],
      };
  }
}

export function newQuestion(kind: QKind, presetId = ''): Question {
  return {
    id: newId('q'),
    kind,
    prompt: '',
    media: { img: null, audio: null, video: null },
    hint: '',
    why: '',
    points: 1,
    ...sample(kind, presetId),
  };
}

/** Đổi kiểu câu mà không xóa nội dung cũ: chỉ thêm các trường kiểu mới cần mà câu chưa có. */
export function withKind(q: Question, kind: QKind, presetId = ''): Question {
  if (q.kind === kind) return q;
  const s = sample(kind, presetId);
  const next: Question = { ...q, kind };
  const rec = next as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(s)) {
    if (k === 'prompt') continue;
    const cur = rec[k];
    if (cur === undefined || cur === null || (Array.isArray(cur) && cur.length === 0) || cur === '')
      rec[k] = v;
  }
  if ((kind === 'one' || kind === 'many' || kind === 'tf') && next.options) {
    // Đáp án cũ không còn trỏ tới lựa chọn nào thì đặt lại theo kiểu mới.
    const ids = new Set(next.options.map((o) => o.id));
    next.answer = (next.answer ?? []).filter((a) => ids.has(a));
    if (kind === 'one') next.answer = next.answer.slice(0, 1);
    if (kind !== 'tf' && next.answer.length === 0 && next.options[0])
      next.answer = [next.options[0].id];
  }
  return next;
}

export function makeQuiz(presetId: string): QuizData {
  const p = quizPreset(presetId) ?? QUIZ_PRESETS[0];
  return applyQuizPreset(
    {
      form: p.form,
      preset: p.id,
      layout: 'column',
      scale: DEFAULT_SCALE,
      parts: {},
      text: { chip: 'Quiz' },
      questions: Array.from({ length: p.count ?? 1 }, () => newQuestion(p.kinds[0], p.id)),
      tries: 2,
      passPct: 80,
      shuffle: false,
      feedback: { mode: 'bar', confetti: true },
      scoring: { decay: false, hintPenalty: 0 },
      look: {},
    },
    p.id,
  );
}

/** Đổi mẫu: giữ nội dung đã nhập; câu có kiểu mẫu mới không dùng thì chuyển sang kiểu mặc định của mẫu. */
export function applyQuizPreset(quiz: QuizData, presetId: string): QuizData {
  const p = quizPreset(presetId);
  if (!p) return quiz;
  const parts: Record<string, boolean> = { ...(quiz.parts ?? {}) };
  for (const d of QUIZ_PARTS) parts[d.key] = p.parts.includes(d.key);
  const text = { ...(quiz.text ?? {}) };
  const old = quizPreset(quiz.preset);
  // Hướng dẫn: còn là chữ mẫu của mẫu cũ (hoặc chưa có) thì thay bằng chữ mẫu mới.
  if (!text.guide || text.guide === old?.guide) text.guide = p.guide;
  let questions = quiz.questions.map((q) =>
    p.kinds.includes(q.kind) ? q : withKind(q, p.kinds[0], p.id),
  );
  if (!questions.length) questions = [newQuestion(p.kinds[0], p.id)];
  return { ...quiz, form: p.form, preset: p.id, parts, text, questions };
}
