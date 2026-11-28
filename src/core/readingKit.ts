// Reading tương tác (SPEC §11.7): dạng dữ liệu lưu kèm mục thư viện, kiểm dữ liệu, tách câu, từ ẩn `[x]` và từ mới
// `[[x]]`, thao tác định dạng của ô soạn, mốc thời gian theo câu. Hàm thuần, dùng chung cho app và máy chủ (không
// đụng DOM, không đụng course).
import {
  alignPasted,
  asType,
  checkQuiz,
  MAX_INTERACTIVE_BYTES,
  MAX_WORDS,
  matchWords,
  normWord,
  quizType,
  type AudioQuestion,
  type Checked,
  type QuestionType,
} from './audioKit';
import type { ScriptWord } from './types';
import { endsSentence } from './videoKit';

/** Một đoạn chữ cùng định dạng. `c`: vai trò màu của theme. */
export interface Run {
  t: string;
  b?: true;
  i?: true;
  u?: true;
  c?: string;
}
/** Một đoạn văn hoặc tiêu đề (`h`: H1–H3). Dấu `[ ]`, `[[ ]]` nằm nguyên trong chữ. */
export interface Block {
  h?: 1 | 2 | 3;
  runs: Run[];
}
export interface FileRef {
  hash: string;
  size: number;
  name: string;
  mime: string;
}
export interface Vocab {
  id: string;
  /** Chữ được đánh dấu trong bài (đã chuẩn hóa): nhiều chỗ cùng chữ dùng chung một dòng. */
  mark: string;
  /** Từ hiện trong bảng và khung từ mới (sửa được, ví dụ "herbs" → "herb"). */
  word: string;
  ipa: string;
  explain: string;
  image?: FileRef | null;
  wordAudio?: FileRef | null;
  explainAudio?: FileRef | null;
}
export interface ReadingAudio {
  file: FileRef;
  /** Chữ của bài lúc tạo (hoặc "Giữ âm cũ"): khác chữ hiện tại thì "Âm không còn khớp". */
  spoken: string;
  /** Từ có thời gian do dịch vụ chép lại; chưa có thì bài phát được nhưng chưa tô chữ. */
  heard?: ScriptWord[];
  /** Mốc đầu câu giáo viên sửa tay: khóa câu → giây. */
  fix?: Record<string, number>;
}
export type ReadingQuestion = AudioQuestion & {
  /** Câu dẫn chứng, ghi bằng khóa câu (đi theo câu khi sửa bài). */
  evidence?: string[];
};
export interface ReadingData {
  v: 1;
  /** Bài gốc và nguồn. */
  original: string;
  source: string;
  /** Cấp ước lượng của bài gốc. */
  level?: string;
  /** Cấp của bài đọc (khi dùng bản chuyển cấp). */
  bodyLevel?: string;
  blocks: Block[];
  vocab: Vocab[];
  audio?: ReadingAudio | null;
  qtype?: QuestionType;
  quiz?: ReadingQuestion[];
}

export const TEXT_MAX = 20_000;
export const SOURCE_MAX = 500;
export const VOCAB_MAX = 50;
export const BLOCK_MAX = 1000;
/** Câu khớp dưới tỉ lệ này thì "cần kiểm tra". */
export const MATCH_MIN = 0.6;
/** Vai trò màu của theme dùng cho chữ trong bài. */
export const TEXT_COLORS = ['accent', 'success', 'danger', 'secondary', 'muted'] as const;

