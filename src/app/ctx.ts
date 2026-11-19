import { useSyncExternalStore } from 'react';
import { BatchSink, MemoryEventStore, type EventStore } from '../core/events';
import {
  IndexedDbEventStore,
  IndexedDbNoteStorage,
  IndexedDbStorage,
  IndexedDbTemplateStorage,
  LOCAL_ACCOUNT,
  MemoryNoteStorage,
  MemoryStorage,
  MemoryTemplateStorage,
  type CourseStorage,
  type NoteBox,
  type NoteStorage,
  type TemplateStorage,
} from '../core/storage';
import { EditorStore, type EditorState } from '../core/store';
import { LocalCourseSync, replayCheck } from '../core/sync';
import { geom } from './geom';
import { initTemplateLib } from './templateLib';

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

function makeTemplateStorage(): TemplateStorage {
  try {
    if (typeof indexedDB !== 'undefined') return new IndexedDbTemplateStorage();
  } catch {
    /* rơi xuống bộ nhớ */
  }
  return new MemoryTemplateStorage();
}

export const storage: CourseStorage = makeStorage();
/** Mẫu của tôi trên máy (mốc 10 đợt 1): nạp lúc mở app, chép mẫu cũ ở localStorage sang. */
export const templateStorage: TemplateStorage = makeTemplateStorage();
export const templatesReady: Promise<void> = initTemplateLib(templateStorage).catch(() =>
  initTemplateLib(new MemoryTemplateStorage()),
);
/** Kho sự kiện học tập trên máy và nơi ghi theo lô (mốc 8; docs/SU-KIEN-HOC-TAP.md mục 6). */
export const eventStore: EventStore = makeEventStore();
export const eventSink = new BatchSink(eventStore);
// Mở app: xóa các buổi quá hạn lưu 90 ngày.
void eventStore.purgeExpired().catch(() => undefined);
/** Kho Take note và tài khoản hiện hành (SPEC §6.12): chưa có đăng nhập thì là người dùng cục bộ. */
export const notes: NoteBox = { storage: makeNoteStorage(), account: LOCAL_ACCOUNT };
/** Nơi nhận gói thay đổi bài giảng (mốc 8 đợt 3; KIEN-TRUC mục 5): bản cục bộ, máy chủ ở mốc 11. */
export const courseSync = new LocalCourseSync();
export const store = new EditorStore(storage, courseSync);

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
      templates: { storage: TemplateStorage; ready: Promise<void> };
      geom: typeof geom;
      events: { store: EventStore; sink: BatchSink };
      sync: LocalCourseSync;
      /** Đợt 3 #1: phát lại gói của bài đang / vừa soạn ra đúng bản cuối. */
      syncCheck: () => { packs: number; ok: boolean };
    };
  }
}
if (typeof window !== 'undefined')
  window.__sc = {
    store,
    storage,
    notes,
    templates: { storage: templateStorage, ready: templatesReady },
    geom,
    events: { store: eventStore, sink: eventSink },
    sync: courseSync,
    syncCheck: () => {
      const ref = store.replayRef;
      return replayCheck(ref, ref ? courseSync.packs(ref.base.id) : []);
    },
  };
