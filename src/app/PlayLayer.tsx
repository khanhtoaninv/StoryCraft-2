// Lớp xem đè (xem `playStore.ts`): vẽ đúng trình chiếu của loại, "Thoát" thì đóng lớp.
import { lazy, Suspense, useEffect, useRef, useSyncExternalStore } from 'react';
import { closeLayer, nowPlaying, watchPlaying } from './playStore';
import './play-layer.css';

const PlayBody = lazy(() => import('./PlayBody').then((m) => ({ default: m.PlayBody })));

export function PlayLayer() {
  const playing = useSyncExternalStore(watchPlaying, nowPlaying);
  const box = useRef<HTMLDivElement>(null);
  // Nút vừa bấm nằm dưới lớp: đưa tiêu điểm lên để phím không bấm lại nút đó.
  useEffect(() => {
    if (playing) box.current?.focus();
  }, [playing]);
  if (!playing) return null;
  return (
    <div className="play-layer" data-testid="play-layer" ref={box} tabIndex={-1}>
      <Suspense fallback={<div className="loading">Đang mở…</div>}>
        <PlayBody key={playing.id} {...playing} onExit={closeLayer} />
      </Suspense>
    </div>
  );
}
