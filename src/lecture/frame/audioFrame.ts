// Khung tương tác Audio (SPEC §11.7): từ dữ liệu của một mục Audio dựng course tạm trong bộ nhớ (không lưu,
// không mở trình soạn) chạy bằng trình dạy. Course chứa sẵn mọi thành phần; bố cục chỉ đổi vị trí, ẩn / hiện
// trên bản vẽ của layer nên âm đang phát và câu đã chọn giữ nguyên.
import { readInteractive, type AudioInteractive, type AudioQuestion } from '../../core/audioKit';
import { newCourse } from '../../core/courseOps';
import type { Course, Layer, Obj, Theme } from '../../core/types';
import type { QuizData } from '../card/quiz';
import type { FrameCommand, FrameKind } from './types';

export const AUDIO_IDS = {
  title: 'au_title',
  bar: 'au_bar',
  image: 'au_image',
  script: 'au_script',
  quiz: 'au_quiz',
} as const;

export const ZOOM_MIN = 70;
export const ZOOM_MAX = 200;
export const ZOOM_STEP = 10;

export interface AudioSource {
  id: string;
  title: string;
  audioUrl: string;
  imageUrl?: string | null;
  /** Tỉ lệ rộng / cao của ảnh (để đặt ảnh gọn, không cắt); chưa biết thì 4:3. */
  imageRatio?: number;
  data: AudioInteractive;
}

const quizData = (questions: AudioQuestion[]): QuizData => ({
  form: 'choice',
  preset: 'choice-abcd',
  parts: {
    chip: false,
    num: true,
    score: true,
    prog: false,
    q: true,
    guide: false,
    opts: true,
    check: true,
    expl: false,
  },
  text: {},
  questions: questions.map((q) => ({
    id: q.id,
    kind: 'one',
    prompt: q.q,
    media: { img: null, audio: null, video: null },
    options: q.options.map((text, i) => ({ id: `${q.id}_${i}`, text })),
    answer: [`${q.id}_${q.answer}`],
    points: 1,
  })),
  textSize: 'slide',
  optView: { layout: 'col' },
  tries: 2,
  exam: false,
  scroll: true,
  nav: true,
  pages: 'all',
  shuffle: false,
  feedback: { mode: 'bar', confetti: true },
});

/** Course tạm của một mục Audio: một slide, một layer nền. */
export function audioCourse(src: AudioSource, theme: Theme): Course {
  const data = readInteractive(JSON.stringify(src.data));
  const course = newCourse(src.title || 'Audio', '16:9', theme);
  course.id = src.id;
  const slide = course.scenes[0].slides[0];
  slide.id = 'au_slide';
  slide.name = src.title || 'Audio';
  course.library = {
    au_sound: {
      name: src.title || 'Audio',
      type: 'audio',
      src: src.audioUrl,
      ...(data.script ? { script: data.script } : {}),
    },
    ...(src.imageUrl
      ? { au_picture: { name: data.image?.name ?? 'Ảnh', type: 'image', src: src.imageUrl } }
      : {}),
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
  const sound = 'asset:au_sound';
  const objects: Obj[] = [
    box(AUDIO_IDS.title, 'text', 'Tên bài', {
      text: escapeText(src.title || 'Audio'),
      style: { role: 'h3', bold: true, valign: 'middle' },
    }),
    box(AUDIO_IDS.bar, 'audioBar', 'Thanh phát', { config: { src: sound } }),
  ];
  if (src.imageUrl)
    objects.push(
      box(AUDIO_IDS.image, 'image', 'Ảnh', {
        img: { items: [{ src: 'asset:au_picture' }] },
        config: { ratio: src.imageRatio && src.imageRatio > 0 ? src.imageRatio : 4 / 3 },
      }),
    );
  if (data.script)
    objects.push(box(AUDIO_IDS.script, 'script', 'Script', { config: { src: sound } }));
  if (data.quiz?.length)
    objects.push(
      box(AUDIO_IDS.quiz, 'quizCard', 'Quiz', {
        quiz: quizData(data.quiz) as unknown as Record<string, unknown>,
      }),
    );
  slide.layers[0].objects = layoutAudio(course, objects, INITIAL, false, true);
  return course;
}

/** Chữ thường thành chữ của Text (không để dấu < > bị hiểu là định dạng). */
const escapeText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------- Trạng thái khi dạy (không lưu, mở lại về mặc định) ----------

export interface AudioState {
  script: boolean;
  quiz: boolean;
  split: boolean;
  page: number;
  oneByOne: boolean;
  zoom: number;
  reveal: boolean;
}

export const INITIAL: AudioState = {
  script: false,
  quiz: false,
  split: false,
  page: 0,
  oneByOne: false,
  zoom: 100,
  reveal: false,
};

const find = (objs: Obj[], id: string) => objs.find((o) => o.id === id);

/** Những gì mục này có, và bố cục thực (màn hẹp thì Chung màn tự về Lần lượt). */
function facts(objs: Obj[], s: AudioState, narrow: boolean) {
  const image = !!find(objs, AUDIO_IDS.image);
  const hasScript = !!find(objs, AUDIO_IDS.script);
  const hasQuiz = !!find(objs, AUDIO_IDS.quiz);
  const script = hasScript && s.script;
  const quiz = hasQuiz && s.quiz;
  const listen = image || script;
  const split = s.split && !narrow && quiz && listen;
  // Lần lượt: trang nghe (ảnh, script) rồi trang quiz.
  const pages = quiz && listen && !split ? 2 : 1;
  const page = Math.min(Math.max(0, s.page), pages - 1);
  return { image, hasScript, hasQuiz, script, quiz, listen, split, pages, page };
}

type Rect = { x: number; y: number; w: number; h: number };
const W = 1920;
const M = 40;
const TOP = 132;
const BAR_H = 120;
const BAR_Y = 1080 - M - BAR_H;
const AREA: Rect = { x: M, y: TOP, w: W - M * 2, h: BAR_Y - TOP - 24 };

/** Ảnh nằm gọn giữa vùng `r`, giữ tỉ lệ. */
function contain(r: Rect, ratio: number): Rect {
  const w = Math.min(r.w, r.h * ratio);
  const h = w / ratio;
  return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h };
}
const centered = (r: Rect, max: number): Rect => {
  const w = Math.min(r.w, max);
  return { ...r, x: r.x + (r.w - w) / 2, w };
};

