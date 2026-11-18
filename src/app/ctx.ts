import { useSyncExternalStore } from 'react';
import { BatchSink, MemoryEventStore, type EventStore } from '../core/events';
import {
  IndexedDbEventStore,
  IndexedDbNoteStorage,
  IndexedDbStorage,
  LOCAL_ACCOUNT,
  MemoryNoteStorage,
  MemoryStorage,
  type CourseStorage,
  type NoteBox,
  type NoteStorage,
} from '../core/storage';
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

function makeNoteStorage(): NoteStorage {
  try {
    if (typeof indexedDB !== 'undefined') return new IndexedDbNoteStorage();
  } catch {
    /* rơi xuống bộ nhớ */
  }
  return new MemoryNoteStorage();
}

function makeEventStore(): EventStore {
  try {
    if (typeof indexedDB !== 'undefined') return new IndexedDbEventStore();
  } catch {
    /* rơi xuống bộ nhớ */
  }
  return new MemoryEventStore();
}

export const storage: CourseStorage = makeStorage();
/** Kho sự kiện học tập trên máy và nơi ghi theo lô (mốc 8; docs/SU-KIEN-HOC-TAP.md mục 6). */
export const eventStore: EventStore = makeEventStore();
export const eventSink = new BatchSink(eventStore);
// Mở app: xóa các buổi quá hạn lưu 90 ngày.
void eventStore.purgeExpired().catch(() => undefined);
/** Kho Take note và tài khoản hiện hành (SPEC §6.12): chưa có đăng nhập thì là người dùng cục bộ. */
export const notes: NoteBox = { storage: makeNoteStorage(), account: LOCAL_ACCOUNT };
export const store = new EditorStore(storage);

export function useEditor<T>(selector: (s: EditorState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}

// Cửa cho kiểm tự động và gỡ lỗi: đọc trạng thái, gọi lệnh. Không dùng trong mã ứng dụng.
declare global {
  interface Window {
    __sc?: {
      store: EditorStore;
      storage: CourseStorage;
      notes: NoteBox;
      geom: typeof geom;
      events: { store: EventStore; sink: BatchSink };
    };
  }
}
if (typeof window !== 'undefined')
  window.__sc = {
    store,
    storage,
    notes,
    geom,
    events: { store: eventStore, sink: eventSink },
  };
