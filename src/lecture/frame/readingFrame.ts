// Khung tương tác Reading (SPEC §11.7): từ dữ liệu của một mục Reading dựng course tạm trong bộ nhớ (không lưu)
// chạy bằng trình dạy. Bài đọc là đối tượng khối script mang `config.reading` (không đổi cấu trúc course); thanh
// phát và quiz dùng như khung Audio (cùng mã đối tượng nên cùng kiểu dáng).
import { newCourse } from '../../core/courseOps';
import {
  marksIn,
  blockText,
  sentencesOf,
  sentenceTimes,
  vocabFilled,
  type Block,
  type FileRef,
  type Picture,
  type ReadingData,
  type Sentence,
  type SentenceTime,
} from '../../core/readingKit';
import type { Course, Layer, Obj, ScriptWord, Theme } from '../../core/types';
import {
  AUDIO_DENSITY,
  AUDIO_IDS,
  BAR_H,
  BAR_Y,
  BOTTOM,
  GAP,
  HALF_W,
  PAGER_W,
  quizData,
  TOP,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
} from './audioFrame';
import type { FrameCommand, FrameKind, QuizRuns } from './types';

export interface ReadingWord {
  mark: string;
  word: string;
  ipa: string;
  explain: string;
  image: string | null;
  wordAudio: string | null;
  explainAudio: string | null;
}
/** Dữ liệu vẽ bài đọc, gắn vào `config.reading` của đối tượng bài. */
export interface ReadingDoc {
  blocks: Block[];
  sentences: Sentence[];
  times: SentenceTime[] | null;
  /** Từ nghe được kèm giây (tô từng chữ khi đọc); null: chưa có thì chỉ tô cả câu. */
  heard: ScriptWord[] | null;
  /** Chỉ từ đã có nội dung (từ trống hiện như chữ thường). */
  words: ReadingWord[];
  /** Ảnh minh họa, theo thứ tự trong bài. */
  images: (Omit<Picture, 'file'> & { src: string })[];
  source: string;
  /** Chỉ số các câu dẫn chứng đang tô. */
  evidence: number[];
  /** Câu cần cuộn tới ("Xem trong bài"); `n` đổi mỗi lần bấm. */
  focus: { at: number; n: number } | null;
}

export interface ReadingSource {
  id: string;
  title: string;
  data: ReadingData;
  fileUrl: (f: FileRef) => string;
}

/** Course tạm của một mục Reading. */
export function readingCourse(src: ReadingSource, theme: Theme): Course {
  const { data } = src;
  const course = newCourse(src.title || 'Reading', '16:9', theme);
  course.id = src.id;
  const slide = course.scenes[0].slides[0];
  slide.id = 'au_slide';
  slide.name = src.title || 'Reading';
  const sound = data.audio ? 'asset:au_sound' : undefined;
  course.library = data.audio
    ? {
        au_sound: {
          name: src.title || 'Reading',
          type: 'audio',
          src: src.fileUrl(data.audio.file),
        },
      }
    : {};
  const url = (f: FileRef | null | undefined) => (f ? src.fileUrl(f) : null);
  const sentences = sentencesOf(data.blocks);
  const doc: ReadingDoc = {
    blocks: data.blocks,
    sentences,
    times: sentenceTimes(sentences, data.audio),
    heard: data.audio?.heard?.length ? data.audio.heard : null,
    words: data.vocab.filter(vocabFilled).map((v) => ({
      mark: v.mark,
      word: v.word,
      ipa: v.ipa,
      explain: v.explain,
      image: url(v.image),
      wordAudio: url(v.wordAudio),
      explainAudio: url(v.explainAudio),
    })),
    images: data.images.map(({ file, ...p }) => ({ ...p, src: src.fileUrl(file) })),
    source: data.source,
    evidence: [],
    focus: null,
  };
  const box = (id: string, type: Obj['type'], name: string, extra: Partial<Obj>): Obj => ({
    id,
    type,
    name,
    x: 40,
    y: 40,
    w: 400,
    h: 120,
    ...extra,
  });
  const objects: Obj[] = [];
  if (sound) objects.push(box(AUDIO_IDS.bar, 'audioBar', 'Thanh phát', { config: { src: sound } }));
  objects.push(
    box(AUDIO_IDS.script, 'script', 'Bài đọc', {
      config: { ...(sound ? { src: sound } : {}), reading: doc },
    }),
  );
  if (data.quiz?.length) {
    const at = new Map<string, number>();
    sentences.forEach((s, i) => at.has(s.key) || at.set(s.key, i));
    // Câu dẫn chứng không còn trong bài thì không tô.
    const evidence: Record<string, number[]> = {};
    for (const q of data.quiz) {
      const list = (q.evidence ?? [])
        .map((k) => at.get(k))
        .filter((i): i is number => i !== undefined)
        .sort((a, b) => a - b);
      if (list.length) evidence[q.id] = list;
    }
    objects.push(
      box(AUDIO_IDS.quiz, 'quizCard', 'Quiz', {
        quiz: quizData(data.quiz) as unknown as Record<string, unknown>,
        config: { inFrame: true, evidence },
      }),
    );
  }
  slide.layers[0].density = AUDIO_DENSITY;
  slide.layers[0].objects = layoutReading(objects, READING_INITIAL, false, {}, true);
  return course;
}

