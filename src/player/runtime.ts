// Bộ máy chạy bài khi dạy (SPEC §2.6, §2.7, §10): trạng thái slide, trigger, biến, layer phụ.
// Không đụng DOM: âm thanh, link, hiệu ứng đi qua `Host` để kiểm đơn vị được.
import { produce } from 'immer';
import { allSlides, layerTree } from '../core/courseOps';
import { layerKind, layerProp, layerRevisit } from '../core/layerKinds';
import type { Course, Layer, Obj, Slide, Trigger } from '../core/types';
import type { EventFields, SessionLog, Verb } from '../core/events';
import {
  quizDataOf,
  quizStep,
  startQuiz,
  type QuizAction,
  type QuizData,
  type QuizRun,
} from '../lecture/card/quiz';
import { clickHits, clickResp, isFreeQuiz, matchClick } from '../lecture/card/freeQuizLogic';
import {
  effectiveMode,
  evidenceLinks,
  isShared,
  paragraphLabel,
  sharedFor,
  type SharedMode,
} from '../core/sharedTask';
import { htmlToPlain } from '../core/templateSlots';

export type VarValue = number | string | boolean;
import { hasAudios, objAudio, type AudioRef } from '../lecture/audio';
import { feedbackSound } from '../lecture/sfx';

export type { AudioRef };
export { objAudio };
export type BadgeKind = 'audio' | 'video';

/** Trạng thái chạy của một slide. */
export interface SlideRun {
  /** Layer phụ đang mở, theo thứ tự mở (cái mở sau cùng ở cuối). */
  open: string[];
  /** Hiện / ẩn do trigger (đè lên `hidden` của đối tượng). */
  vis: Record<string, boolean>;
  /** Trạng thái đối tượng: selected | disabled (vắng mặt = thường). */
  states: Record<string, string>;
  /** Nội dung / hình đang hiện của đối tượng nhiều nội dung. */
  shown: Record<string, number>;
  /** Các hình đã xem (cho sự kiện "xem hết các hình"). */
  seen: Record<string, number[]>;
  vars: Record<string, VarValue>;
  /** Trạng thái làm bài của Quiz Card / Quiz đối tượng (id đối tượng → lượt làm). */
  quiz: Record<string, QuizRun>;
  /** Layer con đang hiện trong layer cha kiểu có `slot` (id bài học → id Task; SPEC §6.11). */
  cur: Record<string, string>;
  /** Task đang bật "Hiện đáp án" (id Task → true). */
  reveal: Record<string, boolean>;
  /** Bài học đang bật Focus (id bài học → true; SPEC §6.11). */
  focus: Record<string, boolean>;
  /** Task thông tin đang hiện trong khung của bài học (id bài học → Lesson plan / Take note). */
  info: Record<string, LessonInfo>;
  /** Mốc 10 đợt 9: Task chung đang mở trong bài học (id bài học → id Task chung). */
  shared: Record<string, string>;
  /** Chế độ hiện giáo viên đổi nhanh khi dạy (id Task chung → chế độ); vắng = theo Panel. */
  sharedMode: Record<string, SharedMode>;
  /** Cỡ chữ A− / A+ của Task chung (id Task chung → hệ số); giữ khi đổi Task. */
  sharedZoom: Record<string, number>;
  /** Mốc 10 đợt 10: chỗ đang tô trong Task chung (id Task chung → các đích `<id>` / `<id>#<n>`). */
  marks: Record<string, string[]>;
  /** Task đang bật "Xem bằng chứng" (id Task → true). */
  evidence: Record<string, boolean>;
  /** Task chung đang bật "Tô từ khóa". */
  keywords: Record<string, boolean>;
}
/** Task thông tin ở menu trái của bài học (SPEC §6.12). */
export type LessonInfo = 'plan' | 'note';
export interface RunState {
  slideId: string;
  runs: Record<string, SlideRun>;
  /** Hình đang phóng to toàn màn hình. */
  zoom: string | null;
  /** Đang trình chiếu (khung phóng to có thumbnail các hình bên dưới để chọn hình xem). */
  zoomShow?: boolean;
  /** Đối tượng đang mở ở khung nổi (SPEC §10.4): Video (xem nhanh) hoặc Icon Note. */
  quick: string | null;
  /** Số lần phát pháo giấy (sự kiện ngoài `celebrate`). */
  celebrate: number;
  /**
   * Tăng mỗi lần khung nổi bị đóng do đổi / rời Task. Khung nổi do nơi vẽ tự giữ (Script, toàn màn
   * hình) ghi số này lúc mở; số đã khác thì coi như đã đóng, nên không bao giờ tự mở lại.
   */
  floatGen: number;
}

export interface Host {
  playAudio(ref: AudioRef, sourceId: string | null): void;
  stopAudio(): void;
  openLink(url: string): void;
  emphasize(objId: string, name: string): void;
  emit(name: string, detail: { slideId: string; source: string | null }): void;
  /** Dừng âm nếu âm đang phát là của đối tượng này (đổi sang hình / nội dung khác). */
  stopAudioOf?(objId: string): void;
  /**
   * Mốc 10 đợt 9: dừng âm đang phát, trừ khi nguồn phát (id đối tượng) được giữ: âm của Task chung đang ghim
   * không dừng khi đổi Task. Không có thì dùng `stopAudio`.
   */
  stopAudioUnless?(keep: (objId: string) => boolean): void;
  /** Âm phản hồi đúng / sai của quiz (CARD-QUIZ §3.4). */
  /** `ref`: âm cần phát, đã tính theme (`sfx:<tên>` hoặc tệp `asset:<id>` / link). */
  quizSound?(kind: 'ok' | 'no', objId: string, ref: string): void;
  /**
   * Nhật ký sự kiện học tập của buổi dạy (mốc 8, docs/SU-KIEN-HOC-TAP.md). Chỉ chế độ Dạy có;
   * trình soạn và Xem trước không truyền nên không phát sự kiện.
   */
  log?: SessionLog;
}

export const EXTERNAL_EVENTS = ['answer.correct', 'answer.wrong', 'activity.complete', 'celebrate'];
const MAX_DEPTH = 20;

// ---------- Hàm thuần ----------

/** Mọi quiz của slide (Quiz Card và Quiz đối tượng) kèm dữ liệu đã đưa về một mô hình. */
export function slideQuizzes(slide: Slide): { obj: Obj; quiz: QuizData }[] {
  const out: { obj: Obj; quiz: QuizData }[] = [];
  for (const l of slide.layers)
    for (const obj of l.objects) {
      const quiz = quizDataOf(obj, l.objects);
      if (quiz && quiz.questions?.length) out.push({ obj, quiz });
    }
  return out;
}

export function freshRun(slide: Slide, rand: () => number = Math.random): SlideRun {
  return {
    open: [],
    vis: {},
    states: {},
    shown: {},
    seen: {},
    vars: Object.fromEntries((slide.vars ?? []).map((v) => [v.name, v.value])),
    quiz: Object.fromEntries(
      slideQuizzes(slide).map(({ obj, quiz }) => [obj.id, startQuiz(quiz, rand)]),
    ),
    cur: {},
    reveal: {},
    focus: {},
    info: {},
    shared: {},
    sharedMode: {},
    sharedZoom: {},
    marks: {},
    evidence: {},
    keywords: {},
  };
}

/** Kiểu layer mở theo luật `slot`: thay layer con đang hiện trong layer cha, không chồng (Task). */
export const isSlot = (l: Layer): boolean => layerKind(l.kind).open === 'slot';

