// Bộ máy chạy bài khi dạy (SPEC §2.6, §2.7, §10): trạng thái slide, trigger, biến, layer phụ.
// Không đụng DOM: âm thanh, link, hiệu ứng đi qua `Host` để kiểm đơn vị được.
import { produce } from 'immer';
import { allSlides } from '../core/courseOps';
import type { Course, Layer, Obj, Slide, Trigger } from '../core/types';
import {
  quizDataOf,
  quizStep,
  startQuiz,
  type QuizAction,
  type QuizData,
  type QuizRun,
} from '../lecture/card/quiz';

export type VarValue = number | string | boolean;
import { hasAudios, objAudio, type AudioRef } from '../lecture/audio';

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
}
export interface RunState {
  slideId: string;
  runs: Record<string, SlideRun>;
  /** Hình đang phóng to toàn màn hình. */
  zoom: string | null;
  /** Đối tượng đang mở ở khung nổi (SPEC §10.4): Video (xem nhanh) hoặc Icon Note. */
  quick: string | null;
  /** Số lần phát pháo giấy (sự kiện ngoài `celebrate`). */
  celebrate: number;
}

export interface Host {
  playAudio(ref: AudioRef, sourceId: string | null): void;
  stopAudio(): void;
  openLink(url: string): void;
  emphasize(objId: string, name: string): void;
  emit(name: string, detail: { slideId: string; source: string | null }): void;
  /** Dừng âm nếu âm đang phát là của đối tượng này (đổi sang hình / nội dung khác). */
  stopAudioOf?(objId: string): void;
  /** Âm phản hồi đúng / sai của quiz (CARD-QUIZ §3.4). */
  quizSound?(kind: 'ok' | 'no', objId: string): void;
}

export const EXTERNAL_EVENTS = ['answer.correct', 'answer.wrong', 'activity.complete', 'celebrate'];
const MAX_DEPTH = 20;

// ---------- Hàm thuần ----------

/** Mọi quiz của slide (Quiz Card và Quiz đối tượng) kèm dữ liệu đã đưa về một mô hình. */
export function slideQuizzes(slide: Slide): { obj: Obj; quiz: QuizData }[] {
  const out: { obj: Obj; quiz: QuizData }[] = [];
  for (const l of slide.layers)
    for (const obj of l.objects) {
      const quiz = quizDataOf(obj);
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
  };
}

/** Layer phụ đang thấy được, dưới lên trên: layer mở sau có `hideOthers` che các layer mở trước nó. */
export function visibleLayers(slide: Slide, open: string[]): Layer[] {
  const out: Layer[] = [];
  for (let i = open.length - 1; i >= 0; i--) {
    const l = slide.layers.find((x) => x.id === open[i] && !x.base);
    if (!l) continue;
    out.unshift(l);
    if (l.props?.hideOthers) break;
  }
  return out;
}

/**
 * Khi mở lại một layer phụ: "reset" = mọi thứ trong layer về đầu, "keep" = giữ trạng thái lần trước
 * (mặc định). Lưu ở `layer.media.onRevisit` (`props` cấm khóa lạ trong schema).
 */
export function layerRevisit(layer: Layer): 'reset' | 'keep' {
  return (layer.media as { onRevisit?: string } | null | undefined)?.onRevisit === 'reset'
    ? 'reset'
    : 'keep';
}

/** Layer nền tạm dừng khi một layer phụ đang thấy có `pauseBase` (SPEC §2.3, KHUNG). */
export function basePaused(layers: Layer[]): boolean {
  return layers.some((l) => !l.base && !!l.props?.pauseBase);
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
  if (event === 'varChange') return !t.source || t.source === source;
  if (event === 'key')
    return !t.source || t.source.toLowerCase() === String(source ?? '').toLowerCase();
  return true; // enterSlide, leaveSlide, enterTask, leaveTask
}

