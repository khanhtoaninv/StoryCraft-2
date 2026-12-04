// Trạng thái của màn dạy (mốc 13a): công cụ, ghi chú theo trang, hẹn giờ, ngăn Quản lớp, vòng quay.
// Một đối tượng thay đổi được, giống biến `S` của bản phác; thành phần React đăng ký bằng `useTeach`
// (useSyncExternalStore) nên chỉ vẽ lại khi gọi `emit()`. Nét đang vẽ dở thì vẽ thẳng lên canvas, không emit.
import { useSyncExternalStore } from 'react';
import {
  History,
  INK_COLORS,
  INK_NAMES,
  applyInk,
  emptyInk,
  inkCount,
  serInk,
  type Cover,
  type MiniBoard,
  type PageInk,
  type Stroke,
  type TextObj,
  type TextSize,
} from './inkKit';
import { emptySave, type TeachSave, type TeachStore } from './inkStore';
import type { WheelItem } from './teachLogic';

export type Tool = 'cur' | 'pen' | 'shape' | 'hl' | 'er' | 'spot' | 'zoom' | 'text' | 'cover';
/** Hộp phụ đang mở trên thanh công cụ. */
export type Pop = 'ink' | 'shape' | 'text' | 'spot' | 'board' | 'tim' | null;
export type Sel = { k: 's'; o: Stroke } | { k: 't'; o: TextObj } | { k: 'c'; o: Cover } | null;
export type Tab = 'att' | 'les' | 'hw' | 'gam' | 'live';
export type GameMode = 'duo' | 'call' | 'wheel';

/** Trang đang chiếu, do nội dung báo lên. `step` chỉ có khi nội dung tự lật trang được (slide của bài). */
export interface PageInfo {
  id: string;
  at: number;
  count: number;
  name: string;
  step?: (d: 1 | -1) => void;
}

export interface Wheel {
  kind: 'stu' | 'num';
  n: number;
  noRep: boolean;
  won: string[];
  hist: string[];
  last: WheelItem | null;
  big: boolean;
  spin: boolean;
}

export interface Dialog {
  title: string;
  body: string;
  ok: string;
  fn: () => void;
}

const SAVE_DELAY = 600;

export class TeachModel {
  private subs = new Set<() => void>();
  private ver = 0;
  private timerSave: ReturnType<typeof setTimeout> | null = null;
  private loaded = false;

  constructor(
    readonly session: string,
    private store: TeachStore | null,
  ) {}

  // ----- ghi chú theo trang (lưu) -----
  pages: Record<string, PageInk> = {};
  hist: Record<string, History> = {};
  /** Số bảng trắng toàn màn hình. */
  boards = 1;
  shown = new Set<string>();

  // ----- nội dung đang chiếu -----
  /** Mã mục đang chiếu của buổi (đổi mục thì trang tính lại). */
  itemKey = '';
  page: PageInfo = { id: '0', at: 0, count: 1, name: '' };
  /** Bảng trắng toàn màn hình đang mở (1 trở lên), 0 là không. */
  board = 0;
  /** Sản phẩm học sinh đang chiếu (thay nội dung buổi; nét vẽ riêng). */
  work: { id: string; title: string; url: string } | null = null;

  // ----- công cụ -----
  tool: Tool = 'cur';
  /** Thanh đáy đang nhô lên. */
  open = false;
  pop: Pop = null;
  cols = {
    pen: INK_COLORS[0] as string,
    hl: INK_COLORS[4] as string,
    shp: INK_COLORS[0] as string,
    txt: INK_COLORS[0] as string,
  };
  sizes = { pen: 4, hl: 10, shp: 4 };
  shape: 'rect' | 'circle' = 'rect';
  tsize: TextSize = 'M';
  spotMode: 'dim' | 'solid' = 'dim';
  spot = { x: 0.5, y: 0.5, r: 170 };
  /** [dịch x, dịch y, hệ số] của vùng phóng to (px của khung chiếu). */
  zoom: [number, number, number] | null = null;
  screen: 'black' | 'white' | null = null;
  sel: Sel = null;
  hint = '';
  private hintTimer: ReturnType<typeof setTimeout> | null = null;

  // ----- hẹn giờ -----
  timer: { end: number; paused?: number } | null = null;
  tbig = false;
  tick = false;
  tpop = false;

  // ----- hộp thoại, thông báo nhanh -----
  dialog: Dialog | null = null;
  snack: { text: string; undo: () => void } | null = null;

  // ----- ngăn Quản lớp -----
  drawer = false;
  tab: Tab = 'att';
  /** Thẻ BTVN đang mở. */
  hwOpen: string | null = null;
  q = '';
  // ----- Gamify -----
  mode: GameMode = 'duo';
  acc: 'all' | 'sep' = 'all';
  fxOn = true;
  negFx = true;
  score: [number, number] = [0, 0];
  log: string[] = [];
  called: string[] = [];
  lastCalled: string | null = null;
  wh: Wheel = {
    kind: 'stu',
    n: 20,
    noRep: true,
    won: [],
    hist: [],
    last: null,
    big: false,
    spin: false,
  };
  /** Hiệu ứng điểm đang hiện giữa khung chiếu. */
  fx: { pos: boolean; id: number } | null = null;