/**
 * Các đối tượng đang thấy với vị trí theo bố cục (hàm thuần). `keep`: giữ cả đối tượng đang ẩn (course tạm
 * chứa sẵn mọi thành phần).
 */
export function layoutAudio(
  course: Course,
  objs: Obj[],
  s: AudioState,
  narrow: boolean,
  keep = false,
): Obj[] {
  void course;
  const f = facts(objs, s, narrow);
  const at = new Map<string, Rect>();
  at.set(AUDIO_IDS.title, { x: M, y: 24, w: 620, h: 88 });
  const empty = !f.listen && !f.quiz;
  at.set(AUDIO_IDS.bar, { x: M, y: empty ? (1080 - BAR_H) / 2 : BAR_Y, w: W - M * 2, h: BAR_H });
  const ratio = Number(find(objs, AUDIO_IDS.image)?.config?.ratio) || 4 / 3;
  const quizPage = f.quiz && (!f.listen || (!f.split && f.page === 1));
  if (f.split) {
    const left: Rect = { ...AREA, w: 900 };
    const right: Rect = { ...AREA, x: AREA.x + 924, w: AREA.w - 924 };
    if (f.image && f.script) {
      const top = { ...left, h: 300 };
      at.set(AUDIO_IDS.image, contain(top, ratio));
      at.set(AUDIO_IDS.script, { ...left, y: left.y + 324, h: left.h - 324 });
    } else if (f.image) at.set(AUDIO_IDS.image, contain(left, ratio));
    else at.set(AUDIO_IDS.script, left);
    at.set(AUDIO_IDS.quiz, right);
  } else if (quizPage) at.set(AUDIO_IDS.quiz, centered(AREA, 1400));
  else if (f.image && f.script) {
    at.set(AUDIO_IDS.image, contain({ ...AREA, w: 700 }, ratio));
    at.set(AUDIO_IDS.script, { ...AREA, x: AREA.x + 724, w: AREA.w - 724 });
  } else if (f.image) at.set(AUDIO_IDS.image, contain(AREA, ratio));
  else if (f.script) at.set(AUDIO_IDS.script, centered(AREA, 1500));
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
    if (o.id === AUDIO_IDS.quiz && o.quiz)
      placed.quiz = { ...o.quiz, pages: s.oneByOne ? 'one' : 'all' };
    return [placed];
  });
}

const objsOf = (layer: Layer) => layer.objects;