/** Các layer con kiểu `slot` của một layer (Task của bài học), theo thứ tự trong slide. */
export function slotChildren(slide: Slide, parentId: string): Layer[] {
  return slide.layers.filter((l) => l.parent === parentId && isSlot(l));
}

/**
 * Layer kiểu `slot` (Task) chứa layer này trong cây của nó: chính nó, hoặc Task có đối tượng sở hữu
 * layer (nhiều cấp). Layer phụ như vậy khi dạy là khung nổi trong khung bài học (SPEC §6.11).
 */
export function slotHost(slide: Slide, layerId: string): Layer | null {
  for (const t of slide.layers)
    if (isSlot(t) && layerTree(slide, t.id).some((x) => x.id === layerId)) return t;
  return null;
}

/**
 * Layer phụ đang thấy được, dưới lên trên: layer mở sau có `hideOthers` che các layer mở trước nó.
 * Layer con hiện hành (`cur`: id layer cha → id layer con) đứng ngay sau layer cha của nó.
 * Layer phụ của một Task là khung nổi trong khung bài học nên không che layer khác.
 */
export function visibleLayers(
  slide: Slide,
  open: string[],
  cur: Record<string, string> = {},
): Layer[] {
  const out: Layer[] = [];
  for (let i = open.length - 1; i >= 0; i--) {
    const l = slide.layers.find((x) => x.id === open[i] && !x.base);
    if (!l || isSlot(l)) continue;
    const child = cur[l.id]
      ? slide.layers.find((x) => x.id === cur[l.id] && x.parent === l.id && isSlot(x))
      : undefined;
    out.unshift(...(child ? [l, child] : [l]));
    if (layerProp(l, 'hideOthers') && !slotHost(slide, l.id)) break;
  }
  return out;
}

/** "Đặt lại": đối tượng của các layer về trạng thái đầu (hiện / ẩn, trạng thái, hình đang hiện, bài làm). */
function resetObjects(run: SlideRun, layers: Layer[], rand: () => number) {
  for (const l of layers)
    for (const o of l.objects) {
      delete run.vis[o.id];
      delete run.states[o.id];
      delete run.shown[o.id];
      delete run.seen[o.id];
      const quiz = quizDataOf(o, l.objects);
      if (quiz && quiz.questions?.length) run.quiz[o.id] = startQuiz(quiz, rand);
    }
}

/** Đóng mọi khung nổi (phóng to, xem nhanh, Note, Script) khi đổi / rời Task. */
function closeFloats(s: RunState) {
  s.zoom = null;
  s.zoomShow = undefined;
  s.quick = null;
  s.floatGen += 1;
}

/**
 * Khi mở lại một layer phụ: "reset" = mọi thứ trong layer về đầu, "keep" = giữ trạng thái lần trước.
 * Chưa đặt thì lấy mặc định của kiểu layer ở sổ đăng ký (layer thường `keep`, Task `reset`).
 */
export { layerRevisit };

/** Layer nền tạm dừng khi một layer phụ đang thấy có `pauseBase` (SPEC §2.3, KHUNG). */
export function basePaused(layers: Layer[]): boolean {
  return layers.some((l) => !l.base && layerProp(l, 'pauseBase'));
}

export function compare(a: unknown, op: string, b: unknown): boolean {
  const na = typeof a === 'boolean' ? NaN : Number(a);
  const nb = typeof b === 'boolean' ? NaN : Number(b);
  const num = a !== '' && b !== '' && !Number.isNaN(na) && !Number.isNaN(nb);
  const x = num ? na : String(a);
  const y = num ? nb : String(b);
  switch (op) {
    case '==':
      return x === y;
    case '!=':
      return x !== y;
    case '>':
      return x > y;
    case '>=':
      return x >= y;
    case '<':
      return x < y;
    case '<=':
      return x <= y;
    default:
      return false;
  }
}

export function condsOk(t: Trigger, vars: Record<string, VarValue>): boolean {
  return (t.conds ?? []).every((c) => c.var in vars && compare(vars[c.var], c.op, c.value));
}

export { substVars } from '../lecture/rich';

/** Số nội dung của đối tượng nhiều nội dung (Hình hoặc Text / Nút). */
export function itemCount(o: Obj): number {
  if (o.type === 'image') return o.img?.items?.length ?? 1;
  return Array.isArray(o.text) ? Math.max(1, o.text.length) : 1;
}

/** Nguồn video khi bấm chính đối tượng Video (mở khung xem nhanh, SPEC §10.4). */
export function clickVideo(o: Obj): string | null {
  if (o.type !== 'video') return null;
  const src = o.config?.src;
  return typeof src === 'string' && src ? src : null;
}

/** Icon Note: bấm mở khung Note (SPEC §3, §10.4). */
export function isNote(o: Obj): boolean {
  return o.type === 'icon' && !!o.config?.note && typeof o.config.note === 'object';
}
/** Bấm đối tượng này thì mở khung nổi (Video có nguồn, hoặc Icon Note). */
export const opensFloat = (o: Obj) => clickVideo(o) !== null || isNote(o);

/** Âm phát khi bấm chính đối tượng: chỉ đối tượng Audio (tệp của nó hoặc giọng máy). */
export function clickAudio(o: Obj): AudioRef | null {
  if (o.type !== 'audio') return null;
  const src = o.config?.src;
  if (typeof src === 'string' && src) return src;
  const tts = o.config?.tts;
  return typeof tts === 'string' && tts ? { tts } : null;
}

/**
 * Báo trước media (SPEC §10.2): đối tượng nào dẫn tới âm / video thì có biểu tượng.
 * Audio và Video tự là biểu tượng nên không tính.
 */
export function mediaBadges(slide: Slide): Record<string, BadgeKind> {
  const out: Record<string, BadgeKind> = {};
  const layerKind = new Map(slide.layers.map((l) => [l.id, l.kind]));
  for (const l of slide.layers) {
    for (const o of l.objects) {
      if (o.type === 'audio' || o.type === 'video') continue;
      if (hasAudios(o)) out[o.id] = 'audio';
    }
  }
  for (const t of slide.triggers) {
    if (!t.source || !['click', 'dblclick', 'hold'].includes(t.event)) continue;
    if (t.action === 'playAudio') out[t.source] ??= 'audio';
    if (t.action === 'showLayer' || t.action === 'toggleLayer') {
      const k = t.target ? layerKind.get(t.target) : null;
      if (k === 'video') out[t.source] = 'video';
      else if (k === 'audio') out[t.source] ??= 'audio';
    }
  }
  // Chỉ giữ id là đối tượng thật (nguồn trigger có thể là layer, phím, biến).
  const ids = new Set(slide.layers.flatMap((l) => l.objects.map((o) => o.id)));
  for (const k of Object.keys(out)) if (!ids.has(k)) delete out[k];
  for (const l of slide.layers)
    for (const o of l.objects) if (o.type === 'audio' || o.type === 'video') delete out[o.id];
  return out;
}

const OBJECT_EVENTS = new Set([
  'click',
  'dblclick',
  'hold',
  'correct',
  'wrong',
  'complete',
  'mediaEnd',
]);

function matches(t: Trigger, event: string, source: string | null): boolean {
  if (t.event !== event) return false;
  if (OBJECT_EVENTS.has(event)) return !!source && t.source === source;
  if (event === 'varChange' || event === 'enterTask' || event === 'leaveTask')
    return !t.source || t.source === source;
  if (event === 'key')
    return !t.source || t.source.toLowerCase() === String(source ?? '').toLowerCase();
  return true; // enterSlide, leaveSlide
}

