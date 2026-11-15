import type { Course } from './types';

export interface CourseMeta {
  id: string;
  title: string;
  updatedAt: number;
  status: 'draft' | 'done';
  rev: number;
  ratio: string;
  /** Thời điểm đưa vào Thùng rác (chỉ có ở course đã xóa). */
  deletedAt?: number;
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

/** Các kho của cơ sở dữ liệu trên máy: course và Take note (SPEC §6.12). */
const DB_VERSION = 2;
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
}

/** Nơi lấy kho Take note và tài khoản hiện hành (thay được khi có đăng nhập; kiểm tự động đổi tại đây). */
export interface NoteBox {
  storage: NoteStorage;
  account: string;
}
