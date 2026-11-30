// Khung tương tác Map tour (SPEC §11.7 "Map tour"): từ dữ liệu của một mục dựng course tạm trong bộ nhớ chạy bằng
// trình dạy. Một đối tượng `mapTour` (bản đồ 3D, điểm, thẻ nội dung); mỗi điểm có câu là một Quiz Card ẩn, thẻ bên
// trái vẽ câu và gửi bước làm bài tới đúng Quiz Card đó (bộ máy dạy chấm). Chuyến tham quan là hàm thuần ở đây.
import { newCourse } from '../../core/courseOps';
import type { PinFile } from '../../core/imageKit';
import {
  readTour,
  stopQuiz,
  stopText,
  VIETNAM,
  type MapTour,
  type TourQuestion,
  type TourView,
} from '../../core/mapTourKit';
import type { MapPoint } from '../../core/mapKit';
import type { Course, Layer, Obj, Theme } from '../../core/types';
import type { QuizData } from '../card/quiz';
import { AUDIO_DENSITY, HEAD_LINE, quizData, ZOOM_MAX, ZOOM_MIN, ZOOM_STEP } from './audioFrame';
import type { FrameCommand, FrameKind, QuizRuns } from './types';

export const TOUR_IDS = { stage: 'mt_stage' } as const;
/** Id Quiz Card của một điểm (thẻ ẩn; chỉ thẻ nội dung vẽ câu của nó). */
export const stopCardId = (stop: string) => `mt_quiz_${stop}`;
/** Thẻ nội dung theo khung 1920: khoảng một phần ba bề rộng, cách mép `x`. */
export const TOUR_CARD = { x: 24, w: 620 } as const;
/** Thời gian dừng ngắn nhất ở điểm không có âm (mili giây) và thời gian cho mỗi ký tự. */
export const WAIT_MIN = 5000;
const WAIT_PER_CHAR = 60;
export const waitFor = (chars: number) => Math.max(WAIT_MIN, chars * WAIT_PER_CHAR);
export const NOTICE_QUIZ = 'Dừng chờ làm quiz. Làm xong bấm "Đi tiếp".';

export interface TourSource {
  id: string;
  title: string;
  /** Đường đọc tệp của điểm. */
  fileUrl: (file: PinFile) => string;
  /** Địa chỉ kiểu bản đồ do Admin đặt; vắng mặt = nguồn mặc định. */
  mapUrl?: string | null;
  data: MapTour;
}

export interface StopContent {
  title: string;
  content: string;
  image?: string;
  video?: string;
  youtube?: string;
  audio?: string;
  /** Số ký tự chữ (tính thời gian dừng khi không có âm). */
  chars: number;
  /** Câu của điểm (thẻ vẽ; chấm bằng Quiz Card ẩn cùng mã câu). */
  questions: TourQuestion[];
}
export interface TourStageStop {
  id: string;
  name: string;
  pin: MapPoint;
  view: TourView;
  quiz: boolean;
}

/** Phần khung đặt vào `config` của đối tượng `mapTour`. */
export interface TourStageConfig {
  stops: TourStageStop[];
  overview: TourView;
  contents: Record<string, StopContent>;
  mapUrl: string | null;
  /** Trạng thái đang dạy (khung đặt khi vẽ). */
  live?: TourState & { done: string[] };
}

