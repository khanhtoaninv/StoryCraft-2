import type { Course, Template } from './types';
import { expiredSessions, type EventStore, type LearnEvent } from './events';
import type { CoursePack } from './sync';

export interface CourseMeta {
  id: string;
  title: string;
  updatedAt: number;
  status: 'draft' | 'done';
  rev: number;
  ratio: string;
  /** Thời điểm đưa vào Thùng rác (chỉ có ở course đã xóa). */
  deletedAt?: number;
  /** Bài trên máy chủ (mốc 11): tên người tạo bài. */
  ownerName?: string;
  /** Bài trong "Của tôi" (mốc 12): trạng thái thư viện và ghi chú Đề nghị sửa của Học vụ. */
  libStatus?: 'my' | 'pending' | 'needs_fix' | 'approved';
  reviewNote?: string | null;
}
/** Course đã xóa nằm trong Thùng rác chừng này ngày rồi mới bị xóa hẳn. */
export const TRASH_DAYS = 30;
const TRASH_MS = TRASH_DAYS * 24 * 60 * 60 * 1000;

/** Giao diện lưu trữ thay được (SPEC §11.1): sau này đổi sang máy chủ không sửa phần còn lại. */
export interface CourseStorage {
  list(): Promise<CourseMeta[]>;
  load(id: string): Promise<Course | null>;
  save(course: Course): Promise<void>;
  /** Xóa hẳn (không khôi phục được). */
  remove(id: string): Promise<void>;
  /** Đưa vào Thùng rác: không còn trong `list()`, khôi phục được trong 30 ngày. */
  trash(id: string): Promise<void>;
  restore(id: string): Promise<void>;
  /** Course trong Thùng rác (mới xóa trước). Course quá 30 ngày bị xóa hẳn ngay lúc gọi. */
  listTrash(): Promise<CourseMeta[]>;
  /** Tải trước tài nguyên của bài vào bộ nhớ đệm (bài trên máy chủ, chuẩn bị dạy). Trả số tệp đã tải. */
  prefetch?(course: Course): Promise<number>;
  /**
   * Hoàn thành / Mở khóa (SPEC §11.3). Không có thì app tự đọc, đổi, ghi lại cả bài (bài trên máy). Bài trên
   * máy chủ: máy chủ đổi (bài Hoàn thành không nhận gói sửa).
   */
  setStatus?(id: string, to: 'done' | 'draft'): Promise<void>;
  /** Bản mới (§11.3) từ bài Hoàn thành; trả id bài mới. Không có thì app tự tạo rồi `save`. */
  newRev?(id: string, newId: string): Promise<string>;
}

interface Row {
  id: string;
  updatedAt: number;
  course: Course;
  deletedAt?: number;
}
const expired = (r: Row, now: number) => !!r.deletedAt && now - r.deletedAt > TRASH_MS;

const toMeta = (r: Row): CourseMeta => ({
  id: r.id,
  title: r.course.title,
  updatedAt: r.updatedAt,
  status: r.course.status ?? 'draft',
  rev: r.course.rev ?? 1,
  ratio: r.course.frame.ratio,
  ...(r.deletedAt ? { deletedAt: r.deletedAt } : {}),
});

/**
 * Các kho của cơ sở dữ liệu trên máy: course, Take note (SPEC §6.12), sự kiện học tập (bản 3, mốc 8),
 * Mẫu của tôi (bản 4, mốc 10) và hàng chờ gửi lên máy chủ `outbox` (bản 5, mốc 11 đợt 6). Nâng bản chỉ
 * tạo kho còn thiếu, không đụng dữ liệu cũ.
 */
