// Khung tương tác Ảnh (SPEC §11.7 "Ảnh tương tác"): từ dữ liệu của một mục Hình ảnh dựng course tạm trong bộ nhớ
// chạy bằng trình dạy. Một đối tượng `imageStage` (ảnh thu phóng kèm icon); mỗi icon Quiz có câu là một Quiz Card
// ẩn, hiện trong popup như Video; khung nổi Thông tin, Map vẽ từ dữ liệu của icon.
import { newCourse } from '../../core/courseOps';
import type { AudioQuestion } from '../../core/audioKit';
import { readImage, type ImageInteractive, type PinFile, type PinKind } from '../../core/imageKit';
import type { MapBox, MapPoint } from '../../core/mapKit';
import type { Course, Layer, Obj, Theme } from '../../core/types';
import type { QuizData } from '../card/quiz';
import type { StagePin } from '../PinStage';
import { AUDIO_DENSITY, quizData, TOP, ZOOM_MAX, ZOOM_MIN, ZOOM_STEP } from './audioFrame';
import type { FrameCommand, FrameKind, QuizRuns } from './types';

export const IMAGE_IDS = { stage: 'im_stage' } as const;
/** Id Quiz Card của một icon Quiz (thẻ ẩn; popup chỉ hiện thẻ này). */
export const pinCardId = (pin: string) => `im_quiz_${pin}`;

export interface ImageSource {
  id: string;
  title: string;
  imageUrl: string;
  /** Tỉ lệ rộng / cao của ảnh; chưa biết thì 4:3. */
  ratio?: number;
  /** Đường đọc tệp của icon. */
  fileUrl: (file: PinFile) => string;
  /** Địa chỉ kiểu bản đồ do Admin đặt; vắng mặt = nguồn mặc định. */
  mapUrl?: string | null;
  data: ImageInteractive;
}

/** Nội dung khung nổi của một icon. */
export interface PinContent {
  title?: string;
  content?: string;
  image?: string;
  video?: string;
  youtube?: string;
  audio?: string;
  view?: MapBox | null;
  marker?: MapPoint | null;
}

/** Phần khung đặt vào `config` của đối tượng `imageStage`. */
export interface ImageStageConfig {
  src: string;
  ratio: number;
  /** Mọi icon của ảnh (dữ liệu gốc). */
  all: StagePin[];
  contents: Record<string, PinContent>;
  mapUrl: string | null;
  /** Icon đang hiện (đã lọc theo menu, có dấu ✓). */
  pins?: StagePin[];
  names?: boolean;
  /** Đổi giá trị thì ảnh về 100 %. */
  fit?: number;
  /** Icon đang mở khung nổi. */
  open?: string | null;
  progress?: string;
}

/** Quiz của một icon: từng câu, đáp án 2 cột, không hiện dòng điểm và lượt (theo bản phác). */
function pinQuiz(questions: AudioQuestion[]): QuizData {
  const base = quizData(questions);
  return {
    ...base,
    pages: 'one',
    optView: { layout: 'row', cols: 2 },
    parts: { ...base.parts, score: false },
  };
}

/** Course tạm của một mục Hình ảnh: một slide, một layer nền. */
export function imageCourse(src: ImageSource, theme: Theme): Course {
  const data = readImage(JSON.stringify(src.data));
  const course = newCourse(src.title || 'Ảnh', '16:9', theme);
  course.id = src.id;
  const slide = course.scenes[0].slides[0];
  slide.id = 'im_slide';
  slide.name = src.title || 'Ảnh';
  course.library = {
    im_picture: { name: src.title || 'Ảnh', type: 'image', src: src.imageUrl },
  };
  const asset = (id: string, type: 'image' | 'video' | 'audio', file: PinFile) => {
    course.library[id] = { name: file.name, type, src: src.fileUrl(file) };
    return `asset:${id}`;
  };
  const contents: Record<string, PinContent> = {};
  data.pins.forEach((p, i) => {
    if (p.info) {
      const m = p.info.media;
      contents[p.id] = {
        title: p.info.title,
        content: p.info.content,
        ...(m?.type === 'youtube' ? { youtube: m.url } : {}),
        ...(m && m.type !== 'youtube' ? { [m.type]: asset(`im_m_${i}`, m.type, m.file) } : {}),
        ...(p.info.audio ? { audio: asset(`im_a_${i}`, 'audio', p.info.audio.file) } : {}),
      };
    } else if (p.map) contents[p.id] = { view: p.map.view, marker: p.map.marker ?? null };
  });
  const config: ImageStageConfig = {
    src: 'asset:im_picture',
    ratio: src.ratio && src.ratio > 0 ? src.ratio : 4 / 3,
    all: data.pins.map((p, i) => ({
      id: p.id,
      kind: p.kind,
      no: i + 1,
      x: p.x,
      y: p.y,
      name: p.name,
    })),
    contents,
    mapUrl: src.mapUrl ?? null,
  };
  const box = (id: string, type: Obj['type'], name: string, extra: Partial<Obj>): Obj => ({
    id,
    type,
    name,
    x: 40,
    y: TOP,
    w: 1840,
    h: 1080 - 40 - TOP,
    ...extra,
  });
  const objects: Obj[] = [
    box(IMAGE_IDS.stage, 'imageStage', 'Ảnh', {
      config: config as unknown as Record<string, unknown>,
    }),
  ];
  for (const p of data.pins) {
    const questions = (data.quiz ?? []).filter((q) => q.pin === p.id);
    if (p.kind !== 'quiz' || !questions.length) continue;
    objects.push(
      box(pinCardId(p.id), 'quizCard', p.name || 'Quiz', {
        quiz: pinQuiz(questions) as unknown as Record<string, unknown>,
        config: { inFrame: true },
      }),
    );
  }
  slide.layers[0].density = AUDIO_DENSITY;
  slide.layers[0].objects = objects;
  return course;
}

