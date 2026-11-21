// Task chung, ký hiệu số / icon và liên kết Task ↔ Task chung (mốc 10 đợt 9–10; `docs/DE-XUAT-KE-HOACH-MOC-10.md`
// mục 4.1–4.3, T7, T8, T10, T12, Q6). Hàm thuần, không đụng DOM.
//
// Dữ liệu (đã khai ở schema bản 10, không đổi schema):
// - `TaskData.shared = { mode, role? }`: Task chung; 3 chế độ hiện khi dạy.
// - `TaskData.mark`: số tay (`n` = số bắt đầu đếm lại) hoặc icon; vắng mặt = số tự đánh (Task chung vắng mặt =
//   icon sách, không mang số).
// - `TaskData.links = { q, target[] }[]`:
//   - Task thường: `q` = câu hỏi (`<id đối tượng>` hoặc `<id đối tượng>:<id câu>`), `target` = chỗ trong Task
//     chung: `<id Text>` (cả đoạn) hoặc `<id Text>#<n>` (câu thứ n, đếm từ 0).
//   - Mục đặc biệt `q = "@role"`: `target[0]` = vai trò Task chung mà Task này trỏ tới (T8: trỏ theo vai trò,
//     không theo id; kéo Task sang bài khác thì tự gắn vào Task chung cùng vai trò).
//   - Task chung: mục `q = "@keywords"`: `target` = các từ khóa để "Tô từ khóa".
import type { Layer, Slide, TaskData } from './types';

export type SharedMode = NonNullable<TaskData['shared']>['mode'];

export const SHARED_MODES: { id: SharedMode; label: string; icon: string }[] = [
  { id: 'float', label: 'Khung nổi', icon: 'float' },
  { id: 'pin', label: 'Ghim cạnh', icon: 'pin' },
  { id: 'replace', label: 'Thay khung', icon: 'frame' },
];

/** Vai trò của Task chung (mục 4.1). */
export const SHARED_ROLES: { id: string; label: string }[] = [
  { id: 'reading', label: 'Bài đọc' },
  { id: 'listening', label: 'Bài nghe' },
  { id: 'dialogue', label: 'Hội thoại' },
  { id: 'picture', label: 'Tranh' },
  { id: 'grammar', label: 'Ngữ pháp' },
  { id: 'vocab', label: 'Từ vựng' },
  { id: 'model', label: 'Bài mẫu' },
];
export const roleLabel = (id?: string) =>
  SHARED_ROLES.find((r) => r.id === id)?.label ?? 'Task chung';

/** Một Layer Bài học có tối đa 4 Task chung (Q6). */
export const MAX_SHARED = 4;

/** Bộ icon cố định của menu Task (mục 4.2): id → icon (src/lecture/icons.tsx) và nhãn ngắn. */
export const MARK_ICONS: { id: string; icon: string; label: string }[] = [
  { id: 'warmup', icon: 'flame', label: 'Warm up' },
  { id: 'predict', icon: 'eye', label: 'Predict' },
  { id: 'read', icon: 'book', label: 'Đọc' },
  { id: 'present', icon: 'board', label: 'Present' },
  { id: 'apply', icon: 'chart', label: 'Apply' },
  { id: 'extend', icon: 'star', label: 'Extend' },
  { id: 'wrapup', icon: 'flag', label: 'Wrap up' },
  { id: 'recap', icon: 'loop', label: 'Recap' },
];
export const markIcon = (id: string) => MARK_ICONS.find((m) => m.id === id) ?? null;

export const isShared = (t: Layer) => t.kind === 'task' && !!t.task?.shared;

/** Ký hiệu hiện ở menu phải: số hoặc icon kèm nhãn. */
export type MarkView = { kind: 'num'; n: number } | { kind: 'icon'; icon: string; label: string };

/**
 * Ký hiệu của từng Task theo thứ tự menu. Số tự đánh **chỉ đếm Task loại số**, nên chèn Task icon không làm lệch
 * số; số tay `n` đặt lại bộ đếm (Task sau đếm tiếp từ n + 1). Task chung không đặt ký hiệu thì là icon sách
 * kèm nhãn vai trò.
 */
export function taskMarks(tasks: Layer[]): MarkView[] {
  let next = 1;
  return tasks.map((t) => {
    const m = t.task?.mark;
    if (m?.kind === 'icon') {
      const it = markIcon(m.icon);
      return { kind: 'icon', icon: it?.icon ?? 'star', label: it?.label ?? m.icon };
    }
    if (!m && t.task?.shared)
      return { kind: 'icon', icon: 'book', label: roleLabel(t.task.shared.role) };
    if (m?.kind === 'num' && typeof m.n === 'number') next = m.n;
    return { kind: 'num', n: next++ };
  });
}
/** Nhãn đọc được của ký hiệu (nút menu, Panel). */
export const markText = (m: MarkView) => (m.kind === 'num' ? String(m.n) : m.label);

/** Các Task chung của một bài học, theo thứ tự trong slide. */
export function sharedTasksOf(slide: Slide, lessonId: string): Layer[] {
  return slide.layers.filter((l) => l.parent === lessonId && isShared(l));
}

/** Chế độ hiện thật: Ghim cạnh trên màn hẹp (khung dọc) tự chuyển Khung nổi (T12). */
export function effectiveMode(mode: SharedMode, frame: { w: number; h: number }): SharedMode {
  return mode === 'pin' && frame.w < frame.h * 1.2 ? 'float' : mode;
}

// ---------- Liên kết (mục 4.3) ----------