export const DB_VERSION = 5;
const dbs = new Map<string, Promise<IDBDatabase>>();
/** Mở cơ sở dữ liệu của app (một kết nối cho mỗi tên), tạo các kho còn thiếu. */
function openDb(name: string): Promise<IDBDatabase> {
  let db = dbs.get(name);
  if (!db) {
    db = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(name, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('courses'))
          d.createObjectStore('courses', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('notes')) d.createObjectStore('notes', { keyPath: 'key' });
        // Khóa tự tăng: đọc ra đúng thứ tự đã ghi.
        if (!d.objectStoreNames.contains('events'))
          d.createObjectStore('events', { autoIncrement: true });
        if (!d.objectStoreNames.contains('templates'))
          d.createObjectStore('templates', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('outbox'))
          d.createObjectStore('outbox', { keyPath: 'key' });
      };
      req.onsuccess = () => {
        // Tab khác cần nâng bản: nhả kết nối để không chặn.
        req.result.onversionchange = () => {
          req.result.close();
          dbs.delete(name);
        };
        resolve(req.result);
      };
      req.onerror = () => reject(req.error);
    });
    db.catch(() => dbs.delete(name));
    dbs.set(name, db);
  }
  return db;
}
function runIn<T>(
  name: string,
  store: string,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
) {
  return openDb(name).then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

export class IndexedDbStorage implements CourseStorage {
  constructor(private name = 'storycraft') {}

  private run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
    return runIn(this.name, 'courses', mode, fn);
  }

  async list() {
    const rows = await this.run<Row[]>('readonly', (s) => s.getAll());
    return rows
      .filter((r) => !r.deletedAt)
      .map(toMeta)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }
  private async mark(id: string, deletedAt: number | undefined) {
    const row = await this.run<Row | undefined>('readonly', (s) => s.get(id));
    if (!row) return;
    const next: Row = { id: row.id, updatedAt: row.updatedAt, course: row.course };
    if (deletedAt) next.deletedAt = deletedAt;
    await this.run('readwrite', (s) => s.put(next));
  }
  trash(id: string) {
    return this.mark(id, Date.now());
  }
  restore(id: string) {
    return this.mark(id, undefined);
  }
  async listTrash() {
    const rows = await this.run<Row[]>('readonly', (s) => s.getAll());
    const now = Date.now();
    for (const r of rows) if (expired(r, now)) await this.remove(r.id);
    return rows
      .filter((r) => r.deletedAt && !expired(r, now))
      .map(toMeta)
      .sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
  }
  async load(id: string) {
    const row = await this.run<Row | undefined>('readonly', (s) => s.get(id));
    return row?.course ?? null;
  }
  async save(course: Course) {
    await this.run('readwrite', (s) => s.put({ id: course.id, updatedAt: Date.now(), course }));
  }
  async remove(id: string) {
    await this.run('readwrite', (s) => s.delete(id));
  }
}

/** Lưu trong bộ nhớ: dùng cho kiểm đơn vị và khi trình duyệt chặn IndexedDB. */
export class MemoryStorage implements CourseStorage {
  private rows = new Map<string, Row>();
  async list() {
    return [...this.rows.values()]
      .filter((r) => !r.deletedAt)
      .map(toMeta)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }
  async trash(id: string) {
    const r = this.rows.get(id);
    if (r) r.deletedAt = Date.now();
  }
  async restore(id: string) {
    const r = this.rows.get(id);
    if (r) delete r.deletedAt;
  }
  async listTrash() {
    const now = Date.now();
    for (const r of [...this.rows.values()]) if (expired(r, now)) this.rows.delete(r.id);
    return [...this.rows.values()]
      .filter((r) => r.deletedAt)
      .map(toMeta)
      .sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
  }
  async load(id: string) {
    const r = this.rows.get(id);
    return r ? structuredClone(r.course) : null;
  }
  async save(course: Course) {
    this.rows.set(course.id, {
      id: course.id,
      updatedAt: Date.now(),
      course: structuredClone(course),
    });
  }
  async remove(id: string) {
    this.rows.delete(id);
  }
}

/** Khóa của một Take note: tài khoản + course + layer bài học (SPEC §6.12). */
export interface NoteKey {
  account: string;
  courseId: string;
  lessonId: string;
}
/** Tài khoản dùng khi app chưa có đăng nhập: một người dùng cục bộ duy nhất. */
export const LOCAL_ACCOUNT = 'local';
const noteKey = (k: NoteKey) => JSON.stringify([k.account, k.courseId, k.lessonId]);

/**
 * Kho Take note (SPEC §6.12): ghi chú riêng của từng giáo viên, nằm ngoài tệp course. Giao diện thay
 * được: sau này lưu theo tài khoản trên máy chủ mà không sửa phần còn lại.
 */
