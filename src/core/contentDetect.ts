// Bộ nhận dạng nội dung (mốc 10 đợt 8; `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 8, T13, T15).
// Nội dung thô người soạn dán / gõ → 1–3 dạng Task phổ thông xếp theo độ khớp, mỗi dạng kèm GIÁ TRỊ Ô THAY
// (theo nhãn ô của dạng, cùng cách viết với hộp "Điền nội dung", `questionText.ts`) và cấp ước lượng.
// Chỉ là luật cố định, chạy trên máy, không gửi nội dung ra ngoài. Không chèn gì vào bài: kết quả luôn đi qua
// hộp "Điền nội dung" để người soạn xem và sửa (mốc 15 thay bộ này bằng bộ sinh AI, giữ nguyên đầu ra).
// Hàm thuần, không đụng DOM.

/** Một gợi ý: dạng (id của `TASK_FORMS`), độ khớp 0–1, giá trị ô thay theo nhãn ô, lý do ngắn. */
export interface Detected {
  form: string;
  score: number;
  values: Record<string, string>;
  why: string;
}

/** Nhãn ô thay của các dạng (khớp `taskForms.ts`). */
export const SLOT = {
  prompt: 'Đề',
  passage: 'Bài đọc',
  questions: 'Các câu hỏi',
  cues: 'Gợi ý',
  words: 'Từ gợi ý',
  model: 'Bài mẫu',
  lines: 'Các câu',
} as const;

const OPT = /^\s*\*?\s*\(?([A-Ha-h])[.):]\s*(.+?)\s*(\*)?\s*$/;
const INLINE_OPTS = /(?:^|\s)\(?([A-Ha-h])[.)]\s+/g;
const TF_TAG = /^(T|F|NG|True|False|Not\s*Given)$/i;
const TF_HEAD = /^(T|F|NG|True|False|Not\s*Given)\s*[:.)\-–]\s*(.+)$/i;
const TF_TAIL = /^(.+?)\s*[(\-–:]?\s*\b(T|F|NG|True|False|Not\s*Given)\)?\s*$/i;
const BLANK = /_{2,}|…{2,}|\.{4,}/;
const BRACKET = /\[[^\]]+\]/;
const PAREN_CHOICE = /\(([^()/]{1,40}(?:\/[^()/]{1,40})+)\)/;
const NUM = /^\s*(?:\d{1,2}|[ivx]{1,4})[.)]\s+/i;
const ROMAN = /^\s*(i|ii|iii|iv|v|vi|vii|viii|ix|x)[.)]\s+(.+)$/i;
const PARA = /^\s*(?:<b>)?\(?([A-H])(?:<\/b>)?[.):]?\s+(.{30,})$/;
const ANSWER = /^\s*(?:=|answer\s*:|đáp án\s*:|key\s*:)\s*(.+)$/i;
const ARROW = /\s*(?:→|=>|->)\s*/;
const BULLET = /^\s*[•\-–*]\s+(.+)$/;
const GROUP = /^\s*([^:,=]{1,40}):\s*(.+)$/;
const WRITE_HEAD = /^(write|viết)\b/i;

const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();
const stripNum = (s: string) => s.replace(NUM, '').trim();

/** Các dòng (bỏ dòng trống) và các khối (cách nhau dòng trống). */
function linesOf(text: string) {
  const norm = text.replace(/\r\n?/g, '\n').replace(/\t/g, ' ');
  const blocks = norm
    .split(/\n\s*\n/)
    .map((b) =>
      b
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    )
    .filter((b) => b.length);
  return { all: blocks.flat(), blocks };
}

/** Dòng đầu là lời dặn (câu mệnh lệnh ngắn tiếng Anh / Việt) thì tách ra làm Đề. */
const INSTR =
  /^(choose|circle|read|listen|match|complete|fill|write|put|look|find|correct|rewrite|answer|sort|order|tick|underline|talk|say|decide|chọn|khoanh|đọc|nghe|nối|hoàn thành|điền|viết|sắp|nhìn|tìm|sửa|trả lời|phân loại|nói)\b/i;
