// Khung tương tác Video (SPEC §11.7): từ dữ liệu của một mục Video dựng course tạm trong bộ nhớ chạy bằng trình
// dạy. Hai kiểu quiz: Quiz trên video (một màn, mốc dừng, icon số, popup) và Quiz riêng (Lần lượt / Chung màn).
// Bố cục chỉ đổi vị trí, ẩn / hiện trên bản vẽ nên video đang phát và câu đã chọn giữ nguyên.
import { newCourse } from '../../core/courseOps';
import { hasMarks } from '../../core/scriptMask';
import type { Course, Layer, Obj, Theme } from '../../core/types';
import {
  cueGroups,
  defaultPos,
  readVideo,
  type QuizMode,
  type VideoInteractive,
} from '../../core/videoKit';
import type { StageConfig } from '../StageVideo';
import {
  AUDIO_DENSITY,
  BAR_H,
  BAR_Y,
  GAP,
  HALF_W,
  PAGER_W,
  quizData,
  TOP,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
} from './audioFrame';
import type { FrameClock, FrameCommand, FrameKind, FrameRect, QuizRuns } from './types';

export const VIDEO_IDS = {
  video: 'vd_video',
  script: 'vd_script',
  quiz: 'vd_quiz',
  bar: 'vd_bar',
} as const;
/** Tài nguyên video trong course tạm. */
export const VIDEO_REF = 'asset:vd_media';
/** Id Quiz Card của một mốc (thẻ ẩn; popup chỉ hiện thẻ này). */
export const cueCardId = (cue: string) => `vd_cue_${cue}`;

export interface VideoSource {
  id: string;
  title: string;
  videoUrl: string;
  coverUrl?: string | null;
  /** Tỉ lệ rộng / cao của video; chưa biết thì 16:9. */
  ratio?: number;
  data: VideoInteractive;
}

/** Mốc có câu (mốc chưa có câu không hiện, không dừng). Lưu ở `config.cues` của thanh phát. */
interface FrameCue {
  id: string;
  no: number;
  t: number;
  questions: { id: string; x: number; y: number }[];
}

/** Course tạm của một mục Video: một slide, một layer nền. */
export function videoCourse(src: VideoSource, theme: Theme): Course {
  const data = readVideo(JSON.stringify(src.data));
  const course = newCourse(src.title || 'Video', '16:9', theme);
  course.id = src.id;
  const slide = course.scenes[0].slides[0];
  slide.id = 'vd_slide';
  slide.name = src.title || 'Video';
  // Chỗ ngắt phụ đề đi theo đối tượng video; script của tài nguyên giữ dạng chung.
  const script = data.script
    ? {
        ...data.script,
        lines: data.script.lines.map(({ t0, t1, html }) => ({ t0, t1, html })),
      }
    : null;
  course.library = {
    vd_media: {
      name: src.title || 'Video',
      type: 'video',
      src: src.videoUrl,
      ...(script ? { script } : {}),
    },
    ...(src.coverUrl
      ? { vd_cover: { name: data.cover?.name ?? 'Ảnh bìa', type: 'image', src: src.coverUrl } }
      : {}),
  };
  const box = (id: string, type: Obj['type'], name: string, extra: Partial<Obj>): Obj => ({
    id,
    type,
    name,
    x: 40,
    y: 40,
    w: 400,
    h: 225,
    ...extra,
  });
  const ratio = src.ratio && src.ratio > 0 ? src.ratio : 16 / 9;
  const timed = !!data.script?.lines.some((l) => l.t1 > l.t0);
  const stage: StageConfig = {
    src: VIDEO_REF,
    ...(src.coverUrl ? { poster: 'asset:vd_cover' } : {}),
    ...(timed ? { breaks: data.script!.lines.map((l) => l.cc ?? null) } : {}),
  };
  const objects: Obj[] = [
    box(VIDEO_IDS.video, 'stageVideo', 'Video', {
      config: { ...stage, ratio, mode: data.quizMode, timed },
    }),
  ];
  if (data.script) {
    const masks = data.script.lines.some((l) => hasMarks(l.html));
    objects.push(
      box(VIDEO_IDS.script, 'script', 'Script', {
        // `plain`: nằm trong khung chung với video, không tự vẽ nền.
        config: { src: VIDEO_REF, plain: true, ...(masks ? { masks } : {}) },
      }),
    );
  }
  const card = (id: string, name: string, quiz: object) =>
    box(id, 'quizCard', name, {
      quiz: quiz as Record<string, unknown>,
      config: { inFrame: true },
    });
  const cues: FrameCue[] = [];
  if (data.quizMode === 'separate') {
    if (data.quiz?.length) objects.push(card(VIDEO_IDS.quiz, 'Quiz', quizData(data.quiz)));
  } else {
    for (const g of cueGroups(data).filter((x) => x.questions.length)) {
      // Số mốc đánh theo các mốc đang hiện.
      const no = cues.length + 1;
      cues.push({
        id: g.cue.id,
        no,
        t: g.cue.t,
        questions: g.questions.map((q, k) => ({
          id: q.id,
          ...(q.pos ?? defaultPos(k, g.questions.length)),
        })),
      });
      objects.push(
        card(cueCardId(g.cue.id), `Mốc ${no}`, { ...quizData(g.questions), pages: 'one' }),
      );
    }
  }
  objects.push(
    box(VIDEO_IDS.bar, 'audioBar', 'Thanh phát', { config: { src: VIDEO_REF, frameCues: cues } }),
  );
  slide.layers[0].density = AUDIO_DENSITY;
  slide.layers[0].objects = layoutVideo(objects, VIDEO_INITIAL, false, {}, true);
  return course;
}