export const LEVELS = ['Pre A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type Level = (typeof LEVELS)[number];
/** Chuyển cấp: số từ, số từ mỗi câu, ngữ pháp tối đa (cộng dồn). */
export const TARGETS = [
  {
    level: 'Pre A1',
    words: [50, 70],
    show: '~60',
    per: '4–6',
    grammar: 'be, have, present simple',
  },
  { level: 'A1', words: [90, 150], show: '90–150', per: '6–8', grammar: 'present continuous, can' },
  {
    level: 'A2',
    words: [190, 250],
    show: '190–250',
    per: '8–11',
    grammar: 'past simple, future forms, comparatives',
  },
  {
    level: 'B1',
    words: [300, 400],
    show: '300–400',
    per: '11–15',
    grammar: 'present perfect, first conditional',
  },
  {
    level: 'B2',
    words: [500, 650],
    show: '500–650',
    per: '14–18',
    grammar: 'passive, second and third conditionals, relative clauses',
  },
  { level: 'C1', words: [600, 900], show: '600–900', per: '16–22', grammar: 'no limit' },
] as const;
export type TargetLevel = (typeof TARGETS)[number]['level'];

export const emptyReading = (): ReadingData => ({
  v: 1,
  original: '',
  source: '',
  blocks: [],
  vocab: [],
});

// ---------- Dấu và chữ ----------

/** `[[từ mới]]` hoặc `[từ ẩn]`; hai dấu không lồng nhau. */
const MARKS = /\[\[([^[\]]*[^[\]\s][^[\]]*)\]\]|\[([^[\]]*[^[\]\s][^[\]]*)\]/g;
export interface Mark {
  kind: 'vocab' | 'hidden';
  /** Vị trí cả dấu và phần chữ bên trong. */
  from: number;
  to: number;
  inFrom: number;
  inTo: number;
  inner: string;
}
export function marksIn(text: string): Mark[] {
  return [...text.matchAll(MARKS)].map((m) => {
    const vocab = m[1] !== undefined;
    const n = vocab ? 2 : 1;
    return {
      kind: vocab ? 'vocab' : 'hidden',
      from: m.index,
      to: m.index + m[0].length,
      inFrom: m.index + n,
      inTo: m.index + m[0].length - n,
      inner: vocab ? m[1] : m[2],
    };
  });
}
/** Bỏ dấu, giữ chữ bên trong (chữ gửi sang giọng đọc, AI). */
export const stripReading = (text: string) => text.replace(MARKS, (_, a, b) => a ?? b);

export const blockText = (b: Block) => b.runs.map((r) => r.t).join('');
export const bodyText = (blocks: Block[]) =>
  blocks
    .map((b) => blockText(b).trim())
    .filter(Boolean)
    .join('\n');
export const hasBody = (blocks: Block[]) => blocks.some((b) => blockText(b).trim());
export const countWords = (text: string) =>
  stripReading(text)
    .split(/\s+/)
    .filter((w) => normWord(w)).length;
/** Khóa so chữ: chỉ chữ và số, chữ thường. */
export const keyOf = (text: string) =>
  stripReading(text).split(/\s+/).map(normWord).filter(Boolean).join(' ');

/** Chữ nhiều dòng → bài đọc; dòng bắt đầu bằng `#`, `##`, `###` là tiêu đề. */
export function textToBlocks(text: string): Block[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = /^(#{1,3})\s+(.+)$/.exec(line);
      return m ? { h: m[1].length as 1 | 2 | 3, runs: [{ t: m[2] }] } : { runs: [{ t: line }] };
    });
}

// ---------- Câu ----------

export interface Sentence {
  /** Đoạn chứa câu và vị trí trong chữ của đoạn. */
  block: number;
  from: number;
  to: number;
  /** Chữ đã bỏ dấu. */
  text: string;
  key: string;
}

/** Các câu của bài theo thứ tự. Tiêu đề là một câu; không ngắt giữa cặp ngoặc. */
export function sentencesOf(blocks: Block[]): Sentence[] {
  const out: Sentence[] = [];
  blocks.forEach((b, block) => {
    const text = blockText(b);
    let from: number | null = null;
    let end = 0;
    let open = 0;
    const push = () => {
      if (from === null) return;
      const raw = text.slice(from, end);
      const key = keyOf(raw);
      if (key) out.push({ block, from, to: end, text: stripReading(raw), key });
      from = null;
    };
    for (const m of text.matchAll(/\S+/g)) {
      from ??= m.index;
      end = m.index + m[0].length;
      open += m[0].split('[').length - m[0].split(']').length;
      if (!b.h && open <= 0 && endsSentence(m[0].replace(/[[\]]/g, ''))) push();
    }
    push();
  });
  return out;
}

/** Chữ được đọc thành tiếng, dùng để biết âm còn khớp không (không tính định dạng, dấu, chỗ ngắt câu). */
export const spokenKey = (blocks: Block[]) =>
  sentencesOf(blocks)
    .map((s) => s.key)
    .join(' ');

export interface SentenceTime {
  t0: number;
  t1: number;
  /** false: khớp dưới 60 % số từ, cần kiểm tra. */
  ok: boolean;
}

