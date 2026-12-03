// Mục Link YouTube xem ngay trong khung của app (lớp xem đè, 0.12.168): "Xem" không mở thẻ trình duyệt mới.
// Link khác YouTube vẫn mở ở thẻ mới (nhiều trang chặn nhúng).
import { useEffect, useState } from 'react';
import type { ItemInfo, LibApi } from '../core/serverLib';
import { useAccount } from './accountState';
import { libApi } from './ctx';
import { NeedSchool } from './KhoBai';
import { placeCrumbs } from './libPlace';
import { youtubeEmbed } from './linkEmbed';
import { ShowScreen } from './ShowScreen';
import { useLibPlace } from './useLibPlace';
import './account.css';

function Show({ lib, id, onExit }: { lib: LibApi; id: string; onExit: () => void }) {
  const account = useAccount();
  const me = account.status === 'in' ? account.me : null;
  const [item, setItem] = useState<ItemInfo | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let off = false;
    void lib.item(id).then(
      (it) => !off && setItem(it),
      (e: Error) => !off && setError(e.message),
    );
    return () => {
      off = true;
    };
  }, [lib, id]);
  const place = useLibPlace(lib, me, item);
  const src = youtubeEmbed(item?.url);
  return (
    <ShowScreen
      crumbs={item ? placeCrumbs(place) : []}
      leaf={item?.title ?? ''}
      label="Toàn màn hình"
      fullscreen
      onExit={onExit}
    >
      {error ? (
        <p className="acc-warn" role="alert" data-testid="link-error">
          Không mở được: {error}
        </p>
      ) : !item ? (
        <p className="acc-muted rview__wait">Đang mở link…</p>
      ) : src ? (
        <iframe
          title={item.title}
          src={src}
          data-testid="link-frame"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          style={{ width: '100%', flex: 1, minHeight: 0, border: 0 }}
        />
      ) : (
        <p className="acc-warn" role="alert" data-testid="link-error">
          Link này không xem được trong khung của app.
        </p>
      )}
    </ShowScreen>
  );
}

export function LinkPlay({ id, onExit }: { id: string; onExit: () => void }) {
  const lib = libApi();
  if (!lib) return <NeedSchool title="Link" />;
  return <Show lib={lib} id={id} onExit={onExit} />;
}
