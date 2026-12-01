// Lệnh sửa bài Audio (SPEC §11.8, §12.4): hàm thuần trên phần đang soạn, khung sửa và panel cùng gọi; mỗi lần gọi
// là một bước hoàn tác. Lệnh không đổi gì thì trả đúng đối tượng cũ (không thành bước hoàn tác).
import {
  AUDIO_MIN_OPTIONS,
  asType,
  CENTER_CROP,
  CROP_ZOOM_MAX,
  imageFraming,
  MAX_QUESTIONS,
  OPTION_COUNT,
  type AudioQuestion,
  type ImageCrop,
  type QuestionType,
} from '../core/audioKit';
import type { ScriptLine } from '../core/types';
import { mergeLines, splitLine } from '../lecture/script';
import type { AudioDraft, DraftQuestion } from './audioDraft';

// ---------- Script ----------

const linesOf = (d: AudioDraft) => d.script?.lines ?? [];

/** Ghi danh sách dòng mới; `source` dời "dòng căn cứ" của câu hỏi theo. */
function withLines(d: AudioDraft, lines: ScriptLine[], source: (line: number) => number) {
  return {
    ...d,
    script: { ...d.script!, lines },
    quiz: d.quiz.map((q) =>
      q.line == null || source(q.line) === q.line ? q : { ...q, line: source(q.line) },
    ),
  };
}

export function setLine(d: AudioDraft, i: number, html: string): AudioDraft {
  const lines = linesOf(d);
  const next = html.replace(/[\r\n]+/g, ' ');
  if (!lines[i] || lines[i].html === next) return d;
  return withLines(
    d,
    lines.map((l, k) => (k === i ? { ...l, html: next } : l)),
    (n) => n,
  );
}

/** "Xoá script": ảnh, câu hỏi giữ nguyên; câu mất căn cứ. */
export function dropScript(d: AudioDraft): AudioDraft {
  if (!d.script) return d;
  return {
    ...d,
    script: null,
    quiz: d.quiz.map((q) => {
      if (q.line === undefined || q.line === null) return q;
      const next = { ...q };
      delete next.line;
      return next;
    }),
  };
}

/** Ngắt dòng `i` thành hai: `before` và `after` là chữ hai bên con trỏ. */
export function splitAt(d: AudioDraft, i: number, before: string, after: string): AudioDraft {
  const lines = linesOf(d);
  if (!lines[i]) return d;
  const [a, b] = splitLine(lines[i], before, after, d.script!.words);
  return withLines(d, [...lines.slice(0, i), a, b, ...lines.slice(i + 1)], (n) =>
    n > i ? n + 1 : n,
  );
}

/** Gộp dòng `i` vào dòng trên. */
export function mergeLine(d: AudioDraft, i: number): AudioDraft {
  const lines = linesOf(d);
  if (i < 1 || !lines[i]) return d;
  return withLines(
    d,
    [...lines.slice(0, i - 1), mergeLines(lines[i - 1], lines[i]), ...lines.slice(i + 1)],
    (n) => (n >= i ? n - 1 : n),
  );
}

/**
 * Che / bỏ che đoạn chữ đang bôi đen (`from`–`to` trong chữ của dòng). Đoạn nằm trong (hoặc đúng bằng) một cặp
 * ngoặc thì bỏ che cặp đó; còn lại thì bọc đoạn chọn (bỏ khoảng trắng hai đầu, bỏ ngoặc lọt bên trong).
 * Chưa chọn chữ nào thì trả null.
 */
export function toggleMask(
  html: string,
  from: number,
  to: number,
): { html: string; masked: boolean; from: number; to: number } | null {
  while (from < to && /\s/.test(html[from])) from++;
  while (to > from && /\s/.test(html[to - 1])) to--;
  if (from >= to) return null;
  for (const m of html.matchAll(/\[[^[\]]*\]/g)) {
    const a = m.index;
    const b = a + m[0].length;
    if (from >= a && to <= b) {
      const inner = m[0].slice(1, -1);
      return {
        html: html.slice(0, a) + inner + html.slice(b),
        masked: false,
        from: a,
        to: a + inner.length,
      };
    }
  }
  const inner = html.slice(from, to).replace(/[[\]]/g, '');
  if (!inner) return null;
  return {
    html: `${html.slice(0, from)}[${inner}]${html.slice(to)}`,
    masked: true,
    from: from + 1,
    to: from + 1 + inner.length,
  };
}

// ---------- Quiz ----------

/** Phần quiz của một bài (Audio, Video dùng chung lệnh). */
interface QuizDoc {
  qtype: QuestionType;
  quiz: AudioQuestion[];
}

const mapQuestion = <D extends QuizDoc>(
  d: D,
  id: string,
  f: (q: D['quiz'][number]) => D['quiz'][number],
): D => {
  let changed = false;
  const quiz = (d.quiz as D['quiz'][number][]).map((q) => {
    if (q.id !== id) return q;
    const next = f(q);
    if (next !== q) changed = true;
    return next;
  });
  return changed ? { ...d, quiz } : d;
};