function coerce(value: unknown, like: VarValue | undefined): VarValue {
  if (typeof like === 'number') return Number(value) || 0;
  if (typeof like === 'boolean') return value === true || value === 'true' || value === 1;
  if (typeof like === 'string') return String(value ?? '');
  return typeof value === 'number' || typeof value === 'boolean' ? value : String(value ?? '');
}

// ---------- Bộ máy ----------

export class Runtime {
  private state: RunState;
  private listeners = new Set<() => void>();
  private slides: Slide[];
  private started = false;
  /** Nguồn số ngẫu nhiên (xáo đáp án); kiểm tự động thay bằng hàm cố định. */
  rand: () => number = Math.random;

  constructor(
    readonly course: Course,
    startSlideId: string | null,
    private host: Host,
  ) {
    this.slides = allSlides(course);
    const first = this.slides.find((s) => s.id === startSlideId) ?? this.slides[0];
    this.state = { slideId: first.id, runs: {}, zoom: null, quick: null, celebrate: 0 };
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
    this.state = next;
    this.listeners.forEach((l) => l());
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
    return [base, ...visibleLayers(slide, this.run.open)];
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
    this.update((s) => {
      const keep = slide.settings?.onRevisit === 'keep' && s.runs[slideId];
      if (!keep) s.runs[slideId] = freshRun(slide, this.rand);
      s.slideId = slideId;
      s.zoom = null;
      s.quick = null;
    });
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
    this.enter(to.id, depth);
  }

  // ----- Layer -----
  showLayer(id: string) {
    const l = this.slide.layers.find((x) => x.id === id);
    if (!l || l.base) return;
    const sid = this.state.slideId;
    const reopen = !this.run.open.includes(id) && layerRevisit(l) === 'reset';
    const quizzes = reopen
      ? l.objects.flatMap((obj) => {
          const quiz = quizDataOf(obj);
          return quiz && quiz.questions?.length ? [{ id: obj.id, quiz }] : [];
        })
      : [];
    this.update((s) => {
      const run = s.runs[sid];
      run.open = [...run.open.filter((x) => x !== id), id];
      if (!reopen) return;
      // "Đặt lại": đối tượng của layer về trạng thái đầu (hiện / ẩn, trạng thái, hình đang hiện, bài làm).
      for (const o of l.objects) {
        delete run.vis[o.id];
        delete run.states[o.id];
        delete run.shown[o.id];
        delete run.seen[o.id];
      }
      for (const q of quizzes) run.quiz[q.id] = startQuiz(q.quiz, this.rand);
    });
  }
  /** Đóng layer: các layer nó che hiện lại (đóng lùi từng cấp, SPEC §2.3). */
  closeLayer(id: string) {
    const sid = this.state.slideId;
    if (!this.run.open.includes(id)) return;
    this.update((s) => {
      const run = s.runs[sid];
      run.open = run.open.filter((x) => x !== id);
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
    const quiz = f ? quizDataOf(f.obj) : null;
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
    if ((ok || no) && quiz.feedback?.sound !== false)
      this.host.quizSound?.(ok ? 'ok' : 'no', objId);
    for (const e of events) {
      if (this.state.slideId !== sid) break;
      this.fire(e.name, objId);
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

  // ----- Trigger -----
  /** Có gì xảy ra khi sự kiện này tới đối tượng này không (để chọn đối tượng nhận bấm). */
  handles(event: string, objId: string): boolean {
    if (this.slide.triggers.some((t) => matches(t, event, objId))) return true;
    if (event !== 'click') return false;
    if (this.zoneQuizzes(objId).length) return true;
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
        if (target) this.showLayer(target);
        break;
      case 'hideLayer': {
        const id = target ?? this.layerOf(objSource) ?? this.run.open[this.run.open.length - 1];
        if (id) this.closeLayer(id);
        break;
      }
      case 'toggleLayer':
        if (!target) break;
        if (this.run.open.includes(target)) this.closeLayer(target);
        else this.showLayer(target);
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
        // Task thuộc Layer Bài học: làm ở mốc 7.
        break;
    }
  }
}
