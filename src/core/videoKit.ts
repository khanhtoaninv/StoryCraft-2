// Video tương tác (SPEC §11.7, §12.4): dạng dữ liệu phần tương tác của một mục Video, kiểm dữ liệu, chia phụ đề
// CC, đánh số mốc, gắn câu gợi ý vào mốc. Hàm thuần, dùng chung cho app và máy chủ (không đụng DOM).
import {
  asType,
  checkQuiz,
  checkScript,
  MAX_INTERACTIVE_BYTES,
  quizType,
  type AudioImage,
  type AudioQuestion,
  type Checked,
  type QuestionType,
} from './audioKit';
import { MARK } from './scriptMask';
import type { AudioScript, ScriptLine, ScriptWord } from './types';

/** Dòng script của Video: thêm chỗ ngắt phụ đề riêng. */
export interface VideoLine extends ScriptLine {
  /** Số thứ tự từ (trong dòng) bắt đầu một cụm phụ đề mới; vắng mặt = chia tự động. */
  cc?: number[];
}
export interface VideoScript {
  lines: VideoLine[];
  words?: ScriptWord[];
}
export interface VideoCue {
  id: string;
  /** Giây. */
  t: number;
}
/** Chỗ của icon số trên video, theo phần trăm khung video. */
export interface CuePos {
  x: number;
  y: number;
}
export interface VideoQuestion extends AudioQuestion {
  /** Mốc của câu; vắng mặt = chưa chọn mốc (không hiện khi dạy ở Quiz trên video). */
  cue?: string;
  pos?: CuePos;
}
/** Quiz trên video | Quiz riêng. */
export type QuizMode = 'cue' | 'separate';
export interface VideoInteractive {
  v: 1;
  /** Ảnh bìa tải lên; vắng mặt = khung hình đầu của video. */
  cover?: AudioImage | null;
  script?: VideoScript | null;
  quizMode: QuizMode;
  qtype: QuestionType;
  cues?: VideoCue[];
  quiz?: VideoQuestion[];
}

export const MAX_CUES = 100;
/** Hai mốc cách nhau dưới chừng này (giây) coi là một. */
export const CUE_SNAP = 1;
/** Số chữ tối đa mặc định của một cụm phụ đề. */
export const CC_WORDS = 5;

export const emptyVideo = (): VideoInteractive => ({ v: 1, quizMode: 'cue', qtype: 'one' });

// ---------- Phụ đề CC ----------

