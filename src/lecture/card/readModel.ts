// Card Đọc (0.10.27, thảo luận phiên 39 trong LICH-SU.md): bài đọc chia đoạn / câu / từ, khớp thời gian từng
// từ của Whisper (script của tệp âm) vào chữ gốc người soạn, từ mới đánh dấu. Không đụng DOM.
import type { ScriptWord } from '../../core/types';
import { sentenceSpans } from '../../core/sharedTask';
import { parseRich, serializeRuns, type Run } from '../rich';

/** Chế độ phát âm của bài đọc: Đoạn, Câu, Từ (loại trừ nhau; nút loa luôn phát cả bài). */
export type ReadMode = 'para' | 'sent' | 'word';
export const READ_MODES: { id: ReadMode; label: string }[] = [
  { id: 'para', label: 'Đoạn' },
  { id: 'sent', label: 'Câu' },
  { id: 'word', label: 'Từ' },
];

/** Một từ mới (khung nổi "Từ mới" khi dạy ở chế độ Từ). */
export interface ReadVocab {
  id: string;
  /** Từ / cụm từ đánh dấu trong bài (so khớp không phân biệt hoa thường, bỏ dấu câu). */
  word: string;
  ipa?: string;
  def?: string;
  img?: string | null;
  audio?: string | null;
}
export interface ReadData {
  mode?: ReadMode;
  vocab?: ReadVocab[];
}
export const readModeOf = (r: ReadData | null | undefined): ReadMode => r?.mode ?? 'para';

/** Chữ so khớp: chữ thường, bỏ mọi ký tự không phải chữ / số. */
export const normWord = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');

export interface ReadWord {
  text: string;
  norm: string;
  para: number;
  /** Số thứ tự câu trong cả bài. */
  sent: number;
}
export interface ReadPara {
  /** Chữ có định dạng của đoạn (không còn "\n"). */
  html: string;
  /** Chỉ số từ đầu tiên của đoạn trong `words`. */
  first: number;
  count: number;
}
export interface ReadDoc {
  paras: ReadPara[];
  words: ReadWord[];
  /** Số câu của cả bài. */
  sents: number;
}

/** Chia các đoạn chữ có định dạng tại "\n" (định dạng không bị cắt). Bỏ đoạn trống. */
export function splitParas(body: string): string[] {
  const out: Run[][] = [[]];
  for (const r of parseRich(body)) {
    const bits = r.text.split('\n');
    bits.forEach((t, i) => {
      if (i > 0) out.push([]);
      if (t) out[out.length - 1].push({ ...r, text: t });
    });
  }
  return out.filter((p) => p.some((r) => r.text.trim())).map((p) => serializeRuns(p));
}

/** Tách bài thành đoạn, câu, từ (từ = cụm không có khoảng trắng; câu theo `sentenceSpans`). */
export function readDoc(body: string): ReadDoc {
  const paras: ReadPara[] = [];
  const words: ReadWord[] = [];
  let sent = 0;
  splitParas(body).forEach((html, p) => {
    const plain = parseRich(html)
      .map((r) => r.text)
      .join('');
    const spans = sentenceSpans(plain);
    const first = words.length;
    for (const m of plain.matchAll(/\S+/g)) {
      const at = m.index;
      let k = spans.findIndex(([a, b]) => at >= a && at < b);
      if (k < 0) k = Math.max(0, spans.findIndex(([a]) => a > at) - 1);
      words.push({ text: m[0], norm: normWord(m[0]), para: p, sent: sent + Math.max(0, k) });
    }
    paras.push({ html, first, count: words.length - first });
    sent += Math.max(1, spans.length);
  });
  return { paras, words, sents: sent };
}

export interface WordTime {
  t0: number;
  t1: number;
}
export interface Alignment {
  times: WordTime[];
  /** Từ khớp đúng chữ với Whisper (từ chỉ có dấu câu không tính). */
  matched: boolean[];
  /** Số từ có chữ (tính vào tỉ lệ khớp). */
  total: number;
  hits: number;
}

/**
 * Khớp thời gian từng từ của Whisper vào các từ của bài (đã chuẩn hóa): đi lần lượt, gặp chỗ lệch thì
 * tìm phía trước trong một cửa sổ nhỏ (Whisper thừa / thiếu từ); không tìm được thì coi là đọc khác
 * (ví dụ "759.500" đọc thành chữ) và bỏ qua cả hai. Từ không khớp lấy thời gian nội suy giữa hai từ
 * khớp gần nhất (chia theo độ dài chữ). Không có từ nào của Whisper thì trả null.
 */