function coerce(value: unknown, like: VarValue | undefined): VarValue {
  if (typeof like === 'number') return Number(value) || 0;
  if (typeof like === 'boolean') return value === true || value === 'true' || value === 1;
  if (typeof like === 'string') return String(value ?? '');
  return typeof value === 'number' || typeof value === 'boolean' ? value : String(value ?? '');
}

/**
 * Câu trả lời ghi vào sự kiện (A2 mục 2.3): id đáp án. Nối: trạng thái giữ chỉ số vế phải theo từng vế
 * trái, đổi thành các cặp `[id trái, id phải]` đã nối.
 */
export function respOf(quiz: QuizData, qId: string, resp: string[]): unknown[] {
  const q = quiz.questions.find((x) => x.id === qId);
  if (q?.kind !== 'link') return [...resp];
  const pairs = q.pairs ?? [];
  return pairs.flatMap((p, i) => {
    const r = resp[i] ? pairs[Number(resp[i])] : undefined;
    return r ? [[p.item, r.target]] : [];
  });
}

// ---------- Lệnh của Task (SPEC §6.10) ----------

/** Một lệnh ở menu Task. Thêm lệnh mới = thêm một mục vào TASK_COMMANDS, không sửa bộ máy. */
export interface TaskCommand {
  id: string;
  label: string;
  /** Icon của nút lệnh ở menu Task (src/lecture/icons.tsx). */
  icon: string;
  /** Task này có lệnh đó không. */
  on(task: Layer): boolean;
  /** Lệnh dạng bật / tắt: đang bật không. */
  active?(rt: Runtime, task: Layer): boolean;
  run(rt: Runtime, task: Layer): void;
}

export const TASK_COMMANDS: TaskCommand[] = [
  {
    id: 'showAnswer',
    label: 'Hiện đáp án',
    icon: 'bulb',
    on: (task) => !!task.task?.showAnswer,
    active: (rt, task) => rt.revealOn(task.id),
    run: (rt, task) => rt.setReveal(task.id, !rt.revealOn(task.id)),
  },
  {
    id: 'retry',
    label: 'Làm lại',
    icon: 'replay',
    on: () => true,
    run: (rt, task) => rt.resetTask(task.id),
  },
  {
    // Mốc 10 đợt 10: mở Task chung theo chế độ đang chọn và tô chỗ làm bằng chứng của các câu.
    id: 'evidence',
    label: 'Xem bằng chứng',
    icon: 'evidence',
    on: (task) => !task.task?.shared && evidenceLinks(task).length > 0,
    active: (rt, task) => rt.evidenceOn(task.id),
    run: (rt, task) => rt.setEvidence(task.id, !rt.evidenceOn(task.id)),
  },
];

// ---------- Bộ máy ----------

export class Runtime {
  private state: RunState;
  private listeners = new Set<() => void>();
  private slides: Slide[];
  private started = false;
  /** Nguồn số ngẫu nhiên (xáo đáp án); kiểm tự động thay bằng hàm cố định. */
  rand: () => number = Math.random;
  /** Theo dõi để tính `ms` và `attempt` của sự kiện học tập (chỉ dùng khi có `host.log`). */
  private track = {
    slideAt: 0,
    prevSlide: null as string | null,
    /** Task đang mở → lúc mở. */
    tasks: new Map<string, number>(),
    /** `obj|q` → lần thử hiện tại. */
    attempts: new Map<string, number>(),
    /** `obj|q` đã có trả lời trong lần thử hiện tại (làm lại mới tăng lần thử). */
    dirty: new Set<string>(),
    /** Đối tượng quiz → lúc hiện ra trong lần thử hiện tại. */
    shownAt: new Map<string, number>(),
    /** `obj|q` → lúc câu trở thành câu hiện tại (Quiz Card, câu sau câu đầu). */
    qAt: new Map<string, number>(),
    audio: null as { obj: string; slide: string; at: number } | null,
    video: null as { obj: string; slide: string; at: number } | null,
  };

  constructor(
    readonly course: Course,
    startSlideId: string | null,
    private host: Host,
  ) {
    this.slides = allSlides(course);
    const first = this.slides.find((s) => s.id === startSlideId) ?? this.slides[0];
    this.state = {
      slideId: first.id,
      runs: {},
      zoom: null,
      quick: null,
      celebrate: 0,
      floatGen: 0,
    };
    host.log?.onBeforeClose(() => this.finish());
  }

  /** Vào slide đầu (tách khỏi constructor để nơi dùng kịp đăng ký lắng nghe). */
  start() {
    if (this.started) return;
    this.started = true;
    this.enter(this.state.slideId, 0);
  }

  getState = (): RunState => this.state;
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  private update(fn: (s: RunState) => void) {
    const next = produce(this.state, fn);
    if (next === this.state) return;
    const prevQuick = this.state.quick;
    this.state = next;
    if (prevQuick !== next.quick) this.videoChanged(next.quick);
    this.listeners.forEach((l) => l());
  }

  // ----- Sự kiện học tập (mốc 8) -----
  private get log(): SessionLog | null {
    const log = this.host.log;
    return log && !log.isClosed ? log : null;
  }
  private now(): number {
    return this.log?.now() ?? 0;
  }
  private ev(verb: Verb, f: EventFields = {}) {
    this.log?.emit(verb, { slide: this.state.slideId, ...f });
  }
  /** Layer chứa đối tượng (A2: layer Task hoặc layer phụ); layer nền thì null. */
  private layerIdOf(objId: string): string | null {
    const f = this.findObj(objId);
    return f && !f.layer.base ? f.layer.id : null;
  }
  private attemptOf(key: string): number {
    return this.track.attempts.get(key) ?? 1;
  }
  /**
   * Quiz bắt đầu lại (làm lại, mở lại kiểu Đặt lại, vào lại slide không giữ trạng thái): câu đã có trả
   * lời sang lần thử mới; giờ làm bài tính lại từ lúc đối tượng hiện ra.
   */
  private restartQuiz(objId: string, q?: string) {
    const t = this.track;
    const prefix = `${objId}|`;
    for (const key of [...t.dirty])
      if (q ? key === prefix + q : key.startsWith(prefix)) {
        t.attempts.set(key, this.attemptOf(key) + 1);
        t.dirty.delete(key);
      }
    for (const key of [...t.qAt.keys()])
      if (q ? key === prefix + q : key.startsWith(prefix)) t.qAt.delete(key);
    if (!q) t.shownAt.delete(objId);
  }
  private restartLayers(layers: Layer[]) {
    if (!this.log) return;
    for (const l of layers)
      for (const o of l.objects) if (quizDataOf(o, l.objects)) this.restartQuiz(o.id);
  }
  /** Các layer vừa hiện: quiz trong đó bắt đầu tính giờ (nếu lần thử này chưa tính). */
  private markShown(layers: Layer[]) {
    if (!this.log) return;
    const at = this.now();
    for (const l of layers)
      for (const o of l.objects)
        if (quizDataOf(o, l.objects) && !this.track.shownAt.has(o.id))
          this.track.shownAt.set(o.id, at);
  }
  private openTaskEv(taskId: string) {
    if (!this.log) return;
    this.track.tasks.set(taskId, this.now());
    this.ev('task.open', { layer: taskId });
  }
  private closeTaskEv(taskId: string) {
    const at = this.track.tasks.get(taskId);
    if (at === undefined) return;
    this.track.tasks.delete(taskId);
    this.ev('task.close', { layer: taskId, ms: this.now() - at });
  }
  /** Rời slide hiện tại: đóng các Task đang mở rồi phát `slide.leave`. */
  private leaveEv() {
    if (!this.log) return;
    for (const id of [...this.track.tasks.keys()]) this.closeTaskEv(id);
    this.ev('slide.leave', { ms: this.now() - this.track.slideAt });
  }
  /**
   * Âm của đối tượng bắt đầu / thôi phát (Player báo theo bộ phát âm). `ended` = phát hết bài.
   * Âm không gắn đối tượng (trigger phát một tệp) không ghi.
   */
  audioChanged(playing: string | null, ref: AudioRef | null, ended: boolean) {
    if (!this.log) return;
    const t = this.track;
    if (t.audio && t.audio.obj !== playing) {
      const a = t.audio;
      t.audio = null;
      this.ev('media.stop', {
        slide: a.slide,
        obj: a.obj,
        layer: this.layerIdOf(a.obj),
        ms: this.now() - a.at,
        x: { ended },
      });
    }
    if (playing && !t.audio) {
      t.audio = { obj: playing, slide: this.state.slideId, at: this.now() };
      const tts = ref !== null && typeof ref !== 'string';
      this.ev('media.play', {
        obj: playing,
        layer: this.layerIdOf(playing),
        x: { kind: tts ? 'tts' : 'audio', src: tts ? 'tts' : (ref ?? '') },
      });
    }
  }
  /** Khung xem nhanh mở / đóng: Video trong đó coi như phát / dừng. */
  private videoChanged(quick: string | null) {
    if (!this.log) return;
    const t = this.track;
    if (t.video && t.video.obj !== quick) {
      const v = t.video;
      t.video = null;
      this.ev('media.stop', {
        slide: v.slide,
        obj: v.obj,
        layer: this.layerIdOf(v.obj),
        ms: this.now() - v.at,
        x: { ended: false },
      });
    }
    const f = quick ? this.findObj(quick) : null;
    const src = f ? clickVideo(f.obj) : null;
    if (quick && src && !t.video) {
      t.video = { obj: quick, slide: this.state.slideId, at: this.now() };
      this.ev('media.play', {
        obj: quick,
        layer: this.layerIdOf(quick),
        x: { kind: 'video', src },
      });
    }
  }
  /** Kết thúc buổi: dừng media đang ghi, đóng Task, rời slide (trước `session.end`). */
  private finish() {
    if (!this.started || !this.log) return;
    this.audioChanged(null, null, false);
    this.videoChanged(null);
    this.leaveEv();
  }

