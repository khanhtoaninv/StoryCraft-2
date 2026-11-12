import { useState } from 'react';
import { IconButton } from '../ui/IconButton';
import { ResizeHandle } from '../ui/ResizeHandle';
import { applyMode, initMode, writePref, type UiMode } from '../ui/prefs';
import { usePersistedBool, usePersistedNumber } from '../ui/useSize';
import './app.css';

const SIDEBAR = { initial: 240, min: 180, max: 400 };
const PANEL = { initial: 320, min: 240, max: 480 };

export function App() {
  const [mode, setMode] = useState<UiMode>(initMode);
  const [sbOpen, setSbOpen] = usePersistedBool('sidebarOpen', true);
  const [pnOpen, setPnOpen] = usePersistedBool('panelOpen', true);
  const [sbW, setSbW] = usePersistedNumber('sidebarW', SIDEBAR.initial, SIDEBAR.min, SIDEBAR.max);
  const [pnW, setPnW] = usePersistedNumber('panelW', PANEL.initial, PANEL.min, PANEL.max);

  const toggleMode = () => {
    const next: UiMode = mode === 'dark' ? 'light' : 'dark';
    setMode(next);
    applyMode(next);
    writePref('mode', next);
  };

  return (
    <div className="shell">
      <header className="topbar" data-testid="topbar">
        <IconButton
          icon="panelLeft"
          label={sbOpen ? 'Thu thanh bên' : 'Mở thanh bên'}
          pressed={sbOpen}
          onClick={() => setSbOpen(!sbOpen)}
        />
        <span className="topbar__title">Course chưa đặt tên</span>
        <span className="topbar__status">Chưa có dữ liệu</span>
        <span className="topbar__spacer" />
        <IconButton icon="undo" label="Hoàn tác" disabled />
        <IconButton icon="redo" label="Làm lại" disabled />
        <button type="button" className="ui-btn" disabled>
          Xem trước
        </button>
        <button type="button" className="ui-btn ui-btn--primary" disabled>
          Hoàn thành
        </button>
        <IconButton
          icon={mode === 'dark' ? 'sun' : 'moon'}
          label={mode === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          onClick={toggleMode}
          data-testid="theme-toggle"
        />
        <IconButton icon="more" label="Menu course" disabled />
        <IconButton
          icon="panelRight"
          label={pnOpen ? 'Thu Panel' : 'Mở Panel'}
          pressed={pnOpen}
          onClick={() => setPnOpen(!pnOpen)}
        />
      </header>

      <div className="workspace">
        {sbOpen && (
          <>
            <aside className="sidebar" style={{ width: sbW }} data-testid="sidebar">
              <h2 className="region-title">Scene / Slide</h2>
              <p className="empty">Chưa có slide.</p>
              <h2 className="region-title">Layer</h2>
              <p className="empty">Chưa có layer.</p>
              <h2 className="region-title region-title--end">Trash</h2>
            </aside>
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
          <div
            className="toolbar"
            data-testid="toolbar"
            role="toolbar"
            aria-label="Thanh công cụ"
          />
          <div className="stage" data-testid="stage">
            <div className="stage__frame" data-testid="stage-frame">
              <span className="empty">Màn thao tác</span>
            </div>
          </div>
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
            <aside className="panel" style={{ width: pnW }} data-testid="panel">
              <nav className="panel__crumb" aria-label="Đường dẫn cấp chọn">
                Chưa chọn gì
              </nav>
              <p className="empty">Chọn một đối tượng để xem thuộc tính.</p>
            </aside>
          </>
        )}
      </div>
    </div>
  );
}