function splitPrompt(all: string[]): { prompt: string | null; rest: string[] } {
  const first = all[0] ?? '';
  if (INSTR.test(first) && first.length < 140 && !OPT.test(first))
    return { prompt: first, rest: all.slice(1) };
  return { prompt: null, rest: all };
}

/** Tách đáp án viết trên cùng một dòng: "A. cat B. dog C. bird". */
function inlineOptions(line: string): string[] | null {
  const marks = [...line.matchAll(INLINE_OPTS)];
  if (marks.length < 2) return null;
  const letters = marks.map((m) => m[1].toUpperCase());
  if (letters[0] !== 'A' || letters[1] !== 'B') return null;
  const out: string[] = [];
  for (let i = 0; i < marks.length; i++) {
    const from = marks[i].index! + marks[i][0].length;
    const to = i + 1 < marks.length ? marks[i + 1].index! : line.length;
    out.push(line.slice(from, to).trim());
  }
  return out;
}

/** Bảng đáp án cuối bài: "Answers: 1B 2C 3A" hoặc "1-b, 2-a". */
function answerKey(all: string[]): Map<number, string> {
  const key = new Map<number, string>();
  for (const l of all) {
    if (!/^(answers?|key|đáp án)\b/i.test(l) && !/^(\d+\s*[-.:]?\s*[A-Ha-h]\b[,;\s]*){2,}$/.test(l))
      continue;
    for (const m of l.matchAll(/(\d+)\s*[-.:)]?\s*([A-Ha-h])\b/g))
      key.set(Number(m[1]), m[2].toUpperCase());
  }
  return key;
}

// ---------- Từng luật: trả về điểm và giá trị ô thay ----------

type Rule = (all: string[], blocks: string[][], prompt: string | null) => Detected | null;

/** Câu hỏi + A / B / C / D (dạng 1, 2; có Audio / "Listen" thì dạng 17). */
const choice: Rule = (all, _blocks, prompt) => {
  const key = answerKey(all);
  const qs: { q: string; opts: { text: string; ok: boolean }[] }[] = [];
  let cur: (typeof qs)[number] | null = null;
  for (const l of all) {
    if (/^(answers?|key|đáp án)\b/i.test(l)) continue;
    const inline = inlineOptions(l);
    const m = OPT.exec(l);
    if (inline && cur && !cur.opts.length) {
      cur.opts = inline.map((t) => ({ text: t.replace(/\*$/, '').trim(), ok: t.endsWith('*') }));
      continue;
    }
    if (inline && !cur) {
      // Câu hỏi và đáp án trên cùng một dòng: "1. What…? A. x B. y".
      const at = l.search(/\(?A[.)]\s/);
      cur = { q: stripNum(l.slice(0, at)), opts: [] };
      cur.opts = inline.map((t) => ({ text: t.replace(/\*$/, '').trim(), ok: t.endsWith('*') }));
      qs.push(cur);
      cur = null;
      continue;
    }
    if (m && cur) {
      cur.opts.push({ text: m[2], ok: l.trimStart().startsWith('*') || !!m[3] });
      continue;
    }
    cur = { q: stripNum(l), opts: [] };
    qs.push(cur);
  }
  const good = qs.filter((q) => q.opts.length >= 2);
  if (!good.length) return null;
  good.forEach((q, i) => {
    const k = key.get(i + 1);
    if (k && !q.opts.some((o) => o.ok)) {
      const at = k.charCodeAt(0) - 65;
      if (q.opts[at]) q.opts[at].ok = true;
    }
  });
  const many = good.some((q) => q.opts.filter((o) => o.ok).length > 1);
  const listen = /\blisten\b|\bnghe\b/i.test(all.join(' '));
  const text = good
    .map((q) => [q.q, ...q.opts.map((o) => `${o.ok ? '*' : ''}${o.text}`)].join('\n'))
    .join('\n\n');
  const share = good.length / Math.max(1, qs.filter((q) => q.q && q.q !== prompt).length);
  const values: Record<string, string> = { [SLOT.questions]: text };
  if (prompt) values[SLOT.prompt] = prompt;
  return {
    form: listen ? 'listen-choose' : many ? 'choice-many' : 'choice-one',
    score: 0.6 + 0.35 * Math.min(1, share),
    values,
    why: `${good.length} câu có A / B / C…`,
  };
};