  get slide(): Slide {
    return this.slides.find((s) => s.id === this.state.slideId)!;
  }
  get run(): SlideRun {
    return this.state.runs[this.state.slideId] ?? freshRun(this.slide, this.rand);
  }
  get slideIndex(): number {
    return this.slides.findIndex((s) => s.id === this.state.slideId);
  }
  get slideCount(): number {
    return this.slides.length;
  }
  layers(): Layer[] {
    const slide = this.slide;
    const base = slide.layers.find((l) => l.base) ?? slide.layers[0];
    return [base, ...visibleLayers(slide, this.run.open, this.run.cur)];
  }
  findObj(id: string): { obj: Obj; layer: Layer } | null {
    for (const layer of this.slide.layers) {
      const obj = layer.objects.find((o) => o.id === id);
      if (obj) return { obj, layer };
    }
    return null;
  }
  stateOf(id: string): string {
    return this.run.states[id] ?? 'normal';
  }

  // ----- Slide -----
  private enter(slideId: string, depth: number) {
    const slide = this.slides.find((s) => s.id === slideId);
    if (!slide) return;
    this.host.stopAudio();
    const keep = slide.settings?.onRevisit === 'keep' && !!this.state.runs[slideId];
    this.update((s) => {
      if (!keep) s.runs[slideId] = freshRun(slide, this.rand);
      s.slideId = slideId;
      s.zoom = null;
      s.zoomShow = undefined;
      s.quick = null;
    });
    if (this.log) {
      if (!keep) this.restartLayers(slide.layers);
      this.track.slideAt = this.now();
      this.ev('slide.enter', { x: { from: this.track.prevSlide } });
      this.track.prevSlide = slideId;
      this.markShown(this.layers());
      // Giữ trạng thái: Task đang hiện của bài học đang mở lại là Task đang mở.
      for (const parent of this.run.open) {
        const cur = this.run.cur[parent];
        if (cur) this.openTaskEv(cur);
      }
    }
    this.fire('enterSlide', null, depth + 1);
  }

  /** Chuyển slide: id slide, hoặc 'next' | 'prev' | 'first' | 'last'. */
  goSlide(target: string, depth = 0) {
    const i = this.slideIndex;
    const rel: Record<string, number> = {
      next: i + 1,
      prev: i - 1,
      first: 0,
      last: this.slides.length - 1,
    };
    const to = target in rel ? this.slides[rel[target]] : this.slides.find((s) => s.id === target);
    if (!to || to.id === this.state.slideId) return;
    this.fire('leaveSlide', null, depth + 1);
    this.leaveEv();
    this.enter(to.id, depth);
  }

  // ----- Layer -----
  /** Mở layer. Layer kiểu `slot` (Task) thay Task đang hiện trong layer cha (SPEC §6.11). */
  showLayer(id: string, depth = 0) {
    const l = this.slide.layers.find((x) => x.id === id);
    if (!l || l.base) return;
    if (isSlot(l)) return isShared(l) ? this.openShared(l.id) : this.openSlot(l, depth);
    const wasOpen = this.run.open.includes(id);
    this.openStack(l);
    // Bài học vừa mở (lần đầu hoặc mở lại): vào Task 1, bỏ qua Task ẩn và Task chung. Chưa có Task thì
    // màn rỗng.
    if (wasOpen || this.run.cur[id]) return;
    const first = slotChildren(this.slide, id).find((t) => !t.task?.hidden && !isShared(t));
    if (first) this.openSlot(first, depth);
  }
  /** Mở chồng một layer thường / bài học lên trên các layer đang mở. */
  private openStack(l: Layer) {
    const sid = this.state.slideId;
    const opening = !this.run.open.includes(l.id);
    const reopen = opening && layerRevisit(l) === 'reset';
    this.update((s) => {
      const run = s.runs[sid];
      run.open = [...run.open.filter((x) => x !== l.id), l.id];
      if (reopen) resetObjects(run, [l], this.rand);
      // Bài học vừa mở: Focus theo "bật sẵn" của Khung chung; không còn Task thông tin nào đang hiện.
      if (opening && l.lesson) {
        if (l.lesson.shell?.focus?.default) run.focus[l.id] = true;
        else delete run.focus[l.id];
        delete run.info[l.id];
      }
    });
    if (reopen) this.restartLayers([l]);
    this.markShown([l]);
  }
  /**
   * Vào một Task: thay Task đang hiện (không chồng); layer cha chưa mở thì mở trước. Task cũ kéo theo
   * layer phụ và khung nổi của nó đóng lại. Phát `leaveTask` (Task cũ) rồi `enterTask` (Task mới).
   */
  private openSlot(task: Layer, depth: number) {
    const slide = this.slide;
    const sid = this.state.slideId;
    const parent = slide.layers.find((x) => x.id === task.parent && !x.base);
    if (!parent) return;
    const parentOpen = this.run.open.includes(parent.id);
    const old = this.run.cur[parent.id] ?? null;
    if (parentOpen && old === task.id) return;
    if (!parentOpen) this.openStack(parent);
    const oldTree = old ? layerTree(slide, old).map((x) => x.id) : [];
    const tree = layerTree(slide, task.id);
    const reset = layerRevisit(task) === 'reset';
    // Task chung đang mở: Ghim cạnh giữ nguyên khi đổi Task (âm của nó phát tiếp); Khung nổi và Thay khung đóng.
    const sharedId = this.run.shared[parent.id] ?? null;
    const keepShared = !!sharedId && this.sharedModeOf(sharedId) === 'pin';
    if (old) this.stopAudioKeeping(keepShared ? sharedId : null);
    this.update((s) => {
      const run = s.runs[sid];
      run.cur[parent.id] = task.id;
      delete run.info[parent.id];
      if (sharedId && !keepShared) delete run.shared[parent.id];
      if (old) {
        run.open = run.open.filter((x) => !oldTree.includes(x));
        closeFloats(s);
        // Tô bằng chứng thuộc về Task cũ.
        delete run.evidence[old];
        if (sharedId) delete run.marks[sharedId];
      }
      // "Khi mở lại" = Đặt lại: Task và các layer phụ của nó về trạng thái đầu.
      if (reset) {
        resetObjects(run, tree, this.rand);
        delete run.reveal[task.id];
      }
    });
    if (this.log) {
      if (old) this.closeTaskEv(old);
      if (reset) this.restartLayers(tree);
      this.openTaskEv(task.id);
      this.markShown([task]);
    }
    if (old) this.fire('leaveTask', old, depth + 1);
    if (this.state.slideId === sid && this.run.cur[parent.id] === task.id)
      this.fire('enterTask', task.id, depth + 1);
  }
  /**
   * Đóng layer: các layer nó che hiện lại (đóng lùi từng cấp, SPEC §2.3). Task không đóng riêng được
   * (chỉ đổi). Đóng bài học thì Task, layer phụ và khung nổi của nó đóng theo, phát `leaveTask`.
   */
  closeLayer(id: string, depth = 0) {
    const slide = this.slide;
    const sid = this.state.slideId;
    if (!this.run.open.includes(id)) return;
    const old = this.run.cur[id] ?? null;
    const slots = !!old || slotChildren(slide, id).length > 0;
    const drop = slots ? layerTree(slide, id).map((x) => x.id) : [id];
    if (old || this.run.shared[id]) this.host.stopAudio();
    this.update((s) => {
      const run = s.runs[sid];
      run.open = run.open.filter((x) => !drop.includes(x));
      delete run.focus[id];
      delete run.info[id];
      const sh = run.shared[id];
      if (sh) delete run.marks[sh];
      delete run.shared[id];
      if (old) delete run.evidence[old];
      if (!slots) return;
      delete run.cur[id];
      closeFloats(s);
    });
    if (old) this.closeTaskEv(old);
    if (old) this.fire('leaveTask', old, depth + 1);
  }

