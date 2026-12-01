// Video tương tác (SPEC §11.7, §12.4): dạng dữ liệu phần tương tác của một mục Video, kiểm dữ liệu, chia phụ đề
// CC, đánh số mốc, gắn câu gợi ý vào mốc. Hàm thuần, dùng chung cho app và máy chủ (không đụng DOM).
import {
  asType,
  AUDIO_MIN_OPTIONS,
  checkQuiz,
  checkScript,
  lineMap,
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

// ---------- Câu trọn ----------

const timed = (l: ScriptLine) => l.t1 > l.t0;
const ABBR = /^(mr|mrs|ms|dr|prof|sr|jr|st|vs|e\.g|i\.e)\.$/i;
/** Từ này khép một câu (dấu . ! ? … ở cuối, trừ vài chữ viết tắt). */
export const endsSentence = (word: string) => /[.!?…]["'”’»)\]]*$/.test(word) && !ABBR.test(word);

/** Khoảng thời gian từng từ của dòng: lấy thời gian thật khi khớp số từ, không thì chia theo độ dài chữ. */
function tokenTimes(line: ScriptLine, tokens: string[], words?: ScriptWord[]) {
  const mine = (words ?? []).filter((w) => w.t0 >= line.t0 - 0.05 && w.t0 < line.t1);
  if (mine.length === tokens.length) return mine.map((w) => ({ t0: w.t0, t1: w.t1 }));
  const total = tokens.reduce((n, w) => n + w.length, 0) || 1;
  let at = line.t0;
  return tokens.map((w) => {
    const t0 = at;
    at += ((line.t1 - line.t0) * w.length) / total;
    return { t0, t1: at };
  });
}

/** Script có dấu kết câu ở đâu đó; không có thì coi mỗi dòng là một câu. */
const punctuated = (lines: ScriptLine[]) =>
  lines.some((l) => lineTokens(l.html).some(endsSentence));

/** Các câu của script theo thời gian (chỉ phần có thời gian). Mốc đặt ở `t1` của câu. */
export function sentences(script: VideoScript | null | undefined): { t0: number; t1: number }[] {
  const lines = (script?.lines ?? []).filter(timed);
  const marks = punctuated(lines);
  const out: { t0: number; t1: number }[] = [];
  const r = (t: number) => Math.round(t * 1000) / 1000;
  let from: number | null = null;
  lines.forEach((line, i) => {
    const tokens = lineTokens(line.html);
    const times = tokenTimes(line, tokens, script!.words);
    tokens.forEach((w, j) => {
      from ??= j ? times[j].t0 : line.t0;
      const last = j === tokens.length - 1;
      const end = marks ? endsSentence(w) || (last && i === lines.length - 1) : last;
      if (!end) return;
      out.push({ t0: r(from), t1: r(last ? line.t1 : times[j].t1) });
      from = null;
    });
  });
  return out;
}

export const sentenceEnds = (script: VideoScript | null | undefined) =>
  sentences(script).map((s) => s.t1);

/** Chạy lố qua đầu câu sau chừng này (giây) vẫn tính là đang ở cuối câu trước. */
const LATE = 0.3;
/** "Set Cue" lúc `t`: cuối câu đang nói (đang ở khoảng lặng thì cuối câu vừa xong). Không có câu thì giữ `t`. */
export function snapCue(list: { t0: number; t1: number }[], t: number): number {
  if (!list.length) return t;
  let k = 0;
  while (k + 1 < list.length && list[k + 1].t0 <= t) k++;
  if (k > 0 && t < list[k].t0 + LATE) k--;
  return list[k].t1;
}
/** Cuối câu gần `t` nhất (kéo mốc). */
export const nearestEnd = (ends: number[], t: number) =>
  ends.length ? ends.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a)) : t;
/** Cuối câu liền trước (`by` = -1) hoặc liền sau (1) vị trí `t`; null = hết. */
export const stepEnd = (ends: number[], t: number, by: -1 | 1): number | null =>
  (by < 0 ? [...ends].reverse().find((x) => x < t - 0.05) : ends.find((x) => x > t + 0.05)) ?? null;

/** Số dòng đang ngắt giữa câu (dòng cuối không tính). */
export function brokenLines(lines: VideoLine[]): number {
  if (!punctuated(lines.filter(timed))) return 0;
  return lines.filter(
    (l, i) => timed(l) && i < lines.length - 1 && !endsSentence(lineTokens(l.html).at(-1) ?? ''),
  ).length;
}