export interface ReadingState {
  quiz: boolean;
  split: boolean;
  page: number;
  oneByOne: boolean;
  zoom: number;
  reveal: boolean;
  /** Mở tất cả từ ẩn. */
  mask: boolean;
  opened: string[];
  /** Lần bấm "Evidence" gần nhất (bật): bài cuộn tới câu dẫn chứng. */
  see: { q: string; n: number } | null;
  /** Các câu hỏi đang bật "Evidence" (tô dẫn chứng của câu đó trong bài). */
  proof: string[];
}

/** Mở lên luôn hiện bài đọc; Chung màn (khi có quiz và màn đủ rộng); Từng câu; Quiz bật nếu có. */
export const READING_INITIAL: ReadingState = {
  quiz: true,
  split: true,
  page: 0,
  oneByOne: true,
  zoom: 100,
  reveal: false,
  mask: false,
  opened: [],
  see: null,
  proof: [],
};

const find = (objs: Obj[], id: string) => objs.find((o) => o.id === id);
const docOf = (o: Obj | undefined) => o?.config?.reading as ReadingDoc | undefined;

function facts(objs: Obj[], s: ReadingState, narrow: boolean) {
  const hasQuiz = !!find(objs, AUDIO_IDS.quiz);
  const quiz = hasQuiz && s.quiz;
  const split = s.split && !narrow && quiz;
  const pages = quiz && !split ? 2 : 1;
  const page = Math.min(Math.max(0, s.page), pages - 1);
  const doc = docOf(find(objs, AUDIO_IDS.script));
  const marks = !!doc?.blocks.some((b) => marksIn(blockText(b)).some((m) => m.kind === 'hidden'));
  return { hasQuiz, quiz, split, pages, page, marks };
}

const M = 40;
const AREA = { x: M, y: TOP, w: 1920 - M * 2, h: BOTTOM - TOP };

/** Câu hỏi đã Submit (hoặc đang "Hiện đáp án") có câu dẫn chứng: các câu này có nút "Evidence". */
function shownEvidence(objs: Obj[], s: ReadingState, runs: QuizRuns): string[] {
  const map = (find(objs, AUDIO_IDS.quiz)?.config?.evidence ?? {}) as Record<string, number[]>;
  return Object.keys(map).filter((q) => s.reveal || runs[AUDIO_IDS.quiz]?.qs[q]?.done);
}

/** Đối tượng đang thấy với vị trí theo bố cục (hàm thuần). `keep`: giữ cả đối tượng đang ẩn. */
export function layoutReading(
  objs: Obj[],
  s: ReadingState,
  narrow: boolean,
  runs: QuizRuns = {},
  keep = false,
): Obj[] {
  const f = facts(objs, s, narrow);
  const at = new Map<string, typeof AREA>();
  at.set(AUDIO_IDS.bar, {
    x: M,
    y: BAR_Y,
    w: 1920 - M * 2 - (f.pages > 1 ? PAGER_W + 24 : 0),
    h: BAR_H,
  });
  if (f.split) {
    at.set(AUDIO_IDS.script, { ...AREA, w: HALF_W });
    at.set(AUDIO_IDS.quiz, { ...AREA, x: AREA.x + HALF_W + GAP, w: HALF_W });
  } else at.set(f.quiz && f.page === 1 ? AUDIO_IDS.quiz : AUDIO_IDS.script, AREA);

  const map = (find(objs, AUDIO_IDS.quiz)?.config?.evidence ?? {}) as Record<string, number[]>;
  const shown = f.quiz ? shownEvidence(objs, s, runs) : [];
  // Chỉ tô dẫn chứng của câu đã bật "Evidence" (và còn được phép xem).
  const on = shown.filter((q) => s.proof.includes(q));
  const evidence = [...new Set(on.flatMap((q) => map[q]))].sort((a, b) => a - b);

  return objs.flatMap((o) => {
    const r = at.get(o.id);
    if (!r) return keep ? [o] : [];
    const placed: Obj = {
      ...o,
      x: Math.round(r.x),
      y: Math.round(r.y),
      w: Math.round(r.w),
      h: Math.round(r.h),
    };
    const doc = docOf(o);
    if (o.id === AUDIO_IDS.script && doc) {
      const see = s.see && on.includes(s.see.q) ? s.see : null;
      placed.config = {
        ...o.config,
        reading: { ...doc, evidence, focus: see ? { at: map[see.q][0], n: see.n } : null },
      };
    }
    if (o.id === AUDIO_IDS.quiz && o.quiz) {
      placed.quiz = { ...o.quiz, pages: s.oneByOne ? 'one' : 'all' };
      // Nút "Evidence" ở câu đã Submit; `proofOn`: câu đang bật.
      placed.config = { ...o.config, seeIn: shown, proofOn: on };
    }
    return [placed];
  });
}