/** Mốc từng câu theo từ nghe được; chữ lệch quá nhiều thì không có mốc (null). */
export function sentenceTimes(
  list: Sentence[],
  audio: Pick<ReadingAudio, 'heard' | 'fix'> | null | undefined,
): SentenceTime[] | null {
  const heard = audio?.heard;
  if (!heard?.length || !list.length) return null;
  const rows = list.map((s) => s.text.replace(/\s+/g, ' ').trim());
  let lines;
  try {
    lines = alignPasted(rows.join('\n'), heard).lines;
  } catch {
    return null;
  }
  if (lines.length !== list.length) return null;
  const tokens = rows.flatMap((row, i) => row.split(/\s+/).map((w) => ({ w: normWord(w), i })));
  const hit = new Set(
    matchWords(
      tokens.map((t) => t.w),
      heard.map((h) => normWord(h.w)),
    ).map(([a]) => a),
  );
  const real = list.map(() => 0);
  const got = list.map(() => 0);
  tokens.forEach((t, k) => {
    if (!t.w) return;
    real[t.i]++;
    if (hit.has(k)) got[t.i]++;
  });
  const out: SentenceTime[] = lines.map((l, i) => ({
    t0: l.t0,
    t1: l.t1,
    ok: got[i] >= real[i] * MATCH_MIN,
  }));
  list.forEach((s, i) => {
    const t0 = audio?.fix?.[s.key];
    if (t0 === undefined) return;
    out[i] = { t0, t1: Math.max(out[i].t1, t0 + 0.1), ok: true };
    if (i > 0 && out[i - 1].t1 > t0) out[i - 1] = { ...out[i - 1], t1: t0 };
  });
  return out;
}

/** Câu đang đọc ở giây `t` (giữ tới đầu câu sau); ngoài bài thì -1. */
export function sentenceAt(times: SentenceTime[], t: number): number {
  let at = -1;
  for (let i = 0; i < times.length; i++) if (times[i].t0 <= t + 0.05) at = i;
  if (at === times.length - 1 && at >= 0 && t > times[at].t1 + 0.5) return -1;
  return at;
}

// ---------- Từ mới ----------

/** Các chữ được đánh `[[x]]` theo thứ tự trong bài, không lặp. */
export function vocabMarks(blocks: Block[]): { mark: string; surface: string }[] {
  const seen = new Set<string>();
  const out: { mark: string; surface: string }[] = [];
  for (const b of blocks)
    for (const m of marksIn(blockText(b))) {
      if (m.kind !== 'vocab') continue;
      const mark = keyOf(m.inner) || m.inner.trim().toLowerCase();
      if (seen.has(mark)) continue;
      seen.add(mark);
      out.push({ mark, surface: m.inner.trim() });
    }
  return out;
}
export const vocabFilled = (v: Vocab) =>
  !!(v.ipa.trim() || v.explain.trim() || v.image || v.wordAudio || v.explainAudio);

/**
 * Bảng từ mới theo bài: dòng đã có giữ nguyên, từ mới đánh thêm dòng trống, theo thứ tự trong bài. Dòng không
 * còn dấu trong bài: đã có nội dung thì giữ ở cuối (người dùng tự xóa), còn trống thì bỏ.
 */
export function syncVocab(blocks: Block[], vocab: Vocab[], newId: () => string): Vocab[] {
  const have = new Map(vocab.map((v) => [v.mark, v]));
  const marks = vocabMarks(blocks);
  const used = new Set(marks.map((m) => m.mark));
  return [
    ...marks.map(
      (m) =>
        have.get(m.mark) ?? {
          id: newId(),
          mark: m.mark,
          word: m.surface,
          ipa: '',
          explain: '',
        },
    ),
    ...vocab.filter((v) => !used.has(v.mark) && vocabFilled(v)),
  ];
}

// ---------- Thao tác của ô soạn ----------

export interface Pos {
  block: number;
  at: number;
}
export interface Sel {
  from: Pos;
  to: Pos;
}
type Style = Omit<Run, 't'>;
interface Ch {
  ch: string;
  s: Style;
}
const styleKey = (s: Style) => `${s.b ? 1 : 0}${s.i ? 1 : 0}${s.u ? 1 : 0}${s.c ?? ''}`;
const chars = (b: Block): Ch[] =>
  b.runs.flatMap(({ t, ...s }) => t.split('').map((ch) => ({ ch, s })));
/** Gom ký tự cùng định dạng thành đoạn chữ. */
function runsOf(list: Ch[]): Run[] {
  const out: Run[] = [];
  let last = '';
  for (const { ch, s } of list) {
    const k = styleKey(s);
    if (out.length && k === last) out[out.length - 1].t += ch;
    else out.push({ t: ch, ...s });
    last = k;
  }
  return out;
}
const withRuns = (b: Block, list: Ch[]): Block => ({
  ...(b.h ? { h: b.h } : {}),
  runs: runsOf(list),
});
export const normalizeBlocks = (blocks: Block[]) => blocks.map((b) => withRuns(b, chars(b)));

