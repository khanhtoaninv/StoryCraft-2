// Tiến độ theo lesson (mốc 12 bản 3.2 đợt 5; KIEN-TRUC 12.8 D6; SPEC §11.5, §12 bản 3.2). Logic thuần.
// - Mỗi buổi đã dạy ghi các lesson đã dạy (`session_lessons`: chính / thêm / mở lại) và cờ "Đã dạy xong lesson
//   chính". Không tick thì lesson là "dạy dở": buổi sau gợi ý lại đúng lesson đó, phần set chưa chiếu xếp đầu.
// - Buổi nghỉ không tạo buổi, bài không dời (lịch không gắn sẵn bài theo ngày; gợi ý theo lesson chưa xong).
// - Hết lesson của Unit thì gợi ý "Sang Unit tiếp" để giáo viên xác nhận.
// - Đếm "Unit 1 · buổi 3/6" theo định mức (vượt thì đổi màu, không chặn).

export type LessonRole = 'main' | 'extra' | 'reopen';
export interface LessonMark {
  sessionId: string;
  /** Giờ buổi (để biết buổi trước / sau). */
  at: number;
  branch: string;
  ref: string;
  role: LessonRole;
  done: boolean;
  /** Mục của set đã chiếu ở buổi này (mã dòng bài). */
  shown?: string[];
}

export interface LessonState {
  /** Đã có buổi tick xong. */
  done: boolean;
  /** Đã dạy ở ít nhất một buổi mà chưa tick xong ("dạy dở"). */
  partial: boolean;
  /** Mục của set đã chiếu (mọi buổi), để xếp phần chưa chiếu lên đầu. */
  shown: string[];
  /** Buổi gần nhất dạy lesson này. */
  lastSession: string | null;
}

/** Trạng thái từng lesson của một nhánh theo các dấu của mọi buổi đã dạy. */
export function lessonStates(branch: string, marks: LessonMark[]): Map<string, LessonState> {
  const out = new Map<string, LessonState>();
  const sorted = marks.filter((m) => m.branch === branch).sort((a, b) => a.at - b.at);
  for (const m of sorted) {
    const cur = out.get(m.ref) ?? { done: false, partial: false, shown: [], lastSession: null };
    cur.done ||= m.done;
    cur.shown = [...new Set([...cur.shown, ...(m.shown ?? [])])];
    cur.lastSession = m.sessionId;
    out.set(m.ref, cur);
  }
  for (const s of out.values()) s.partial = !s.done;
  return out;
}

export interface UnitInfo {
  unitId: string;
  unitName: string;
  quota: number | null;
}
export interface NextLesson {
  ref: string;
  /** Dạy dở ở buổi trước: tiếp tục. */
  partial: boolean;
  /** Set của lesson đã chiếu ở buổi trước (phần chưa chiếu xếp đầu). */
  shown: string[];
  /** Lesson đầu của Unit mới, sau khi đã xong hết Unit trước: cần giáo viên xác nhận "Sang Unit tiếp". */
  newUnit: boolean;
}

/**
 * Lesson gợi ý cho buổi tới của một nhánh (`lessons` theo thứ tự giáo trình): lesson đầu tiên chưa xong (dạy
 * dở thì tiếp tục). `n` > 1: thêm các lesson kế tiếp (lớp nhanh thêm lesson vào cùng buổi). Hết bài thì rỗng.
 */
export function nextLessons(
  lessons: string[],
  marks: LessonMark[],
  branch: string,
  unitOf: Map<string, UnitInfo> = new Map(),
  n = 1,
): NextLesson[] {
  const st = lessonStates(branch, marks);
  const out: NextLesson[] = [];
  for (let i = 0; i < lessons.length && out.length < n; i++) {
    const ref = lessons[i];
    const s = st.get(ref);
    if (s?.done) continue;
    const prev = i > 0 ? lessons[i - 1] : null;
    const newUnit =
      !!prev &&
      !!unitOf.get(ref) &&
      unitOf.get(prev)?.unitId !== unitOf.get(ref)?.unitId &&
      !s?.partial &&
      out.length === 0;
    out.push({ ref, partial: !!s?.partial, shown: s?.shown ?? [], newUnit });
  }
  return out;
}

/**
 * Đếm buổi theo Unit: buổi thứ mấy của Unit (theo thứ tự giờ, không tính buổi nghỉ), so với định mức. Vào: các
 * buổi theo thứ tự với lesson chính của buổi.
 */
export function unitTally(
  sessions: { id: string; ref: string | null }[],
  unitOf: Map<string, UnitInfo>,
): Map<string, { unitName: string; n: number; quota: number | null; over: boolean }> {
  const count = new Map<string, number>();
  const out = new Map<
    string,
    { unitName: string; n: number; quota: number | null; over: boolean }
  >();
  for (const s of sessions) {
    const u = s.ref ? unitOf.get(s.ref) : undefined;
    if (!u) continue;
    const n = (count.get(u.unitId) ?? 0) + 1;
    count.set(u.unitId, n);
    out.set(s.id, {
      unitName: u.unitName,
      n,
      quota: u.quota,
      over: u.quota !== null && n > u.quota,
    });
  }
  return out;
}

/** Các em vắng `k` buổi liên tiếp gần nhất (cảnh báo "Cần biết trước khi dạy"). */
export function absentStreak(
  sessions: { id: string; at: number }[],
  att: { sessionId: string; studentId: string; state: string }[],
  k = 2,
): string[] {
  const last = [...sessions].sort((a, b) => b.at - a.at).slice(0, k);
  if (last.length < k) return [];
  const ids = new Set(att.map((a) => a.studentId));
  return [...ids].filter((sid) =>
    last.every((s) =>
      att.some((a) => a.sessionId === s.id && a.studentId === sid && a.state === 'absent'),
    ),
  );
}