// ---------- Trạng thái khi dạy (không lưu, mở lại về mặc định) ----------

export interface VideoState {
  script: boolean;
  cc: boolean;
  /** Quiz trên video: dừng ở mốc. */
  stop: boolean;
  /** Quiz riêng: hiện quiz. */
  quiz: boolean;
  split: boolean;
  page: number;
  oneByOne: boolean;
  zoom: number;
  reveal: boolean;
  mask: boolean;
  opened: string[];
  /** Phóng to video. */
  full: boolean;
  /** Đang dừng ở mốc này. */
  cue: string | null;
  /** Popup đang mở: câu thứ `at` của mốc đang dừng. */
  pop: number | null;
  /** Mốc vừa dừng: không dừng lại ngay khi chạy tiếp. */
  passed: string | null;
}

export const VIDEO_INITIAL: VideoState = {
  script: false,
  cc: false,
  stop: true,
  quiz: false,
  split: false,
  page: 0,
  oneByOne: true,
  zoom: 100,
  reveal: false,
  mask: false,
  opened: [],
  full: false,
  cue: null,
  pop: null,
  passed: null,
};

const find = (objs: Obj[], id: string) => objs.find((o) => o.id === id);
const modeOf = (objs: Obj[]) =>
  (find(objs, VIDEO_IDS.video)?.config?.mode as QuizMode | undefined) ?? 'cue';
const cuesOf = (objs: Obj[]) =>
  (find(objs, VIDEO_IDS.bar)?.config?.frameCues as FrameCue[] | undefined) ?? [];

function facts(objs: Obj[], s: VideoState, narrow: boolean) {
  const mode = modeOf(objs);
  const cues = cuesOf(objs);
  const hasScript = !!find(objs, VIDEO_IDS.script);
  const timed = !!find(objs, VIDEO_IDS.video)?.config?.timed;
  const hasQuiz = mode === 'cue' ? cues.length > 0 : !!find(objs, VIDEO_IDS.quiz);
  const script = hasScript && s.script;
  const quiz = mode === 'separate' && hasQuiz && s.quiz;
  const split = s.split && !narrow && quiz;
  const pages = quiz && !split ? 2 : 1;
  const page = Math.min(Math.max(0, s.page), pages - 1);
  const marks = !!find(objs, VIDEO_IDS.script)?.config?.masks;
  const cue = mode === 'cue' ? (cues.find((c) => c.id === s.cue) ?? null) : null;
  return { mode, cues, cue, hasScript, hasQuiz, timed, script, quiz, split, pages, page, marks };
}

type Rect = FrameRect;
const W = 1920;
const H = 1080;
const M = 40;
const AREA: Rect = { x: M, y: TOP, w: W - M * 2, h: BAR_Y - TOP - 24 };
/** Lề trong của khung chứa video. */
const PAD = 24;
/** Khung video khi dưới còn script: rộng bằng cột một màn (trừ lề), tỉ lệ 16:9. */
export const VIDEO_W = HALF_W - PAD * 2;
export const VIDEO_H = 484;
/** Khe giữa video và script, lề dưới của script. */
const TEXT_GAP = 16;

/** Video nằm gọn trong `w` × `h`, giữ tỉ lệ. */
const fit = (w: number, h: number, ratio: number) => {
  const width = Math.min(w, h * ratio);
  return { w: width, h: width / ratio };
};