/** Đoạn ký tự được chọn ở từng đoạn văn. */
const span = (blocks: Block[], sel: Sel, i: number): [number, number] => [
  i === sel.from.block ? sel.from.at : 0,
  i === sel.to.block ? sel.to.at : blockText(blocks[i]).length,
];

/** Bật / tắt Đậm, Nghiêng, Gạch chân hoặc đặt màu (null = màu mặc định) cho phần đang chọn. */
export function formatRange(
  blocks: Block[],
  sel: Sel,
  what: 'b' | 'i' | 'u' | { c: string | null },
): Block[] {
  const picked = (i: number) => {
    const [a, z] = span(blocks, sel, i);
    return chars(blocks[i]).slice(a, z);
  };
  const all: number[] = [];
  for (let i = sel.from.block; i <= sel.to.block; i++) if (blocks[i]) all.push(i);
  const on = typeof what === 'string' && all.every((i) => picked(i).every((c) => !!c.s[what]));
  return blocks.map((b, i) => {
    if (!all.includes(i)) return b;
    const [a, z] = span(blocks, sel, i);
    return withRuns(
      b,
      chars(b).map((c, k) => {
        if (k < a || k >= z) return c;
        const s: Style = { ...c.s };
        if (typeof what !== 'string') {
          if (what.c) s.c = what.c;
          else delete s.c;
        } else if (on) delete s[what];
        else s[what] = true;
        return { ch: c.ch, s };
      }),
    );
  });
}

/** Đặt H1–H3 cho các đoạn đang chọn; đã là cấp đó thì về đoạn thường. */
export function setHeading(blocks: Block[], sel: Sel, h: 1 | 2 | 3): Block[] {
  const inside = (i: number) => i >= sel.from.block && i <= sel.to.block;
  const same = blocks.every((b, i) => !inside(i) || b.h === h);
  return blocks.map((b, i) => (!inside(i) ? b : same ? { runs: b.runs } : { h, runs: b.runs }));
}

/**
 * Đánh / bỏ từ ẩn `[x]` hoặc từ mới `[[x]]` cho phần đang chọn. Con trỏ hoặc vùng chọn nằm trong dấu cùng loại thì
 * bỏ dấu; chạm dấu loại kia thì báo lỗi (không lồng, không chồng).
 */
export function toggleMark(
  blocks: Block[],
  sel: Sel,
  kind: Mark['kind'],
): { blocks: Block[]; sel: Sel } | { error: string } {
  const i = sel.from.block;
  const b = blocks[i];
  if (!b || sel.to.block !== i) return { error: 'Chọn chữ trong cùng một đoạn.' };
  const list = chars(b);
  const text = blockText(b);
  let { at: a } = sel.from;
  let { at: z } = sel.to;
  const marks = marksIn(text);
  const inside = marks.find((m) => a >= m.from && z <= m.to);
  const touched = marks.filter((m) => a < m.to && z > m.from);
  const drop = inside ?? (touched.length === 1 ? touched[0] : undefined);
  if (drop && drop.kind === kind && (inside || (a <= drop.inFrom && z >= drop.inTo))) {
    const next = [
      ...list.slice(0, drop.from),
      ...list.slice(drop.inFrom, drop.inTo),
      ...list.slice(drop.to),
    ];
    const len = drop.inTo - drop.inFrom;
    return {
      blocks: blocks.map((x, k) => (k === i ? withRuns(b, next) : x)),
      sel: { from: { block: i, at: drop.from }, to: { block: i, at: drop.from + len } },
    };
  }
  while (a < z && /\s/.test(text[a])) a++;
  while (z > a && /\s/.test(text[z - 1])) z--;
  if (a >= z) return { error: 'Bôi chọn chữ rồi bấm nút.' };
  if (inside || touched.length || /[[\]]/.test(text.slice(a, z)))
    return { error: 'Hai dấu không lồng hay chồng nhau.' };
  const open = kind === 'vocab' ? '[[' : '[';
  const close = kind === 'vocab' ? ']]' : ']';
  const wrap = (s: string, style: Style) => s.split('').map((ch) => ({ ch, s: style }));
  const next = [
    ...list.slice(0, a),
    ...wrap(open, list[a].s),
    ...list.slice(a, z),
    ...wrap(close, list[z - 1].s),
    ...list.slice(z),
  ];
  const n = open.length;
  return {
    blocks: blocks.map((x, k) => (k === i ? withRuns(b, next) : x)),
    sel: { from: { block: i, at: a + n }, to: { block: i, at: z + n } },
  };
}