function commands(layer: Layer, s: ReadingState, narrow: boolean): FrameCommand[] {
  const f = facts(layer.objects, s, narrow);
  const toggle = (
    id: string,
    label: string,
    icon: string,
    group: string,
    active: boolean,
    disabled: boolean,
    title?: string,
  ): FrameCommand => ({ id, label, icon, group, active, disabled, title });
  return [
    toggle(
      'mask',
      'Hiện chữ',
      'eye',
      'show',
      f.marks && s.mask,
      !f.marks,
      f.marks ? 'Che / hiện chữ' : 'Bài không có từ ẩn',
    ),
    toggle(
      'quiz',
      'Quiz',
      'quiz',
      'show',
      f.quiz,
      !f.hasQuiz,
      f.hasQuiz ? 'Hiện / ẩn quiz' : 'Mục chưa có quiz',
    ),
    toggle('seq', 'Lần lượt', 'onePage', 'layout', !f.split, !f.quiz),
    toggle(
      'split',
      'Chung màn',
      'twoPages',
      'layout',
      f.split,
      !f.quiz || narrow,
      narrow ? 'Màn hẹp: chỉ xem lần lượt' : 'Chung màn',
    ),
    toggle('one', 'Từng câu', 'single', 'qmode', s.oneByOne, !f.quiz),
    toggle('all', 'Tất cả', 'list', 'qmode', !s.oneByOne, !f.quiz),
    toggle('reveal', 'Hiện đáp án', 'bulb', 'task', s.reveal, !f.quiz),
    { id: 'retry', label: 'Làm lại', icon: 'replay', group: 'task', disabled: !f.quiz },
    {
      id: 'smaller',
      label: 'A−',
      group: 'zoom',
      title: 'Chữ nhỏ hơn',
      disabled: s.zoom <= ZOOM_MIN,
    },
    {
      id: 'normal',
      label: 'A',
      group: 'zoom',
      title: `Cỡ chữ mặc định (đang ${s.zoom} %)`,
      disabled: s.zoom === 100,
    },
    {
      id: 'bigger',
      label: 'A+',
      group: 'zoom',
      title: 'Chữ lớn hơn',
      disabled: s.zoom >= ZOOM_MAX,
    },
  ];
}

export function runReading(
  layer: Layer,
  s: ReadingState,
  id: string,
  narrow: boolean,
): { state: ReadingState; resetQuiz?: string } {
  if (id.startsWith('see:')) {
    // Bấm "Evidence": mỗi lúc chỉ một câu được tô; bấm lại thì tắt; "see:" (rỗng) tắt hết (đổi câu).
    const q = id.slice(4);
    if (!q || s.proof.includes(q)) return { state: { ...s, proof: [], see: null } };
    return {
      state: {
        ...s,
        page: s.split ? s.page : 0,
        proof: [q],
        see: { q, n: (s.see?.n ?? 0) + 1 },
      },
    };
  }
  const cmd = commands(layer, s, narrow).find((c) => c.id === id);
  if (!cmd || cmd.disabled) return { state: s };
  switch (id) {
    case 'mask':
      return { state: { ...s, mask: !s.mask, opened: [] } };
    case 'quiz': {
      const quiz = !s.quiz;
      // Bật quiz ở Lần lượt thì sang ngay trang quiz.
      return {
        state: { ...s, quiz, page: quiz ? 1 : 0, see: null, reveal: quiz ? s.reveal : false },
      };
    }
    case 'seq':
      return { state: { ...s, split: false } };
    case 'split':
      return { state: { ...s, split: true, page: 0, see: null } };
    case 'all':
      return { state: { ...s, oneByOne: false } };
    case 'one':
      return { state: { ...s, oneByOne: true } };
    case 'reveal':
      return { state: { ...s, reveal: !s.reveal, see: null } };
    case 'retry':
      return {
        state: { ...s, reveal: false, see: null, proof: [] },
        resetQuiz: AUDIO_IDS.quiz,
      };
    case 'smaller':
      return { state: { ...s, zoom: Math.max(ZOOM_MIN, s.zoom - ZOOM_STEP) } };
    case 'bigger':
      return { state: { ...s, zoom: Math.min(ZOOM_MAX, s.zoom + ZOOM_STEP) } };
    default:
      return { state: { ...s, zoom: 100 } };
  }
}

export const READING_FRAME: FrameKind<ReadingState> = {
  initial: READING_INITIAL,
  layer: (_course, layer, s, narrow, runs) => ({
    ...layer,
    objects: layoutReading(layer.objects, s, narrow, runs),
  }),
  pages: (layer, s, narrow) => {
    const f = facts(layer.objects, s, narrow);
    return { page: f.page, count: f.pages };
  },
  goPage: (s, page) => ({ ...s, page, see: null }),
  commands,
  run: runReading,
  empty: () => false,
  mask: (s) => ({ all: s.mask, opened: s.opened }),
  openMask: (s, key) => ({ ...s, opened: [...s.opened, key] }),
  zoom: (s) => s.zoom / 100,
  picture: () => null,
  reveal: (s) => (s.reveal && s.quiz ? [AUDIO_IDS.quiz] : []),
};