  // ===== đăng ký =====
  subscribe = (fn: () => void) => {
    this.subs.add(fn);
    return () => this.subs.delete(fn);
  };
  getVersion = () => this.ver;
  emit() {
    this.ver++;
    this.subs.forEach((f) => f());
  }

  // ===== lưu / nạp =====
  async hydrate() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const s = await this.store?.load(this.session);
      if (s) {
        this.pages = s.pages;
        this.boards = Math.max(1, s.boards);
        this.shown = new Set(s.shown);
        this.score = s.game.score;
        this.log = s.game.log;
        this.called = s.game.called;
        this.hist = {};
        this.hh();
        this.emit();
      }
    } catch {
      /* không đọc được thì bắt đầu trống */
    }
  }
  toSave(): TeachSave {
    const base = emptySave();
    return {
      ...base,
      pages: this.pages,
      boards: this.boards,
      shown: [...this.shown],
      game: { score: this.score, log: this.log.slice(-40), called: this.called },
    };
  }
  scheduleSave() {
    if (!this.store) return;
    if (this.timerSave) clearTimeout(this.timerSave);
    this.timerSave = setTimeout(() => this.flushSave(), SAVE_DELAY);
  }
  flushSave() {
    if (this.timerSave) clearTimeout(this.timerSave);
    this.timerSave = null;
    void this.store?.save(this.session, this.toSave()).catch(() => undefined);
  }

  // ===== trang và ghi chú =====
  /** Khóa lưu của trang đang xem. */
  key() {
    if (this.work) return `w:${this.work.id}`;
    if (this.board) return `b${this.board}`;
    return `${this.itemKey}:${this.page.id}`;
  }
  /** Ghi chú của trang đang xem (tạo nếu chưa có). */
  ink(k = this.key()): PageInk {
    return (this.pages[k] ??= emptyInk());
  }
  peek(k = this.key()): PageInk | undefined {
    return this.pages[k];
  }
  hh(k = this.key()): History {
    return (this.hist[k] ??= new History(serInk(this.pages[k])));
  }
  count() {
    return inkCount(this.pages[this.key()]);
  }
  /** Ghi một bước hoàn tác nếu trang đổi, rồi lưu. Gọi sau mỗi thao tác của người dùng. */
  commit() {
    const k = this.key();
    this.hh(k).push(serInk(this.pages[k]));
    this.scheduleSave();
    this.emit();
  }
  undo() {
    const k = this.key();
    const s = this.hh(k).undo(serInk(this.pages[k]));
    if (s == null) return this.flash('Không còn gì để hoàn tác ở trang này');
    applyInk(this.ink(k), s);
    this.sel = null;
    this.scheduleSave();
    this.emit();
  }
  redo() {
    const k = this.key();
    const s = this.hh(k).redo(serInk(this.pages[k]));
    if (s == null) return this.flash('Không còn gì để làm lại');
    applyInk(this.ink(k), s);
    this.sel = null;
    this.scheduleSave();
    this.emit();
  }
  /** Xóa hết nét, chữ, ô che, nét ở bảng nhỏ của trang (hỏi nếu hơn 3 đối tượng). */
  clearPage() {
    const n = this.count();
    if (!n) return this.flash('Trang này chưa có gì để xóa');
    const doIt = () => {
      const k = this.ink();
      k.strokes = [];
      k.texts = [];
      k.covers = [];
      if (k.mini) k.mini.strokes = [];
      this.sel = null;
      this.commit();
    };
    if (n > 3)
      this.ask(
        'Xóa hết nét, chữ, ô che của trang này?',
        `Có ${n} đối tượng sẽ bị xóa khỏi trang đang xem. Bấm Ctrl+Z ngay sau đó vẫn hoàn tác được.`,
        'Xóa hết',
        doIt,
      );
    else doIt();
  }
  /** Báo nội dung đang chiếu và trang hiện tại. */
  setContent(itemKey: string, page: PageInfo) {
    const changed = this.itemKey !== itemKey || this.page.id !== page.id;
    this.itemKey = itemKey;
    this.page = page;
    if (changed) {
      this.sel = null;
      this.hh();
    }
    this.emit();
  }
  setMini(patch: Partial<MiniBoard>) {
    const k = this.ink();
    k.mini = Object.assign(
      { on: false, x: 0.3, y: 0.18, w: 0.42, h: 0.5, strokes: [] },
      k.mini,
      patch,
    );
  }

  // ===== công cụ =====
  flash(msg: string) {
    this.hint = msg;
    if (this.hintTimer) clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => {
      this.hint = '';
      this.emit();
    }, 1300);
    this.emit();
  }
  ask(title: string, body: string, ok: string, fn: () => void) {
    this.dialog = { title, body, ok, fn };
    this.emit();
  }
  say(text: string, undo: () => void) {
    this.snack = { text, undo };
    this.emit();
  }
  /** Màu bút hiện của công cụ (null nếu công cụ không có màu). */
  inkKey(t: Tool = this.tool): 'pen' | 'hl' | 'shp' | 'txt' | null {
    return t === 'pen'
      ? 'pen'
      : t === 'hl'
        ? 'hl'
        : t === 'shape'
          ? 'shp'
          : t === 'text'
            ? 'txt'
            : null;
  }
  setTool(t: Tool | 'clr' | 'blk' | 'brd' | 'tim') {
    if (t === 'clr') return this.clearPage();
    if (t === 'blk') {
      this.screen = 'black';
      return this.emit();
    }
    if (t === 'brd') {
      const m = this.peek()?.mini;
      if (this.board) {
        this.board = 0;
        this.pop = null;
      } else if (m?.on) {
        m.on = false;
        this.pop = null;
        this.scheduleSave();
      } else this.pop = this.pop === 'board' ? null : 'board';
      this.tool = 'cur';
      this.zoom = null;
      return this.emit();
    }
    if (t === 'tim') {
      this.pop = this.pop === 'tim' ? null : 'tim';
      return this.emit();
    }
    this.sel = null;
    this.tool = t;
    this.pop =
      t === 'pen' || t === 'hl'
        ? 'ink'
        : t === 'shape'
          ? 'shape'
          : t === 'text'
            ? 'text'
            : t === 'spot'
              ? 'spot'
              : null;
    if (!this.open) {
      const k = this.inkKey(t);
      const names: Record<Tool, string> = {
        cur: 'Con trỏ',
        pen: 'Bút',
        shape: 'Hình khối',
        hl: 'Dạ quang',
        er: 'Tẩy',
        spot: 'Đèn soi',
        zoom: 'Phóng to vùng',
        text: 'Chữ',
        cover: 'Che / hiện',
      };
      this.flash(
        names[t] +
          (k
            ? ` · ${INK_NAMES[INK_COLORS.indexOf(this.cols[k] as (typeof INK_COLORS)[number])] ?? ''}`
            : t === 'spot'
              ? ` · ${this.spotMode === 'dim' ? 'nền mờ' : 'đen đặc'}`
              : ''),
      );
    }
    this.emit();
  }
  toggleOpen() {
    this.open = !this.open;
    if (!this.open) this.pop = null;
    this.emit();
  }
  toggleDrawer() {
    this.drawer = !this.drawer;
    this.emit();
  }
  /** Lật trang trong bảng trắng toàn màn hình, hoặc nhờ nội dung lật. */
  nav(d: 1 | -1) {
    this.sel = null;
    if (this.board) {
      const b = this.board + d;
      if (b >= 1 && b <= this.boards) {
        this.board = b;
        this.hh();
        this.emit();
      }
      return;
    }
    this.page.step?.(d);
  }
  addBoard() {
    this.boards++;
    this.board = this.boards;
    this.hh();
    this.scheduleSave();
    this.emit();
  }
  /** Esc: lùi một tầng. Trả true nếu đã xử lý. */
  escape(): boolean {
    if (this.dialog) {
      this.dialog = null;
    } else if (this.wh.big && !this.wh.spin) this.wh.big = false;
    else if (this.tbig) this.tbig = false;
    else if (this.screen) this.screen = null;
    else if (this.zoom) this.zoom = null;
    else if (this.open) {
      this.open = false;
      this.pop = null;
    } else if (this.pop) this.pop = null;
    else if (this.tool !== 'cur') this.tool = 'cur';
    else return false;
    this.emit();
    return true;
  }

  // ===== hẹn giờ =====
  timerLeft() {
    const T = this.timer;
    if (!T) return 0;
    return T.paused != null ? T.paused : Math.max(0, T.end - Date.now());
  }
  setTimer(min: number) {
    this.timer = { end: Date.now() + min * 60000 };
    this.pop = null;
    this.tpop = false;
    this.emit();
  }
  pauseTimer() {
    const T = this.timer;
    if (!T) return;
    if (T.paused != null) {
      T.end = Date.now() + T.paused;
      delete T.paused;
    } else T.paused = Math.max(0, T.end - Date.now());
    this.emit();
  }
  stopTimer() {
    this.timer = null;
    this.tbig = false;
    this.tpop = false;
    this.emit();
  }

  // ===== Gamify =====
  addScore(team: 0 | 1, v: number, names: [string, string]) {
    this.score[team] = Math.max(0, this.score[team] + v);
    this.log.push(`${names[team]} ${v > 0 ? '+' : ''}${v} · hai đội`);
    if (this.fxOn && (v > 0 || this.negFx)) this.fx = { pos: v > 0, id: Date.now() };
    this.scheduleSave();
    this.emit();
  }
  resetWheel() {
    this.wh.won = [];
    this.wh.hist = [];
    this.wh.last = null;
    this.emit();
  }
  markShown(id: string) {
    this.shown.add(id);
    this.scheduleSave();
  }
}

/** Đăng ký thành phần với mô hình: vẽ lại mỗi lần `emit()`. */
export function useTeach(m: TeachModel) {
  return useSyncExternalStore(m.subscribe, m.getVersion);
}
