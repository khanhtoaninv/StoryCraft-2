// Bản nháp khung nhìn bản đồ đang chọn ở màn sửa Hình ảnh: dùng chung cho thẻ trên khung và các nút ở panel.
import { useRef, useState } from 'react';
import type { PinMap } from '../core/imageKit';
import { readPlace, WORLD, type MapBox, type MapPoint } from '../core/mapKit';
import type { MapHandle } from '../lecture/map/MapView';
import { toast } from '../ui/overlay';

interface State {
  key: string;
  first: MapBox;
  box: MapBox;
  marker: MapPoint | null;
  country: string | null;
  paste: string;
  ready: boolean;
}

const start = (key: string, value: PinMap | undefined): State => ({
  key,
  first: value?.view ?? WORLD,
  box: value?.view ?? WORLD,
  marker: value?.marker ?? null,
  country: value?.country ?? null,
  paste: '',
  ready: false,
});

/** `key`: đổi khi mở bản đồ khác (thì làm lại từ bản đã lưu). */
export function useMapPick(key: string, value: PinMap | undefined) {
  const handle = useRef<MapHandle>(null);
  const [state, setState] = useState<State>(() => start(key, value));
  if (state.key !== key) setState(start(key, value));
  const patch = (p: Partial<State>) => setState((s) => ({ ...s, ...p }));
  return {
    ...state,
    handle,
    setPaste: (paste: string) => patch({ paste }),
    setMarker: (marker: MapPoint | null) => patch({ marker }),
    setBox: (box: MapBox) => patch({ box }),
    onReady: () => patch({ ready: true }),
    go: () => {
      const at = readPlace(state.paste);
      if (!at) return toast('Không đọc được tọa độ.', 'error');
      const point = { lat: at.lat, lng: at.lng };
      patch({ marker: point });
      handle.current?.go(point, at.zoom);
    },
    world: () => {
      patch({ country: null });
      handle.current?.show(WORLD);
    },
    /** Giá trị sẽ ghi: đúng phần đang thấy trong khung. */
    value: (): PinMap | null => {
      const view = handle.current?.visible();
      return view
        ? { view, marker: state.marker, ...(state.country ? { country: state.country } : {}) }
        : null;
    },
  };
}

export type MapPick = ReturnType<typeof useMapPick>;
