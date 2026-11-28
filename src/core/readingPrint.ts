// Bản in của bài đọc Reading (SPEC §11.7, "in, tải PDF"): nội dung theo tùy chọn và cách chia trang A4. Hàm
// thuần; màn xem trước (`ReadingPrint.tsx`) đo chiều cao từng mục rồi gọi `paginate`.
import {
  blockText,
  hasBody,
  marksIn,
  stripReading,
  type Block,
  type Picture,
  type ReadingData,
  type Run,
} from './readingKit';

export const PRINT_SIZES = [
  { id: 's', name: 'Nhỏ', pt: 12 },
  { id: 'm', name: 'Vừa', pt: 14 },
  { id: 'l', name: 'Lớn', pt: 16 },
] as const;
export type PrintSize = (typeof PRINT_SIZES)[number]['id'];

export interface PrintOptions {
  images: boolean;
  vocab: boolean;
  questions: boolean;
  /** Trang đáp án cho giáo viên. */
  answers: boolean;
  /** Từ ẩn in thành chỗ trống. */
  blank: boolean;
  /** Dòng "Họ tên, Lớp, Ngày". */
  nameLine: boolean;
  size: PrintSize;
}
export const PRINT_DEFAULT: PrintOptions = {
  images: true,
  vocab: true,
  questions: true,
  answers: false,
  blank: false,
  nameLine: true,
  size: 'm',
};

/** Khổ A4 dọc (mm): lề trên, dưới 14; trái, phải 16. */
export const PAPER = { w: 210, h: 297, top: 14, side: 16 } as const;
/** Điểm ảnh CSS của một mm. */
export const MM = 96 / 25.4;
/** Chỗ trống của từ ẩn: mọi chỗ dài bằng nhau. */
export const BLANK = '__________';
const LETTERS = 'ABCD';

export type PrintItem =
  | { k: 'name' }
  | { k: 'title'; text: string }
  | { k: 'text'; h?: 1 | 2 | 3; runs: Run[] }
  | { k: 'picture'; picture: Picture }
  | { k: 'source'; text: string }
  /** Tiêu đề một phần; `fresh`: sang trang mới. */
  | { k: 'section'; text: string; fresh?: true }
  | { k: 'note'; text: string }
  | { k: 'vocab'; word: string; ipa: string; explain: string }
  | { k: 'question'; n: number; q: string; options: string[] }
  | { k: 'answer'; text: string };

const vocabRows = (d: ReadingData) =>
  d.vocab.filter((v) => v.word && (v.ipa.trim() || v.explain.trim()));
const hasHidden = (d: ReadingData) =>
  d.blocks.some((b) => marksIn(blockText(b)).some((m) => m.kind === 'hidden'));

/** Phần nào của bài có nội dung (không có thì ô tùy chọn mờ). */
export const printAvailable = (d: ReadingData) => ({
  body: hasBody(d.blocks),
  images: d.images.length > 0,
  vocab: vocabRows(d).length > 0,
  questions: !!d.quiz?.length,
  hidden: hasHidden(d),
});

/** Chữ của một đoạn khi in: bỏ dấu; từ mới đậm gạch chân; từ ẩn giữ chữ hoặc thành chỗ trống. */
function printRuns(block: Block, blank: boolean, filled: string[]): Run[] {
  const chars = block.runs.flatMap(({ t, b, i, u }) =>
    t.split('').map((ch) => ({ ch, s: { ...(b && { b }), ...(i && { i }), ...(u && { u }) } })),
  );
  const out: Run[] = [];
  let last = '';
  const push = (ch: string, s: Omit<Run, 't'>) => {
    const key = `${s.b ? 1 : 0}${s.i ? 1 : 0}${s.u ? 1 : 0}`;
    if (out.length && key === last) out[out.length - 1].t += ch;
    else out.push({ t: ch, ...s });
    last = key;
  };
  const copy = (from: number, to: number, extra: Omit<Run, 't'> = {}) => {
    for (const c of chars.slice(from, to)) push(c.ch, { ...c.s, ...extra });
  };
  let at = 0;
  for (const m of marksIn(blockText(block))) {
    copy(at, m.from);
    if (m.kind === 'vocab') copy(m.inFrom, m.inTo, { b: true, u: true });
    else if (blank) {
      filled.push(m.inner.trim());
      push(BLANK, {});
    } else copy(m.inFrom, m.inTo);
    at = m.to;
  }
  copy(at, chars.length);
  return out;
}

/** Cắt chữ của một đoạn theo vị trí ký tự (đoạn nằm trên hai trang). */
export function sliceRuns(runs: Run[], from = 0, to = Infinity): Run[] {
  let at = 0;
  return runs.flatMap((r) => {
    const a = Math.max(0, from - at);
    const z = Math.min(r.t.length, to - at);
    at += r.t.length;
    return z > a ? [{ ...r, t: r.t.slice(a, z) }] : [];
  });
}