/** Course tạm của một mục Map tour: một slide, một layer nền. */
export function mapTourCourse(src: TourSource, theme: Theme): Course {
  const data = readTour(JSON.stringify(src.data));
  const course = newCourse(src.title || 'Map tour', '16:9', theme);
  course.id = src.id;
  const slide = course.scenes[0].slides[0];
  slide.id = 'mt_slide';
  slide.name = src.title || 'Map tour';
  course.library = {};
  const asset = (id: string, type: 'image' | 'video' | 'audio', file: PinFile) => {
    course.library[id] = { name: file.name, type, src: src.fileUrl(file) };
    return `asset:${id}`;
  };
  const contents: Record<string, StopContent> = {};
  data.stops.forEach((s, i) => {
    const info = s.info;
    const m = info?.media;
    contents[s.id] = {
      title: info?.title ?? '',
      content: info?.content ?? '',
      chars: stopText(s).length,
      questions: stopQuiz(data.quiz, s.id),
      ...(m?.type === 'youtube' ? { youtube: m.url } : {}),
      ...(m && m.type !== 'youtube' ? { [m.type]: asset(`mt_m_${i}`, m.type, m.file) } : {}),
      ...(info?.audio ? { audio: asset(`mt_a_${i}`, 'audio', info.audio.file) } : {}),
    };
  });
  const config: TourStageConfig = {
    stops: data.stops.map((s) => ({
      id: s.id,
      name: s.name,
      pin: s.pin,
      view: s.view,
      quiz: stopQuiz(data.quiz, s.id).length > 0,
    })),
    overview: data.overview ?? data.stops[0]?.view ?? VIETNAM,
    contents,
    mapUrl: src.mapUrl ?? null,
  };
  const box = (id: string, type: Obj['type'], name: string, extra: Partial<Obj>): Obj => ({
    id,
    type,
    name,
    x: 0,
    y: HEAD_LINE + 2,
    w: 1920,
    h: 1080 - HEAD_LINE - 2,
    ...extra,
  });
  const objects: Obj[] = [
    box(TOUR_IDS.stage, 'mapTour', 'Bản đồ', {
      config: config as unknown as Record<string, unknown>,
    }),
  ];
  for (const s of data.stops) {
    const questions = stopQuiz(data.quiz, s.id);
    if (!questions.length) continue;
    const quiz: QuizData = {
      ...quizData(questions),
      pages: 'one',
      optView: { layout: 'row', cols: 1 },
    };
    objects.push(
      box(stopCardId(s.id), 'quizCard', s.name, {
        quiz: quiz as unknown as Record<string, unknown>,
        config: { inFrame: true },
      }),
    );
  }
  slide.layers[0].density = AUDIO_DENSITY;
  slide.layers[0].objects = objects;
  return course;
}

// ---------- Trạng thái khi dạy (không lưu, mở lại về mặc định) ----------

/** Lệnh cho máy quay; `seq` đổi thì bản đồ thực hiện. */
export interface Flight {
  seq: number;
  to: 'overview' | 'stop' | 'tilt';
}

export interface TourState {
  /** Điểm đang đứng (-1 = chưa vào điểm nào). Đóng thẻ không mất vị trí. */
  at: number;
  card: boolean;
  auto: boolean;
  flight: Flight;
  /** Máy quay đang bay tới điểm. */
  flying: boolean;
  /** Điểm đã đọc xong trong chuyến tự tham quan. */
  read: string[];
  /** Điểm máy quay đã tới. */
  seen: string[];
  three: boolean;
  orbit: boolean;
  names: boolean;
  reveal: boolean;
  /** Cỡ chữ trong thẻ (%). */
  zoom: number;
  mediaFull: boolean;
  /** Câu đang xem của từng điểm. */
  qi: Record<string, number>;
  /** Đổi giá trị thì hiện lại lời nhắc chờ làm quiz. */
  notice: number;
}

export const TOUR_INITIAL: TourState = {
  at: -1,
  card: false,
  auto: false,
  flight: { seq: 0, to: 'overview' },
  flying: false,
  read: [],
  seen: [],
  three: true,
  orbit: false,
  names: false,
  reveal: false,
  zoom: 100,
  mediaFull: false,
  qi: {},
  notice: 0,
};

const configOf = (layer: Layer) =>
  layer.objects.find((o) => o.id === TOUR_IDS.stage)!.config as unknown as TourStageConfig;
const cardIds = (layer: Layer) =>
  layer.objects.filter((o) => o.type === 'quizCard').map((o) => o.id);

/** Điểm đã Submit hết câu. */
function answered(layer: Layer, stop: string, runs: QuizRuns) {
  const card = layer.objects.find((o) => o.id === stopCardId(stop));
  const list = (card?.quiz as { questions?: { id: string }[] } | undefined)?.questions ?? [];
  return !!list.length && list.every((q) => runs[card!.id]?.qs[q.id]?.done);
}

/** Điểm đã xong (dấu ✓): không quiz thì đã xem; có quiz thì đã Submit hết câu. */
export const stopDone = (layer: Layer, s: TourState, runs: QuizRuns, stop: TourStageStop) =>
  stop.quiz ? answered(layer, stop.id, runs) : s.seen.includes(stop.id);

const flyTo = (s: TourState, to: Flight['to']): Flight => ({ seq: s.flight.seq + 1, to });

/** Bay tới điểm `i` và mở thẻ. */
function openStop(layer: Layer, s: TourState, i: number, auto: boolean): TourState {
  if (i < 0 || i >= configOf(layer).stops.length) return s;
  return {
    ...s,
    at: i,
    card: true,
    auto,
    flying: true,
    flight: flyTo(s, 'stop'),
    orbit: false,
    mediaFull: false,
  };
}

/** Về Toàn cảnh, đóng thẻ; chuyến tính lại từ đầu (giữ ✓). */
const toOverview = (s: TourState): TourState => ({
  ...s,
  at: -1,
  card: false,
  auto: false,
  flying: false,
  read: [],
  orbit: false,
  mediaFull: false,
  flight: flyTo(s, 'overview'),
});