export const setStem = <D extends QuizDoc>(d: D, id: string, text: string) =>
  mapQuestion(d, id, (q) => (q.q === text ? q : { ...q, q: text }));

export const setOption = <D extends QuizDoc>(d: D, id: string, k: number, text: string) =>
  mapQuestion(d, id, (q) =>
    q.options[k] === undefined || q.options[k] === text
      ? q
      : { ...q, options: q.options.map((o, j) => (j === k ? text : o)) },
  );

export const addOption = <D extends QuizDoc>(d: D, id: string) =>
  mapQuestion(d, id, (q) =>
    q.options.length >= OPTION_COUNT ? q : { ...q, options: [...q.options, ''] },
  );

/** Xóa đáp án `k`: các đáp án sau dồn lên, dấu đúng đi theo. Còn `AUDIO_MIN_OPTIONS` đáp án thì thôi. */
export const dropOption = <D extends QuizDoc>(d: D, id: string, k: number) =>
  mapQuestion(d, id, (q) => {
    if (q.options.length <= AUDIO_MIN_OPTIONS || q.options[k] === undefined) return q;
    const marks = [q.answer]
      .flat()
      .filter((a) => a !== k && a >= 0)
      .map((a) => (a > k ? a - 1 : a));
    return {
      ...q,
      options: q.options.filter((_, j) => j !== k),
      // Mất đáp án đúng duy nhất thì chưa chọn (mảng rỗng): người soạn chọn lại.
      answer: !marks.length ? [] : d.qtype === 'many' ? marks : marks[0],
    };
  });

/** Đánh dấu đáp án đúng: "Chọn một" thì thay, "Chọn nhiều" thì bật / tắt. */
export const markAnswer = <D extends QuizDoc>(d: D, id: string, k: number) =>
  mapQuestion(d, id, (q) => {
    const marks = [q.answer].flat();
    if (d.qtype === 'one') return marks.length === 1 && marks[0] === k ? q : { ...q, answer: k };
    const next = marks.includes(k) ? marks.filter((a) => a !== k) : [...marks, k];
    return { ...q, answer: next.filter((a) => a >= 0).sort((a, b) => a - b) };
  });

export function setType(d: AudioDraft, qtype: QuestionType): AudioDraft {
  if (d.qtype === qtype) return d;
  return {
    ...d,
    qtype,
    quiz: d.quiz.map((q) => ({
      ...q,
      // Câu chưa chọn đáp án đúng vẫn là chưa chọn.
      answer: [q.answer].flat().some((a) => a >= 0) ? asType(q.answer, qtype) : [],
    })),
  };
}

export const addQuestion = (d: AudioDraft, q: DraftQuestion) =>
  d.quiz.length >= MAX_QUESTIONS ? d : { ...d, quiz: [...d.quiz, q] };

export const dropQuestion = (d: AudioDraft, id: string) =>
  d.quiz.some((q) => q.id === id) ? { ...d, quiz: d.quiz.filter((q) => q.id !== id) } : d;

/** Kết quả gợi ý đã về: thay đúng câu `replace` (giữ mã), hoặc thay cả quiz. Không có câu nào thì giữ nguyên. */
export function putQuestions(d: AudioDraft, made: DraftQuestion[], replace?: string): AudioDraft {
  if (!made.length) return d;
  if (replace) return mapQuestion(d, replace, () => ({ ...made[0], id: replace }));
  return { ...d, quiz: made.slice(0, MAX_QUESTIONS) };
}

// ---------- Ảnh ----------

const round = (v: number, min: number, max: number) =>
  Math.round(Math.min(max, Math.max(min, v)) * 100) / 100;

export const cropOf = (d: AudioDraft): ImageCrop => d.image?.crop ?? CENTER_CROP;

/** Tâm và độ phóng của ảnh (SPEC §11.8 "ảnh trong khung"); về giữa, không phóng thì không ghi khung cắt. */
export function setCrop(d: AudioDraft, patch: Partial<ImageCrop>): AudioDraft {
  if (!d.image) return d;
  const now = cropOf(d);
  const next = {
    x: round(patch.x ?? now.x, 0, 100),
    y: round(patch.y ?? now.y, 0, 100),
    zoom: round(patch.zoom ?? now.zoom, 1, CROP_ZOOM_MAX),
  };
  if (next.x === now.x && next.y === now.y && next.zoom === now.zoom) return d;
  const image = { ...d.image };
  delete image.fit;
  delete image.crop;
  return { ...d, image: { ...image, ...imageFraming('wide', next) } };
}

export const isCentered = (d: AudioDraft) => {
  const c = cropOf(d);
  return c.x === 50 && c.y === 50 && c.zoom === 1;
};
