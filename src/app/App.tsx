import { useCallback, useEffect, useState } from 'react';
import { validateCourse } from '../core/validate';
import { OverlayHost, toast } from '../ui/overlay';
import { applyMode, initMode, writePref, type UiMode } from '../ui/prefs';
import { storage, store, useEditor } from './ctx';
import { Editor } from './Editor';
import { Home } from './Home';
import './app.css';

/** Course đang mở nằm trên địa chỉ (#/c/<id>) để tải lại trang vẫn mở đúng course. */
const idFromHash = () => /^#\/c\/(.+)$/.exec(location.hash)?.[1] ?? null;

export function App() {
  const [mode, setMode] = useState<UiMode>(initMode);
  const [route, setRoute] = useState<string | null>(idFromHash);
  const openId = useEditor((s) => s.course?.id ?? null);

  const toggleMode = () => {
    const next: UiMode = mode === 'dark' ? 'light' : 'dark';
    setMode(next);
    applyMode(next);
    writePref('mode', next);
  };

  useEffect(() => {
    const onHash = () => setRoute(idFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    let stale = false;
    void (async () => {
      if (!route) {
        if (store.getState().course) await store.close();
        return;
      }
      if (store.getState().course?.id === route) return;
      await store.flush();
      const data = await storage.load(decodeURIComponent(route));
      if (stale) return;
      const v = data ? validateCourse(data) : null;
      if (!v?.ok) {
        toast(
          data
            ? `Course bị lỗi dữ liệu: ${v && !v.ok ? v.errors[0] : ''}`
            : 'Không tìm thấy course.',
          'error',
        );
        location.hash = '';
        return;
      }
      store.open(v.course);
    })();
    return () => {
      stale = true;
    };
  }, [route]);

  const goHome = useCallback(() => {
    location.hash = '';
  }, []);

  return (
    <>
      {route && openId === decodeURIComponent(route) ? (
        <Editor mode={mode} onToggleMode={toggleMode} onHome={goHome} />
      ) : route ? (
        <div className="loading">Đang mở course…</div>
      ) : (
        <Home
          mode={mode}
          onToggleMode={toggleMode}
          onOpen={(id) => (location.hash = `#/c/${encodeURIComponent(id)}`)}
        />
      )}
      <OverlayHost />
    </>
  );
}
