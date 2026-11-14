// Script của tệp âm khi dạy và khi soạn (SPEC §12.4): thời gian từng dòng, dòng / từ đang đọc,
// ngắt và gộp dòng. Chữ mỗi dòng là chữ có định dạng như Text (src/lecture/rich.ts).
import type { ScriptLine, ScriptWord } from '../core/types';
import { isRich, plainText } from './rich';

/** Dòng có thời gian thật (t1 > t0). */
export const isTimed = (l: ScriptLine) => l.t1 > l.t0;

/**
 * Thời gian dùng để tô chữ: mọi dòng có thời gian thì giữ nguyên; còn dòng nào chưa có
 * (nhập tay) thì chia cả bài theo độ dài chữ trên tổng thời lượng `dur` (giây).
 */
export function timedLines(lines: ScriptLine[], dur: number): ScriptLine[] {
  if (!lines.length || lines.every(isTimed)) return lines;
  const lens = lines.map((l) => Math.max(1, plainText(l.html).trim().length));
  const total = lens.reduce((a, b) => a + b, 0);
  const d = dur > 0 ? dur : 0;
  let at = 0;
  return lines.map((l, i) => {
    const t0 = at;
    at += (d * lens[i]) / total;
    return { ...l, t0, t1: at };
  });
}

/** Chỉ số dòng đang đọc ở thời điểm `t` (giây); -1 khi chưa tới dòng đầu. */
export function activeLine(lines: ScriptLine[], t: number): number {
  let k = -1;
  for (let i = 0; i < lines.length; i++) if (lines[i].t0 <= t) k = i;
  return k;
}

/** Các từ thuộc dòng (theo thời gian bắt đầu của từ). */
export function lineWords(words: ScriptWord[] | undefined, line: ScriptLine): ScriptWord[] {
  if (!words?.length || !isTimed(line)) return [];
  return words.filter((w) => w.t0 >= line.t0 - 0.05 && w.t0 < line.t1);
}

/**
 * Các chữ (tách theo khoảng trắng) của dòng để tô từng từ: chỉ khi dòng là chữ thường
 * (không định dạng) và số chữ khớp số từ có thời gian. Không khớp thì null (tô cả dòng).
 */
export function wordTokens(line: ScriptLine, words: ScriptWord[]): string[] | null {
  if (!words.length || isRich(line.html)) return null;
  const toks = line.html.split(/(\s+)/).filter((s) => s !== '');
  const n = toks.filter((s) => !/^\s+$/.test(s)).length;
  return n === words.length ? toks : null;
}

/** Chỉ số từ đang đọc trong danh sách từ của dòng; -1 nếu không có. */
export function activeWord(words: ScriptWord[], t: number): number {
  let k = -1;
  for (let i = 0; i < words.length; i++) if (words[i].t0 <= t) k = i;
  return k;
}

/** Ngắt một dòng thành hai tại chỗ con trỏ; dòng có thời gian thì chia thời gian theo độ dài chữ. */
export function splitLine(
  line: ScriptLine,
  before: string,
  after: string,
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
  const cut = line.t0 + ((line.t1 - line.t0) * a) / Math.max(1, a + b);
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