/**
 * Chỗ của từng phần theo bố cục (SPEC §11.8 "Vận hành: khung hiển thị"). `card`: khung chứa video và script
 * (khung dài, hoặc nửa trái ở Chung màn). Chỉ video thì video cao hết khung; có script thì video ở trên, script
 * dưới, trong cột rộng bằng một màn. Quiz tự là một khung.
 */
function places(objs: Obj[], s: VideoState, narrow: boolean) {
  const f = facts(objs, s, narrow);
  const ratio = Number(find(objs, VIDEO_IDS.video)?.config?.ratio) || 16 / 9;
  const at = new Map<string, Rect>();
  const quizPage = f.quiz && !f.split && f.page === 1;
  at.set(VIDEO_IDS.bar, {
    x: M,
    y: BAR_Y,
    w: W - M * 2 - (f.pages > 1 && !s.full ? PAGER_W + 24 : 0),
    h: BAR_H,
  });
  const card: Rect = f.split ? { ...AREA, w: HALF_W } : AREA;
  const x = card.x + (card.w - HALF_W) / 2 + PAD;
  const size = f.script
    ? fit(VIDEO_W, VIDEO_H, ratio)
    : fit(card.w - PAD * 2, card.h - PAD * 2, ratio);
  const video: Rect = {
    x: card.x + (card.w - size.w) / 2,
    y: f.script ? card.y + PAD : card.y + (card.h - size.h) / 2,
    ...size,
  };
  if (s.full) {
    const big = fit(W, H, ratio);
    at.set(VIDEO_IDS.video, { x: (W - big.w) / 2, y: (H - big.h) / 2, ...big });
  } else {
    // Video luôn có chỗ (trang quiz thì ẩn bằng `config.off`) nên vẫn giữ vị trí phát.
    at.set(VIDEO_IDS.video, video);
    if (!quizPage && f.script) {
      const y = video.y + size.h + TEXT_GAP;
      at.set(VIDEO_IDS.script, { x, y, w: VIDEO_W, h: card.y + card.h - TEXT_GAP - y });
    }
    if (f.split) at.set(VIDEO_IDS.quiz, { ...AREA, x: AREA.x + HALF_W + GAP, w: HALF_W });
    else if (quizPage) at.set(VIDEO_IDS.quiz, AREA);
  }
  return { f, at, quizPage, card: s.full || quizPage ? null : card };
}

/**
 * Các đối tượng với vị trí và trạng thái theo bố cục (hàm thuần). Video luôn có mặt (ẩn bằng `config.off`).
 * `keep`: giữ cả đối tượng đang ẩn (course tạm chứa sẵn mọi thành phần).
 */
export function layoutVideo(
  objs: Obj[],
  s: VideoState,
  narrow: boolean,
  runs: QuizRuns,
  keep = false,
): Obj[] {
  const { f, at, quizPage } = places(objs, s, narrow);
  const cue = f.cue;
  const run = cue ? runs[cueCardId(cue.id)] : undefined;
  const icons = cue && s.pop === null;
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
    if (o.id === VIDEO_IDS.video)
      placed.config = {
        ...o.config,
        off: quizPage && !s.full,
        // Phụ đề ẩn khi đang dừng ở mốc.
        cc: s.cc && f.timed && !cue,
        full: s.full,
        held: !!cue,
        // Popup đang mở thì ẩn lớp tối và icon (không cộng dồn hai lớp tối).
        dim: !!icons,
        resume: !!icons,
        icons: icons
          ? cue.questions.map((q, k) => ({
              key: k,
              no: k + 1,
              x: q.x,
              y: q.y,
              done: !!run?.qs[q.id]?.done,
            }))
          : [],
      };
    if (o.id === VIDEO_IDS.bar)
      placed.config = {
        ...o.config,
        cues: f.cues.map((c) => ({ id: c.id, no: c.no, t: c.t, on: c.id === cue?.id })),
      };
    if (o.id === VIDEO_IDS.quiz && o.quiz)
      placed.quiz = { ...o.quiz, pages: s.oneByOne ? 'one' : 'all' };
    return [placed];
  });
}

/** Dừng ở một mốc: mốc một câu chưa làm thì popup tự mở; còn lại hiện icon số. */
function arrive(s: VideoState, cue: FrameCue, runs: QuizRuns): VideoState {
  const first = cue.questions[0];
  const done = !!runs[cueCardId(cue.id)]?.qs[first.id]?.done;
  return {
    ...s,
    cue: cue.id,
    passed: cue.id,
    pop: cue.questions.length === 1 && !done ? 0 : null,
  };
}