/** Đọc xong điểm đang đứng (hết âm, hoặc hết thời gian dừng): đi tiếp, chờ quiz hay dừng chuyến. */
function onward(layer: Layer, s: TourState, runs: QuizRuns): TourState {
  const stops = configOf(layer).stops;
  const stop = stops[s.at];
  if (!stop) return s;
  const next = { ...s, read: s.read.includes(stop.id) ? s.read : [...s.read, stop.id] };
  if (!s.auto) return next;
  if (stop.quiz && !answered(layer, stop.id, runs))
    return { ...next, auto: false, notice: s.notice + 1 };
  if (s.at >= stops.length - 1) return { ...next, auto: false };
  return openStop(layer, next, s.at + 1, true);
}

/** "Tự tham quan" / "Tạm dừng" / "Đi tiếp". */
function toggleAuto(layer: Layer, s: TourState, runs: QuizRuns): TourState {
  if (s.auto) return { ...s, auto: false };
  const stops = configOf(layer).stops;
  const stop = stops[s.at];
  if (!stop) return openStop(layer, s, 0, true);
  // Chưa đọc xong hoặc chưa làm hết quiz thì ở lại điểm đó.
  if (!s.read.includes(stop.id) || (stop.quiz && !answered(layer, stop.id, runs)))
    return openStop(layer, s, s.at, true);
  if (s.at < stops.length - 1) return openStop(layer, s, s.at + 1, true);
  return openStop(layer, { ...s, read: [] }, 0, true);
}

function commands(layer: Layer, s: TourState): FrameCommand[] {
  const n = configOf(layer).stops.length;
  const none = !n;
  const quizzes = cardIds(layer).length > 0;
  return [
    {
      id: 'auto',
      label: s.auto ? 'Tạm dừng' : s.at < 0 ? 'Tự tham quan' : 'Đi tiếp',
      icon: s.auto ? 'pause' : 'play',
      text: true,
      group: 'tour',
      disabled: none,
    },
    { id: 'prev', label: 'Điểm trước', icon: 'left', group: 'step', disabled: s.at <= 0 },
    {
      id: 'count',
      label: s.at < 0 ? `${n} điểm` : `${s.at + 1} / ${n}`,
      group: 'step',
      counter: true,
    },
    { id: 'next', label: 'Điểm sau', icon: 'right', group: 'step', disabled: s.at >= n - 1 },
    { id: 'home', label: 'Toàn cảnh', icon: 'home', group: 'home', disabled: none },
    { id: 'three', label: '3D', group: 'view', active: s.three, disabled: none },
    {
      id: 'orbit',
      label: 'Bay quanh',
      icon: 'orbit',
      group: 'view',
      active: s.orbit,
      disabled: none || !s.three,
    },
    {
      id: 'names',
      label: 'Tên điểm',
      icon: 'nametag',
      group: 'view',
      active: !none && s.names,
      disabled: none,
    },
    {
      id: 'reveal',
      label: 'Hiện đáp án',
      icon: 'bulb',
      group: 'task',
      active: quizzes && s.reveal,
      disabled: !quizzes,
    },
    { id: 'retry', label: 'Làm lại', icon: 'replay', group: 'task', disabled: none },
    {
      id: 'smaller',
      label: 'A−',
      title: 'Chữ nhỏ hơn',
      group: 'zoom',
      disabled: none || s.zoom <= ZOOM_MIN,
    },
    {
      id: 'normal',
      label: 'A',
      title: `Cỡ chữ mặc định (đang ${s.zoom} %)`,
      group: 'zoom',
      disabled: none || s.zoom === 100,
    },
    {
      id: 'bigger',
      label: 'A+',
      title: 'Chữ lớn hơn',
      group: 'zoom',
      disabled: none || s.zoom >= ZOOM_MAX,
    },
    { id: 'fullscreen', label: 'Toàn màn hình', icon: 'expand', group: 'screen' },
  ];
}

/** Số trong lệnh dạng `tên:số`. */
const argOf = (id: string) => Number(id.slice(id.indexOf(':') + 1));