// ---------- Trạng thái khi dạy (không lưu, mở lại về mặc định) ----------

export interface ImageState {
  info: boolean;
  quiz: boolean;
  map: boolean;
  names: boolean;
  reveal: boolean;
  /** Cỡ chữ trong khung nổi (%). */
  zoom: number;
  /** Số lần "Đặt lại thu phóng". */
  fit: number;
  seen: string[];
  open: string | null;
  /** Ảnh / video trong khung nổi đang toàn màn hình. */
  mediaFull: boolean;
  mapFull: boolean;
}

export const IMAGE_INITIAL: ImageState = {
  info: true,
  quiz: true,
  map: true,
  names: false,
  reveal: false,
  zoom: 100,
  fit: 0,
  seen: [],
  open: null,
  mediaFull: false,
  mapFull: false,
};

const configOf = (layer: Layer) =>
  layer.objects.find((o) => o.id === IMAGE_IDS.stage)!.config as unknown as ImageStageConfig;
const cardOf = (layer: Layer, pin: string) => layer.objects.find((o) => o.id === pinCardId(pin));
const cardIds = (layer: Layer) =>
  layer.objects.filter((o) => o.type === 'quizCard').map((o) => o.id);

/** Icon Quiz đã làm hết câu. */
function answered(layer: Layer, pin: string, runs: QuizRuns) {
  const card = cardOf(layer, pin);
  const list = (card?.quiz as { questions?: { id: string }[] } | undefined)?.questions ?? [];
  return !!list.length && list.every((q) => runs[card!.id]?.qs[q.id]?.done);
}

/** Icon đã xem hoặc đã làm, và số đếm ở hàng chân. */
export function imageProgress(layer: Layer, s: ImageState, runs: QuizRuns) {
  const done = (p: StagePin) =>
    p.kind === 'quiz' ? answered(layer, p.id, runs) : s.seen.includes(p.id);
  const all = configOf(layer).all;
  const views = all.filter((p) => p.kind !== 'quiz');
  const quizzes = all.filter((p) => p.kind === 'quiz' && cardOf(layer, p.id));
  return {
    done,
    text: `Đã xem ${views.filter(done).length}/${views.length} · Quiz ${quizzes.filter(done).length}/${quizzes.length}`,
  };
}

function stageObject(layer: Layer, s: ImageState, runs: QuizRuns): Obj {
  const o = layer.objects.find((x) => x.id === IMAGE_IDS.stage)!;
  const p = imageProgress(layer, s, runs);
  return {
    ...o,
    config: {
      ...o.config,
      pins: configOf(layer)
        .all.filter((x) => s[x.kind])
        .map((x) => ({ ...x, done: p.done(x) })),
      names: s.names,
      fit: s.fit,
      open: s.open,
      progress: p.text,
    },
  };
}

function commands(layer: Layer, s: ImageState): FrameCommand[] {
  const all = configOf(layer).all;
  const quizzes = cardIds(layer).length > 0;
  const has = (k: PinKind) => all.some((p) => p.kind === k);
  const kind = (id: PinKind, label: string, icon: string): FrameCommand => ({
    id,
    label,
    icon,
    group: 'show',
    active: has(id) && s[id],
    disabled: !has(id),
  });
  return [
    kind('info', 'Icon Thông tin', 'pininfo'),
    kind('quiz', 'Icon Quiz', 'quiz'),
    kind('map', 'Icon Map', 'pinmap'),
    {
      id: 'names',
      label: 'Tên icon',
      icon: 'nametag',
      group: 'show',
      active: all.length > 0 && s.names,
      disabled: !all.length,
    },
    {
      id: 'reveal',
      label: 'Hiện đáp án',
      icon: 'bulb',
      group: 'task',
      active: s.reveal,
      disabled: !quizzes,
    },
    { id: 'retry', label: 'Làm lại', icon: 'replay', group: 'task', disabled: !all.length },
    { id: 'fit', label: 'Đặt lại thu phóng', icon: 'fit', group: 'view' },
    {
      id: 'smaller',
      label: 'A−',
      group: 'zoom',
      title: 'Chữ nhỏ hơn',
      disabled: !all.length || s.zoom <= ZOOM_MIN,
    },
    {
      id: 'normal',
      label: 'A',
      group: 'zoom',
      title: `Cỡ chữ mặc định (đang ${s.zoom} %)`,
      disabled: !all.length || s.zoom === 100,
    },
    {
      id: 'bigger',
      label: 'A+',
      group: 'zoom',
      title: 'Chữ lớn hơn',
      disabled: !all.length || s.zoom >= ZOOM_MAX,
    },
  ];
}

