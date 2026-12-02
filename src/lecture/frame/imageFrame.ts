// Khung tương tác Ảnh (SPEC §11.7 "Ảnh tương tác"): từ dữ liệu của một mục Hình ảnh dựng course tạm trong bộ nhớ
// chạy bằng trình dạy. Một đối tượng `imageStage` (ảnh vừa ngang khung kèm icon đứng yên) cho tối đa 5 ảnh; mỗi icon
// Quiz có câu là một Quiz Card ẩn một câu, hiện trong popup; khung nổi Info, Audio, Map vẽ từ dữ liệu của icon.
import { AUDIO_MIN_OPTIONS, questionError, type AudioQuestion } from '../../core/audioKit';
import { newCourse } from '../../core/courseOps';
import type { Framing } from '../../core/imageFraming';
import { readImage, type PinFile } from '../../core/imageKit';
import { isSet, pinNo, upgradeImage, type StoredImage } from '../../core/imageSet';
import type { MapBox, MapPoint } from '../../core/mapKit';
import type { Course, Layer, Obj, ScriptLine, Theme } from '../../core/types';
import type { QuizData } from '../card/quiz';
import type { SetStagePin } from '../SetStage';
import { AUDIO_DENSITY, BOTTOM, quizData, TOP, ZOOM_MAX, ZOOM_MIN, ZOOM_STEP } from './audioFrame';
import type { FrameCommand, FrameKind, QuizRuns } from './types';

export const IMAGE_IDS = { stage: 'im_stage' } as const;
/** Id Quiz Card của một icon Quiz (thẻ ẩn; popup chỉ hiện thẻ này). */
export const pinCardId = (pin: string) => `im_quiz_${pin}`;

export interface ImageSource {
  id: string;
  title: string;
  /** Ảnh 1 (tệp chính của mục). */
  imageUrl: string;
  /** Tỉ lệ rộng / cao của ảnh 1; cần để đổi bài cũ. Chưa biết thì 4:3. */
  ratio?: number;
  /** Đường đọc tệp của icon và của ảnh 2 trở đi. */
  fileUrl: (file: PinFile) => string;
  /** Địa chỉ kiểu bản đồ do Admin đặt; vắng mặt = nguồn mặc định. */
  mapUrl?: string | null;
  data: StoredImage;
}

/** Nội dung khung nổi của một icon. */
export interface PinContent {
  title?: string;
  content?: string;
  image?: string;
  /** Khung đã lưu của ảnh trong thẻ Info. */
  crop?: Framing;
  video?: string;
  youtube?: string;
  audio?: string;
  /** Dòng có mốc giờ của icon Audio. */
  lines?: ScriptLine[];
  view?: MapBox | null;
  marker?: MapPoint | null;
  /** Nước được tô đường biên (mã hai chữ). */
  country?: string | null;
}

export interface StagePicture {
  src: string;
  ratio?: number;
  crop?: Framing;
  pins: SetStagePin[];
}

/** Phần khung đặt vào `config` của đối tượng `imageStage`. */
export interface ImageStageConfig {
  images: StagePicture[];
  contents: Record<string, PinContent>;
  mapUrl: string | null;
  /** Ảnh đang xem (từ 0). */
  at?: number;
  /** Icon đang hiện (kèm dấu ✓). */
  pins?: SetStagePin[];
  names?: boolean;
  /** Đổi giá trị thì ảnh về khung đã lưu. */
  fit?: number;
  /** Icon đang mở khung nổi. */
  open?: string | null;
}

/** Quiz một câu của một icon: đáp án một cột, không hiện dòng điểm và lượt. */
function pinQuiz(question: AudioQuestion): QuizData {
  const base = quizData([question]);
  return {
    ...base,
    pages: 'one',
    optView: { layout: 'row', cols: 1 },
    parts: { ...base.parts, score: false },
  };
}

