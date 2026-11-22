import { produce, produceWithPatches } from 'immer';
import { isQuestionPart, QUESTION_LEVEL } from './cardParts';
import { adoptStrays, baseLayer, findLayer, findObj, findSlide } from './courseOps';
import type { CourseStorage } from './storage';
import type { CoursePack, CourseSync, Patch } from './sync';
import type { Course, Layer, Slide } from './types';
import { validateCourse } from './validate';

/** `offline`: bài trên máy chủ, mất mạng: thay đổi giữ trên máy, gửi khi có mạng (mốc 11 đợt 6). */
export type SaveStatus = 'idle' | 'saved' | 'saving' | 'error' | 'offline';

export interface EditorState {
  course: Course | null;
  slideId: string;
  layerId: string;
  /** id các đối tượng đang chọn (trong layer đang soạn). */
  sel: string[];
  /** Block đang "vào trong" (bấm đúp); null = cấp layer. */
  scope: string | null;
  /** Nhóm đang "vào trong". */
  groupScope: string | null;
  /** Đối tượng đang sửa chữ tại chỗ. */
  editing: string | null;
  /** Hình đang chỉnh khung cắt ảnh. */
  cropping: string | null;
  /** Phần đang chọn của card / quiz đang chọn (Panel hiện ô của phần đó). */
  part: string | null;
  /** Phần chữ của card / quiz đang sửa tại chỗ (đường dẫn trong dữ liệu card), đi cùng `editing`. */
  editPath: string | null;
  /** Trạng thái đang xem / sửa của đối tượng đang chọn (click | selected | disabled; null = Thường). */
  stateView: string | null;
  /** Đang mở Xem trước (trình dạy phủ lên trình soạn). */
  preview: boolean;
  /** Nội dung đang hiện khi soạn của đối tượng nhiều nội dung / nhiều hình (id → chỉ số). */
  shown: Record<string, number>;
  canUndo: boolean;
  canRedo: boolean;
  saveStatus: SaveStatus;
  /** Đang kéo đối tượng trên thanh Trash (thả là đưa vào Trash). */
  trashHot: boolean;
  /** Liên kết bốn cạnh lề của Block (id → bật / tắt); chưa đặt = bật khi bốn cạnh đang bằng nhau. */
  padLink: Record<string, boolean>;
  lastError: string | null;
  /**
   * Chỉ xem: tên người đang giữ khóa sửa bài (bài trên máy chủ, KIEN-TRUC 5.2; mốc 11 đợt 5). null = sửa
   * được. Khác null thì mọi lần sửa bị từ chối như bài đã Hoàn thành.
   */
  viewOnly: string | null;
}

export interface OpenOptions {
  /** `seq` của bản đang mở trên máy chủ: gói kế tiếp là `seq + 1`. */
  seq?: number;
  viewOnly?: string | null;
  /** Đã xin khóa trước khi mở (bài trên máy chủ): không xin lại. */
  lockDone?: boolean;
}

interface HistoryEntry {
  course: Course;
  /** Tên bước (cho nhãn gói hoàn tác / làm lại). */
  label: string;
  /** Gói xuôi của bước: áp lên bản trước bước ra bản sau bước. */
  fwd: Patch[];
  /** Gói ngược của bước: áp lên bản sau bước ra bản trước bước. */
  inv: Patch[];
}

export interface EditOptions {
  /** Khóa gộp: các lần sửa liên tiếp cùng khóa trong 1,5 giây gộp thành một bước hoàn tác. */
  merge?: string;
}

export const HISTORY_LIMIT = 200;
export const MERGE_WINDOW_MS = 1500;
const SAVE_DELAY_MS = 300;

const EMPTY: EditorState = {
  course: null,
  slideId: '',
  layerId: '',
  sel: [],
  scope: null,
  groupScope: null,
  editing: null,
  cropping: null,
  part: null,
  editPath: null,
  stateView: null,
  preview: false,
  shown: {},
  canUndo: false,
  canRedo: false,
  saveStatus: 'idle',
  trashHot: false,
  padLink: {},
  lastError: null,
  viewOnly: null,
};

/**
 * Kho trạng thái của trình soạn. `edit` là hàm chỉnh sửa trung tâm (SPEC §1.4): mọi thay đổi
 * dữ liệu course đi qua đây để ghi lịch sử, kiểm hợp lệ, đánh dấu cần lưu và vẽ lại.
 */