export function alignWords(text: string[], asr: ScriptWord[] | undefined): Alignment | null {
  if (!asr?.length || !text.length) return null;
  const a = asr.map((w) => ({ n: normWord(w.w), t0: w.t0, t1: Math.max(w.t1, w.t0) }));
  const hit: (WordTime | null)[] = text.map(() => null);
  const W = 6;
  let i = 0;
  let j = 0;
  while (i < text.length && j < a.length) {
    if (!text[i]) {
      i++;
      continue;
    }
    if (!a[j].n) {
      j++;
      continue;
    }
    if (text[i] === a[j].n) {
      hit[i] = { t0: a[j].t0, t1: a[j].t1 };
      i++;
      j++;
      continue;
    }
    // Whisper thừa từ (bỏ k từ của Whisper) hoặc bài có từ Whisper không nghe (bỏ k từ của bài).
    let skipA = -1;
    let skipT = -1;
    for (let k = 1; k <= W; k++) {
      if (skipA < 0 && a[j + k]?.n === text[i]) skipA = k;
      if (skipT < 0 && text[i + k] && text[i + k] === a[j].n) skipT = k;
      if (skipA >= 0 || skipT >= 0) break;
    }
    if (skipA >= 0 && (skipT < 0 || skipA <= skipT)) j += skipA;
    else if (skipT >= 0) i += skipT;
    else {
      // Đọc khác (số, ký hiệu): Whisper có thể ra nhiều từ cho một từ của bài; tìm từ kế tiếp của bài.
      const next = text.slice(i + 1).findIndex(Boolean);
      const nextN = next >= 0 ? text[i + 1 + next] : null;
      const at = nextN ? a.slice(j + 1, j + 1 + W * 2).findIndex((x) => x.n === nextN) : -1;
      i++;
      j += at >= 0 ? at + 1 : 1;
    }
  }
  const end = a[a.length - 1].t1;
  const times: WordTime[] = [];
  for (let k = 0; k < text.length; k++) {
    if (hit[k]) {
      times.push(hit[k]!);
      continue;
    }
    // Khoảng trống giữa từ khớp trước và từ khớp sau: chia theo độ dài chữ.
    let p = k - 1;
    while (p >= 0 && !hit[p]) p--;
    let q = k + 1;
    while (q < text.length && !hit[q]) q++;
    const from = p >= 0 ? hit[p]!.t1 : 0;
    const to = q < text.length ? hit[q]!.t0 : end;
    const gap = text.slice(p + 1, q).map((s) => Math.max(1, s.length));
    const sum = gap.reduce((x, y) => x + y, 0);
    const before = gap.slice(0, k - p - 1).reduce((x, y) => x + y, 0);
    const len = gap[k - p - 1];
    const t0 = from + ((to - from) * before) / sum;
    times.push({ t0, t1: t0 + ((to - from) * len) / sum });
  }
  const total = text.filter(Boolean).length;
  const matched = hit.map((h) => !!h);
  return { times, matched, total, hits: matched.filter(Boolean).length };
}

/** Khoảng thời gian của một nhóm từ [first, first + count). */
export function rangeOf(times: WordTime[], idx: number[]): WordTime | null {
  const ts = idx.map((i) => times[i]).filter(Boolean);
  if (!ts.length) return null;
  return { t0: Math.min(...ts.map((t) => t.t0)), t1: Math.max(...ts.map((t) => t.t1)) };
}

/** Từ đang đọc tại thời điểm `t` (từ cuối cùng đã bắt đầu); -1 nếu chưa tới. */
export function wordAt(times: WordTime[], t: number): number {
  let k = -1;
  for (let i = 0; i < times.length; i++) if (times[i].t0 <= t + 0.02) k = i;
  return k;
}

/**
 * Từ mới đánh dấu trong bài: mỗi từ của bài trỏ tới id từ mới (cụm nhiều từ khớp liên tiếp). Từ / cụm
 * xuất hiện nhiều lần thì mọi lần đều đánh dấu.
 */
export function vocabMarks(words: ReadWord[], vocab: ReadVocab[] | undefined): (string | null)[] {
  const out: (string | null)[] = words.map(() => null);
  for (const v of vocab ?? []) {
    const toks = v.word.split(/\s+/).map(normWord).filter(Boolean);
    if (!toks.length) continue;
    for (let i = 0; i + toks.length <= words.length; i++) {
      if (toks.every((t, k) => words[i + k].norm === t) && toks.every((_, k) => !out[i + k]))
        for (let k = 0; k < toks.length; k++) out[i + k] = v.id;
    }
  }
  return out;
}

/** Chữ thuần của cả bài (gửi đi tạo âm). Đoạn cách nhau bằng xuống dòng. */
export function readPlain(body: string): string {
  return splitParas(body)
    .map((h) =>
      parseRich(h)
        .map((r) => r.text)
        .join(''),
    )
    .join('\n');
}