/** Course tạm của một mục Hình ảnh: một slide, một layer nền. */
export function imageCourse(src: ImageSource, theme: Theme): Course {
  // Bài cũ đọc qua phép kiểm rồi đổi; bản `v:2` dùng thẳng (máy chủ đã kiểm, màn sửa có thể đang gõ dở).
  const data = isSet(src.data)
    ? src.data
    : upgradeImage(readImage(JSON.stringify(src.data)), src.ratio ?? 4 / 3);
  const course = newCourse(src.title || 'Ảnh', '16:9', theme);
  course.id = src.id;
  const slide = course.scenes[0].slides[0];
  slide.id = 'im_slide';
  slide.name = src.title || 'Ảnh';
  course.library = {};
  const asset = (id: string, type: 'image' | 'video' | 'audio', name: string, url: string) => {
    course.library[id] = { name, type, src: url };
    return `asset:${id}`;
  };
  const file = (id: string, type: 'image' | 'video' | 'audio', f: PinFile) =>
    asset(id, type, f.name, src.fileUrl(f));
  /** Câu đủ của một icon (câu dở thì coi như chưa có). */
  const questionOf = (pin: string) => {
    const q = data.quiz?.find((x) => x.pin === pin);
    return q && !questionError(q, AUDIO_MIN_OPTIONS) ? q : null;
  };
  const contents: Record<string, PinContent> = {};
  const images: StagePicture[] = [];
  const cards: Obj[] = [];
  const box = (id: string, type: Obj['type'], name: string, extra: Partial<Obj>): Obj => ({
    id,
    type,
    name,
    x: 40,
    y: TOP,
    w: 1840,
    h: BOTTOM - TOP,
    ...extra,
  });
  // Thẻ ảnh chưa có tệp (bản đang sửa) thì không hiện khi dạy.
  const shown = data.images.filter((m, i) => !i || m.file);
  shown.forEach((m, i) => {
    const picture: StagePicture = {
      src: i
        ? file(`im_picture_${i}`, 'image', m.file!)
        : asset('im_picture', 'image', src.title || 'Ảnh', src.imageUrl),
      ...(i ? {} : { ratio: src.ratio }),
      ...(m.crop ? { crop: m.crop } : {}),
      pins: [],
    };
    const quizzes = m.pins.filter((p) => p.kind === 'quiz' && questionOf(p.id));
    for (const p of m.pins) {
      const key = `${i}_${picture.pins.length}`;
      picture.pins.push({
        id: p.id,
        kind: p.kind,
        no: pinNo(data, p.id),
        x: p.x,
        y: p.y,
        name: p.name,
      });
      if (p.info) {
        const media = p.info.media;
        contents[p.id] = {
          title: p.info.title,
          content: p.info.content,
          ...(media?.type === 'youtube' ? { youtube: media.url } : {}),
          ...(media && media.type !== 'youtube'
            ? { [media.type]: file(`im_m_${key}`, media.type, media.file) }
            : {}),
          ...(p.crop ? { crop: p.crop } : {}),
          ...(p.info.audio ? { audio: file(`im_a_${key}`, 'audio', p.info.audio.file) } : {}),
        };
      } else if (p.sound) {
        contents[p.id] = {
          ...(p.sound.file ? { audio: file(`im_s_${key}`, 'audio', p.sound.file) } : {}),
          lines: p.sound.lines,
        };
      } else if (p.map) {
        const { view, marker = null, country = null } = p.map;
        contents[p.id] = { view, marker, country };
      }
      const question = p.kind === 'quiz' ? questionOf(p.id) : null;
      if (!question) continue;
      const at = quizzes.findIndex((x) => x.id === p.id);
      cards.push(
        box(pinCardId(p.id), 'quizCard', `Q${pinNo(data, p.id)}`, {
          quiz: pinQuiz(question) as unknown as Record<string, unknown>,
          config: {
            inFrame: true,
            qno: pinNo(data, p.id),
            ...(quizzes.length > 1
              ? { nav: { prev: quizzes[at - 1]?.id, next: quizzes[at + 1]?.id } }
              : {}),
          },
        }),
      );
    }
    images.push(picture);
  });
  const config: ImageStageConfig = { images, contents, mapUrl: src.mapUrl ?? null };
  slide.layers[0].density = AUDIO_DENSITY;
  slide.layers[0].objects = [
    box(IMAGE_IDS.stage, 'imageStage', 'Ảnh', {
      config: config as unknown as Record<string, unknown>,
    }),
    ...cards,
  ];
  return course;
}

// ---------- Trạng thái khi dạy (không lưu, mở lại về mặc định) ----------

export interface ImageState {
  /** Ảnh đang xem (từ 0). */
  at: number;
  names: boolean;
  reveal: boolean;
  /** Cỡ chữ trong khung nổi (%). */
  zoom: number;
  /** Số lần "Đặt lại thu phóng". */
  fit: number;
  /** Ảnh đang khác khung đã lưu. */
  moved: boolean;
  seen: string[];
  open: string | null;
  /** Ảnh / video trong khung nổi đang toàn màn hình. */
  mediaFull: boolean;
  mapFull: boolean;
}