/** Danh sách câu đánh dấu T / F / NG (dạng 3). */
const trueFalse: Rule = (all, _b, prompt) => {
  const rows: string[] = [];
  const passage: string[] = [];
  for (const l of all) {
    const body = stripNum(l);
    const h = TF_HEAD.exec(body);
    const t = !h ? TF_TAIL.exec(body) : null;
    const tag = h?.[1] ?? t?.[2];
    if (tag && TF_TAG.test(tag)) {
      const v = /^t/i.test(tag) ? 'T' : /^f/i.test(tag) ? 'F' : 'NG';
      rows.push(`${v}: ${tidy(h ? h[2] : t![1]).replace(/[(\-–:]\s*$/, '')}`);
    } else if (/\b(T\s*\/\s*F|True\s*\/\s*False)\b/i.test(body)) {
      rows.push(
        `T: ${tidy(body.replace(/\(?\b(T\s*\/\s*F(\s*\/\s*NG)?|True\s*\/\s*False(\s*\/\s*Not Given)?)\b\)?/i, ''))}`,
      );
    } else if (l !== prompt && body.length > 60) passage.push(body);
  }
  if (rows.length < 2) return null;
  const values: Record<string, string> = {
    [SLOT.questions]: ['True, False or Not Given?', ...rows].join('\n'),
  };
  if (prompt) values[SLOT.prompt] = prompt;
  if (passage.length) values[SLOT.passage] = passage.join('\n');
  return { form: 'tf-ng', score: 0.9, values, why: `${rows.length} câu T / F` };
};

/** Câu có chỗ trống `___` hoặc `[đáp án]` (dạng 6, 7, 8); câu có (a / b) (dạng 9). */
const blanks: Rule = (all, _b, prompt) => {
  const body = all.filter((l) => l !== prompt);
  const withParen = body.filter((l) => PAREN_CHOICE.test(l));
  if (withParen.length >= 1 && withParen.length >= body.length / 2) {
    const qs = withParen.map((l) =>
      stripNum(l).replace(new RegExp(PAREN_CHOICE.source, 'g'), (_m, inner: string) => {
        const opts = inner.split('/').map((s) => s.trim());
        return `[${opts.join('|')}]`;
      }),
    );
    const values: Record<string, string> = { [SLOT.questions]: qs.join('\n\n') };
    if (prompt) values[SLOT.prompt] = prompt;
    return { form: 'circle-word', score: 0.88, values, why: 'Câu có (a / b)' };
  }
  const gap = body.filter((l) => BLANK.test(l) || BRACKET.test(l));
  if (!gap.length) return null;
  const toCloze = (l: string) =>
    stripNum(l).replace(new RegExp(BLANK.source, 'g'), '[___]').replace(/\s+/g, ' ');
  // Khung từ: một dòng chỉ gồm các từ ngắn cách nhau dấu phẩy / gạch / khoảng trắng lớn, không có chỗ trống.
  const boxAt = body.findIndex(
    (l) =>
      !BLANK.test(l) &&
      !BRACKET.test(l) &&
      /[,/|]/.test(l) &&
      l.split(/[,/|]/).every((w) => w.trim() && w.trim().split(/\s+/).length <= 3),
  );
  if (boxAt >= 0) {
    const words = body[boxAt].split(/[,/|]/).map((w) => w.trim());
    let k = 0;
    const text = gap
      .map((l) =>
        stripNum(l)
          .replace(new RegExp(BLANK.source, 'g'), () => `[${words[k++] ?? '___'}]`)
          .replace(/\s+/g, ' '),
      )
      .join(' ');
    const values: Record<string, string> = { [SLOT.questions]: text };
    if (prompt) values[SLOT.prompt] = prompt;
    return { form: 'word-box', score: 0.9, values, why: 'Khung từ và đoạn có chỗ trống' };
  }
  const notes = gap.filter((l) => /^[^:]{1,30}:\s/.test(stripNum(l))).length;
  const passage = body.filter((l) => !BLANK.test(l) && !BRACKET.test(l) && l.length > 60);
  const values: Record<string, string> = {};
  if (prompt) values[SLOT.prompt] = prompt;
  if (notes >= 2 && notes >= gap.length / 2) {
    values[SLOT.questions] = gap.map(toCloze).join('\n');
    if (passage.length) values[SLOT.passage] = passage.join('\n');
    return { form: 'notes', score: 0.85, values, why: 'Ghi chú "Nhãn: ___"' };
  }
  values[SLOT.questions] = gap.map(toCloze).join('\n\n');
  return {
    form: 'gap-type',
    score: 0.6 + 0.3 * Math.min(1, gap.length / Math.max(1, body.length)),
    values,
    why: `${gap.length} câu có chỗ trống`,
  };
};