/** Thay phần đang chọn bằng chữ (có thể nhiều dòng); trả vị trí con trỏ sau chữ vừa chèn. */
export function insertText(blocks: Block[], sel: Sel, text: string): { blocks: Block[]; at: Pos } {
  const list = blocks.length ? blocks : [{ runs: [] }];
  const first = list[sel.from.block] ?? list[0];
  const last = list[sel.to.block] ?? first;
  const head = chars(first).slice(0, sel.from.at);
  const tail = chars(last).slice(sel.to.at);
  const style = head.at(-1)?.s ?? tail[0]?.s ?? {};
  const lines = text.split(/\r?\n/);
  const as = (s: string) => s.split('').map((ch) => ({ ch, s: style }));
  const made: Block[] = lines.map((line, k) => {
    const mine = [...(k === 0 ? head : []), ...as(line), ...(k === lines.length - 1 ? tail : [])];
    // Đoạn đầu giữ cấp tiêu đề; đoạn tạo thêm là đoạn thường.
    return withRuns(k === 0 ? first : { runs: [] }, mine);
  });
  const n = lines.length - 1;
  return {
    blocks: [...list.slice(0, sel.from.block), ...made, ...list.slice(sel.to.block + 1)],
    at: {
      block: sel.from.block + n,
      at: (n === 0 ? head.length : 0) + lines[n].length,
    },
  };
}

// ---------- Kiểm dữ liệu ----------

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const bad = (error: string): { ok: false; error: string } => ({ ok: false, error });
const HASH = /^[0-9a-f]{64}$/;
const IMAGE_MIME = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

function fileRef(v: unknown, type: 'image' | 'audio'): FileRef | null {
  if (!isObj(v) || typeof v.hash !== 'string' || !HASH.test(v.hash) || typeof v.mime !== 'string')
    return null;
  const fits = type === 'image' ? IMAGE_MIME.includes(v.mime) : v.mime.startsWith('audio/');
  if (!fits) return null;
  return {
    hash: v.hash,
    size: num(v.size) ?? 0,
    name: str(v.name, 200) || 'tep',
    mime: v.mime.slice(0, 100),
  };
}

function checkBlocks(v: unknown): Block[] | null {
  if (!Array.isArray(v) || v.length > BLOCK_MAX) return null;
  const out: Block[] = [];
  for (const b of v) {
    if (!isObj(b) || !Array.isArray(b.runs)) return null;
    const runs: Run[] = [];
    for (const r of b.runs) {
      if (!isObj(r) || typeof r.t !== 'string') return null;
      const run: Run = { t: r.t.replace(/[\r\n]+/g, ' ') };
      if (r.b) run.b = true;
      if (r.i) run.i = true;
      if (r.u) run.u = true;
      if (typeof r.c === 'string' && (TEXT_COLORS as readonly string[]).includes(r.c)) run.c = r.c;
      if (run.t) runs.push(run);
    }
    const block: Block = { runs };
    if (b.h === 1 || b.h === 2 || b.h === 3) block.h = b.h;
    if (blockText(block).trim()) out.push(block);
  }
  return out;
}

