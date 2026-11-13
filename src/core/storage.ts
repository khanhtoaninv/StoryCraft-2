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

export class IndexedDbStorage implements CourseStorage {
  private db: Promise<IDBDatabase> | null = null;
  constructor(private name = 'storycraft') {}

  private open(): Promise<IDBDatabase> {
    this.db ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(this.name, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('courses', { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this.db;
  }

  private async run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
    const db = await this.open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction('courses', mode);
      const req = fn(tx.objectStore('courses'));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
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