/** Hai cột "a = b" / "a - b" (dạng 10); đoạn A, B… + tiêu đề (dạng 5). */
const pairs: Rule = (all, _b, prompt) => {
  const body = all.filter((l) => l !== prompt);
  const paras = body.map((l) => PARA.exec(l)).filter((m): m is RegExpExecArray => !!m);
  const heads = body.map((l) => ROMAN.exec(l)).filter((m): m is RegExpExecArray => !!m);
  if (paras.length >= 2 && heads.length >= 2) {
    const values: Record<string, string> = {
      [SLOT.passage]: paras.map((m) => `<b>${m[1]}</b> ${tidy(m[2])}`).join('\n'),
      [SLOT.questions]: [
        'Match the paragraphs with the headings.',
        ...paras.map((m, i) => `${m[1]} = ${tidy(heads[i]?.[2] ?? '')}`),
      ].join('\n'),
    };
    if (prompt) values[SLOT.prompt] = prompt;
    return { form: 'headings', score: 0.92, values, why: 'Đoạn A, B… và tiêu đề i, ii…' };
  }
  const rows = body
    .map((l) => stripNum(l))
    .map((l) => /^(.{1,60}?)\s+(?:=|-|–|—|→)\s+(.{1,80})$/.exec(l))
    .filter((m): m is RegExpExecArray => !!m);
  if (rows.length < 2 || rows.length < body.length * 0.6) return null;
  const values: Record<string, string> = {
    [SLOT.questions]: ['Match.', ...rows.map((m) => `${tidy(m[1])} = ${tidy(m[2])}`)].join('\n'),
  };
  if (prompt) values[SLOT.prompt] = prompt;
  return { form: 'match-pairs', score: 0.85, values, why: `${rows.length} cặp hai cột` };
};

/** "Tên nhóm: mục, mục, mục" (dạng 11). */
const groups: Rule = (all, _b, prompt) => {
  const body = all.filter((l) => l !== prompt);
  const rows = body
    .map((l) => GROUP.exec(stripNum(l)))
    .filter((m): m is RegExpExecArray => !!m && m[2].split(/[,;]/).length >= 2);
  if (rows.length < 2) return null;
  const values: Record<string, string> = {
    [SLOT.questions]: ['Sort the words.', ...rows.map((m) => `${tidy(m[1])}: ${tidy(m[2])}`)].join(
      '\n',
    ),
  };
  if (prompt) values[SLOT.prompt] = prompt;
  return {
    form: 'sort-groups',
    score: 0.8 + 0.1 * Math.min(1, rows.length / body.length),
    values,
    why: `${rows.length} nhóm`,
  };
};

