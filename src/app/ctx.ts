import { useSyncExternalStore } from 'react';
import { IndexedDbStorage, MemoryStorage, type CourseStorage } from '../core/storage';
import { EditorStore, type EditorState } from '../core/store';
import { geom } from './geom';

function makeStorage(): CourseStorage {
  try {
    if (typeof indexedDB !== 'undefined') return new IndexedDbStorage();
  } catch {
    /* rơi xuống bộ nhớ */
  }
  return new MemoryStorage();
}

export const storage: CourseStorage = makeStorage();
export const store = new EditorStore(storage);

export function useEditor<T>(selector: (s: EditorState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}

// Cửa cho kiểm tự động và gỡ lỗi: đọc trạng thái, gọi lệnh. Không dùng trong mã ứng dụng.
declare global {
  interface Window {
    __sc?: { store: EditorStore; storage: CourseStorage; geom: typeof geom };
  }
}
if (typeof window !== 'undefined') window.__sc = { store, storage, geom };
