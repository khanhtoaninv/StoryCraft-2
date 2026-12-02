// Phím tắt của trình soạn (SPEC §8.6). Không chạy khi đang gõ trong ô nhập.
import { requestRename } from '../ui/EditableName';
import {
  clipboardMark,
  copySelection,
  cutSelection,
  deleteSelection,
  duplicateSelection,
  enterObject,
  escapeLevel,
  groupSelection,
  insertImageFile,
  nudge,
  paste,
  pasteStyle,
  selectAll,
  ungroupSelection,
  wrapInBlock,
} from './commands';
import { store } from './ctx';
import { focusQuickMenu, openQuickMenu } from './QuickMenu';
import { stepTask } from './taskOps';
import { cmdkStore } from './cmdkLogic';

function typing(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el?.tagName) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

let pasteTimer: ReturnType<typeof setTimeout> | null = null;

/** Hủy lần dán toàn cục đang chờ (ảnh đã được ô khác nhận). */
export function cancelPendingPaste(): void {
  if (pasteTimer) clearTimeout(pasteTimer);
  pasteTimer = null;
}

function onKey(e: KeyboardEvent) {
  const s = store.getState();
  if (!s.course || s.preview) return; // đang xem trước: phím thuộc về trình dạy
  if (document.querySelector('.ui-backdrop')) return; // đang mở hộp thoại
  // Ctrl K: ô lệnh nhanh (SPEC §8.9), chạy cả khi đang gõ trong ô nhập.
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (document.activeElement instanceof HTMLElement && typing(document.activeElement))
      document.activeElement.blur();
    cmdkStore.set(true);
    return;
  }
  if (typing(e.target)) {
    if (e.key === 'Escape' && (e.target as HTMLElement).isContentEditable)
      (e.target as HTMLElement).blur();
    return;
  }
  const mod = e.ctrlKey || e.metaKey;
  // Alt + ↑ / ↓: Task trước / sau của bài học đang soạn (SPEC §6.7); ngoài bài học thì không làm gì.
  if (e.altKey && !mod && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    if (stepTask(e.key === 'ArrowUp' ? -1 : 1)) return e.preventDefault();
  }
  // Tiêu điểm đang ở quick menu / popover / menu dọc: phím đơn thuộc về các nút đó (Enter bấm nút, mũi tên
  // đi, Delete không xóa đối tượng); tổ hợp có Ctrl (Ctrl Z, Ctrl C…) vẫn chạy.
  if (!mod && (e.target as HTMLElement | null)?.closest?.('.qm-bar, .qm-menu, .qm-pop')) return;
  const key = e.key.toLowerCase();
  const done = () => e.preventDefault();

  if (mod && key === 'z') return (done(), e.shiftKey ? store.redo() : store.undo());
  if (mod && key === 'y') return (done(), store.redo());
  if (mod && key === 'c') return void (copySelection() && done());
  if (mod && key === 'x') return (done(), void cutSelection());
  if (mod && e.altKey && key === 'v') return (done(), void pasteStyle());
  if (mod && key === 'v') {
    // Chờ sự kiện paste: nếu bảng tạm có ảnh thì chèn ảnh, không thì dán đối tượng đã sao chép.
    if (pasteTimer) clearTimeout(pasteTimer);
    pasteTimer = setTimeout(() => {
      pasteTimer = null;
      paste();
    }, 30);
    return;
  }
  if (mod && key === 'd') return (done(), duplicateSelection());
  if (mod && e.altKey && key === 'g') return (done(), wrapInBlock());
  if (mod && key === 'g') return (done(), e.shiftKey ? ungroupSelection() : groupSelection());
  if (mod && key === 'a') return (done(), selectAll());
  if (mod) return;

  // Quick menu (SPEC §8.4.1): Shift F10 / phím Menu mở menu dọc; F6 đưa tiêu điểm vào thanh nổi.
  if ((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu') {
    if (s.sel.length) return (done(), openQuickMenu());
    return;
  }
  if (e.key === 'F6' && (s.sel.length || store.layer.kind === 'task'))
    return (done(), focusQuickMenu());
  if (e.key === 'Delete' || e.key === 'Backspace') return (done(), void deleteSelection());
  if (e.key === 'Escape') return escapeLevel();
  if (e.key === 'F2') {
    done();
    return requestRename(s.sel[0] ?? (store.layer.base ? s.slideId : s.layerId));
  }
  if (e.key === 'Enter' && s.sel.length === 1) return (done(), enterObject(s.sel[0]));
  const step = e.shiftKey ? 10 : 1;
  const arrows: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -step],
    ArrowDown: [0, step],
  };
  const a = arrows[e.key];
  if (a && s.sel.length) return (done(), nudge(a[0], a[1]));
}

function onPaste(e: ClipboardEvent) {
  if (!store.getState().course || store.getState().preview || typing(e.target)) return;
  // Bảng tạm còn đúng dấu của lần Ctrl C / X gần nhất: dán đối tượng đã chép (paste() sau 30 ms),
  // kể cả khi bảng tạm còn kèm ảnh (SPEC §8.6).
  const mark = clipboardMark();
  if (mark && e.clipboardData?.getData('text/plain') === mark) return;
  const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
  if (!file) return;
  if (pasteTimer) {
    clearTimeout(pasteTimer);
    pasteTimer = null;
  }
  e.preventDefault();
  insertImageFile(file);
}

export function installShortcuts(): () => void {
  window.addEventListener('keydown', onKey);
  window.addEventListener('paste', onPaste);
  return () => {
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('paste', onPaste);
  };
}