/** Đồng hồ video đổi (SPEC §11.7): chạy tới mốc thì dừng; tua qua mốc không bị chặn. */
export function tickVideo(
  layer: Layer,
  s: VideoState,
  c: FrameClock,
  runs: QuizRuns,
): { state: VideoState; stopAt?: number } | null {
  const cues = cuesOf(layer.objects);
  if (s.cue) {
    const here = cues.find((x) => x.id === s.cue);
    // Phát tiếp (từ thanh phát) hoặc tua đi chỗ khác thì rời mốc. Mốc quá cuối video vẫn tính là đang ở mốc.
    const there = !!here && (Math.abs(c.t - here.t) <= 0.5 || (c.ended && here.t > c.t));
    if (there && !c.playing) return null;
    return { state: { ...s, cue: null, pop: null } };
  }
  const passed = cues.find((x) => x.id === s.passed);
  // Tua lùi trước mốc hoặc đã chạy qua: lần tới lại dừng.
  if (passed && ((c.t < passed.t - 0.2 && !c.ended) || c.t > passed.t + 0.5))
    return { state: { ...s, passed: null } };
  if (!s.stop || modeOf(layer.objects) !== 'cue' || c.seeking || !(c.playing || c.ended))
    return null;
  // Chỉ tính đoạn chạy liền (không phải vừa tua).
  if (c.t < c.prev || c.t - c.prev > 1) return null;
  const hit = cues.find(
    (x) => x.id !== s.passed && x.t >= c.prev && (x.t <= c.t || (c.ended && x.t <= c.t + 1)),
  );
  return hit ? { state: arrive(s, hit, runs), stopAt: hit.t } : null;
}