/** Kiểm toàn bộ phần tương tác trước khi ghi; bỏ khóa lạ, đoạn trống. */
export function checkReading(v: unknown): Checked<ReadingData> {
  if (!isObj(v) || v.v !== 1) return bad('Dữ liệu Reading không đúng dạng.');
  const original = typeof v.original === 'string' ? v.original : '';
  if (original.length > TEXT_MAX) return bad(`Bài gốc quá ${TEXT_MAX} ký tự.`);
  const blocks = checkBlocks(v.blocks ?? []);
  if (!blocks) return bad('Bài đọc không đúng dạng.');
  if (bodyText(blocks).length > TEXT_MAX) return bad(`Bài đọc quá ${TEXT_MAX} ký tự.`);
  const out: ReadingData = {
    v: 1,
    original,
    source: str(v.source, SOURCE_MAX).trim(),
    blocks,
    vocab: [],
  };
  const isLevel = (x: unknown): x is string => (LEVELS as readonly unknown[]).includes(x);
  if (isLevel(v.level)) out.level = v.level;
  if (isLevel(v.bodyLevel)) out.bodyLevel = v.bodyLevel;
  const vocab = Array.isArray(v.vocab) ? v.vocab : [];
  if (vocab.length > VOCAB_MAX) return bad(`Bảng từ mới quá ${VOCAB_MAX} từ.`);
  const ids = new Set<string>();
  for (const x of vocab) {
    if (!isObj(x) || typeof x.id !== 'string' || !/^[\w-]{1,40}$/.test(x.id) || ids.has(x.id))
      return bad('Từ mới: mã không hợp lệ.');
    ids.add(x.id);
    const row: Vocab = {
      id: x.id,
      mark: str(x.mark, 200),
      word: str(x.word, 200).trim(),
      ipa: str(x.ipa, 200).trim(),
      explain: str(x.explain, 1000).trim(),
    };
    const image = fileRef(x.image, 'image');
    const wordAudio = fileRef(x.wordAudio, 'audio');
    const explainAudio = fileRef(x.explainAudio, 'audio');
    if (image) row.image = image;
    if (wordAudio) row.wordAudio = wordAudio;
    if (explainAudio) row.explainAudio = explainAudio;
    out.vocab.push(row);
  }
  if (v.audio !== null && v.audio !== undefined) {
    const a = v.audio;
    const file = isObj(a) ? fileRef(a.file, 'audio') : null;
    if (!isObj(a) || !file) return bad('Âm của bài không hợp lệ.');
    const audio: ReadingAudio = { file, spoken: str(a.spoken, TEXT_MAX * 2) };
    if (Array.isArray(a.heard)) {
      if (a.heard.length > MAX_WORDS) return bad('Âm quá dài.');
      const heard: ScriptWord[] = [];
      for (const w of a.heard) {
        if (!isObj(w)) continue;
        const t0 = num(w.t0);
        const t1 = num(w.t1);
        const s = str(w.w, 100).trim();
        if (t0 !== null && t1 !== null && s) heard.push({ w: s, t0, t1 });
      }
      if (heard.length) audio.heard = heard;
    }
    if (isObj(a.fix)) {
      const fix: Record<string, number> = {};
      for (const [k, t] of Object.entries(a.fix).slice(0, 2000))
        if (num(t) !== null) fix[k.slice(0, 2000)] = t as number;
      if (Object.keys(fix).length) audio.fix = fix;
    }
    out.audio = audio;
  }
  const quiz = checkQuiz(v.quiz);
  if (!quiz.ok) return quiz;
  if (quiz.value.length) {
    const qtype = v.qtype === 'one' || v.qtype === 'many' ? v.qtype : quizType(quiz.value);
    if (qtype === 'one' && quiz.value.some((q) => [q.answer].flat().length > 1))
      return bad('Quiz "Chọn một" không nhận câu có nhiều đáp án đúng.');
    out.qtype = qtype;
    const raw = v.quiz as unknown[];
    out.quiz = quiz.value.map((q, i) => {
      const x = raw[i] as Record<string, unknown>;
      const evidence = Array.isArray(x.evidence)
        ? [...new Set(x.evidence.map((e) => str(e, 2000)).filter(Boolean))].slice(0, 20)
        : [];
      const made: ReadingQuestion = { ...q, answer: asType(q.answer, qtype) };
      delete made.line;
      if (evidence.length) made.evidence = evidence;
      return made;
    });
  }
  if (new TextEncoder().encode(JSON.stringify(out)).length > MAX_INTERACTIVE_BYTES)
    return bad('Bài đọc, âm và quiz quá dài.');
  return { ok: true, value: out };
}

/** Đọc cột `interactive` của mục Reading (rỗng hoặc hỏng thì coi như chưa có gì). */
export function readReading(raw: string | null | undefined): ReadingData {
  if (!raw) return emptyReading();
  try {
    const v = checkReading(JSON.parse(raw));
    return v.ok ? v.value : emptyReading();
  } catch {
    return emptyReading();
  }
}

/** Mọi tệp mà bài dùng (ảnh, âm): máy chủ ghi vào kho của mục và chỉ phát các tệp này. */
export function readingFiles(d: ReadingData): (FileRef & { kind: 'image' | 'audio' })[] {
  const out: (FileRef & { kind: 'image' | 'audio' })[] = [];
  const add = (f: FileRef | null | undefined, kind: 'image' | 'audio') => {
    if (f) out.push({ ...f, kind });
  };
  add(d.audio?.file, 'audio');
  for (const v of d.vocab) {
    add(v.image, 'image');
    add(v.wordAudio, 'audio');
    add(v.explainAudio, 'audio');
  }
  return out;
}