export const IMAGE_INITIAL: ImageState = {
  at: 0,
  names: false,
  reveal: false,
  zoom: 100,
  fit: 0,
  moved: false,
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
const allPins = (layer: Layer) => configOf(layer).images.flatMap((m) => m.pins);

/** Icon Quiz đã làm xong câu. */
function answered(layer: Layer, pin: string, runs: QuizRuns) {
  const card = cardOf(layer, pin);
  const list = (card?.quiz as { questions?: { id: string }[] } | undefined)?.questions ?? [];
  return !!list.length && list.every((q) => runs[card!.id]?.qs[q.id]?.done);
}

/** Icon đã xem (Info, Audio, Map) hoặc đã làm xong câu (Quiz): hiện dấu ✓. */
const isDone = (layer: Layer, s: ImageState, runs: QuizRuns, p: SetStagePin) =>
  p.kind === 'quiz' ? answered(layer, p.id, runs) : s.seen.includes(p.id);

function stageObject(layer: Layer, s: ImageState, runs: QuizRuns): Obj {
  const o = layer.objects.find((x) => x.id === IMAGE_IDS.stage)!;
  const images = configOf(layer).images;
  const at = Math.min(s.at, images.length - 1);
  return {
    ...o,
    config: {
      ...o.config,
      at,
      pins: images[at].pins.map((x) => ({ ...x, done: isDone(layer, s, runs, x) })),
      names: s.names,
      fit: s.fit,
      open: s.open,
    },
  };
}

function commands(layer: Layer, s: ImageState): FrameCommand[] {
  const count = configOf(layer).images.length;
  const any = allPins(layer).length > 0;
  return [
    ...(count > 1
      ? Array.from({ length: count }, (_, i) => ({
          id: `img:${i}`,
          label: String(i + 1),
          title: `Ảnh ${i + 1}`,
          group: 'image',
          active: s.at === i,
        }))
      : []),
    {
      id: 'names',
      label: 'Label',
      title: 'Hiện tên icon',
      group: 'show',
      active: any && s.names,
      disabled: !any,
    },
    {
      id: 'reveal',
      label: 'Hiện đáp án',
      icon: 'bulb',
      group: 'task',
      active: s.reveal,
      disabled: !cardIds(layer).length,
    },
    { id: 'retry', label: 'Làm lại', icon: 'replay', group: 'task', disabled: !any },
    { id: 'fit', label: 'Đặt lại thu phóng', icon: 'fit', group: 'task', disabled: !s.moved },
    {
      id: 'smaller',
      label: 'A−',
      group: 'zoom',
      title: 'Chữ nhỏ hơn',
      disabled: !any || s.zoom <= ZOOM_MIN,
    },
    {
      id: 'normal',
      label: 'A',
      group: 'zoom',
      title: `Cỡ chữ mặc định (đang ${s.zoom} %)`,
      disabled: !any || s.zoom === 100,
    },
    {
      id: 'bigger',
      label: 'A+',
      group: 'zoom',
      title: 'Chữ lớn hơn',
      disabled: !any || s.zoom >= ZOOM_MAX,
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
    const pin = allPins(layer).find((p) => p.id === id.slice(5));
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
  if (id.startsWith('moved:')) {
    const moved = id === 'moved:1';
    return { state: moved === s.moved ? s : { ...s, moved } };
  }
  if (id === 'close') return { state: { ...s, ...CLOSED } };
  if (id === 'mediaFull') return { state: { ...s, mediaFull: !s.mediaFull } };
  if (id === 'mapFull') return { state: { ...s, mapFull: !s.mapFull } };
  const cmd = commands(layer, s).find((c) => c.id === id);
  if (!cmd || cmd.disabled) return { state: s };
  if (id.startsWith('img:'))
    return { state: { ...s, ...CLOSED, at: Number(id.slice(4)), moved: false } };
  switch (id) {
    case 'names':
      return { state: { ...s, names: !s.names } };
    case 'reveal':
      return { state: { ...s, reveal: !s.reveal } };
    case 'retry':
      return { state: { ...s, ...CLOSED, reveal: false, seen: [] }, resetQuiz: cardIds(layer) };
    case 'fit':
      return { state: { ...s, fit: s.fit + 1, moved: false } };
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
    return { key: s.open!, title: '', label: card.name, card, at: 0, titled: true };
  },
  pinPopup: (layer, s) => {
    // Icon Quiz đã có câu thì dùng popup câu hỏi.
    if (!s.open || cardOf(layer, s.open)) return null;
    const config = configOf(layer);
    const pin = allPins(layer).find((p) => p.id === s.open);
    return pin
      ? {
          id: pin.id,
          kind: pin.kind,
          name: pin.name || (pin.kind === 'audio' ? `Audio ${pin.no}` : ''),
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