  // ----- Task -----
  /** Task đang hiện (của bài học trên cùng đang thấy), không có thì null. */
  curTask(): Layer | null {
    const list = this.layers();
    for (let i = list.length - 1; i >= 0; i--) if (isSlot(list[i])) return list[i];
    return null;
  }
  /** Các lệnh ở menu của Task đang hiện (hoặc Task nêu ra). */
  taskCommands(task: Layer | null = this.curTask()): TaskCommand[] {
    return task ? TASK_COMMANDS.filter((c) => c.on(task)) : [];
  }
  /** Chạy một lệnh của Task đang hiện; Task không có lệnh đó thì bỏ qua. */
  runTaskCommand(cmdId: string) {
    const task = this.curTask();
    const cmd = this.taskCommands(task).find((c) => c.id === cmdId);
    if (task && cmd) cmd.run(this, task);
  }
  revealOn(taskId: string): boolean {
    return !!this.run.reveal[taskId];
  }
  /** Bật / tắt "Hiện đáp án" của một Task. */
  setReveal(taskId: string, on: boolean) {
    const sid = this.state.slideId;
    if (this.revealOn(taskId) === on) return;
    this.update((s) => {
      if (on) s.runs[sid].reveal[taskId] = true;
      else delete s.runs[sid].reveal[taskId];
    });
    // Mốc 10 đợt 10: Hiện đáp án kèm tô bằng chứng trong Task chung (khi Task có bằng chứng).
    this.setEvidence(taskId, on);
    this.ev('reveal', { layer: taskId, x: { on } });
  }
  /** "Làm lại": Task và layer phụ của nó về trạng thái đầu, bất kể "Khi mở lại"; tắt Hiện đáp án. */
  resetTask(taskId: string) {
    const sid = this.state.slideId;
    if (!this.slide.layers.some((x) => x.id === taskId && isSlot(x))) return;
    const tree = layerTree(this.slide, taskId);
    this.update((s) => {
      resetObjects(s.runs[sid], tree, this.rand);
      delete s.runs[sid].reveal[taskId];
    });
    if (!this.log) return;
    this.restartLayers(tree);
    this.ev('retry', { layer: taskId, x: { scope: 'task' } });
    const shown = new Set(this.layers().map((l) => l.id));
    this.markShown(tree.filter((l) => shown.has(l.id)));
  }
  /**
   * Quiz đang phải hiện đáp án (id đối tượng → true): mọi quiz của Task đang hiện có bật Hiện đáp án,
   * kể cả trong layer phụ của Task. Quiz Card ở chế độ bài kiểm tra tự bỏ qua cờ này (SPEC §6.9).
   */
  quizReveal(): Record<string, boolean> {
    const out: Record<string, boolean> = {};
    const slide = this.slide;
    for (const t of this.layers()) {
      if (!isSlot(t) || !this.run.reveal[t.id]) continue;
      for (const l of layerTree(slide, t.id))
        for (const o of l.objects) if (quizDataOf(o)) out[o.id] = true;
    }
    return out;
  }

  // ----- Khung bài học khi dạy (SPEC §6.11) -----
  /** Bài học đang thấy (layer có Task con hoặc có dữ liệu bài học), không có thì null. */
  curLesson(): Layer | null {
    const list = this.layers();
    for (let i = list.length - 1; i >= 0; i--) if (!list[i].base && list[i].lesson) return list[i];
    return null;
  }
  /**
   * Bài học chứa đối tượng này qua một Task (đối tượng nằm trong Task hoặc trong layer phụ của Task).
   * Khung nổi mở từ đối tượng như vậy giới hạn trong khung của bài học đó; nơi khác trả null.
   */
  hostLesson(objId: string | null): Layer | null {
    const layerId = objId ? this.findObj(objId)?.layer.id : null;
    const task = layerId ? slotHost(this.slide, layerId) : null;
    return (task && this.slide.layers.find((l) => l.id === task.parent)) ?? null;
  }
  /** Các layer phụ đang mở của Task đang hiện (khung nổi tự dựng), dưới lên trên. */
  taskFloats(): Layer[] {
    const task = this.curTask();
    if (!task) return [];
    const tree = new Set(layerTree(this.slide, task.id).map((l) => l.id));
    return this.layers().filter((l) => l.id !== task.id && tree.has(l.id));
  }
  /** Đóng khung nổi tự dựng trên cùng của Task đang hiện; không có thì trả false. */
  closeTopFloat(): boolean {
    const top = this.taskFloats().pop();
    if (top) this.closeLayer(top.id);
    return !!top;
  }
  focusOn(lessonId: string): boolean {
    return !!this.run.focus[lessonId];
  }
  /** Bật / tắt Focus của một bài học đang mở. */
  setFocus(lessonId: string, on: boolean) {
    const sid = this.state.slideId;
    if (!this.run.open.includes(lessonId) || this.focusOn(lessonId) === on) return;
    this.update((s) => {
      if (on) s.runs[sid].focus[lessonId] = true;
      else delete s.runs[sid].focus[lessonId];
    });
  }
  infoOf(lessonId: string): LessonInfo | null {
    return this.run.info[lessonId] ?? null;
  }
  /**
   * Hiện / rời một Task thông tin (Lesson plan, Take note) trong khung của bài học. Task đang hiện
   * vẫn là Task hiện hành (không phát `leaveTask`, không đặt lại); khung nổi của nó đóng như khi
   * bấm menu sang chỗ khác và không tự mở lại.
   */
  setInfo(lessonId: string, which: LessonInfo | null) {
    const sid = this.state.slideId;
    if (!this.run.open.includes(lessonId) || this.infoOf(lessonId) === which) return;
    const drop = which ? this.taskFloats().map((l) => l.id) : [];
    this.update((s) => {
      const run = s.runs[sid];
      if (!which) {
        delete run.info[lessonId];
        return;
      }
      run.info[lessonId] = which;
      run.open = run.open.filter((x) => !drop.includes(x));
      closeFloats(s);
    });
  }
  /**
   * Task trước / sau (phím Alt + ↑ / ↓): đi trong các Task không ẩn của bài học đang thấy, không
   * quay vòng. Đang đứng ở Task ẩn (mở bằng trigger) thì tính từ vị trí của nó.
   */
  stepTask(dir: 1 | -1) {
    const task = this.curTask();
    if (!task?.parent) return;
    const all = slotChildren(this.slide, task.parent);
    const at = all.findIndex((t) => t.id === task.id);
    const rest = dir > 0 ? all.slice(at + 1) : all.slice(0, at).reverse();
    const next = rest.find((t) => !t.task?.hidden && !isShared(t));
    if (next) this.showLayer(next.id);
  }