export class EditorStore {
  private state: EditorState = EMPTY;
  private listeners = new Set<() => void>();
  private past: HistoryEntry[] = [];
  private future: HistoryEntry[] = [];
  private lastMerge: { key: string; at: number } | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private saving: Promise<void> = Promise.resolve();
  now: () => number = () => Date.now();
  /** `seq` cuối đã gửi, theo bài (mốc 8: tính trong lần chạy app; mốc 11 lấy từ máy chủ). */
  private seqs = new Map<string, number>();
  /** Bản lúc mở bài và `seq` lúc đó: dùng để kiểm phát lại gói (đợt 3 #1). Giữ cả sau khi đóng bài. */
  private replayFrom: { base: Course; seq: number; last: Course } | null = null;

  constructor(
    private storage: CourseStorage,
    /** Nơi nhận gói thay đổi (KIEN-TRUC mục 5). Không có thì không sinh gói. */
    readonly sync?: CourseSync,
  ) {}

  getState = (): EditorState => this.state;
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  private set(patch: Partial<EditorState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((fn) => fn());
  }
  /** Đổi trạng thái giao diện (không phải dữ liệu course). */
  ui(patch: Partial<Omit<EditorState, 'course' | 'canUndo' | 'canRedo' | 'saveStatus'>>) {
    this.set(patch);
  }

  open(course: Course, opts: OpenOptions = {}) {
    const prev = this.state.course;
    if (prev && prev.id !== course.id) void this.sync?.unlock(prev.id);
    if (opts.seq !== undefined) this.seqs.set(course.id, opts.seq);
    if (this.sync) {
      if (!opts.lockDone) void this.sync.lock(course.id);
      this.replayFrom = { base: course, seq: this.seqs.get(course.id) ?? 0, last: course };
    }
    this.past = [];
    this.future = [];
    this.lastMerge = null;
    const slide = course.scenes[0].slides[0];
    this.state = {
      ...EMPTY,
      course,
      slideId: slide.id,
      layerId: baseLayer(slide).id,
      saveStatus: 'saved',
      viewOnly: opts.viewOnly ?? null,
    };
    this.listeners.forEach((fn) => fn());
  }

  /**
   * Thay bản đang soạn bằng bản mới từ máy chủ đã áp lại các gói chưa gửi (lệch `seq`, KIEN-TRUC 5.2).
   * Giữ slide / layer đang mở nếu còn; lịch sử hoàn tác bắt đầu lại.
   */
  replaceCourse(course: Course, seq: number) {
    if (this.state.course?.id !== course.id) return;
    this.seqs.set(course.id, seq);
    this.past = [];
    this.future = [];
    this.lastMerge = null;
    if (this.replayFrom?.base.id === course.id)
      this.replayFrom = { base: course, seq, last: course };
    this.set({ course, ...this.fixContext(course), canUndo: false, canRedo: false });
  }

  /** Trạng thái lưu do nơi đồng bộ báo (bài trên máy chủ). */
  setSaveStatus(saveStatus: SaveStatus) {
    if (this.state.course) this.set({ saveStatus });
  }

  /** Chuyển sang chỉ xem (`holder` = người đang giữ khóa) hoặc sửa được lại (null). */
  setViewOnly(holder: string | null) {
    if (this.state.course) this.set({ viewOnly: holder, editing: null });
  }

  async close() {
    const id = this.state.course?.id;
    await this.flush();
    if (id) void this.sync?.unlock(id);
    this.past = [];
    this.future = [];
    this.set({ ...EMPTY });
  }

  get locked(): boolean {
    return this.state.course?.status === 'done' || this.state.viewOnly !== null;
  }