/** Ngắt một dòng chữ thuần ở các dấu kết câu giữa dòng (không ngắt dòng có định dạng hay giữa cặp ngoặc). */
function cutLine(line: VideoLine, words?: ScriptWord[]): VideoLine[] {
  if (/[<&]/.test(line.html)) return [line];
  const tokens = lineTokens(line.html);
  const times = tokenTimes(line, tokens, words);
  let open = 0;
  for (let j = 0; j + 1 < tokens.length; j++) {
    open += tokens[j].split('[').length - tokens[j].split(']').length;
    if (open > 0 || !endsSentence(tokens[j])) continue;
    const [a, b] = splitBreaks(line, j + 1);
    const head = { t0: line.t0, t1: times[j].t1, html: tokens.slice(0, j + 1).join(' ') };
    const tail = { t0: times[j + 1].t0, t1: line.t1, html: tokens.slice(j + 1).join(' ') };
    return [withBreaks(head, a), ...cutLine(withBreaks(tail, b), words)];
  }
  return [line];
}

/**
 * Gom script thành mỗi dòng một câu trọn. `at[i]` = dòng mới chứa phần cuối của dòng cũ `i` (để câu hỏi giữ
 * đúng câu làm căn cứ). Script không có dấu câu thì giữ nguyên.
 */
export function mergeSentences(script: VideoScript): { script: VideoScript; at: number[] } {
  if (!punctuated(script.lines.filter(timed))) return { script, at: script.lines.map((_, i) => i) };
  const lines: VideoLine[] = [];
  const at: number[] = [];
  /** Dòng cuối cùng còn chờ phần còn lại của câu. */
  let open = false;
  for (const line of script.lines) {
    for (const part of timed(line) ? cutLine(line, script.words) : [line]) {
      const prev = lines[lines.length - 1];
      if (open && prev && timed(part)) {
        const cc = prev.cc || part.cc ? mergeBreaks(prev, part) : undefined;
        lines[lines.length - 1] = withBreaks(
          { t0: prev.t0, t1: Math.max(prev.t1, part.t1), html: `${prev.html} ${part.html}` },
          cc,
        );
      } else lines.push(part);
      open = timed(part) && !endsSentence(lineTokens(part.html).at(-1) ?? '');
    }
    at.push(lines.length - 1);
  }
  return { script: { ...script, lines }, at };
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
 * Câu mới gợi ý (Quiz trên video): gắn mốc ở cuối câu trọn chứa dòng script làm căn cứ; đã có mốc cách dưới 1 giây thì dùng
 * mốc đó. Câu không có căn cứ để chưa chọn mốc.
 */
export function placeQuestions(
  cues: VideoCue[],
  questions: VideoQuestion[],
  lines: VideoLine[],
  newId: () => string,
  words?: ScriptWord[],
): { cues: VideoCue[]; questions: VideoQuestion[] } {
  const out = [...cues];
  const ends = sentenceEnds({ lines, words });
  const placed = questions.map((q) => {
    const line = q.line === null || q.line === undefined ? undefined : lines[q.line];
    if (!line || !(line.t1 > line.t0) || q.cue) return q;
    // Dòng căn cứ dừng giữa câu thì mốc lùi tới cuối câu đó.
    const end = ends.find((t) => t >= line.t1 - 0.05) ?? line.t1;
    let cue = cueNear(out, end);
    if (!cue) {
      if (out.length >= MAX_CUES) return q;
      cue = { id: newId(), t: end };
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

/** Kiểm toàn bộ phần tương tác của Video trước khi ghi; bỏ khóa lạ. `draft`: bản đang sửa, nhận câu chưa đủ. */
export function checkVideo(v: unknown, opts: { draft?: boolean } = {}): Checked<VideoInteractive> {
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
  // Quiz 2–4 đáp án (SPEC §11.8 "Khối dùng chung: câu hỏi").
  const quiz = checkQuiz(v.quiz, { ...opts, min: AUDIO_MIN_OPTIONS });
  if (!quiz.ok) return quiz;
  const qtype = v.qtype === 'one' || v.qtype === 'many' ? v.qtype : quizType(quiz.value);
  out.qtype = qtype;
  // Dòng trống bị bỏ khi ghi: dời "dòng căn cứ" theo; chính dòng căn cứ bị bỏ thì bỏ căn cứ.
  const at = lineMap(v.script);
  if (at)
    for (const q of quiz.value) {
      if (q.line == null) continue;
      const to = at.get(q.line);
      if (to === undefined) delete q.line;
      else q.line = to;
    }
  if (quiz.value.length) {
    if (qtype === 'one' && quiz.value.some((q) => [q.answer].flat().length > 1))
      return bad('Quiz "Chọn một" không nhận câu có nhiều đáp án đúng.');
    const raw = v.quiz as Record<string, unknown>[];
    out.quiz = quiz.value.map((q, i) => {
      // Câu chưa chọn đáp án đúng (chỉ có ở bản đang sửa) giữ nguyên là chưa chọn.
      const answer = [q.answer].flat().length ? asType(q.answer, qtype) : q.answer;
      const x: VideoQuestion = { ...q, answer };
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