  // ----- Task chung (mốc 10 đợt 9–10; kế hoạch mục 4.1, 4.3) -----
  /** Dừng âm khi đổi Task, giữ âm của Task chung `keepId` (đang ghim cạnh). */
  private stopAudioKeeping(keepId: string | null) {
    if (!keepId || !this.host.stopAudioUnless) return this.host.stopAudio();
    const objs = new Set(layerTree(this.slide, keepId).flatMap((l) => l.objects.map((o) => o.id)));
    this.host.stopAudioUnless((id) => objs.has(id));
  }
  /** Task chung đang mở trong bài học, hoặc null. */
  sharedOpen(lessonId: string): Layer | null {
    const id = this.run.shared[lessonId];
    return (id && this.slide.layers.find((l) => l.id === id && isShared(l))) || null;
  }
  /** Chế độ hiện thật của Task chung (đổi nhanh khi dạy, màn hẹp thì Ghim cạnh thành Khung nổi). */
  sharedModeOf(taskId: string): SharedMode {
    const t = this.slide.layers.find((l) => l.id === taskId);
    const mode = this.run.sharedMode[taskId] ?? t?.task?.shared?.mode ?? 'float';
    return effectiveMode(mode, this.course.frame);
  }
  /**
   * Mở Task chung (một chạm): bài học chưa mở thì mở trước. Bấm Task chung đang mở thì đóng. Task đang hiện
   * vẫn là Task hiện hành (không phát `leaveTask`, không đặt lại, âm không dừng); Task thông tin đang hiện thì rời.
   */
  openShared(taskId: string, keepOpen = false) {
    const t = this.slide.layers.find((l) => l.id === taskId && isShared(l));
    const lesson = t && this.slide.layers.find((l) => l.id === t.parent && !l.base);
    if (!t || !lesson) return;
    if (!this.run.open.includes(lesson.id)) this.showLayer(lesson.id);
    const sid = this.state.slideId;
    const open = this.run.shared[lesson.id] === taskId;
    if (open && keepOpen) return;
    this.update((s) => {
      const run = s.runs[sid];
      if (open) {
        delete run.shared[lesson.id];
        delete run.marks[taskId];
        for (const k of Object.keys(run.evidence)) delete run.evidence[k];
        return;
      }
      run.shared[lesson.id] = taskId;
      delete run.info[lesson.id];
    });
    if (!open) this.markShown([t]);
  }
  /** Đóng Task chung đang mở của bài học; không có thì trả false. */
  closeShared(lessonId: string): boolean {
    const id = this.run.shared[lessonId];
    if (!id) return false;
    this.openShared(id);
    return true;
  }
  /** Giáo viên đổi nhanh chế độ hiện của Task chung khi dạy (không lưu vào course). */
  setSharedMode(taskId: string, mode: SharedMode) {
    const sid = this.state.slideId;
    this.update((s) => {
      s.runs[sid].sharedMode[taskId] = mode;
    });
  }
  sharedZoom(taskId: string): number {
    return this.run.sharedZoom[taskId] ?? 1;
  }
  /** A− / A+: cỡ chữ của Task chung, 0,7–2 lần. */
  zoomShared(taskId: string, dir: 1 | -1) {
    const sid = this.state.slideId;
    const z = Math.round(Math.min(2, Math.max(0.7, this.sharedZoom(taskId) + dir * 0.1)) * 10) / 10;
    this.update((s) => {
      s.runs[sid].sharedZoom[taskId] = z;
    });
  }
  /** Chỗ đang tô trong Task chung. */
  marksOf(sharedId: string): string[] {
    return this.run.marks[sharedId] ?? [];
  }
  /** Tô một (hoặc vài) chỗ trong Task chung, mở Task chung nếu chưa mở (gợi ý / bằng chứng của câu). */
  markShared(sharedId: string, targets: string[]) {
    this.openShared(sharedId, true);
    const sid = this.state.slideId;
    this.update((s) => {
      if (targets.length) s.runs[sid].marks[sharedId] = [...targets];
      else delete s.runs[sid].marks[sharedId];
    });
  }
  evidenceOn(taskId: string): boolean {
    return !!this.run.evidence[taskId];
  }
  /**
   * "Xem bằng chứng" của Task (cũng chạy khi bật Hiện đáp án): mở Task chung mà Task trỏ tới (theo vai trò)
   * theo chế độ đang chọn và tô mọi đích bằng chứng; tắt thì bỏ tô.
   */
  setEvidence(taskId: string, on: boolean) {
    const task = this.slide.layers.find((l) => l.id === taskId);
    const shared = task ? sharedFor(this.slide, task) : null;
    if (!task || !shared || this.evidenceOn(taskId) === on) return;
    const targets = evidenceLinks(task).flatMap((l) => l.target);
    const sid = this.state.slideId;
    if (on) {
      if (!targets.length) return;
      this.markShared(shared.id, targets);
    } else
      this.update((s) => {
        delete s.runs[sid].marks[shared.id];
      });
    this.update((s) => {
      if (on) s.runs[sid].evidence[taskId] = true;
      else delete s.runs[sid].evidence[taskId];
    });
  }
  keywordsOn(sharedId: string): boolean {
    return !!this.run.keywords[sharedId];
  }
  setKeywords(sharedId: string, on: boolean) {
    const sid = this.state.slideId;
    this.update((s) => {
      if (on) s.runs[sid].keywords[sharedId] = true;
      else delete s.runs[sid].keywords[sharedId];
    });
  }

  private layerOf(objId: string | null): string | null {
    if (!objId) return null;
    const f = this.findObj(objId);
    return f && !f.layer.base ? f.layer.id : null;
  }

  // ----- Biến -----
  setVar(name: string, value: unknown, depth = 0) {
    const cur = this.run.vars[name];
    if (cur === undefined) return;
    const next = coerce(value, cur);
    if (next === cur) return;
    const sid = this.state.slideId;
    this.update((s) => {
      s.runs[sid].vars[name] = next;
    });
    this.fire('varChange', name, depth + 1);
  }

