// Chọn vị trí và tầm nhìn của icon Map ngay trên ảnh (SPEC §11.7, §11.8): thẻ bản đồ trên khung (cùng tỉ lệ 16:10
// với khung khi dạy), ô tọa độ và các nút ở panel. Khung nhìn chỉ vào bài khi bấm "Dùng khung nhìn này".
import type { CSSProperties } from 'react';
import type { PinMap } from '../core/imageKit';
import { spanKm } from '../core/mapKit';
import type { Theme } from '../core/types';
import { BOX } from '../lecture/frame/CuePopup';
import { pinColors } from '../lecture/ImageStage';
import { LectureIcon } from '../lecture/icons';
import { MapView } from '../lecture/map/MapView';
import { colorOf, unit } from '../lecture/theme';
import type { MapPick } from './useMapPick';

export type { MapPick };

export function MapControls({
  pick,
  onCancel,
  onUse,
}: {
  pick: MapPick;
  onCancel: () => void;
  onUse: (map: PinMap) => void;
}) {
  const km = spanKm(pick.box);
  return (
    <>
      <label className="ops-field">
        <span className="ops-field__label">Tọa độ hoặc link Google Maps</span>
        <input
          className="ui-input"
          placeholder="21.0285, 105.8542"
          value={pick.paste}
          data-testid="map-paste"
          onChange={(e) => pick.setPaste(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && pick.ready && pick.go()}
        />
      </label>
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!pick.ready}
          data-testid="map-go"
          onClick={pick.go}
        >
          Đi tới
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!pick.ready}
          data-testid="map-world"
          onClick={pick.world}
        >
          Thế giới
        </button>
      </p>
      <p className="acc-muted" data-testid="map-info">
        Bề ngang tầm nhìn ≈ {km >= 1 ? `${km.toLocaleString('vi-VN')} km` : 'dưới 1 km'}
        <br />
        Ghim: {pick.marker ? `${pick.marker.lat}, ${pick.marker.lng}` : 'không có'}
      </p>
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!pick.marker}
          data-testid="map-nopin"
          onClick={() => pick.setMarker(null)}
        >
          Bỏ ghim
        </button>
      </p>
      <hr className="setp__line" />
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="map-cancel"
          onClick={onCancel}
        >
          Hủy
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          disabled={!pick.ready}
          data-testid="map-use"
          onClick={() => {
            const value = pick.value();
            if (value) onUse(value);
          }}
        >
          Dùng khung nhìn này
        </button>
      </p>
    </>
  );
}

export function MapCard({
  pick,
  theme,
  frame,
  styleUrl,
  onClose,
}: {
  pick: MapPick;
  theme: Theme;
  frame: { w: number; h: number };
  styleUrl: string | null;
  onClose: () => void;
}) {
  const u = unit(frame as Parameters<typeof unit>[0]);
  const pill: CSSProperties = {
    height: 56 * u,
    minWidth: 56 * u,
    borderRadius: 999,
    background: colorOf(theme, 'card'),
    color: colorOf(theme, 'ink'),
    border: `${Math.max(1, 2 * u)}px solid ${colorOf(theme, 'line')}`,
    gap: 10 * u,
  };
  return (
    <div
      className="lt-cuepop"
      role="group"
      aria-label="Chọn vị trí và tầm nhìn"
      data-testid="map-picker"
    >
      <div
        className="lt-float__dim"
        style={{ background: colorOf(theme, 'overlay'), opacity: 0.6 }}
        onClick={onClose}
      />
      <div
        className="lt-pinpop__slot"
        style={{ left: BOX.x * u, top: BOX.y * u, width: BOX.w * u, height: BOX.h * u }}
      >
        <div
          className="lt-pinpop"
          style={{
            borderRadius: (theme.tokens.radius.card ?? 0) * u,
            background: colorOf(theme, 'paper'),
            padding: 24 * u,
            gap: 16 * u,
            fontSize: 26 * u,
            justifyContent: 'center',
          }}
        >
          {/* Cùng hàng đầu với khung Map khi dạy (0.13.4): bỏ chữ Map, "View đầu" về khung ban đầu, ✕ đóng. */}
          <div
            className="lt-pinpop__head is-tools"
            style={{ gap: 10 * u, justifyContent: 'flex-end' }}
          >
            <button
              type="button"
              className="lt-btn lt-pinpop__home"
              data-testid="map-picker-home"
              onClick={() => pick.handle.current?.show(pick.first)}
              style={{ ...pill, padding: `0 ${16 * u}px`, fontSize: 22 * u }}
            >
              View đầu
            </button>
            <button
              type="button"
              className="lt-btn lt-pinpop__close"
              aria-label="Đóng"
              title="Đóng"
              data-testid="map-picker-close"
              onClick={onClose}
              style={{ ...pill, width: 56 * u, padding: 14 * u }}
            >
              <LectureIcon name="close" />
            </button>
          </div>
          <span>
            <b>Khung viền xanh là đúng những gì hiện khi dạy.</b> Kéo để dời, cuộn hoặc + / − để
            chỉnh tầm nhìn, bấm lên bản đồ để đặt ghim.
          </span>
          <div className="img-picker__map" style={{ outlineColor: pinColors(theme).kinds.map.bg }}>
            <MapView
              key={pick.key}
              handle={pick.handle}
              styleUrl={styleUrl}
              view={pick.first}
              marker={pick.marker}
              markerColor={pinColors(theme).kinds.quiz.bg}
              country={pick.country}
              onPick={pick.setMarker}
              onReady={pick.onReady}
              onMove={pick.setBox}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