export interface NoteStorage {
  /** false = chỉ giữ trong bộ nhớ: ghi chú mất khi tải lại trang. */
  readonly persistent: boolean;
  /** Nội dung đã lưu; chưa có thì chuỗi rỗng. */
  load(key: NoteKey): Promise<string>;
  /** Lưu nội dung; nội dung rỗng thì xóa dòng. */
  save(key: NoteKey, body: string): Promise<void>;
  /** Mọi ghi chú của một tài khoản (kho trên máy; dùng khi đưa dữ liệu lên tài khoản, mốc 11 đợt 8). */
  listAll?(account: string): Promise<(NoteKey & { body: string })[]>;
}

interface NoteRow extends NoteKey {
  key: string;
  body: string;
  updatedAt: number;
}

export class IndexedDbNoteStorage implements NoteStorage {
  readonly persistent = true;
  constructor(private name = 'storycraft') {}
  async load(key: NoteKey) {
    const row = await runIn<NoteRow | undefined>(this.name, 'notes', 'readonly', (s) =>
      s.get(noteKey(key)),
    );
    return row?.body ?? '';
  }
  async save(key: NoteKey, body: string) {
    const id = noteKey(key);
    if (body) {
      const row: NoteRow = { ...key, key: id, body, updatedAt: Date.now() };
      await runIn(this.name, 'notes', 'readwrite', (s) => s.put(row));
    } else await runIn(this.name, 'notes', 'readwrite', (s) => s.delete(id));
  }
  async listAll(account: string) {
    const rows = await runIn<NoteRow[]>(this.name, 'notes', 'readonly', (s) => s.getAll());
    return rows
      .filter((r) => r.account === account && r.body)
      .map(({ account: a, courseId, lessonId, body }) => ({
        account: a,
        courseId,
        lessonId,
        body,
      }));
  }
}

/** Take note trong bộ nhớ: dùng cho kiểm đơn vị và khi trình duyệt không có IndexedDB. */
export class MemoryNoteStorage implements NoteStorage {
  readonly persistent = false;
  private rows = new Map<string, string>();
  async load(key: NoteKey) {
    return this.rows.get(noteKey(key)) ?? '';
  }
  async save(key: NoteKey, body: string) {
    if (body) this.rows.set(noteKey(key), body);
    else this.rows.delete(noteKey(key));
  }
  async listAll(account: string) {
    return [...this.rows].flatMap(([k, body]) => {
      const [a, courseId, lessonId] = JSON.parse(k) as string[];
      return a === account ? [{ account: a, courseId, lessonId, body }] : [];
    });
  }
}

/** Nơi lấy kho Take note và tài khoản hiện hành (thay được khi có đăng nhập; kiểm tự động đổi tại đây). */
export interface NoteBox {
  storage: NoteStorage;
  account: string;
}

/**
 * Kho sự kiện học tập trên máy (docs/SU-KIEN-HOC-TAP.md mục 6): chỉ ghi thêm; xóa theo hạn 90 ngày,
 * theo cả buổi.
 */
