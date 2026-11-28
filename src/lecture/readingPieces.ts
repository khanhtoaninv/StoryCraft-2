// Chia chữ một đoạn của bài đọc để vẽ khi dạy (SPEC §11.7): theo câu, trong câu theo dấu (từ ẩn, từ mới) và định
// dạng. Dấu ngoặc không hiện. Hàm thuần.
import { blockText, keyOf, marksIn, type Block, type Run, type Sentence } from '../core/readingKit';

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