/** Câu hỏi + "= đáp án" (dạng 4); câu gốc → câu đích (dạng 13); câu sai → câu đúng (dạng 12). */
const written: Rule = (all, blocks, prompt) => {
  const arrows = all.filter((l) => ARROW.test(l) && l !== prompt);
  if (arrows.length >= 1 && arrows.length >= (all.length - (prompt ? 1 : 0)) / 2) {
    const fix: string[] = [];
    const rew: string[] = [];
    for (const l of arrows) {
      const [a, b] = stripNum(l).split(ARROW).map(tidy);
      if (!a || !b) continue;
      const wa = a.split(' ');
      const wb = b.split(' ');
      const diff = wa.length === wb.length ? wa.filter((w, i) => w !== wb[i]).length : 99;
      if (diff === 1) {
        const i = wa.findIndex((w, k) => w !== wb[k]);
        const strip = (w: string) => w.replace(/[.,!?;:]+$/, '');
        const tail = wb[i].slice(strip(wb[i]).length);
        const out = [...wb];
        out[i] = `[${strip(wb[i])}|${strip(wa[i])}]${tail}`;
        fix.push(out.join(' '));
      }
      rew.push(`${a}\n= ${b}`);
    }
    const values: Record<string, string> = {};
    if (prompt) values[SLOT.prompt] = prompt;
    if (fix.length === arrows.length && fix.length) {
      values[SLOT.questions] = fix.join('\n\n');
      return { form: 'find-fix', score: 0.88, values, why: 'Câu sai → câu đúng (khác một từ)' };
    }
    values[SLOT.questions] = rew.join('\n\n');
    return { form: 'rewrite', score: 0.82, values, why: 'Câu gốc → câu đích' };
  }
  const qa: string[] = [];
  let answered = 0;
  for (const b of blocks) {
    const lines = b.filter((l) => l !== prompt);
    const acc = lines.map((l) => ANSWER.exec(l)).filter((m): m is RegExpExecArray => !!m);
    const qs = lines.filter((l) => !ANSWER.test(l));
    if (acc.length && qs.length === 1) {
      answered++;
      qa.push([stripNum(qs[0]), ...acc.map((m) => `= ${tidy(m[1])}`)].join('\n'));
    } else
      for (const l of qs)
        if (/\?\s*$/.test(l) && !OPT.test(l)) {
          // "Câu hỏi? – đáp án" trên một dòng.
          qa.push(stripNum(l));
        } else {
          const m = /^(.+\?)\s*[-–—:]\s*(.+)$/.exec(stripNum(l));
          if (m) {
            answered++;
            qa.push(`${m[1]}\n= ${tidy(m[2])}`);
          }
        }
  }
  if (!qa.length) return null;
  const values: Record<string, string> = { [SLOT.questions]: qa.join('\n\n') };
  if (prompt) values[SLOT.prompt] = prompt;
  const passage = all.filter((l) => l !== prompt && l.length > 80 && !/\?\s*$/.test(l));
  if (passage.length) values[SLOT.passage] = passage.join('\n');
  const listen = /\blisten\b|\bnghe\b/i.test(all.join(' '));
  if (listen && answered)
    return {
      form: 'dictation',
      score: 0.7,
      values,
      why: 'Bài nghe kèm câu chuẩn',
    };
  return {
    form: 'short-answer',
    score: answered ? 0.85 : 0.5,
    values,
    why: answered ? `${qa.length} câu hỏi kèm đáp án` : `${qa.length} câu hỏi`,
  };
};

