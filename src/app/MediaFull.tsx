// Đường `#/au/<mục>`, `#/vd/<mục>`, `#/im/<mục>` (Giáo trình, hộp chọn, Kiểm duyệt, menu thẻ): màn "Toàn màn hình" của bản
// đang dùng (SPEC §11.8). "Thoát" lùi về nơi đã mở.
import { useEffect, useState } from 'react';
import type { ItemInfo, LibApi } from '../core/serverLib';
import { go } from './accountRoutes';
import { useAccount } from './accountState';
import { libApi } from './ctx';
import { NeedSchool } from './KhoBai';
import { placeCrumbs } from './libPlace';
import { MediaStage, type MediaKind } from './MediaStage';
import { ShowScreen } from './ShowScreen';
import { useLibPlace } from './useLibPlace';
import './account.css';

const back = () => {
  if (history.length > 1) history.back();
  else go('#/kho');
};

function Show({ lib, id, kind }: { lib: LibApi; id: string; kind: MediaKind }) {
  const account = useAccount();
  const me = account.status === 'in' ? account.me : null;
  const [item, setItem] = useState<ItemInfo | null>(null);
  useEffect(() => {
    let off = false;
    void lib.item(id).then(
      (it) => !off && setItem(it),
      () => undefined,
    );
    return () => {
      off = true;
    };
  }, [lib, id]);
  const place = useLibPlace(lib, me, item);
  return (
    <ShowScreen
      crumbs={item ? placeCrumbs(place) : []}
      leaf={item?.title ?? ''}
      label="Toàn màn hình"
      fullscreen
      onExit={back}
    >
      <MediaStage lib={lib} id={id} kind={kind} onEscape={back} />
    </ShowScreen>
  );
}

export function MediaFull({ id, kind }: { id: string; kind: MediaKind }) {
  const lib = libApi();
  const name = {
    audio: 'Audio',
    video: 'Video',
    image: 'Ảnh',
    reading: 'Reading',
    maptour: 'Map tour',
  }[kind];
  if (!lib) return <NeedSchool title={name} />;
  return <Show lib={lib} id={id} kind={kind} />;
}
