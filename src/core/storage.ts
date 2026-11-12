import type { Course } from './types';

export interface CourseMeta {
  id: string;
  title: string;
  updatedAt: number;
  status: 'draft' | 'done';
  rev: number;
  ratio: string;
}

/** Giao diện lưu trữ thay được (SPEC §11.1): sau này đổi sang máy chủ không sửa phần còn lại. */
export interface CourseStorage {
  list(): Promise<CourseMeta[]>;
  load(id: string): Promise<Course | null>;
  save(course: Course): Promise<void>;
  remove(id: string): Promise<void>;
}

interface Row {
  id: string;
  updatedAt: number;
  course: Course;
}

const toMeta = (r: Row): CourseMeta => ({
  id: r.id,
  title: r.course.title,
  updatedAt: r.updatedAt,
  status: r.course.status ?? 'draft',
  rev: r.course.rev ?? 1,
  ratio: r.course.frame.ratio,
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
    return rows.map(toMeta).sort((a, b) => b.updatedAt - a.updatedAt);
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
    return [...this.rows.values()].map(toMeta).sort((a, b) => b.updatedAt - a.updatedAt);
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