/** Một câu (dạng 14), một từ (dạng 16), các câu đánh số (dạng 15). */
const ordering: Rule = (all, _b, prompt) => {
  const body = all.filter((l) => l !== prompt);
  if (!body.length || body.some((l) => BLANK.test(l) || BRACKET.test(l) || OPT.test(l)))
    return null;
  const values: Record<string, string> = {};
  if (prompt) values[SLOT.prompt] = prompt;
  const words = body.filter((l) => /^[\p{L}'-]{2,20}$/u.test(stripNum(l)));
  if (words.length === body.length && words.length <= 6) {
    words.forEach((w, i) => (values[`Từ ${i + 1}`] = stripNum(w).toLowerCase()));
    return { form: 'order-letters', score: 0.8, values, why: 'Từ đơn (sắp chữ cái)' };
  }
  const sentence = (l: string) => /^[\p{Lu}].{8,}[.?!]$/u.test(stripNum(l));
  if (!body.every(sentence)) return null;
  const numbered = body.filter((l) => NUM.test(l)).length;
  if (body.length >= 3 && (numbered >= 2 || body.length >= 4)) {
    values[SLOT.lines] = body.map(stripNum).join('\n');
    return {
      form: 'order-sentences',
      score: numbered ? 0.8 : 0.55,
      values,
      why: 'Các câu theo thứ tự',
    };
  }
  if (body.length <= 3) {
    body.forEach((l, i) => (values[`Câu ${i + 1}`] = stripNum(l)));
    return { form: 'order-words', score: 0.6, values, why: 'Câu đúng (app xáo từ)' };
  }
  return null;
};

/** Đề viết + từ gợi ý (+ bài mẫu) (dạng 20); tranh / gợi ý để nói (dạng 19). */
const productive: Rule = (all) => {
  const first = all[0] ?? '';
  const bullets = all.map((l) => BULLET.exec(l)).filter((m): m is RegExpExecArray => !!m);
  if (WRITE_HEAD.test(first)) {
    const wordsAt = all.findIndex((l) => /useful words|từ gợi ý|use these words|gợi ý/i.test(l));
    const modelAt = all.findIndex((l) => /^(model|sample|bài mẫu)\b/i.test(l));
    const values: Record<string, string> = { [SLOT.prompt]: first };
    if (wordsAt >= 0) values[SLOT.words] = all[wordsAt];
    if (modelAt >= 0)
      values[SLOT.model] = all
        .slice(modelAt)
        .join(' ')
        .replace(/^(model|sample|bài mẫu)\s*[:.]?\s*/i, '');
    return { form: 'writing', score: 0.8, values, why: 'Đề viết' };
  }
  if (bullets.length >= 2 && /\b(talk|say|speak|nói|describe|tell)\b/i.test(all.join(' '))) {
    const values: Record<string, string> = {
      [SLOT.cues]: bullets.map((m) => `• ${tidy(m[1])}`).join('\n'),
    };
    if (!BULLET.test(first)) values[SLOT.prompt] = first;
    return { form: 'speaking', score: 0.75, values, why: 'Gợi ý để nói' };
  }
  return null;
};

const RULES: Rule[] = [trueFalse, choice, blanks, pairs, groups, written, ordering, productive];

/**
 * Nhận dạng nội dung: 1–3 dạng khớp nhất (điểm ≥ 0,4), mỗi dạng một lần, xếp theo điểm. Nội dung rỗng → [].
 */
export function detectContent(text: string, max = 3): Detected[] {
  const { all, blocks } = linesOf(text);
  if (!all.length) return [];
  const { prompt, rest } = splitPrompt(all);
  const body = prompt ? rest : all;
  const out: Detected[] = [];
  for (const rule of RULES) {
    let r: Detected | null = null;
    try {
      r = rule(prompt ? [prompt, ...body] : body, blocks, prompt);
    } catch {
      r = null;
    }
    if (r && r.score >= 0.4 && !out.some((x) => x.form === r!.form)) out.push(r);
  }
  return out.sort((a, b) => b.score - a.score).slice(0, max);
}

/** Cấp ước lượng theo độ dài câu và độ dài từ (thẻ nhóm "Cấp", mục 8.3). */
export function guessLevel(text: string): 'Tiểu học' | 'THCS' | 'THPT' | 'IELTS' {
  const plain = text.replace(/<[^>]*>/g, ' ').replace(/[[\]*=_|]/g, ' ');
  const words = plain.match(/[\p{L}']+/gu) ?? [];
  const sentences = Math.max(1, (plain.match(/[.?!]+(\s|$)/g) ?? []).length);
  const perSentence = words.length / sentences;
  const avgLen = words.reduce((n, w) => n + w.length, 0) / Math.max(1, words.length);
  const long = words.filter((w) => w.length >= 9).length / Math.max(1, words.length);
  if (words.length > 250 || perSentence > 22 || long > 0.14) return 'IELTS';
  if (perSentence > 15 || avgLen > 5.2) return 'THPT';
  if (perSentence > 8 || avgLen > 4.3) return 'THCS';
  return 'Tiểu học';
}
