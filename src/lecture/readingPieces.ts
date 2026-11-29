// Chia chữ một đoạn của bài đọc để vẽ khi dạy (SPEC §11.7): theo câu, trong câu theo dấu (từ ẩn, từ mới) và định
// dạng. Dấu ngoặc không hiện. Hàm thuần.
import { blockText, keyOf, marksIn, type Block, type Run, type Sentence } from '../core/readingKit';
import type { ScriptLine, ScriptWord } from '../core/types';
import { activeWord, wordStarts } from './script';

/** Một cụm chữ liền nhau trong cùng một dấu (hoặc ngoài mọi dấu). */
export interface Group {
  /** Dấu bao cụm; `key` là khóa ô che ("đoạn:thứ tự dấu"), `word` là khóa từ mới. */
  mark: { kind: 'hidden' | 'vocab'; key: string; word: string } | null;
  runs: Run[];
}
/** `sentence`: chỉ số câu trong cả bài; null = khoảng trắng giữa các câu. */
export interface Part {
  sentence: number | null;
  groups: Group[];
}

export function blockParts(block: Block, index: number, sentences: Sentence[]): Part[] {
  const text = blockText(block);
  const marks = marksIn(text);
  const mine = sentences.map((s, i) => ({ ...s, i })).filter((s) => s.block === index);
  const runAt: number[] = [];
  block.runs.forEach((r, i) => {
    for (let k = 0; k < r.t.length; k++) runAt.push(i);
  });
  const out: Part[] = [];
  let lastGroup = '';
  for (let at = 0; at < text.length; at++) {
    const m = marks.findIndex((x) => at >= x.from && at < x.to);
    const mark = m < 0 ? null : marks[m];
    // Dấu ngoặc không hiện.
    if (mark && (at < mark.inFrom || at >= mark.inTo)) continue;
    const sentence = mine.find((s) => at >= s.from && at < s.to)?.i ?? null;
    let part = out.at(-1);
    if (!part || part.sentence !== sentence) {
      part = { sentence, groups: [] };
      out.push(part);
      lastGroup = '';
    }
    const id = `${m}:${runAt[at]}`;
    if (id !== lastGroup) {
      const key = mark ? `${index}:${m}` : '';
      const prev = part.groups.at(-1);
      const { t: _all, ...style } = block.runs[runAt[at]];
      void _all;
      if (prev && (prev.mark?.key ?? '') === key) prev.runs.push({ t: '', ...style });
      else
        part.groups.push({
          mark: mark
            ? { kind: mark.kind, key, word: keyOf(mark.inner) || mark.inner.trim().toLowerCase() }
            : null,
          runs: [{ t: '', ...style }],
        });
      lastGroup = id;
    }
    part.groups.at(-1)!.runs.at(-1)!.t += text[at];
  }
  return out;
}

/** Độ dài (ký tự) từng từ của chữ một câu, tách theo khoảng trắng như dịch vụ chép lại. */
export const wordLens = (text: string) =>
  text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.length);

/**
 * Từ đang đọc trong câu có mốc `tm` ở giây `t` (chỉ số từ trong câu, -1 chưa tới từ nào): dùng mốc từng từ nghe
 * được; số từ không khớp (câu đã sửa) thì chia thời gian của câu theo độ dài chữ, như Script của Audio.
 */
export function spokenWord(
  lens: number[],
  heard: ScriptWord[] | null | undefined,
  tm: { t0: number; t1: number },
  t: number,
): number {
  if (!lens.length) return -1;
  const mine = (heard ?? []).filter((w) => w.t0 >= tm.t0 - 0.05 && w.t0 < tm.t1);
  return activeWord(wordStarts({ t0: tm.t0, t1: tm.t1 } as ScriptLine, mine, lens), t);
}

/** Vị trí của từ trong khung dạy và cỡ khung (px của khung). */
export interface Anchor {
  x: number;
  y: number;
  w: number;
  h: number;
  hostW: number;
  hostH: number;
}

export const GAP = 16;
export const EDGE = 24;

/**
 * Chỗ đặt khung nổi gần từ: ưu tiên dưới từ, rồi trên, rồi bên phải, bên trái; không chỗ nào đủ thì ghim vào
 * mép khung để luôn hiện trọn. Hàm thuần (px).
 */
export function placeCard(a: Anchor, w: number, h: number): { left: number; top: number } {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
  const cx = a.x + a.w / 2;
  const cy = a.y + a.h / 2;
  const across = clamp(cx - w / 2, EDGE, a.hostW - w - EDGE);
  const along = clamp(cy - h / 2, EDGE, a.hostH - h - EDGE);
  if (a.y + a.h + GAP + h <= a.hostH - EDGE) return { left: across, top: a.y + a.h + GAP };
  if (a.y - GAP - h >= EDGE) return { left: across, top: a.y - GAP - h };
  if (a.x + a.w + GAP + w <= a.hostW - EDGE) return { left: a.x + a.w + GAP, top: along };
  if (a.x - GAP - w >= EDGE) return { left: a.x - GAP - w, top: along };
  return { left: across, top: along };
}