/** Chữ thuần của một dòng script (bỏ định dạng). */
export const lineText = (html: string) =>
  html
    .replace(/<br\s*\/?>|<\/(p|div|li)>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

export const lineTokens = (html: string) => lineText(html).split(/\s+/).filter(Boolean);

/** Chỗ ngắt tự động: mỗi cụm tối đa `CC_WORDS` chữ, ưu tiên ngắt sau dấu câu. */
export function autoBreaks(words: string[]): number[] {
  const out: number[] = [];
  let at = 0;
  while (at < words.length) {
    let end = -1;
    // Dấu câu gần cuối cụm nhất trong tầm.
    for (let i = Math.min(words.length, at + CC_WORDS) - 1; i >= at; i--)
      if (/[.,;:!?…]["'”’)\]]*$/.test(words[i])) {
        end = i + 1;
        break;
      }
    if (end < 0 || (words.length - at <= CC_WORDS && end === words.length))
      end = Math.min(words.length, at + CC_WORDS);
    if (end < words.length) out.push(end);
    at = end;
  }
  return out;
}

const cleanBreaks = (breaks: unknown, count: number): number[] =>
  Array.isArray(breaks)
    ? [
        ...new Set(breaks.filter((n): n is number => Number.isInteger(n) && n > 0 && n < count)),
      ].sort((a, b) => a - b)
    : [];

/** Chỗ ngắt đang dùng của một dòng. */
export function breaksOf(line: VideoLine): number[] {
  const words = lineTokens(line.html);
  return line.cc ? cleanBreaks(line.cc, words.length) : autoBreaks(words);
}

/** Các cụm phụ đề của một dòng: `[từ đầu, từ cuối + 1]`. */
export function chunksOf(line: VideoLine): [number, number][] {
  const n = lineTokens(line.html).length;
  if (!n) return [];
  const cuts = [0, ...breaksOf(line), n];
  return cuts.slice(0, -1).map((a, i) => [a, cuts[i + 1]]);
}

/** Thẻ Phụ đề CC: Enter trước từ `word` ngắt cụm. */
export function breakChunk(line: VideoLine, word: number): VideoLine {
  const n = lineTokens(line.html).length;
  if (word <= 0 || word >= n) return line;
  return { ...line, cc: cleanBreaks([...breaksOf(line), word], n) };
}
/** Thẻ Phụ đề CC: Backspace đầu cụm bắt đầu ở `word` nối với cụm trước (không nối qua hai câu). */
export function joinChunk(line: VideoLine, word: number): VideoLine {
  if (word <= 0) return line;
  return { ...line, cc: breaksOf(line).filter((b) => b !== word) };
}

/** Ngắt một câu ở thẻ Script tại từ `at`: phụ đề ngắt theo, hai nửa giữ chỗ ngắt cũ. */
export function splitBreaks(
  line: VideoLine,
  at: number,
): [number[] | undefined, number[] | undefined] {
  if (!line.cc) return [undefined, undefined];
  const all = breaksOf(line);
  return [all.filter((b) => b < at), all.filter((b) => b > at).map((b) => b - at)];
}
/** Nối hai câu ở thẻ Script: phụ đề giữ chỗ ngắt cũ (kể cả chỗ nối). */
export function mergeBreaks(a: VideoLine, b: VideoLine): number[] | undefined {
  const na = lineTokens(a.html).length;
  const nb = lineTokens(b.html).length;
  if (!na) return b.cc;
  if (!nb) return a.cc;
  return [...breaksOf(a), na, ...breaksOf(b).map((x) => x + na)];
}
export const withBreaks = (line: ScriptLine, cc: number[] | undefined): VideoLine => {
  const { t0, t1, html } = line;
  return cc ? { t0, t1, html, cc } : { t0, t1, html };
};

/** Từng từ của dòng kèm số cặp ngoặc `[ ]` chứa nó (null = không che): phụ đề che như script. */
export function maskedWords(html: string): { text: string; mask: number | null }[] {
  const plain = lineText(html);
  const marks = [...plain.matchAll(MARK)].map((m) => [m.index, m.index + m[0].length - 1]);
  return [...plain.matchAll(/\S+/g)].map((m) => {
    const from = m.index;
    const to = from + m[0].length - 1;
    const hit = marks.findIndex(([a, b]) => to >= a && from <= b);
    // Bỏ dấu ngoặc của cặp hợp lệ khỏi chữ hiện.
    const text = [...m[0]]
      .filter((_, i) => !marks.some(([a, b]) => from + i === a || from + i === b))
      .join('');
    return { text, mask: hit < 0 ? null : hit };
  });
}

// ---------- Mốc ----------

export const sortCues = (cues: VideoCue[]) => [...cues].sort((a, b) => a.t - b.t);

/** Mốc đã có cách `t` dưới `CUE_SNAP` giây (gần nhất). */
export function cueNear(cues: VideoCue[], t: number): VideoCue | null {
  let best: VideoCue | null = null;
  for (const c of cues)
    if (Math.abs(c.t - t) < CUE_SNAP && (!best || Math.abs(c.t - t) < Math.abs(best.t - t)))
      best = c;
  return best;
}

/** Chỗ mặc định của icon câu thứ `k` trong `n` câu của một mốc: dàn ngang giữa video. */
export function defaultPos(k: number, n: number): CuePos {
  const perRow = 5;
  const rows = Math.ceil(n / perRow);
  const row = Math.floor(k / perRow);
  const inRow = row === rows - 1 ? n - row * perRow : perRow;
  return {
    x: Math.round((((k % perRow) + 1) / (inRow + 1)) * 100),
    y: Math.round(((row + 1) / (rows + 1)) * 100),
  };
}

export interface CueGroup {
  cue: VideoCue;
  /** Số của mốc theo thời gian, từ 1. */
  no: number;
  questions: VideoQuestion[];
}
/** Mốc theo thời gian kèm các câu của mốc (giữ thứ tự câu trong quiz). */
export function cueGroups(data: Pick<VideoInteractive, 'cues' | 'quiz'>): CueGroup[] {
  return sortCues(data.cues ?? []).map((cue, i) => ({
    cue,
    no: i + 1,
    questions: (data.quiz ?? []).filter((q) => q.cue === cue.id),
  }));
}

/**
 * Câu mới gợi ý (Quiz trên video): gắn mốc ở cuối câu script làm căn cứ; đã có mốc cách dưới 1 giây thì dùng
 * mốc đó. Câu không có căn cứ để chưa chọn mốc.
 */
export function placeQuestions(
  cues: VideoCue[],
  questions: VideoQuestion[],
  lines: VideoLine[],
  newId: () => string,
): { cues: VideoCue[]; questions: VideoQuestion[] } {
  const out = [...cues];
  const placed = questions.map((q) => {
    const line = q.line === null || q.line === undefined ? undefined : lines[q.line];
    if (!line || !(line.t1 > line.t0) || q.cue) return q;
    let cue = cueNear(out, line.t1);
    if (!cue) {
      if (out.length >= MAX_CUES) return q;
      cue = { id: newId(), t: Math.round(line.t1 * 10) / 10 };
      out.push(cue);
    }
    return { ...q, cue: cue.id };
  });
  return { cues: sortCues(out), questions: placed };
}

// ---------- Kiểm và đọc dữ liệu ----------

const HASH = /^[0-9a-f]{64}$/;
const ID = /^[\w-]{1,40}$/;
const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const bad = (error: string): { ok: false; error: string } => ({ ok: false, error });
const pct = (v: unknown) =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.round(Math.min(100, Math.max(0, v)) * 10) / 10
    : null;

export function checkVideoScript(v: unknown): Checked<VideoScript | null> {
  const base = checkScript(v);
  if (!base.ok) return base;
  if (!base.value) return { ok: true, value: null };
  // `checkScript` bỏ dòng trống và khóa lạ: ghép lại chỗ ngắt phụ đề theo đúng thứ tự dòng còn lại.
  const raw = ((v as { lines: { html?: unknown; cc?: unknown }[] }).lines ?? []).filter(
    (l) => typeof l.html === 'string' && l.html.trim(),
  );
  const script: AudioScript = base.value;
  const lines = script.lines.map((l, i) => {
    const cc = raw[i]?.cc;
    return withBreaks(
      l,
      Array.isArray(cc) ? cleanBreaks(cc, lineTokens(l.html).length) : undefined,
    );
  });
  return { ok: true, value: { ...script, lines } };
}

/** Kiểm toàn bộ phần tương tác của Video trước khi ghi; bỏ khóa lạ. */
export function checkVideo(v: unknown): Checked<VideoInteractive> {
  if (!isObj(v) || v.v !== 1) return bad('Dữ liệu tương tác không đúng dạng.');
  const out: VideoInteractive = { ...emptyVideo() };
  if (v.quizMode === 'separate') out.quizMode = 'separate';
  if (v.cover !== null && v.cover !== undefined) {
    const i = v.cover;
    if (
      !isObj(i) ||
      typeof i.hash !== 'string' ||
      !HASH.test(i.hash) ||
      typeof i.mime !== 'string' ||
      !['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(i.mime)
    )
      return bad('Ảnh bìa không hợp lệ (PNG, JPG, GIF, WebP).');
    out.cover = {
      hash: i.hash,
      name: typeof i.name === 'string' && i.name.trim() ? i.name.trim().slice(0, 200) : 'bia',
      mime: i.mime,
      size: typeof i.size === 'number' && i.size >= 0 ? i.size : 0,
    };
  }
  const script = checkVideoScript(v.script);
  if (!script.ok) return script;
  if (script.value) out.script = script.value;
  const cues: VideoCue[] = [];
  if (v.cues !== undefined && v.cues !== null) {
    if (!Array.isArray(v.cues) || v.cues.length > MAX_CUES) return bad(`Tối đa ${MAX_CUES} mốc.`);
    const seen = new Set<string>();
    for (const c of v.cues) {
      if (
        !isObj(c) ||
        typeof c.id !== 'string' ||
        !ID.test(c.id) ||
        seen.has(c.id) ||
        typeof c.t !== 'number' ||
        !Number.isFinite(c.t) ||
        c.t < 0
      )
        return bad('Mốc không hợp lệ.');
      seen.add(c.id);
      cues.push({ id: c.id, t: Math.round(c.t * 1000) / 1000 });
    }
  }
  if (cues.length) out.cues = sortCues(cues);
  const quiz = checkQuiz(v.quiz);
  if (!quiz.ok) return quiz;
  const qtype = v.qtype === 'one' || v.qtype === 'many' ? v.qtype : quizType(quiz.value);
  out.qtype = qtype;
  if (quiz.value.length) {
    if (qtype === 'one' && quiz.value.some((q) => [q.answer].flat().length > 1))
      return bad('Quiz "Chọn một" không nhận câu có nhiều đáp án đúng.');
    const raw = v.quiz as Record<string, unknown>[];
    out.quiz = quiz.value.map((q, i) => {
      const x: VideoQuestion = { ...q, answer: asType(q.answer, qtype) };
      const cue = raw[i].cue;
      if (typeof cue === 'string' && cues.some((c) => c.id === cue)) x.cue = cue;
      const pos = raw[i].pos;
      if (x.cue && isObj(pos)) {
        const px = pct(pos.x);
        const py = pct(pos.y);
        if (px !== null && py !== null) x.pos = { x: px, y: py };
      }
      return x;
    });
  }
  if (new TextEncoder().encode(JSON.stringify(out)).length > MAX_INTERACTIVE_BYTES)
    return bad('Script và quiz quá dài.');
  return { ok: true, value: out };
}

/** Đọc cột `interactive` của mục Video (rỗng hoặc hỏng thì coi như chưa có gì). */
export function readVideo(raw: string | null | undefined): VideoInteractive {
  if (!raw) return emptyVideo();
  try {
    const v = checkVideo(JSON.parse(raw));
    return v.ok ? v.value : emptyVideo();
  } catch {
    return emptyVideo();
  }
}

// ---------- Tách tiếng (phần thuần) ----------

/** Một đoạn tiếng gửi đi tối đa chừng này giây (WAV 16 kHz một kênh ≈ 19 MB, dưới giới hạn 25 MB). */
export const CHUNK_SECONDS = 600;
/** Tìm chỗ im nhất trong khoảng cuối đoạn để cắt (giây). */
const QUIET_WINDOW = 15;

/** Các đoạn `[mẫu đầu, mẫu cuối + 1]` của tiếng, cắt ở chỗ im nhất gần cuối đoạn để không đứt từ. */
export function chunkAudio(
  samples: Float32Array,
  rate: number,
  maxSeconds = CHUNK_SECONDS,
): [number, number][] {
  const max = Math.floor(maxSeconds * rate);
  const step = Math.max(1, Math.floor(rate * 0.2));
  const look = Math.min(Math.floor(QUIET_WINDOW * rate), Math.floor(max / 4));
  const out: [number, number][] = [];
  let at = 0;
  while (samples.length - at > max) {
    let cut = at + max;
    let quiet = Infinity;
    for (let from = at + max - look; from + step <= at + max; from += step) {
      let sum = 0;
      for (let i = from; i < from + step; i++) sum += samples[i] * samples[i];
      if (sum < quiet) {
        quiet = sum;
        cut = from + Math.floor(step / 2);
      }
    }
    out.push([at, cut]);
    at = cut;
  }
  if (samples.length > at) out.push([at, samples.length]);
  return out;
}

/** Ghép script của các đoạn: cộng thời gian lệch của từng đoạn. */
export function joinScripts(parts: { at: number; script: AudioScript }[]): AudioScript {
  const lines: ScriptLine[] = [];
  const words: ScriptWord[] = [];
  const r = (t: number) => Math.round(t * 1000) / 1000;
  for (const { at, script } of parts) {
    for (const l of script.lines) lines.push({ ...l, t0: r(l.t0 + at), t1: r(l.t1 + at) });
    for (const w of script.words ?? []) words.push({ ...w, t0: r(w.t0 + at), t1: r(w.t1 + at) });
  }
  return words.length ? { lines, words } : { lines };
}