  /**
   * Hàm chỉnh sửa trung tâm. `recipe` sửa bản nháp (immer); kết quả được kiểm hợp lệ trước khi nhận.
   * Trả về false (và không đổi gì) nếu course đã khóa hoặc kết quả không hợp lệ.
   */
  edit(label: string, recipe: (draft: Course) => void, opts: EditOptions = {}): boolean {
    const before = this.state.course;
    if (!before || this.locked) return false;
    const slideId = this.state.slideId;
    const run = (draft: Course) => {
      recipe(draft);
      // Giữ luật của Task (SPEC §6.4 luật 6): đối tượng vừa bị đặt thẳng lên layer Task của slide
      // đang soạn được đưa vào Block gốc, trong cùng bước hoàn tác.
      const slide = findSlide(draft, slideId)?.slide;
      if (slide) for (const l of slide.layers) if (l.kind === 'task') adoptStrays(l);
    };
    // Có nơi nhận gói thì sinh gói xuôi / ngược (KIEN-TRUC mục 5.1); không thì như cũ.
    let after: Course;
    let fwd: Patch[] = [];
    let inv: Patch[] = [];
    if (this.sync) [after, fwd, inv] = produceWithPatches(before, run);
    else after = produce(before, run);
    if (after === before) return true;
    const v = validateCourse(after);
    if (!v.ok) {
      console.error(`[edit] "${label}" bị từ chối:`, v.errors);
      this.set({ lastError: `Không thực hiện được "${label}": ${v.errors[0]}` });
      return false;
    }
    const t = this.now();
    const merged =
      opts.merge !== undefined &&
      this.lastMerge?.key === opts.merge &&
      t - this.lastMerge.at <= MERGE_WINDOW_MS &&
      this.past.length > 0;
    if (merged) {
      // Sửa gộp: bước hoàn tác cũ nối thêm gói của lần sửa này.
      const top = this.past[this.past.length - 1];
      top.fwd = [...top.fwd, ...fwd];
      top.inv = [...inv, ...top.inv];
    } else {
      this.past.push({ course: before, label, fwd, inv });
      if (this.past.length > HISTORY_LIMIT) this.past.shift();
    }
    this.lastMerge = opts.merge !== undefined ? { key: opts.merge, at: t } : null;
    this.future = [];
    this.emitPack(before.id, label, fwd, after);
    this.commit(after);
    return true;
  }

  undo() {
    const entry = this.past.pop();
    if (!entry || !this.state.course || this.locked) return;
    this.future.push({ ...entry, course: this.state.course });
    this.lastMerge = null;
    this.emitPack(entry.course.id, `Hoàn tác: ${entry.label}`, entry.inv, entry.course);
    this.commit(entry.course);
  }

  redo() {
    const entry = this.future.pop();
    if (!entry || !this.state.course || this.locked) return;
    this.past.push({ ...entry, course: this.state.course });
    this.lastMerge = null;
    this.emitPack(entry.course.id, `Làm lại: ${entry.label}`, entry.fwd, entry.course);
    this.commit(entry.course);
  }

  /** Gửi một gói thay đổi (KIEN-TRUC mục 5.1): mỗi bước sửa / hoàn tác / làm lại một gói. */
  private emitPack(courseId: string, label: string, patches: Patch[], after: Course) {
    if (!this.sync) return;
    const seq = (this.seqs.get(courseId) ?? 0) + 1;
    this.seqs.set(courseId, seq);
    const pack: CoursePack = { courseId, seq, label, patches };
    this.sync.push(pack, after);
  }

  /**
   * Cho kiểm tự động (đợt 3 #1): bản lúc mở bài, `seq` lúc đó và bản cuối cùng đã nhận (kể cả khi bài đã
   * đóng). Áp các gói có `seq` lớn hơn lên `base` phải ra đúng `last`.
   */
  get replayRef() {
    return this.replayFrom;
  }

  /** Ngắt gộp: lần sửa kế tiếp luôn là một bước hoàn tác mới. */
  breakMerge() {
    this.lastMerge = null;
  }

  private commit(course: Course) {
    if (this.replayFrom && this.replayFrom.base.id === course.id) this.replayFrom.last = course;
    this.set({
      course,
      ...this.fixContext(course),
      canUndo: this.past.length > 0,
      canRedo: this.future.length > 0,
      saveStatus: 'saving',
      lastError: null,
    });
    this.scheduleSave();
  }

  /** Giữ slide / layer / lựa chọn trỏ tới thứ còn tồn tại sau khi dữ liệu đổi. */
  private fixContext(course: Course): Partial<EditorState> {
    const s = this.state;
    const found = findSlide(course, s.slideId);
    const slide = found?.slide ?? course.scenes[0].slides[0];
    const layer = findLayer(slide, s.layerId) ?? baseLayer(slide);
    const ids = new Set(layer.objects.map((o) => o.id));
    const sel = s.sel.filter((id) => ids.has(id));
    return {
      slideId: slide.id,
      layerId: layer.id,
      sel: sel.length === s.sel.length ? s.sel : sel,
      scope: s.scope && ids.has(s.scope) ? s.scope : null,
      groupScope:
        s.groupScope && layer.objects.some((o) => o.group === s.groupScope) ? s.groupScope : null,
      editing: s.editing && ids.has(s.editing) ? s.editing : null,
      cropping: s.cropping && ids.has(s.cropping) ? s.cropping : null,
    };
  }