  // ----- Nội dung nhiều hình / nhiều chữ -----
  setShown(id: string, index: number, depth = 0) {
    const f = this.findObj(id);
    if (!f) return;
    const n = itemCount(f.obj);
    const at = ((Math.round(index) % n) + n) % n;
    const sid = this.state.slideId;
    const before = this.run.seen[id] ?? [0];
    const seen = before.includes(at) ? before : [...before, at];
    // Sang hình / nội dung khác thì âm của hình cũ dừng luôn.
    if (at !== (this.run.shown[id] ?? 0)) this.host.stopAudioOf?.(id);
    this.update((s) => {
      s.runs[sid].shown[id] = at;
      s.runs[sid].seen[id] = seen;
    });
    // "Xem hết các hình": phát một lần, lúc vừa xem đủ.
    if (n > 1 && seen.length === n && before.length < n) this.fire('complete', id, depth + 1);
  }

  closeZoom() {
    this.update((s) => {
      s.zoom = null;
      s.zoomShow = undefined;
    });
  }

  /** Đóng khung xem nhanh của Video. */
  closeQuick() {
    this.update((s) => {
      s.quick = null;
    });
  }

  // ----- Quiz -----
  /** Một bước làm bài của Quiz Card / Quiz đối tượng: cập nhật trạng thái rồi phát sự kiện cho trigger. */
  quizAct(objId: string, action: QuizAction) {
    const f = this.findObj(objId);
    const quiz = f ? quizDataOf(f.obj, f.layer.objects) : null;
    const cur = this.run.quiz[objId];
    if (!quiz || !cur) return;
    const { run, events } = quizStep(quiz, cur, action, this.rand);
    if (run === cur) return;
    const sid = this.state.slideId;
    const ok = events.some((e) => e.name === 'correct');
    const no = events.some((e) => e.name === 'wrong');
    this.update((s) => {
      s.runs[sid].quiz[objId] = run;
      if (ok && quiz.feedback?.confetti) s.celebrate += 1;
    });
    if (this.log) this.quizEv(objId, quiz, action, run, events);
    if (action.t === 'set') this.highlightPairTarget(objId, quiz, cur, action.q, action.resp);
    if (ok || no) {
      const ref = feedbackSound(
        quiz.feedback,
        ok ? 'correct' : 'wrong',
        this.course.theme.tokens.quiz as Record<string, unknown> | undefined,
      );
      if (ref) this.host.quizSound?.(ok ? 'ok' : 'no', objId, ref);
    }
    for (const e of events) {
      if (this.state.slideId !== sid) break;
      this.fire(e.name, objId);
    }
  }
  /**
   * Mốc 10 đợt 10 (dạng 5, Nối tiêu đề với đoạn): câu Ghép bật "Tô đoạn đích" thì đặt thẻ vào đoạn A, B, C… làm
   * đoạn đó được tô trong Task chung mà Task trỏ tới (mở Task chung nếu chưa mở).
   */
  private highlightPairTarget(
    objId: string,
    quiz: QuizData,
    before: QuizRun,
    qId: string,
    resp: string[],
  ) {
    const q = quiz.questions.find((x) => x.id === qId);
    const pairs = q?.pairs ?? [];
    if (!q?.highlightTarget || !pairs.length) return;
    const old = before.qs[qId]?.resp ?? [];
    const i = resp.findIndex((r, k) => r !== undefined && r !== '' && r !== old[k]);
    if (i < 0 || !pairs[i]) return;
    const LABEL = /^\s*(?:paragraph\s+|đoạn\s+)?\(?([A-H])\)?[.:]?\s*$/i;
    const other = pairs[Number(resp[i])];
    const m = LABEL.exec(pairs[i].item ?? '') ?? (other ? LABEL.exec(other.target ?? '') : null);
    if (!m) return;
    const label = m[1].toUpperCase();
    const layer = this.findObj(objId)?.layer;
    const task = layer ? slotHost(this.slide, layer.id) : null;
    const shared = task ? sharedFor(this.slide, task) : null;
    if (!shared) return;
    for (const l of layerTree(this.slide, shared.id))
      for (const o of l.objects) {
        if (o.type !== 'text') continue;
        const text = htmlToPlain(Array.isArray(o.text) ? (o.text[0] ?? '') : (o.text ?? ''));
        if (text.split('\n').some((line) => paragraphLabel(line) === label))
          return this.markShared(shared.id, [`${o.id}@${label}`]);
      }
  }
  /** Sự kiện học tập của một bước làm bài (A2 mục 3–4). */
  private quizEv(
    objId: string,
    quiz: QuizData,
    action: QuizAction,
    run: QuizRun,
    events: { name: string; q?: string }[],
  ) {
    const t = this.track;
    const layer = this.layerIdOf(objId);
    const key = (q: string) => `${objId}|${q}`;
    if (action.t === 'set') {
      t.dirty.add(key(action.q));
      this.ev('answer', {
        layer,
        obj: objId,
        q: action.q,
        result: { resp: respOf(quiz, action.q, run.qs[action.q]?.resp ?? action.resp) },
        attempt: this.attemptOf(key(action.q)),
      });
    } else if (action.t === 'submit') {
      for (const e of events) {
        if (!e.q || (e.name !== 'correct' && e.name !== 'wrong')) continue;
        const qs = run.qs[e.q];
        const q = quiz.questions.find((x) => x.id === e.q);
        const start = t.qAt.get(key(e.q)) ?? t.shownAt.get(objId) ?? t.slideAt;
        t.dirty.add(key(e.q));
        this.ev('submit', {
          layer,
          obj: objId,
          q: e.q,
          result: {
            ok: e.name === 'correct',
            score: qs?.score ?? 0,
            max: typeof q?.points === 'number' ? q.points : 1,
            resp: respOf(quiz, e.q, qs?.resp ?? []),
          },
          attempt: this.attemptOf(key(e.q)),
          ms: Math.max(0, this.now() - start),
        });
      }
    } else if (action.t === 'reset') {
      this.restartQuiz(objId, action.q);
      if (!action.q) t.shownAt.set(objId, this.now());
      else t.qAt.set(key(action.q), this.now());
      this.ev('retry', {
        layer,
        obj: objId,
        q: action.q ?? null,
        attempt: action.q ? this.attemptOf(key(action.q)) : null,
        x: { scope: 'question' },
      });
    } else if (action.t === 'go') {
      const q = quiz.questions[run.at];
      if (q && !t.qAt.has(key(q.id))) t.qAt.set(key(q.id), this.now());
    }
  }

  /** Quiz vùng bấm đang chờ trả lời mà Hotspot này là một vùng đáp án. */
  private zoneQuizzes(objId: string): string[] {
    return this.slide.layers.flatMap((l) =>
      l.objects
        .filter(
          (o) =>
            o.type === 'hotspotQuiz' &&
            Array.isArray(o.config?.zones) &&
            (o.config.zones as unknown[]).includes(objId) &&
            this.run.quiz[o.id] &&
            !this.run.quiz[o.id].complete,
        )
        .map((o) => o.id),
    );
  }