const ROLE_Q = '@role';
const KW_Q = '@keywords';
type Links = NonNullable<TaskData['links']>;

/** Vai trò Task chung mà Task này trỏ tới (mục `@role`), hoặc null. */
export const linkRole = (t: Layer): string | null =>
  t.task?.links?.find((l) => l.q === ROLE_Q)?.target[0] ?? null;
/** Bằng chứng của các câu hỏi (bỏ mục đặc biệt). */
export const evidenceLinks = (t: Layer): Links =>
  (t.task?.links ?? []).filter((l) => !l.q.startsWith('@') && l.target.length);
/** Từ khóa của Task chung. */
export const keywordsOf = (t: Layer): string[] =>
  t.task?.links?.find((l) => l.q === KW_Q)?.target ?? [];

/** Danh sách liên kết mới sau khi đặt bằng chứng của câu `q` (`target` rỗng = bỏ). */
export function withEvidence(links: Links | undefined, q: string, target: string[]): Links {
  const rest = (links ?? []).filter((l) => l.q !== q);
  return target.length ? [...rest, { q, target }] : rest;
}
export function withRole(links: Links | undefined, role: string | null): Links {
  const rest = (links ?? []).filter((l) => l.q !== ROLE_Q);
  return role ? [{ q: ROLE_Q, target: [role] }, ...rest] : rest;
}
export function withKeywords(links: Links | undefined, words: string[]): Links {
  const rest = (links ?? []).filter((l) => l.q !== KW_Q);
  const kw = [...new Set(words.map((w) => w.trim()).filter(Boolean))];
  return kw.length ? [...rest, { q: KW_Q, target: kw }] : rest;
}

/** Id đối tượng của một đích (`<id>` hoặc `<id>#<n>`). */
export const targetObj = (target: string) => target.split('#')[0];
/** Câu thứ mấy của đích (null = cả đoạn). */
export function targetSentence(target: string): number | null {
  const at = target.indexOf('#');
  if (at < 0) return null;
  const n = Number(target.slice(at + 1));
  return Number.isInteger(n) && n >= 0 ? n : null;
}

/**
 * Task chung mà Task `task` trỏ tới trong bài học của nó: theo vai trò (`@role`), rồi theo Task chung chứa đích
 * bằng chứng, rồi Task chung đầu tiên. Không có Task chung thì null.
 */
export function sharedFor(slide: Slide, task: Layer): Layer | null {
  if (!task.parent) return null;
  const all = sharedTasksOf(slide, task.parent).filter((s) => s.id !== task.id);
  if (!all.length) return null;
  const role = linkRole(task);
  if (role) return all.find((s) => s.task?.shared?.role === role) ?? null;
  const objs = new Set(evidenceLinks(task).flatMap((l) => l.target.map(targetObj)));
  return all.find((s) => s.objects.some((o) => objs.has(o.id))) ?? all[0];
}

// ---------- Câu và đoạn của chữ ----------

/**
 * Tách chữ thường thành câu: hết câu ở `.` `?` `!` (kèm nháy / ngoặc đóng) rồi khoảng trắng, hoặc xuống dòng.
 * Trả về vị trí [đầu, cuối) của từng câu (bỏ khoảng trắng hai đầu), dùng chung cho Panel và trình dạy.
 */
export function sentenceSpans(text: string): [number, number][] {
  const out: [number, number][] = [];
  const re = /[.?!]+["'”’)\]]*(?=\s|$)|\n/g;
  let start = 0;
  const push = (a: number, b: number) => {
    while (a < b && /\s/.test(text[a])) a++;
    while (b > a && /\s/.test(text[b - 1])) b--;
    if (b > a) out.push([a, b]);
  };
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const end = m[0] === '\n' ? m.index : m.index + m[0].length;
    push(start, end);
    start = m.index + m[0].length;
  }
  push(start, text.length);
  return out;
}
export const sentencesOf = (text: string) => sentenceSpans(text).map(([a, b]) => text.slice(a, b));

/**
 * Nhãn đoạn (A, B, C…) ở đầu một dòng chữ: "A.", "A)", "A: …", "A Giant…" (chữ A rời, sau là chữ hoa),
 * "Paragraph A …". "A cat…" (mạo từ) không phải nhãn.
 */
export function paragraphLabel(line: string): string | null {
  const named = /^\s*(?:paragraph|đoạn)\s+([A-H])\b/i.exec(line);
  if (named) return named[1].toUpperCase();
  const m = /^\s*\(?([A-H])(?:[.):]\s*|\s+(?=\p{Lu}))\S/u.exec(line);
  return m ? m[1] : null;
}

/** Chuẩn hóa để so câu đọc của Script với câu trong bài: chữ thường, bỏ dấu câu, gộp khoảng trắng. */
export const foldWords = (s: string) =>
  s
    .toLocaleLowerCase()
    .replace(/<[^>]*>/g, ' ')
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

/** Câu khớp nhất với một dòng Script (tỉ lệ từ trùng ≥ 0,6), hoặc -1. */
export function matchSentence(line: string, sentences: string[]): number {
  const want = foldWords(line);
  if (!want.length) return -1;
  let best = -1;
  let bestScore = 0.6;
  sentences.forEach((s, i) => {
    const have = new Set(foldWords(s));
    if (!have.size) return;
    const hit = want.filter((w) => have.has(w)).length;
    const score = hit / Math.max(want.length, have.size);
    if (score >= bestScore) {
      best = i;
      bestScore = score;
    }
  });
  return best;
}