const CLOSED = { open: null, mediaFull: false, mapFull: false } as const;

export function runImage(
  layer: Layer,
  s: ImageState,
  id: string,
): ReturnType<FrameKind<ImageState>['run']> & { state: ImageState } {
  // Lệnh từ đối tượng và khung nổi (không nằm ở menu).
  if (id.startsWith('open:')) {
    const pin = configOf(layer).all.find((p) => p.id === id.slice(5));
    if (!pin) return { state: s };
    const viewed = pin.kind !== 'quiz' && !s.seen.includes(pin.id);
    return {
      state: {
        ...s,
        ...CLOSED,
        open: pin.id,
        seen: viewed ? [...s.seen, pin.id] : s.seen,
      },
    };
  }
  if (id === 'close') return { state: { ...s, ...CLOSED } };
  if (id === 'mediaFull') return { state: { ...s, mediaFull: !s.mediaFull } };
  if (id === 'mapFull') return { state: { ...s, mapFull: !s.mapFull } };
  const cmd = commands(layer, s).find((c) => c.id === id);
  if (!cmd || cmd.disabled) return { state: s };
  switch (id) {
    case 'info':
    case 'quiz':
    case 'map':
    case 'names':
      return { state: { ...s, [id]: !s[id] } };
    case 'reveal':
      return { state: { ...s, reveal: !s.reveal } };
    case 'retry':
      return { state: { ...s, ...CLOSED, reveal: false, seen: [] }, resetQuiz: cardIds(layer) };
    case 'fit':
      return { state: { ...s, fit: s.fit + 1 } };
    case 'smaller':
      return { state: { ...s, zoom: Math.max(ZOOM_MIN, s.zoom - ZOOM_STEP) } };
    case 'bigger':
      return { state: { ...s, zoom: Math.min(ZOOM_MAX, s.zoom + ZOOM_STEP) } };
    default:
      return { state: { ...s, zoom: 100 } };
  }
}

export const IMAGE_FRAME: FrameKind<ImageState> = {
  initial: IMAGE_INITIAL,
  // Thẻ của icon Quiz không vẽ trên slide: chỉ hiện trong popup.
  layer: (_course, layer, s, _narrow, runs = {}) => ({
    ...layer,
    objects: [stageObject(layer, s, runs)],
  }),
  pages: () => ({ page: 0, count: 1 }),
  goPage: (s) => s,
  commands: (layer, s) => commands(layer, s),
  run: (layer, s, id) => runImage(layer, s, id),
  empty: () => false,
  mask: () => ({ all: false, opened: [] }),
  openMask: (s) => s,
  zoom: (s) => s.zoom / 100,
  picture: () => null,
  reveal: (s, layer) => (s.reveal && layer ? cardIds(layer) : []),
  popup: (layer, s) => {
    const card = s.open ? cardOf(layer, s.open) : undefined;
    if (!card) return null;
    const pin = configOf(layer).all.find((p) => p.id === s.open)!;
    return { key: pin.id, title: pin.name || `Quiz ${pin.no}`, card, at: 0, titled: true };
  },
  pinPopup: (layer, s) => {
    // Icon Quiz đã có câu thì dùng popup câu hỏi.
    if (!s.open || cardOf(layer, s.open)) return null;
    const config = configOf(layer);
    const pin = config.all.find((p) => p.id === s.open);
    return pin
      ? {
          id: pin.id,
          kind: pin.kind,
          name: pin.name,
          content: config.contents[pin.id] ?? {},
          mapUrl: config.mapUrl,
          mediaFull: s.mediaFull,
          mapFull: s.mapFull,
        }
      : null;
  },
  // Lùi từng lớp: media toàn màn hình, bản đồ toàn màn hình, đóng khung.
  escape: (s) =>
    s.mediaFull
      ? { ...s, mediaFull: false }
      : s.mapFull
        ? { ...s, mapFull: false }
        : s.open
          ? { ...s, ...CLOSED }
          : null,
};
