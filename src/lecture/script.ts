// Script của tệp âm khi dạy và khi soạn (SPEC §12.4): thời gian từng dòng, dòng / từ đang đọc,
// ngắt và gộp dòng. Chữ mỗi dòng là chữ có định dạng như Text (src/lecture/rich.ts).
import { MARK } from '../core/scriptMask';
import type { ScriptLine, ScriptWord } from '../core/types';
import { parseRich, plainText, type Run } from './rich';

/** Dòng có thời gian thật (t1 > t0). */
export const isTimed = (l: ScriptLine) => l.t1 > l.t0;

/**
 * Chỉ số dòng đang đọc ở thời điểm `t` (giây); -1 khi chưa tới dòng nào. Chỉ dòng có thời gian
 * mới được tô: script nhập tay (chưa có thời gian) chỉ để hiển thị, không chạy theo âm.
 */
export function activeLine(lines: ScriptLine[], t: number): number {
  let k = -1;
  for (let i = 0; i < lines.length; i++) if (isTimed(lines[i]) && lines[i].t0 <= t) k = i;
  return k;
}

/** Các từ thuộc dòng (theo thời gian bắt đầu của từ). */
export function lineWords(words: ScriptWord[] | undefined, line: ScriptLine): ScriptWord[] {
  if (!words?.length || !isTimed(line)) return [];
  return words.filter((w) => w.t0 >= line.t0 - 0.05 && w.t0 < line.t1);
}

/** Một mảnh chữ của dòng: giữ định dạng của đoạn (`run`); `word` là số thứ tự từ, -1 với khoảng trắng. */
export interface WordPiece {
  run: Run;
  text: string;
  word: number;
}

/**
 * Tách chữ có định dạng của dòng thành các mảnh theo từ (một từ có thể nằm trên nhiều đoạn định dạng,
 * ví dụ "an<b>imal</b>"). `lens` là độ dài chữ của từng từ.
 */
export function wordPieces(html: string): { pieces: WordPiece[]; lens: number[] } {
  const pieces: WordPiece[] = [];
  const lens: number[] = [];
  let inWord = false;
  for (const run of parseRich(html)) {
    for (const part of run.text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        inWord = false;
        pieces.push({ run, text: part, word: -1 });
        continue;
      }
      if (!inWord) {
        lens.push(0);
        inWord = true;
      }
      lens[lens.length - 1] += part.length;
      pieces.push({ run, text: part, word: lens.length - 1 });
    }
  }
  return { pieces, lens };
}

/** Mảnh chữ kèm số nhóm che (null = chữ hiện bình thường). */
export interface MaskPiece extends WordPiece {
  mask: number | null;
}

/** Chia mảnh chữ theo ngoặc vuông: bỏ hai dấu ngoặc, đánh số phần nằm trong từng cặp. */
export function maskPieces(pieces: WordPiece[]): MaskPiece[] {
  const text = pieces.map((p) => p.text).join('');
  const marks = [...text.matchAll(MARK)].map((m) => [m.index, m.index + m[0].length - 1]);
  const out: MaskPiece[] = [];
  let at = 0;
  for (const p of pieces) {
    const end = at + p.text.length;
    const cuts = [at, end];
    for (const [a, b] of marks)
      for (const x of [a, a + 1, b, b + 1]) if (x > at && x < end) cuts.push(x);
    const points = [...new Set(cuts)].sort((x, y) => x - y);
    for (let i = 0; i + 1 < points.length; i++) {
      const from = points[i];
      if (marks.some(([a, b]) => from === a || from === b)) continue;
      const k = marks.findIndex(([a, b]) => from > a && from < b);
      out.push({
        ...p,
        text: p.text.slice(from - at, points[i + 1] - at),
        mask: k < 0 ? null : k,
      });
    }
    at = end;
  }
  return out;
}

/**
 * Thời điểm bắt đầu của từng từ trong dòng: số từ có thời gian khớp số từ của dòng thì dùng thời gian
 * thật; không khớp (dòng đã sửa) thì chia khoảng thời gian của dòng theo độ dài chữ.
 */
export function wordStarts(line: ScriptLine, words: ScriptWord[], lens: number[]): number[] {
  if (words.length === lens.length) return words.map((w) => w.t0);
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  let at = line.t0;
  return lens.map((n) => {
    const t = at;
    at += ((line.t1 - line.t0) * n) / total;
    return t;
  });
}

/** Chỉ số từ đang đọc theo thời điểm bắt đầu của các từ; -1 nếu chưa tới từ nào. */
export function activeWord(starts: number[], t: number): number {
  let k = -1;
  for (let i = 0; i < starts.length; i++) if (starts[i] <= t) k = i;
  return k;
}

const countWords = (html: string) => plainText(html).split(/\s+/).filter(Boolean).length;

/**
 * Ngắt một dòng thành hai tại chỗ con trỏ. Dòng có thời gian: ngắt giữa hai từ và có mốc từng từ thì cắt ở mốc
 * của từ đầu nửa sau; không thì chia theo độ dài chữ.
 */
export function splitLine(
  line: ScriptLine,
  before: string,
  after: string,
  words?: ScriptWord[],
): [ScriptLine, ScriptLine] {
  // Khoảng trắng ở chỗ ngắt bỏ đi (gộp lại thì tự thêm một dấu cách).
  before = before.replace(/\s+$/, '');
  after = after.replace(/^\s+/, '');
  if (!isTimed(line))
    return [
      { t0: 0, t1: 0, html: before },
      { t0: 0, t1: 0, html: after },
    ];
  const a = plainText(before).length;
  const b = plainText(after).length;
  const mine = lineWords(words, line);
  const head = countWords(before);
  const exact = head > 0 && head < mine.length && head + countWords(after) === mine.length;
  const cut = exact ? mine[head].t0 : line.t0 + ((line.t1 - line.t0) * a) / Math.max(1, a + b);
  return [
    { t0: line.t0, t1: cut, html: before },
    { t0: cut, t1: line.t1, html: after },
  ];
}

/** Gộp dòng `a` với dòng ngay sau `b`; một trong hai chưa có thời gian thì dòng gộp cũng chưa có. */
export function mergeLines(a: ScriptLine, b: ScriptLine): ScriptLine {
  const sep =
    a.html.trim() && b.html.trim() && !/\s$/.test(a.html) && !/^\s/.test(b.html) ? ' ' : '';
  const html = a.html + sep + b.html;
  if (!isTimed(a) || !isTimed(b)) return { t0: 0, t1: 0, html };
  return { t0: Math.min(a.t0, b.t0), t1: Math.max(a.t1, b.t1), html };
}

/** Chữ dán / nhập tay thành các dòng chưa có thời gian (bỏ dòng trống). */
export function linesFromText(text: string): ScriptLine[] {
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((html) => ({ t0: 0, t1: 0, html }));
}

/** Id tài nguyên của tham chiếu "asset:<id>" (null nếu là link). */
export const assetIdOf = (ref: string | null | undefined) =>
  ref && ref.startsWith('asset:') ? ref.slice(6) : null;