export function runTour(
  layer: Layer,
  s: TourState,
  id: string,
  runs: QuizRuns = {},
): { state: TourState; resetQuiz?: string[] } {
  const stops = configOf(layer).stops;
  // Lệnh từ bản đồ, thẻ và đồng hồ đọc (không nằm ở menu).
  if (id.startsWith('open:')) {
    const i = stops.findIndex((x) => x.id === id.slice(5));
    return { state: openStop(layer, s, i, false) };
  }
  if (id.startsWith('arrive:')) {
    const stop = stops[s.at];
    if (argOf(id) !== s.flight.seq || !s.flying || !stop) return { state: s };
    const seen = s.seen.includes(stop.id) ? s.seen : [...s.seen, stop.id];
    return { state: { ...s, flying: false, seen } };
  }
  if (id.startsWith('read:'))
    return { state: argOf(id) === s.flight.seq ? onward(layer, s, runs) : s };
  if (id.startsWith('q:')) {
    const stop = stops[s.at];
    return { state: stop ? { ...s, qi: { ...s.qi, [stop.id]: Math.max(0, argOf(id)) } } : s };
  }
  switch (id) {
    case 'close':
      return { state: { ...s, card: false, auto: false, mediaFull: false } };
    case 'mediaFull':
      return { state: { ...s, mediaFull: !s.mediaFull } };
    case 'listen':
      // Tự bấm "Nghe" hay phát video: tự tham quan dừng.
      return { state: s.auto ? { ...s, auto: false } : s };
    case 'orbitOff':
      return { state: s.orbit ? { ...s, orbit: false } : s };
  }
  const cmd = commands(layer, s).find((c) => c.id === id);
  if (!cmd || cmd.disabled || cmd.counter) return { state: s };
  switch (id) {
    case 'auto':
      return { state: toggleAuto(layer, s, runs) };
    case 'prev':
    case 'next':
      return { state: openStop(layer, s, s.at + (id === 'next' ? 1 : -1), false) };
    case 'home':
      return { state: toOverview(s) };
    case 'three':
      return {
        state: {
          ...s,
          three: !s.three,
          orbit: false,
          // Đang bay thì bay lại tới điểm đó theo chế độ mới.
          flight: flyTo(s, s.flying ? 'stop' : 'tilt'),
        },
      };
    case 'orbit':
      return { state: { ...s, orbit: !s.orbit, auto: false, flying: false } };
    case 'names':
      return { state: { ...s, names: !s.names } };
    case 'reveal':
      return { state: { ...s, reveal: !s.reveal } };
    case 'retry':
      return {
        state: { ...toOverview(s), reveal: false, seen: [], qi: {} },
        resetQuiz: cardIds(layer),
      };
    case 'smaller':
      return { state: { ...s, zoom: Math.max(ZOOM_MIN, s.zoom - ZOOM_STEP) } };
    case 'bigger':
      return { state: { ...s, zoom: Math.min(ZOOM_MAX, s.zoom + ZOOM_STEP) } };
    case 'normal':
      return { state: { ...s, zoom: 100 } };
    default:
      return { state: s };
  }
}

export const MAP_TOUR_FRAME: FrameKind<TourState> = {
  initial: TOUR_INITIAL,
  // Quiz Card của điểm không vẽ trên slide: thẻ nội dung vẽ câu của nó.
  layer: (_course, layer, s, _narrow, runs = {}) => {
    const stage = layer.objects.find((o) => o.id === TOUR_IDS.stage)!;
    const done = configOf(layer)
      .stops.filter((x) => stopDone(layer, s, runs, x))
      .map((x) => x.id);
    return {
      ...layer,
      objects: [{ ...stage, config: { ...stage.config, live: { ...s, done } } }],
    };
  },
  // "Trang" là điểm: Page Up / Page Down đi điểm trước, sau.
  pages: (layer, s) => ({ page: s.at, count: configOf(layer).stops.length }),
  goPage: (s, page) => ({
    ...s,
    at: page,
    card: true,
    auto: false,
    flying: true,
    flight: flyTo(s, 'stop'),
    orbit: false,
    mediaFull: false,
  }),
  noPager: true,
  subtitle: (layer, s, runs) => {
    const stops = configOf(layer).stops;
    const quizzes = stops.filter((x) => x.quiz);
    const done = quizzes.filter((x) => answered(layer, x.id, runs)).length;
    return `Đã xem ${s.seen.length}/${stops.length} · Quiz ${done}/${quizzes.length}`;
  },
  commands: (layer, s) => commands(layer, s),
  run: (layer, s, id, _narrow, runs) => runTour(layer, s, id, runs),
  empty: () => false,
  mask: () => ({ all: false, opened: [] }),
  openMask: (s) => s,
  zoom: (s) => s.zoom / 100,
  picture: () => null,
  reveal: (s, layer) => (s.reveal && layer ? cardIds(layer) : []),
  // Lùi từng lớp: media toàn màn hình, thẻ.
  escape: (s) =>
    s.mediaFull ? { ...s, mediaFull: false } : s.card ? { ...s, card: false, auto: false } : null,
};