export class IndexedDbEventStore implements EventStore {
  constructor(private name = 'storycraft') {}
  async append(events: LearnEvent[]) {
    if (!events.length) return;
    const db = await openDb(this.name);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('events', 'readwrite');
      const s = tx.objectStore('events');
      for (const e of events) s.add(e);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }
  list() {
    return runIn<LearnEvent[]>(this.name, 'events', 'readonly', (s) => s.getAll());
  }
  async purgeExpired(now = Date.now()) {
    const db = await openDb(this.name);
    return new Promise<number>((resolve, reject) => {
      const tx = db.transaction('events', 'readwrite');
      const s = tx.objectStore('events');
      let n = 0;
      const all = s.getAll();
      all.onsuccess = () => {
        const old = expiredSessions(all.result as LearnEvent[], now);
        if (!old.size) return;
        const cur = s.openCursor();
        cur.onsuccess = () => {
          const c = cur.result;
          if (!c) return;
          if (old.has((c.value as LearnEvent).session)) {
            c.delete();
            n += 1;
          }
          c.continue();
        };
      };
      tx.oncomplete = () => resolve(n);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }
}

/**
 * Thư viện "Mẫu của tôi" trên máy (SPEC §11.4; mốc 10 đợt 1): mẫu dùng lại được ở mọi course, kèm tài nguyên
 * (`Template.assets`). Giao diện thay được: mốc 11 lưu theo tài khoản trên máy chủ.
 */
export interface TemplateStorage {
  /** false = chỉ giữ trong bộ nhớ: mất khi tải lại trang. */
  readonly persistent: boolean;
  list(): Promise<Template[]>;
  /** Thêm hoặc thay mẫu cùng id. */
  put(tpl: Template): Promise<void>;
  remove(id: string): Promise<void>;
}

export class IndexedDbTemplateStorage implements TemplateStorage {
  readonly persistent = true;
  constructor(private name = 'storycraft') {}
  list() {
    return runIn<Template[]>(this.name, 'templates', 'readonly', (s) => s.getAll());
  }
  async put(tpl: Template) {
    await runIn(this.name, 'templates', 'readwrite', (s) => s.put(tpl));
  }
  async remove(id: string) {
    await runIn(this.name, 'templates', 'readwrite', (s) => s.delete(id));
  }
}

/** Mẫu của tôi trong bộ nhớ: dùng cho kiểm đơn vị và khi trình duyệt không có IndexedDB. */
export class MemoryTemplateStorage implements TemplateStorage {
  readonly persistent: boolean = false;
  private rows = new Map<string, Template>();
  async list() {
    return [...this.rows.values()].map((t) => structuredClone(t));
  }
  async put(tpl: Template) {
    this.rows.set(tpl.id, structuredClone(tpl));
  }
  async remove(id: string) {
    this.rows.delete(id);
  }
}

/**
 * Hàng chờ gửi của một bài trên máy chủ (mốc 11 đợt 6; KIEN-TRUC 5.2 "mất mạng khi soạn"): các gói chưa
 * gửi được và bản cuối trên máy (đã gồm mọi gói). Còn dòng này thì mở bài là mở bản trên máy; gửi hết
 * thì xóa dòng.
 */
export interface OutboxRow {
  /** `<trường>|<bài>`. */
  key: string;
  school: string;
  courseId: string;
  title: string;
  /** Mã máy (tab) đã sinh các gói: gửi lại cũng bằng mã này. */
  client: string;
  /** `seq` trên máy chủ ngay trước gói đầu hàng. */
  base: number;
  packs: CoursePack[];
  course: Course;
  at: number;
  /** Id bài mới đã chọn khi phải lưu thành bản nháp mới (K2), để gửi lại không tạo hai bài. */
  fork?: string;
  /** Lỗi gần nhất máy chủ báo (không phải mất mạng). */
  error?: string;
}
export const outboxKey = (school: string, courseId: string) => `${school}|${courseId}`;

export interface OutboxStore {
  list(school: string): Promise<OutboxRow[]>;
  put(row: OutboxRow): Promise<void>;
  remove(key: string): Promise<void>;
}

export class IndexedDbOutbox implements OutboxStore {
  constructor(private name = 'storycraft') {}
  async list(school: string) {
    const rows = await runIn<OutboxRow[]>(this.name, 'outbox', 'readonly', (s) => s.getAll());
    return rows.filter((r) => r.school === school);
  }
  async put(row: OutboxRow) {
    await runIn(this.name, 'outbox', 'readwrite', (s) => s.put(row));
  }
  async remove(key: string) {
    await runIn(this.name, 'outbox', 'readwrite', (s) => s.delete(key));
  }
}

/** Hàng chờ trong bộ nhớ: kiểm đơn vị, hoặc khi không có IndexedDB (mất khi tải lại trang). */
export class MemoryOutbox implements OutboxStore {
  readonly rows = new Map<string, OutboxRow>();
  async list(school: string) {
    return [...this.rows.values()]
      .filter((r) => r.school === school)
      .map((r) => structuredClone(r));
  }
  async put(row: OutboxRow) {
    this.rows.set(row.key, structuredClone(row));
  }
  async remove(key: string) {
    this.rows.delete(key);
  }
}