/** Sổ đăng ký: lệnh của menu khung Audio. */
function commands(layer: Layer, s: AudioState, narrow: boolean): FrameCommand[] {
  const f = facts(objsOf(layer), s, narrow);
  const textOff = !f.script && !f.quiz;
  return [
    {
      id: 'script',
      label: 'Script',
      group: 'show',
      active: f.script,
      disabled: !f.hasScript,
      title: f.hasScript ? 'Hiện / ẩn script' : 'Mục chưa có script',
    },
    {
      id: 'quiz',
      label: 'Quiz',
      group: 'show',
      active: f.quiz,
      disabled: !f.hasQuiz,
      title: f.hasQuiz ? 'Hiện / ẩn quiz' : 'Mục chưa có quiz',
    },
    {
      id: 'seq',
      label: 'Lần lượt',
      group: 'layout',
      active: !f.split,
      disabled: !f.quiz,
    },
    {
      id: 'split',
      label: 'Chung màn',
      group: 'layout',
      active: f.split,
      disabled: !f.quiz || !f.listen || narrow,
      title: narrow ? 'Màn hẹp: chỉ xem lần lượt' : 'Chung màn',
    },
    { id: 'all', label: 'Tất cả', group: 'qmode', active: !s.oneByOne, disabled: !f.quiz },
    { id: 'one', label: 'Từng câu', group: 'qmode', active: s.oneByOne, disabled: !f.quiz },
    { id: 'reveal', label: 'Hiện đáp án', group: 'task', active: s.reveal, disabled: !f.quiz },
    { id: 'retry', label: 'Làm lại', group: 'task', disabled: !f.quiz },
    {
      id: 'smaller',
      label: 'A−',
      group: 'zoom',
      title: 'Chữ nhỏ hơn',
      disabled: textOff || s.zoom <= ZOOM_MIN,
    },
    {
      id: 'normal',
      label: 'A',
      group: 'zoom',
      title: `Cỡ chữ mặc định (đang ${s.zoom} %)`,
      disabled: textOff || s.zoom === 100,
    },
    {
      id: 'bigger',
      label: 'A+',
      group: 'zoom',
      title: 'Chữ lớn hơn',
      disabled: textOff || s.zoom >= ZOOM_MAX,
    },
  ];
}

export function runAudio(
  layer: Layer,
  s: AudioState,
  id: string,
  narrow: boolean,
): { state: AudioState; resetQuiz?: string } {
  const cmd = commands(layer, s, narrow).find((c) => c.id === id);
  if (!cmd || cmd.disabled) return { state: s };
  const has = (o: string) => !!find(objsOf(layer), o);
  switch (id) {
    case 'script':
      return { state: { ...s, script: !s.script, page: 0 } };
    case 'quiz': {
      const quiz = !s.quiz;
      // Bật quiz ở Lần lượt thì sang ngay trang quiz.
      const listen = has(AUDIO_IDS.image) || (has(AUDIO_IDS.script) && s.script);
      return {
        state: { ...s, quiz, page: quiz && listen ? 1 : 0, reveal: quiz ? s.reveal : false },
      };
    }
    case 'seq':
      return { state: { ...s, split: false } };
    case 'split':
      return { state: { ...s, split: true, page: 0 } };
    case 'all':
      return { state: { ...s, oneByOne: false } };
    case 'one':
      return { state: { ...s, oneByOne: true } };
    case 'reveal':
      return { state: { ...s, reveal: !s.reveal } };
    case 'retry':
      return { state: { ...s, reveal: false }, resetQuiz: AUDIO_IDS.quiz };
    case 'smaller':
      return { state: { ...s, zoom: Math.max(ZOOM_MIN, s.zoom - ZOOM_STEP) } };
    case 'bigger':
      return { state: { ...s, zoom: Math.min(ZOOM_MAX, s.zoom + ZOOM_STEP) } };
    default:
      return { state: { ...s, zoom: 100 } };
  }
}

export const AUDIO_FRAME: FrameKind<AudioState> = {
  initial: INITIAL,
  layer: (course, layer, s, narrow) => ({
    ...layer,
    objects: layoutAudio(course, layer.objects, s, narrow),
  }),
  pages: (layer, s, narrow) => {
    const f = facts(layer.objects, s, narrow);
    return { page: f.page, count: f.pages };
  },
  goPage: (s, page) => ({ ...s, page }),
  commands,
  run: runAudio,
  zoom: (s) => s.zoom / 100,
  reveal: (s) => (s.reveal && s.quiz ? [AUDIO_IDS.quiz] : []),
};
