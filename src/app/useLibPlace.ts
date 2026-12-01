// Đọc nơi để của một mục (tab, thư mục) cho thanh đầu của màn xem, màn sửa.
import { useEffect, useState } from 'react';
import type { Me } from '../core/apiClient';
import type { ItemInfo, LibApi } from '../core/serverLib';
import { isManagerMe, ownsEntry } from './libActions';
import type { Place } from './libPlace';

type Placed = Pick<ItemInfo, 'id' | 'ownerId' | 'system' | 'folder'>;

export function useLibPlace(lib: LibApi, me: Me | null, item: Placed | null): Place {
  const system = !!item?.system;
  const mine = !!item && !system && item.ownerId === me?.user.id && ownsEntry(me, item);
  const tab = system && isManagerMe(me) ? 'system' : mine ? 'mine' : 'sys';
  const [folders, setFolders] = useState<Place['folders']>([]);
  const folder = tab === 'sys' ? null : (item?.folder ?? null);
  useEffect(() => {
    if (!folder || tab === 'sys') return;
    let off = false;
    void lib.folders(tab).then(
      (r) => !off && setFolders(r),
      () => undefined,
    );
    return () => {
      off = true;
    };
  }, [lib, tab, folder]);
  return { tab, folder, folders: folder ? folders : [] };
}

/** Như trên, tự đọc mục theo mã (màn sửa chỉ biết mã). */
export function useItemPlace(lib: LibApi, me: Me | null, id: string): Place {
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
  return useLibPlace(lib, me, item?.id === id ? item : null);
}
