import { useSyncExternalStore } from 'react';
import {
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

export const storage: CourseStorage = makeStorage();
/** Kho Take note và tài khoản hiện hành (SPEC §6.12): chưa có đăng nhập thì là người dùng cục bộ. */
export const notes: NoteBox = { storage: makeNoteStorage(), account: LOCAL_ACCOUNT };
export const store = new EditorStore(storage);

export function useEditor<T>(selector: (s: EditorState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}

// Cửa cho kiểm tự động và gỡ lỗi: đọc trạng thái, gọi lệnh. Không dùng trong mã ứng dụng.
declare global {
  interface Window {
    __sc?: { store: EditorStore; storage: CourseStorage; notes: NoteBox; geom: typeof geom };
  }
}
if (typeof window !== 'undefined') window.__sc = { store, storage, notes, geom };
