// Màn "Chọn vị trí và tầm nhìn" của icon Map (SPEC §11.7): bản đồ xem trước cùng tỉ lệ 16:10 với khung khi dạy;
// dán tọa độ hoặc link Google Maps, ô "Quốc gia" và "Xem" (đưa tới nước đó, tô đậm đường biên), bấm để đặt ghim.
import { useEffect, useRef, useState } from 'react';
import { countryBox, countryList, countryPolygons, HOME_COUNTRY } from '../core/countries';
import type { PinMap } from '../core/imageKit';
import { readPlace, spanKm, WORLD, type MapBox, type MapPoint } from '../core/mapKit';
import { loadAtlas } from '../lecture/map/countryData';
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
  /** Nước đang chọn ở ô (rỗng = Thế giới) và nước đang được tô trên bản đồ. */
  const [choice, setChoice] = useState(value.country ?? HOME_COUNTRY);
  const [country, setCountry] = useState(value.country ?? null);
  const [finding, setFinding] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const go = () => {
    const at = readPlace(paste);
    if (!at) return toast('Không đọc được tọa độ.', 'error');
    const point = { lat: at.lat, lng: at.lng };
    setMarker(point);
    map.current?.go(point, at.zoom);
  };
  const show = async () => {
    if (!choice) {
      setCountry(null);
      map.current?.show(WORLD);
      return;
    }
    setFinding(true);
    try {
      const area = countryBox(countryPolygons(await loadAtlas(), choice), choice);
      if (!area) throw new Error(choice);
      setCountry(choice);
      map.current?.show(area);
    } catch {
      toast('Không tải được đường biên. Kiểm tra mạng.', 'error');
    } finally {
      setFinding(false);
    }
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
        </div>
        <div className="acc-row img-picker__find">
          <label className="img-picker__country">
            <b>Quốc gia</b>
            <select
              className="ui-input"
              value={choice}
              data-testid="map-country"
              onChange={(e) => setChoice(e.target.value)}
            >
              <option value="">Thế giới</option>
              {countryList().map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!ready || finding}
            data-testid="map-show"
            onClick={() => void show()}
          >
            {finding ? 'Đang tải…' : 'Xem'}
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
            country={country}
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
              if (view) onUse({ view, marker, ...(country ? { country } : {}) });
            }}
          >
            Dùng khung nhìn này
          </button>
        </div>
      </div>
    </div>
  );
}
