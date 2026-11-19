// Chấm chữ gõ có biến thể (mốc 10 đợt 5; kế hoạch mốc 10 mục 7): đáp án chấp nhận, từ khóa theo nhóm biến
// thể, phần bỏ qua do người soạn bật. Chấm luôn đúng hoặc sai, không chấp nhận "gần đúng". Hàm thuần.

/** Khóa `grade` của câu Viết, ô Điền, Text Entry (schema `$defs/grade`). */
export interface Grade {
  /** Đáp án chấp nhận thêm (mỗi biến thể một mục). */
  accept?: string[];
  /** Từ khóa: mỗi nhóm là các biến thể của một từ (`cave | caves`). */
  keywords?: string[][];
  /** Số nhóm từ khóa phải có; vắng mặt = đủ tất cả. */
  need?: number;
  /** Phần bỏ qua khi so; vắng mặt: hoa / thường theo `caseSensitive`, khoảng trắng thừa bỏ qua. */
  ignore?: { case?: boolean; space?: boolean; punct?: boolean; quotes?: boolean };
}

export interface Ignore {
  case: boolean;
  space: boolean;
  punct: boolean;
  quotes: boolean;
}
/** Phần bỏ qua đã đọc. `caseSensitive` (dữ liệu cũ) chỉ dùng khi `grade.ignore.case` vắng mặt. */
export function ignoreOf(grade: Grade | undefined, caseSensitive?: boolean): Ignore {
  const ig = grade?.ignore ?? {};
  return {
    case: ig.case ?? !caseSensitive,
    space: ig.space ?? true,
    punct: !!ig.punct,
    quotes: !!ig.quotes,
  };
}

const PUNCT = /[.,!?;:…()[\]{}«»\-–—/\\]/g;
/** Chữ đã bỏ các phần được bỏ qua, để so. */
export function normText(s: string | undefined, ig: Ignore): string {
  let t = (s ?? '').normalize('NFC');
  if (ig.quotes) t = t.replace(/[‘’ʼ`]/g, "'").replace(/[“”]/g, '"');
  // Bỏ dấu câu: nháy bỏ hẳn (don't = dont), dấu khác thành khoảng trắng.
  if (ig.punct) t = t.replace(/['‘’ʼ`"“”]/g, '').replace(PUNCT, ' ');
  if (ig.space || ig.punct) t = t.trim().replace(/\s+/g, ' ');
  if (ig.case) t = t.toLowerCase();
  return t;
}

/** Từ khóa có trong câu trả lời (khớp nguyên từ). */
function hasWord(text: string, kw: string): boolean {
  if (!kw) return false;
  const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}\\p{N}])${esc}($|[^\\p{L}\\p{N}])`, 'u').test(text);
}

/** Số nhóm từ khóa có trong câu trả lời. */
export function keywordHits(given: string, grade: Grade | undefined, ig: Ignore): number {
  const text = normText(given, ig);
  return (grade?.keywords ?? []).filter((g) => g.some((kw) => hasWord(text, normText(kw, ig))))
    .length;
}

/**
 * Câu trả lời gõ có đúng không: trùng một đáp án (kể cả `grade.accept`) sau khi bỏ phần được bỏ qua, hoặc
 * (khi có từ khóa) chứa đủ số nhóm từ khóa yêu cầu. Câu trả lời trống luôn sai.
 */
export function textMatches(
  given: string | undefined,
  answers: string[],
  grade?: Grade,
  caseSensitive?: boolean,
): boolean {
  const ig = ignoreOf(grade, caseSensitive);
  const g = normText(given, ig);
  if (g.trim() === '') return false;
  if ([...answers, ...(grade?.accept ?? [])].some((a) => a.trim() !== '' && normText(a, ig) === g))
    return true;
  const groups = (grade?.keywords ?? []).filter((x) => x.some((k) => k.trim()));
  if (!groups.length) return false;
  const need = Math.min(groups.length, Math.max(1, grade?.need ?? groups.length));
  return keywordHits(given ?? '', { keywords: groups }, ig) >= need;
}

// ---------- Trợ giúp khai báo biến thể ----------

const CONTRACTIONS: [string, string][] = [
  ["I'm", 'I am'],
  ["you're", 'you are'],
  ["we're", 'we are'],
  ["they're", 'they are'],
  ["he's", 'he is'],
  ["she's", 'she is'],
  ["it's", 'it is'],
  ["that's", 'that is'],
  ["there's", 'there is'],
  ["I've", 'I have'],
  ["you've", 'you have'],
  ["we've", 'we have'],
  ["they've", 'they have'],
  ["I'll", 'I will'],
  ["you'll", 'you will'],
  ["he'll", 'he will'],
  ["she'll", 'she will'],
  ["we'll", 'we will'],
  ["they'll", 'they will'],
  ["I'd", 'I would'],
  ["don't", 'do not'],
  ["doesn't", 'does not'],
  ["didn't", 'did not'],
  ["isn't", 'is not'],
  ["aren't", 'are not'],
  ["wasn't", 'was not'],
  ["weren't", 'were not'],
  ["can't", 'cannot'],
  ["couldn't", 'could not'],
  ["won't", 'will not'],
  ["wouldn't", 'would not'],
  ["shouldn't", 'should not'],
  ["haven't", 'have not'],
  ["hasn't", 'has not'],
  ["hadn't", 'had not'],
  ["let's", 'let us'],
];
const NUMBERS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
];

/** Thay một cụm (nguyên từ, không phân biệt hoa thường), giữ hoa đầu câu. */
function swap(text: string, from: string, to: string): string | null {
  const esc = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]");
  const re = new RegExp(`(^|[^\\p{L}\\p{N}'’])(${esc})(?=$|[^\\p{L}\\p{N}'’])`, 'giu');
  if (!re.test(text)) return null;
  re.lastIndex = 0;
  return text.replace(re, (_m, pre: string, word: string) => {
    const cap = /^\p{Lu}/u.test(word) && !/^I\b/.test(to);
    return pre + (cap ? to[0].toUpperCase() + to.slice(1) : to);
  });
}

/**
 * Biến thể phổ biến của một đáp án (`I'm` ↔ `I am`, `3` ↔ `three`), để người soạn tích chọn. Không gồm
 * chính đáp án; không tự thêm vào bài.
 */
export function suggestVariants(answer: string): string[] {
  const out = new Set<string>();
  const a = answer.trim();
  if (!a) return [];
  for (const [short, long] of CONTRACTIONS) {
    const x = swap(a, short, long);
    if (x) out.add(x);
    const y = swap(a, long, short);
    if (y) out.add(y);
  }
  const digits = a.replace(/\b(\d{1,2})\b/g, (m) => NUMBERS[Number(m)] ?? m);
  if (digits !== a) out.add(digits);
  const words = a.replace(new RegExp(`\\b(${NUMBERS.join('|')})\\b`, 'gi'), (m) =>
    String(NUMBERS.indexOf(m.toLowerCase())),
  );
  if (words !== a) out.add(words);
  out.delete(a);
  return [...out];
}