function commands(layer: Layer, s: VideoState, narrow: boolean): FrameCommand[] {
  const f = facts(layer.objects, s, narrow);
  // Quiz trên video chỉ hiện trong popup (che menu) nên chỉnh cỡ chữ trước.
  const textOff = !f.script && !f.quiz && !(f.mode === 'cue' && f.hasQuiz);
  const show = (c: Omit<FrameCommand, 'group'>): FrameCommand => ({ ...c, group: 'show' });
  const zoom: FrameCommand[] = [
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
  const list: FrameCommand[] = [
    show({
      id: 'script',
      label: 'Script',
      icon: 'script',
      active: f.script,
      disabled: !f.hasScript,
      title: f.hasScript ? 'Hiện / ẩn script' : 'Video chưa có script',
    }),
    show({
      id: 'cc',
      label: 'Phụ đề CC',
      icon: 'cc',
      active: f.timed && s.cc,
      disabled: !f.timed,
      title: f.timed ? 'Hiện / ẩn phụ đề' : 'Cần script có thời gian',
    }),
  ];
  if (f.mode === 'cue')
    list.push(
      show({
        id: 'stop',
        label: 'Dừng ở mốc',
        icon: 'stopat',
        active: f.hasQuiz && s.stop,
        disabled: !f.hasQuiz,
        title: f.hasQuiz ? 'Dừng ở mốc' : 'Video chưa có mốc',
      }),
    );
  list.push(
    show({
      id: 'mask',
      label: 'Hiện chữ',
      icon: 'eye',
      active: f.marks && s.mask,
      disabled: !f.marks,
      title: f.marks ? 'Hiện / che chữ trong ngoặc' : 'Script không có chữ che',
    }),
  );
  if (f.mode === 'separate')
    list.push(
      show({
        id: 'quiz',
        label: 'Quiz',
        icon: 'quiz',
        active: f.quiz,
        disabled: !f.hasQuiz,
        title: f.hasQuiz ? 'Hiện / ẩn quiz' : 'Video chưa có quiz',
      }),
      {
        id: 'seq',
        label: 'Lần lượt',
        icon: 'onePage',
        group: 'layout',
        active: !f.split,
        disabled: !f.hasQuiz,
      },
      {
        id: 'split',
        label: 'Chung màn',
        icon: 'twoPages',
        group: 'layout',
        active: f.split,
        disabled: !f.quiz || narrow,
        title: narrow ? 'Màn hẹp: chỉ xem lần lượt' : 'Chung màn',
      },
      {
        id: 'one',
        label: 'Từng câu',
        icon: 'single',
        group: 'qmode',
        active: s.oneByOne,
        disabled: !f.hasQuiz,
      },
      {
        id: 'all',
        label: 'Tất cả',
        icon: 'list',
        group: 'qmode',
        active: !s.oneByOne,
        disabled: !f.hasQuiz,
      },
    );
  list.push(
    {
      id: 'reveal',
      label: 'Hiện đáp án',
      icon: 'bulb',
      group: 'task',
      active: s.reveal,
      disabled: !f.hasQuiz,
    },
    { id: 'retry', label: 'Làm lại', icon: 'replay', group: 'task', disabled: !f.hasQuiz },
    ...zoom,
  );
  return list;
}

const quizIds = (objs: Obj[]) => objs.filter((o) => o.type === 'quizCard').map((o) => o.id);

export function runVideo(
  layer: Layer,
  s: VideoState,
  id: string,
  narrow: boolean,
  runs: QuizRuns = {},
): ReturnType<FrameKind<VideoState>['run']> & { state: VideoState } {
  const cues = cuesOf(layer.objects);
  // Lệnh từ đối tượng trên khung (không nằm ở menu).
  if (id === 'expand') return { state: { ...s, full: !s.full } };
  if (id === 'resume') return { state: { ...s, cue: null, pop: null }, media: { play: true } };
  if (id === 'close') return { state: { ...s, pop: null } };
  if (id.startsWith('icon:'))
    return s.cue ? { state: { ...s, pop: Number(id.slice(5)) } } : { state: s };
  if (id.startsWith('cue:')) {
    const cue = cues.find((c) => c.id === id.slice(4));
    return cue
      ? { state: arrive(s, cue, runs), media: { seek: cue.t, play: false } }
      : { state: s };
  }
  const cmd = commands(layer, s, narrow).find((c) => c.id === id);
  if (!cmd || cmd.disabled) return { state: s };
  switch (id) {
    case 'script':
      return { state: { ...s, script: !s.script, page: 0 } };
    case 'cc':
      return { state: { ...s, cc: !s.cc } };
    case 'stop':
      return { state: { ...s, stop: !s.stop, cue: null, pop: null } };
    case 'mask':
      return { state: { ...s, mask: !s.mask, opened: [] } };
    case 'quiz': {
      const quiz = !s.quiz;
      // Bật quiz ở Lần lượt thì sang ngay trang quiz.
      return {
        state: { ...s, quiz, page: quiz ? 1 : 0, reveal: quiz ? s.reveal : false },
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
      return { state: { ...s, reveal: false }, resetQuiz: quizIds(layer.objects) };
    case 'smaller':
      return { state: { ...s, zoom: Math.max(ZOOM_MIN, s.zoom - ZOOM_STEP) } };
    case 'bigger':
      return { state: { ...s, zoom: Math.min(ZOOM_MAX, s.zoom + ZOOM_STEP) } };
    default:
      return { state: { ...s, zoom: 100 } };
  }
}

export const VIDEO_FRAME: FrameKind<VideoState> = {
  initial: VIDEO_INITIAL,
  layer: (_course, layer, s, narrow, runs = {}) => ({
    ...layer,
    // Thẻ của mốc không vẽ trên slide: chỉ hiện trong popup.
    objects: layoutVideo(layer.objects, s, narrow, runs),
  }),
  pages: (layer, s, narrow) => {
    const f = facts(layer.objects, s, narrow);
    return { page: f.page, count: f.pages };
  },
  goPage: (s, page) => ({ ...s, page }),
  commands,
  run: runVideo,
  panels: (layer, s, narrow) => {
    const { card } = places(layer.objects, s, narrow);
    return card ? [card] : [];
  },
  empty: () => false,
  mask: (s) => ({ all: s.mask, opened: s.opened }),
  openMask: (s, key) => ({ ...s, opened: [...s.opened, key] }),
  zoom: (s) => s.zoom / 100,
  picture: () => null,
  reveal: (s, layer) => (s.reveal ? quizIds(layer?.objects ?? []) : []),
  media: VIDEO_REF,
  tick: tickVideo,
  mustPause: (layer, s, narrow) => {
    const f = facts(layer.objects, s, narrow);
    return f.quiz && !f.split && f.page === 1 && !s.full;
  },
  popup: (layer, s) => {
    if (s.pop === null || !s.cue) return null;
    const cue = cuesOf(layer.objects).find((c) => c.id === s.cue);
    const card = cue && find(layer.objects, cueCardId(cue.id));
    return cue && card
      ? { key: `${cue.id}:${s.pop}`, title: `Mốc ${cue.no}`, card, at: s.pop }
      : null;
  },
  // Đang mở popup thì Esc đóng popup trước, lần sau mới thu video.
  escape: (s) => (s.pop !== null ? { ...s, pop: null } : s.full ? { ...s, full: false } : null),
  bare: (s) => s.full,
};
