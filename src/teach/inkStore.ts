// Nơi lưu ghi chú của màn dạy theo buổi (mốc 13a; SPEC §10.3 "Nét vẽ lưu theo buổi dạy và theo slide / Task,
// không vào dữ liệu course"). Cơ sở dữ liệu riêng `storycraft-teach` (không nâng bản cơ sở dữ liệu của trình
// soạn), mỗi buổi một bản ghi. Điểm hai đội của buổi (Gamify) nằm cùng bản ghi. Không có IndexedDB thì giữ
// trong bộ nhớ.
import type { PageInk } from './inkKit';

export interface GameSave {
  score: [number, number];
  log: string[];
  called: string[];
}
export interface TeachSave {
  /** Khóa trang → ghi chú của trang. */
  pages: Record<string, PageInk>;
  /** Số bảng trắng toàn màn hình đã mở. */
  boards: number;
  /** Mã các mục đã chiếu trong buổi (nhãn "Đã chiếu"). */
  shown: string[];
  game: GameSave;
}

export const emptySave = (): TeachSave => ({
  pages: {},
  boards: 1,
  shown: [],
  game: { score: [0, 0], log: [], called: [] },
});

export interface TeachStore {
  load(session: string): Promise<TeachSave | null>;
  save(session: string, data: TeachSave): Promise<void>;
}

export class MemoryTeachStore implements TeachStore {
  rows = new Map<string, string>();
  async load(session: string) {
    const r = this.rows.get(session);
    return r ? (JSON.parse(r) as TeachSave) : null;
  }
  async save(session: string, data: TeachSave) {
    this.rows.set(session, JSON.stringify(data));
  }
}

const DB = 'storycraft-teach';
let db: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  db ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('ink', { keyPath: 'session' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return db;
}

export class IdbTeachStore implements TeachStore {
  async load(session: string) {
    const d = await open();
    return new Promise<TeachSave | null>((resolve, reject) => {
      const rq = d.transaction('ink', 'readonly').objectStore('ink').get(session);
      rq.onsuccess = () => resolve((rq.result as { data: TeachSave } | undefined)?.data ?? null);
      rq.onerror = () => reject(rq.error);
    });
  }
  async save(session: string, data: TeachSave) {
    const d = await open();
    await new Promise<void>((resolve, reject) => {
      const t = d.transaction('ink', 'readwrite');
      t.objectStore('ink').put({ session, data });
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }
}

export function makeTeachStore(): TeachStore {
  try {
    return typeof indexedDB !== 'undefined' ? new IdbTeachStore() : new MemoryTeachStore();
  } catch {
    return new MemoryTeachStore();
  }
}
