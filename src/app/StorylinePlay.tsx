// Chiếu bài Storyline (SPEC §16c; mốc 11 đợt 7): khung toàn màn hình chạy tệp khởi chạy của bài. Khung chạy
// sandbox ở gốc riêng (máy chủ cũng gửi CSP sandbox) nên bài không đọc được cookie, dữ liệu của app; không
// thu dữ liệu từ bài, không đóng vai LMS. Thanh công cụ giảng bài (mốc 12) sẽ nằm đè lên.
import { useEffect, useState } from 'react';
import type { StorylineInfo } from '../core/serverLib';
import { IconButton } from '../ui/IconButton';
import { go } from './accountRoutes';
import { schoolLib, useWhere } from './ctx';
import { NeedSchool } from './KhoBai';
import './account.css';

export function StorylinePlay({ id }: { id: string }) {
  const where = useWhere();
  const lib = schoolLib();
  const [info, setInfo] = useState<StorylineInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!lib) return;
    void lib.storyline(id).then(setInfo, (e: Error) => setError(e.message));
  }, [lib, id]);
  const exit = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    if (history.length > 1) history.back();
    else go('#/kho');
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !document.fullscreenElement && exit();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  if (where.kind !== 'school' || !lib) return <NeedSchool title="Bài Storyline" />;
  return (
    <div className="sl-play" data-testid="sl-play">
      {error && (
        <p className="acc-warn sl-play__msg" role="alert">
          Không mở được bài: {error}
        </p>
      )}
      {!info && !error && <p className="acc-muted sl-play__msg">Đang mở bài…</p>}
      {info && (
        <iframe
          className="sl-play__frame"
          title={info.title}
          src={info.url}
          sandbox="allow-scripts allow-forms allow-popups allow-pointer-lock allow-modals"
          allow="autoplay; fullscreen"
          data-testid="sl-frame"
        />
      )}
      <span className="sl-play__exit">
        <IconButton icon="close" label="Thoát bài Storyline" onClick={exit} />
      </span>
    </div>
  );
}