  /**
   * FreeQuiz cùng layer mà bấm vào đối tượng này là bấm một đáp án (đối tượng, hoặc nhóm chứa nó),
   * của câu chưa xong.
   */
  private freeQuizHits(objId: string) {
    const f = this.findObj(objId);
    if (!f) return [];
    return f.layer.objects.flatMap((fd) => {
      const run = isFreeQuiz(fd) ? this.run.quiz[fd.id] : null;
      if (!run) return [];
      return clickHits(fd, f.obj)
        .filter(({ q }) => run.qs[q.id] && !run.qs[q.id].done)
        .map((h) => ({ fd, ...h }));
    });
  }
  /** Bấm một đáp án của FreeQuiz: chọn / bỏ chọn, gắn / gỡ số thứ tự, nối / gỡ cặp. Chưa chấm. */
  private freeQuizClick(objId: string) {
    for (const { fd, q, key } of this.freeQuizHits(objId)) {
      const s = this.run.quiz[fd.id]?.qs[q.id];
      if (!s) continue;
      if (q.kind === 'match') {
        const quiz = quizDataOf(fd);
        const pairs = quiz?.questions.find((x) => x.id === q.id)?.pairs ?? [];
        const r = matchClick(pairs, s.resp, s.pick ?? null, key);
        this.quizAct(fd.id, { t: 'set', q: q.id, resp: r.resp });
        this.quizAct(fd.id, { t: 'pick', q: q.id, key: r.pick });
      } else this.quizAct(fd.id, { t: 'set', q: q.id, resp: clickResp(q.kind, s.resp, key) });
    }
  }

  // ----- Trigger -----
  /** Có gì xảy ra khi sự kiện này tới đối tượng này không (để chọn đối tượng nhận bấm). */
  handles(event: string, objId: string): boolean {
    if (this.slide.triggers.some((t) => matches(t, event, objId))) return true;
    if (event !== 'click') return false;
    if (this.zoneQuizzes(objId).length) return true;
    if (this.freeQuizHits(objId).length) return true;
    const f = this.findObj(objId);
    return !!f && (clickAudio(f.obj) !== null || opensFloat(f.obj));
  }

  /**
   * Bấm biểu tượng âm ở góc đối tượng: phát âm của hình / nội dung đang hiện; bấm lần nữa thì dừng.
   * Bấm vào chính đối tượng không phát âm này (đối tượng làm việc của nó: trigger, đổi hình…).
   */
  badge(objId: string) {
    if (this.stateOf(objId) === 'disabled') return;
    const f = this.findObj(objId);
    const audio = f ? objAudio(f.obj, this.run.shown[objId] ?? 0) : null;
    if (audio) this.host.playAudio(audio, objId);
  }

  /** Người dùng tác động lên đối tượng: Audio thì phát / dừng, rồi chạy trigger. */
  interact(event: 'click' | 'dblclick' | 'hold', objId: string) {
    if (this.stateOf(objId) === 'disabled') return;
    if (event === 'click') {
      const f = this.findObj(objId);
      const audio = f ? clickAudio(f.obj) : null;
      if (audio) this.host.playAudio(audio, objId);
      // Video, Icon Note: bấm mở khung nổi giữa màn hình. Video thì dừng âm đang phát (SPEC §10.4).
      if (f && opensFloat(f.obj)) {
        if (clickVideo(f.obj)) this.host.stopAudio();
        this.update((s) => {
          s.quick = objId;
        });
      }
    }
    this.fire(event, objId);
    // Bấm một vùng của Quiz vùng bấm = trả lời một lượt.
    if (event === 'click')
      for (const quizId of this.zoneQuizzes(objId)) {
        this.quizAct(quizId, { t: 'set', q: 'q', resp: [objId] });
        this.quizAct(quizId, { t: 'submit', q: 'q' });
      }
    // FreeQuiz: trigger "khi bấm" của đối tượng đã chạy ở trên, giờ mới chọn đáp án.
    if (event === 'click' && this.stateOf(objId) !== 'disabled') this.freeQuizClick(objId);
  }

  fire(event: string, source: string | null = null, depth = 0) {
    if (depth > MAX_DEPTH) return;
    const sid = this.state.slideId;
    const list = this.slide.triggers.filter((t) => matches(t, event, source));
    for (const t of list) {
      if (this.state.slideId !== sid) break; // đã chuyển slide: bỏ các trigger còn lại
      if (condsOk(t, this.run.vars)) this.exec(t, source, depth);
    }
  }

  private exec(t: Trigger, source: string | null, depth: number) {
    const sid = this.state.slideId;
    const objSource = OBJECT_EVENTS.has(t.event) ? source : null;
    const target = t.target ?? null;
    const obj = target ?? objSource;
    const v = t.value;
    switch (t.action) {
      case 'showLayer':
        if (target) this.showLayer(target, depth);
        break;
      case 'hideLayer': {
        const id = target ?? this.layerOf(objSource) ?? this.run.open[this.run.open.length - 1];
        if (id) this.closeLayer(id, depth);
        break;
      }
      case 'toggleLayer':
        if (!target) break;
        // Task chỉ đổi, không ẩn: "đảo hiện ẩn" tới Task không làm gì (SPEC §6.11).
        if (this.slide.layers.some((x) => x.id === target && isSlot(x))) break;
        if (this.run.open.includes(target)) this.closeLayer(target, depth);
        else this.showLayer(target, depth);
        break;
      case 'setState':
        if (!obj) break;
        this.update((s) => {
          const st = String(v ?? 'normal');
          if (st === 'normal') delete s.runs[sid].states[obj];
          else s.runs[sid].states[obj] = st;
        });
        break;
      case 'showObj':
      case 'hideObj':
        if (!obj) break;
        this.update((s) => {
          s.runs[sid].vis[obj] = t.action === 'showObj';
        });
        break;
      case 'goSlide':
        this.goSlide(target ?? String(v ?? 'next'), depth);
        break;
      case 'playAudio': {
        const f = target ? this.findObj(target) : null;
        const ref: AudioRef | null = f
          ? (clickAudio(f.obj) ?? objAudio(f.obj, this.run.shown[f.obj.id] ?? 0))
          : typeof v === 'string' && v
            ? v
            : null;
        if (ref) this.host.playAudio(ref, f ? f.obj.id : null);
        break;
      }
      case 'stopAudio':
        this.host.stopAudio();
        break;
      case 'openLink':
        if (typeof v === 'string' && v) this.host.openLink(v);
        break;
      case 'nextImage':
        if (obj) this.setShown(obj, (this.run.shown[obj] ?? 0) + (v === 'prev' ? -1 : 1), depth);
        break;
      case 'setImage':
        if (obj) this.setShown(obj, Number(v) || 0, depth);
        break;
      case 'zoomObj':
        if (!obj) break;
        this.update((s) => {
          s.zoom = obj;
          s.zoomShow = undefined;
        });
        break;
      case 'slideshow':
        // Trình chiếu: khung nổi xem hình kèm thumbnail để chọn hình (chỉ có nghĩa khi có từ 2 hình).
        if (!obj) break;
        this.update((s) => {
          s.zoom = obj;
          s.zoomShow = true;
        });
        break;
      case 'setVar':
        if (target) this.setVar(target, v, depth);
        break;
      case 'addVar':
        if (target)
          this.setVar(target, Number(this.run.vars[target]) + (Number(v ?? 1) || 0), depth);
        break;
      case 'toggleVar':
        if (target) this.setVar(target, !this.run.vars[target], depth);
        break;
      case 'fx':
        // Không nêu tên hiệu ứng: lấy hiệu ứng nhấn mạnh của chính đối tượng (mặc định theo theme).
        if (obj)
          this.host.emphasize(obj, String(v ?? this.findObj(obj)?.obj.fx?.emphasis ?? 'theme'));
        break;
      case 'emit': {
        const name = String(v ?? '');
        if (!name) break;
        if (name === 'celebrate')
          this.update((s) => {
            s.celebrate += 1;
          });
        this.host.emit(name, { slideId: sid, source });
        break;
      }
      case 'openTask':
        // Cùng nghĩa với "hiện layer" tới Task; đích không phải Task thì bỏ qua.
        if (target && this.slide.layers.some((x) => x.id === target && isSlot(x)))
          this.showLayer(target, depth);
        break;
    }
  }
}
