import { useEffect } from 'react';
import { newerBuiltin } from '../lecture/theme';
import { confirmDialog, toast } from '../ui/overlay';
import type { UiMode } from '../ui/prefs';
import { ResizeHandle } from '../ui/ResizeHandle';
import { usePersistedBool, usePersistedNumber } from '../ui/useSize';
import { applyTheme } from './commands';
import { notes, store, useEditor } from './ctx';
import { closePreview } from './interact';
import { Player } from '../player/Player';
import { Panel } from './Panel';
import { onPanelReveal } from './reveal';
import { installShortcuts } from './shortcuts';
import { Sidebar } from './Sidebar';
import { Stage } from './Stage';
import { Toolbar } from './Toolbar';
import { TopBar } from './TopBar';
import { TrashBar } from './TrashBar';
import { CommandBox } from './CommandBox';

const SIDEBAR = { initial: 240, min: 180, max: 400 };
const PANEL = { initial: 320, min: 240, max: 480 };

export function Editor({
  mode,
  onToggleMode,
  onHome,
}: {
  mode: UiMode;
  onToggleMode: () => void;
  onHome: () => void;
}) {
  const [sbOpen, setSbOpen] = usePersistedBool('sidebarOpen', true);
  const [pnOpen, setPnOpen] = usePersistedBool('panelOpen', true);
  const [sbW, setSbW] = usePersistedNumber('sidebarW', SIDEBAR.initial, SIDEBAR.min, SIDEBAR.max);
  const [pnW, setPnW] = usePersistedNumber('panelW', PANEL.initial, PANEL.min, PANEL.max);
  const error = useEditor((s) => s.lastError);
  const courseId = useEditor((s) => s.course?.id);
  const preview = useEditor((s) => s.preview);
  const course = useEditor((s) => s.course);
  const slideId = useEditor((s) => s.slideId);

  useEffect(() => installShortcuts(), []);
  // Quick menu cần chỉnh chi tiết ở Panel (ví dụ vừa thêm trigger): Panel đang thu thì mở ra.
  useEffect(() => onPanelReveal(() => setPnOpen(true)), [setPnOpen]);
  useEffect(() => {
    if (error) {
      toast(error, 'error');
      store.ui({ lastError: null });
    }
  }, [error]);
  // Lưu ngay khi rời trang để không mất thay đổi còn đang chờ lưu.
  useEffect(() => {
    const flush = () => void store.flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
    };
  }, []);
  // Theme có sẵn có bản mới: hỏi, không tự đổi (SPEC §7.4).
  useEffect(() => {
    const newer = courseId ? newerBuiltin(store.course.theme) : null;
    if (!newer) return;
    void confirmDialog({
      title: 'Cập nhật theme?',
      body: `Theme "${newer.name}" có bản ${newer.version} (course đang dùng bản ${store.course.theme.version}).`,
      confirmLabel: 'Cập nhật',
      cancelLabel: 'Để sau',
    }).then((r) => r.ok && applyTheme(newer));
  }, [courseId]);

  return (
    <div className="shell">
      <TopBar
        mode={mode}
        onToggleMode={onToggleMode}
        sbOpen={sbOpen}
        pnOpen={pnOpen}
        onSidebar={() => setSbOpen(!sbOpen)}
        onPanel={() => setPnOpen(!pnOpen)}
        onHome={onHome}
      />
      <div className="workspace">
        {sbOpen && (
          <>
            <Sidebar width={sbW} />
            <ResizeHandle
              label="Đổi độ rộng thanh bên"
              value={sbW}
              min={SIDEBAR.min}
              max={SIDEBAR.max}
              side="left"
              onChange={setSbW}
            />
          </>
        )}
        <main className="center">
          <Toolbar />
          <Stage />
          <TrashBar />
        </main>
        {pnOpen && (
          <>
            <ResizeHandle
              label="Đổi độ rộng Panel"
              value={pnW}
              min={PANEL.min}
              max={PANEL.max}
              side="right"
              onChange={setPnW}
            />
            <Panel width={pnW} />
          </>
        )}
      </div>
      <CommandBox />
      {/* Xem trước (SPEC §10.1): chạy bài trong trình soạn, bắt đầu ở slide đang mở. */}
      {preview && course && (
        <Player
          course={course}
          startSlideId={slideId}
          mode="preview"
          onExit={closePreview}
          notes={notes}
        />
      )}
    </div>
  );
}