/** Các mục của bản in, theo thứ tự trên giấy. */
export function printItems(title: string, d: ReadingData, o: PrintOptions): PrintItem[] {
  const out: PrintItem[] = [];
  if (o.nameLine) out.push({ k: 'name' });
  out.push({ k: 'title', text: title });
  const filled: string[] = [];
  const pictures = (after: number) => {
    if (!o.images) return;
    for (const p of d.images) if (p.after === after) out.push({ k: 'picture', picture: p });
  };
  pictures(0);
  d.blocks.forEach((b, i) => {
    out.push({ k: 'text', ...(b.h ? { h: b.h } : {}), runs: printRuns(b, o.blank, filled) });
    pictures(i + 1);
  });
  if (d.source) out.push({ k: 'source', text: d.source });
  const words = vocabRows(d);
  if (o.vocab && words.length) {
    out.push({ k: 'section', text: 'New words' });
    for (const v of words)
      out.push({
        k: 'vocab',
        word: v.word,
        ipa: v.ipa,
        explain: stripReading(v.explain),
      });
  }
  const quiz = d.quiz ?? [];
  if (o.questions && quiz.length) {
    out.push({ k: 'section', text: 'Questions' });
    if (d.qtype === 'many') out.push({ k: 'note', text: 'Choose all correct answers.' });
    quiz.forEach((q, i) => out.push({ k: 'question', n: i + 1, q: q.q, options: q.options }));
  }
  if (o.answers && (quiz.length || filled.length)) {
    out.push({ k: 'section', text: 'Đáp án (dành cho giáo viên)', fresh: true });
    quiz.forEach((q, i) =>
      out.push({
        k: 'answer',
        text: `${i + 1}. ${[q.answer]
          .flat()
          .sort((a, b) => a - b)
          .map((a) => LETTERS[a])
          .join(', ')}`,
      }),
    );
    if (filled.length) out.push({ k: 'answer', text: `Từ điền: ${filled.join(', ')}` });
  }
  return out;
}

/** Mục đi cùng mục sau (không để tiêu đề ở cuối trang). */
export const keepsNext = (x: PrintItem) =>
  x.k === 'name' ||
  x.k === 'title' ||
  x.k === 'section' ||
  x.k === 'note' ||
  (x.k === 'text' && !!x.h);

/** Một mục đã đo. */
export interface Measured {
  /** Chiều cao kể cả khoảng cách dưới. */
  height: number;
  keep?: boolean;
  /** Bắt đầu trang mới. */
  fresh?: boolean;
  /** Đoạn cắt được: ký tự đầu và mép trên của từng dòng. */
  lines?: { at: number; top: number }[];
}
/** Một mục (hay một phần đoạn, theo ký tự `from`–`to`) nằm trên một trang. */
export interface Part {
  i: number;
  from?: number;
  to?: number;
}

/** Phần nhỏ nhất của một mục cần nằm cùng trang với tiêu đề đứng trước. */
const least = (m: Measured) => (m.lines && m.lines.length > 1 ? m.lines[1].top : m.height);

/** Chia các mục vào những trang cao `page`. Ảnh, hàng bảng, câu hỏi không bị cắt; đoạn văn cắt theo dòng. */
export function paginate(items: Measured[], page: number): Part[][] {
  const pages: Part[][] = [[]];
  let used = 0;
  const turn = () => {
    if (pages[pages.length - 1].length) pages.push([]);
    used = 0;
  };
  items.forEach((m, i) => {
    if (m.fresh) turn();
    if (m.keep) {
      let need = m.height;
      let j = i + 1;
      while (j < items.length && items[j].keep && !items[j].fresh) need += items[j++].height;
      if (j < items.length && !items[j].fresh) need += least(items[j]);
      if (used > 0 && used + need > page && need <= page) turn();
    }
    /** Dòng đầu và mép trên của phần chưa đặt. */
    let line = 0;
    let done = 0;
    for (;;) {
      const lines = m.lines;
      const from = line && lines ? { from: lines[line].at } : {};
      const rest = m.height - done;
      if (used + rest <= page) {
        pages[pages.length - 1].push({ i, ...from });
        used += rest;
        return;
      }
      if (lines) {
        let k = line;
        while (k + 1 < lines.length && lines[k + 1].top - done <= page - used) k++;
        if (k > line) {
          pages[pages.length - 1].push({ i, ...from, to: lines[k].at });
          line = k;
          done = lines[k].top;
          turn();
          continue;
        }
      }
      if (used > 0) {
        turn();
        continue;
      }
      // Cao hơn cả trang trống: đặt nguyên.
      pages[pages.length - 1].push({ i, ...from });
      used += rest;
      return;
    }
  });
  return pages;
}
