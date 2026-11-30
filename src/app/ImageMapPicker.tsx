// Màn "Chọn vị trí và tầm nhìn" của icon Map (SPEC §11.7): bản đồ xem trước cùng tỉ lệ 16:10 với khung khi dạy;
// dán tọa độ hoặc link Google Maps, "Thế giới", bấm để đặt ghim.
import { useEffect, useRef, useState } from 'react';
import type { PinMap } from '../core/imageKit';
import { readPlace, spanKm, WORLD, type MapBox, type MapPoint } from '../core/mapKit';
import { MapView, type MapHandle } from '../lecture/map/MapView';
import { IconButton } from '../ui/IconButton';
import { toast } from '../ui/overlay';

export function ImageMapPicker({
  value,
  styleUrl,
  markerColor,
  frameColor,
  onUse,
  onClose,
}: {
  value: PinMap;
  styleUrl: string | null;
  markerColor: string;
  /** Viền khung xem trước (màu icon Map). */
  frameColor: string;
  onUse: (v: PinMap) => void;
  onClose: () => void;
}) {
  const map = useRef<MapHandle>(null);
  const [first] = useState(value.view ?? WORLD);
  const [marker, setMarker] = useState<MapPoint | null>(value.marker ?? null);
  const [ready, setReady] = useState(false);
  const [box, setBox] = useState<MapBox>(first);
  const [paste, setPaste] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const go = () => {
    const at = readPlace(paste);
    if (!at) return toast('Không đọc được tọa độ.', 'error');
    const point = { lat: at.lat, lng: at.lng };
    setMarker(point);
    map.current?.go(point, at.zoom);
  };
  const km = spanKm(box);
  return (
    <div
      className="ui-backdrop"
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') onClose();
      }}
    >
      <div
        className="ui-dialog img-picker"
        role="dialog"
        aria-modal="true"
        aria-label="Chọn vị trí và tầm nhìn"
        data-testid="map-picker"
      >
        <div className="acc-row">
          <h2 className="ui-dialog__title aud-grow">Chọn vị trí và tầm nhìn</h2>
          <IconButton icon="close" label="Đóng" onClick={onClose} />
        </div>
        <div className="acc-row">
          <input
            ref={input}
            className="ui-input aud-grow"
            aria-label="Tọa độ hoặc link"
            placeholder="Dán tọa độ hoặc link Google Maps, ví dụ 21.0285, 105.8542"
            value={paste}
            data-testid="map-paste"
            onChange={(e) => setPaste(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && ready && go()}
          />
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!ready}
            data-testid="map-go"
            onClick={go}
          >
            Đi tới
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!ready}
            data-testid="map-world"
            onClick={() => map.current?.show(WORLD)}
          >
            Thế giới
          </button>
        </div>
        <p className="acc-muted">
          <b>Khung viền xanh là đúng những gì hiện khi dạy.</b> Kéo để dời, cuộn hoặc + / − để chỉnh
          tầm nhìn, bấm lên bản đồ để đặt ghim.
        </p>
        <div className="img-picker__map" style={{ outlineColor: frameColor }}>
          <MapView
            handle={map}
            styleUrl={styleUrl}
            view={first}
            marker={marker}
            markerColor={markerColor}
            onPick={setMarker}
            onReady={() => setReady(true)}
            onMove={setBox}
          />
        </div>
        <div className="acc-row">
          <span className="acc-muted aud-grow" data-testid="map-info">
            Bề ngang tầm nhìn ≈ {km >= 1 ? `${km.toLocaleString('vi-VN')} km` : 'dưới 1 km'} · Ghim:{' '}
            {marker ? `${marker.lat}, ${marker.lng}` : 'không có'}
          </span>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!marker}
            data-testid="map-nopin"
            onClick={() => setMarker(null)}
          >
            Bỏ ghim
          </button>
          <button type="button" className="ui-btn ui-btn--soft" onClick={onClose}>
            Hủy
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!ready}
            data-testid="map-use"
            onClick={() => {
              const view = map.current?.visible();
              if (view) onUse({ view, marker });
            }}
          >
            Dùng khung nhìn này
          </button>
        </div>
      </div>
    </div>
  );
}