  private scheduleSave() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => void this.flush(), SAVE_DELAY_MS);
  }

  /**
   * Lưu ngay bản hiện tại (nếu đang chờ lưu). Lệnh ghi được phát ngay trong lần gọi này
   * (không xếp hàng sau lần ghi trước) để kịp chạy khi trang sắp đóng.
   */
  async flush(): Promise<void> {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    const course = this.state.course;
    if (!course || this.state.saveStatus !== 'saving') return this.saving;
    const write = this.storage.save(course);
    this.saving = Promise.all([this.saving, write])
      .then(() => {
        if (this.state.course === course) this.set({ saveStatus: 'saved' });
      })
      .catch((e) => {
        // Mất mạng (bài trên máy chủ): thay đổi đã giữ trên máy, không phải lỗi.
        const offline = (e as { offline?: boolean } | null)?.offline === true;
        if (!offline) console.error('[lưu] lỗi', e);
        if (this.state.course === course) this.set({ saveStatus: offline ? 'offline' : 'error' });
      });
    return this.saving;
  }

  // ----- Truy cập nhanh ngữ cảnh đang soạn -----
  get course(): Course {
    if (!this.state.course) throw new Error('Chưa mở course');
    return this.state.course;
  }
  get slide(): Slide {
    return findSlide(this.course, this.state.slideId)!.slide;
  }
  get layer(): Layer {
    return findLayer(this.slide, this.state.layerId) ?? baseLayer(this.slide);
  }

  gotoSlide(slideId: string) {
    const found = findSlide(this.course, slideId);
    if (!found) return;
    this.set({
      slideId,
      layerId: baseLayer(found.slide).id,
      sel: [],
      scope: null,
      groupScope: null,
      editing: null,
      cropping: null,
      stateView: null,
    });
  }
  /**
   * Sang layer khác. `carry` (đổi Task khi soạn, SPEC §6.7): đang chọn đúng một đối tượng thì chọn đối
   * tượng cùng loại, cùng tên ở layer mới và giữ phần đang chọn của card; trả về false nếu layer mới
   * không có đối tượng tương ứng (khi đó không chọn gì, Panel hiện cả layer).
   */
  gotoLayer(layerId: string, opts: { carry?: boolean } = {}): boolean {
    const next = findLayer(this.slide, layerId);
    if (!next) return false;
    const s = this.state;
    const from = opts.carry && s.sel.length === 1 ? findObj(this.layer, s.sel[0]) : null;
    const twin = from
      ? (next.objects.find((o) => o.type === from.type && o.name === from.name) ?? null)
      : null;
    // Đang ở cấp Câu n / Đáp án của Quiz Card (SPEC §8.5.1): giữ Câu n nếu Quiz Card ở layer mới
    // có câu đó (đáp án thì lùi về câu, vì đáp án của hai card khác nhau); không có thì về cấp card.
    let part = twin ? s.part : null;
    let shown = s.shown;
    if (twin && from && twin.type === 'quizCard' && isQuestionPart(part)) {
      const n = s.shown[from.id] ?? 0;
      const count = (twin.quiz as { questions?: unknown[] } | undefined)?.questions?.length ?? 0;
      if (n < count) {
        shown = { ...shown, [twin.id]: n };
        if (part!.startsWith('opt:')) part = QUESTION_LEVEL;
      } else part = null;
    }
    this.set({
      layerId,
      sel: twin ? [twin.id] : [],
      scope: twin?.parent ?? null,
      groupScope: null,
      editing: null,
      cropping: null,
      editPath: null,
      part,
      shown,
      stateView: null,
    });
    return !from || !!twin;
  }
  select(
    ids: string[],
    extra: Partial<
      Pick<EditorState, 'scope' | 'groupScope' | 'editing' | 'cropping' | 'part' | 'editPath'>
    > = {},
  ) {
    const same =
      ids.length === this.state.sel.length && ids.every((id, i) => id === this.state.sel[i]);
    this.set({
      sel: ids,
      editing: null,
      cropping: null,
      part: same ? this.state.part : null,
      editPath: null,
      stateView: same ? this.state.stateView : null,
      ...extra,
    });
  }
}

/** Trợ giúp cho recipe: lấy slide / layer nháp đang soạn. */
export function draftSlide(draft: Course, slideId: string): Slide {
  const f = findSlide(draft, slideId);
  if (!f) throw new Error(`Không thấy slide ${slideId}`);
  return f.slide;
}
export function draftLayer(draft: Course, slideId: string, layerId: string): Layer {
  const l = findLayer(draftSlide(draft, slideId), layerId);
  if (!l) throw new Error(`Không thấy layer ${layerId}`);
  return l;
}
