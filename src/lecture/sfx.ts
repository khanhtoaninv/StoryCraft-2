// Thư viện âm phản hồi có sẵn của app (đợt D–L 4, SPEC §7.2 `quiz.soundCorrect` / `quiz.soundWrong`):
// tiếng ngắn tạo bằng máy (không phải tệp, không có bản quyền, không vào tệp course). Hai nhóm: Chúc
// mừng (khi trả lời đúng) và Sai. Mỗi âm là vài nốt nối nhau; nơi phát là src/player/media.ts.

/** Một nốt: tần số đầu / cuối (Hz), bắt đầu sau `at` ms, dài `ms`, dạng sóng. */
export interface SfxNote {
  from: number;
  to?: number;
  at: number;
  ms: number;
  type?: OscillatorType;
  /** Âm lượng tương đối (mặc định 1). */
  vol?: number;
}
export interface Sfx {
  id: string;
  label: string;
  group: 'correct' | 'wrong';
  notes: SfxNote[];
}

const n = (from: number, at: number, ms: number, extra: Partial<SfxNote> = {}): SfxNote => ({
  from,
  at,
  ms,
  ...extra,
});

export const SFX: Sfx[] = [
  // ----- Chúc mừng -----
  {
    id: 'chime',
    label: 'Chuông lên',
    group: 'correct',
    notes: [n(660, 0, 220, { to: 1320 })],
  },
  {
    id: 'ding',
    label: 'Đinh đoong',
    group: 'correct',
    notes: [n(988, 0, 140), n(1319, 130, 260)],
  },
  {
    id: 'tada',
    label: 'Ta-đa',
    group: 'correct',
    notes: [
      n(523, 0, 110, { type: 'triangle' }),
      n(659, 100, 110, { type: 'triangle' }),
      n(784, 200, 110, { type: 'triangle' }),
      n(1047, 300, 320, { type: 'triangle' }),
    ],
  },
  {
    id: 'sparkle',
    label: 'Lấp lánh',
    group: 'correct',
    notes: [n(1568, 0, 70), n(1976, 70, 70), n(2349, 140, 70), n(3136, 210, 200, { vol: 0.7 })],
  },
  {
    id: 'fanfare',
    label: 'Kèn mừng',
    group: 'correct',
    notes: [
      n(392, 0, 120, { type: 'square', vol: 0.6 }),
      n(392, 140, 90, { type: 'square', vol: 0.6 }),
      n(523, 250, 150, { type: 'square', vol: 0.6 }),
      n(659, 410, 380, { type: 'square', vol: 0.6 }),
    ],
  },
  // ----- Sai -----
  {
    id: 'buzz',
    label: 'Xuống giọng',
    group: 'wrong',
    notes: [n(300, 0, 240, { to: 160, type: 'sawtooth' })],
  },
  {
    id: 'thud',
    label: 'Bụp',
    group: 'wrong',
    notes: [n(180, 0, 160, { to: 70, type: 'sine', vol: 1.4 })],
  },
  {
    id: 'oops',
    label: 'Ối',
    group: 'wrong',
    notes: [n(440, 0, 130, { type: 'triangle' }), n(330, 140, 260, { to: 247, type: 'triangle' })],
  },
];

export const SFX_DEFAULT = { correct: 'chime', wrong: 'buzz' } as const;
export const sfxOf = (id: string | null | undefined): Sfx | null =>
  SFX.find((s) => s.id === id) ?? null;
export const sfxList = (group: Sfx['group']): Sfx[] => SFX.filter((s) => s.group === group);

/**
 * Âm phản hồi của một quiz cho lần trả lời đúng / sai, đã tính theme:
 * `null` = tắt; `sfx:<tên>` = âm có sẵn; `asset:<id>` hoặc link = tệp âm của course.
 * `feedback.soundCorrect` / `soundWrong`: vắng mặt hoặc `theme` = theo theme; `off` = tắt.
 * Dữ liệu cũ `feedback.sound === false` = tắt cả hai.
 */
export function feedbackSound(
  feedback:
    | { sound?: boolean; soundCorrect?: string | null; soundWrong?: string | null }
    | null
    | undefined,
  kind: 'correct' | 'wrong',
  quizTokens: { soundCorrect?: unknown; soundWrong?: unknown } | null | undefined,
): string | null {
  const own = kind === 'correct' ? feedback?.soundCorrect : feedback?.soundWrong;
  const ref = own ?? (feedback?.sound === false ? 'off' : 'theme');
  if (ref === 'off') return null;
  if (ref !== 'theme') {
    if (ref.startsWith('sfx:')) return sfxOf(ref.slice(4)) ? ref : `sfx:${SFX_DEFAULT[kind]}`;
    return ref;
  }
  const token = kind === 'correct' ? quizTokens?.soundCorrect : quizTokens?.soundWrong;
  if (token === 'none' || token === 'off') return null;
  const s = typeof token === 'string' ? sfxOf(token) : null;
  return `sfx:${s && s.group === kind ? s.id : SFX_DEFAULT[kind]}`;
}
