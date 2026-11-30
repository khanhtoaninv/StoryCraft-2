// Bản đồ phẳng của icon Map (SPEC §11.7 "Ảnh: icon Map"): MapLibre GL JS đóng gói trong app, nạp khi cần. Không
// xoay, không nghiêng, không 3D. Giữ KHUNG NHÌN (không giữ mức phóng): khung đổi cỡ vẫn thấy đủ vùng. Kiểu bản đồ
// được sửa chữ trước khi vẽ (`mapKit.restyle`). Mất mạng hoặc máy không chạy được WebGL thì báo rõ.
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { Map as LibreMap, Marker } from 'maplibre-gl';
import {
  boundsOf,
  MAP_STYLE_URL,
  restyle,
  wrapLng,
  type MapBox,
  type MapPoint,
} from '../../core/mapKit';
import { countryPolygons, outlineOf } from '../../core/countries';
import { loadAtlas } from './countryData';
import './mapView.css';

export const MAP_NO_NET = 'Không tải được bản đồ. Kiểm tra mạng.';
export const MAP_NO_GL = 'Máy này không chạy được bản đồ (cần WebGL).';
const LOAD_MS = 25_000;
/** Lớp đường biên của nước được chọn. */
const BORDER = 'sc-country';

export interface MapHandle {
  /** Vùng đang thấy trong khung. */
  visible: () => MapBox;
  /** Đưa khung về một vùng. */
  show: (box: MapBox) => void;
  /** Tới một điểm; không nêu mức phóng thì tự chọn đủ gần. */
  go: (at: MapPoint, zoom?: number) => void;
}

const hasWebGl = () => {
  const c = document.createElement('canvas');
  return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
};

export function MapView({
  styleUrl,
  view,
  marker,
  still,
  markerColor,
  country,
  onPick,
  onReady,
  onMove,
  handle,
}: {
  styleUrl?: string | null;
  /** Vùng hiện lúc mở. */
  view: MapBox;
  marker?: MapPoint | null;
  /** Chỉ xem (không kéo, không phóng). */
  still?: boolean;
  markerColor: string;
  /** Nước được tô đậm đường biên (mã hai chữ). */
  country?: string | null;
  /** Bấm lên bản đồ. */
  onPick?: (at: MapPoint) => void;
  onReady?: () => void;
  /** Vùng đang thấy vừa đổi. */
  onMove?: (box: MapBox) => void;
  handle?: Ref<MapHandle>;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  /** Khung đang bị thu bằng `transform`: phóng ngược để chữ, nút, ghim của bản đồ giữ cỡ thật trên màn. */
  const [shrink, setShrink] = useState(1);
  useEffect(() => {
    if (!frame) return;
    const measure = () => {
      const w = frame.offsetWidth;
      const k = w ? frame.getBoundingClientRect().width / w : 1;
      // Lệch ít (hộp thoại đang mở có hiệu ứng) thì coi như không thu.
      setShrink(k > 0 && Math.abs(k - 1) > 0.06 ? k : 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(frame);
    addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      removeEventListener('resize', measure);
    };
  }, [frame]);
  const map = useRef<LibreMap | null>(null);
  const pin = useRef<Marker | null>(null);
  const lib = useRef<typeof import('maplibre-gl') | null>(null);
  /** Vùng cần giữ trong khung (người dùng dời thì đổi theo). */
  const keep = useRef(view);
  const [note, setNote] = useState<string | null>('Đang tải bản đồ…');
  const [ready, setReady] = useState(false);
  /** Nước đã vẽ đường biên. */
  const [drawn, setDrawn] = useState<string | null>(null);
  const calls = useRef({ onPick, onReady, onMove });
  useEffect(() => {
    calls.current = { onPick, onReady, onMove };
  });

  const visible = (): MapBox => {
    const m = map.current;
    if (!m) return keep.current;
    const b = m.getBounds();
    const r = (v: number) => Math.round(v * 1e5) / 1e5;
    const wide = b.getEast() - b.getWest() >= 360;
    return {
      n: r(Math.min(90, b.getNorth())),
      s: r(Math.max(-90, b.getSouth())),
      w: wide ? -180 : r(wrapLng(b.getWest())),
      e: wide ? 180 : r(wrapLng(b.getEast())),
    };
  };
  const fit = (box: MapBox) => {
    keep.current = box;
    map.current?.fitBounds(boundsOf(box), { padding: 0, animate: false });
  };
  useImperativeHandle(handle, () => ({
    visible,
    show: fit,
    go: (at, zoom) => {
      const m = map.current;
      if (!m) return;
      const z = zoom ?? (m.getZoom() < 11 ? 14 : m.getZoom());
      m.jumpTo({ center: [at.lng, at.lat], zoom: z });
      keep.current = visible();
    },
  }));

  useEffect(() => {
    let dead = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let watch: ResizeObserver | undefined;
    const start = async () => {
      if (!hasWebGl()) return setNote(MAP_NO_GL);
      const [libre, style] = await Promise.all([
        import('maplibre-gl'),
        fetch(styleUrl || MAP_STYLE_URL).then(async (r) => {
          if (!r.ok) throw new Error(String(r.status));
          return restyle(await r.json());
        }),
        import('maplibre-gl/dist/maplibre-gl.css'),
      ]);
      if (dead || !host.current) return;
      lib.current = libre;
      const el = host.current;
      const rect = el.getBoundingClientRect();
      // Khung bị thu / phóng bằng `transform`: vẽ đúng độ nét của màn thật.
      const scale = el.offsetWidth ? rect.width / el.offsetWidth : 1;
      let m: LibreMap;
      try {
        m = new libre.Map({
          container: el,
          style: style as unknown as import('maplibre-gl').StyleSpecification,
          bounds: boundsOf(keep.current),
          fitBoundsOptions: { padding: 0 },
          interactive: !still,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          maxPitch: 0,
          pixelRatio: Math.min(3, Math.max(1, devicePixelRatio * (scale || 1))),
          attributionControl: { compact: !!still, customAttribution: '© OpenStreetMap' },
        });
      } catch {
        return setNote(MAP_NO_GL);
      }
      map.current = m;
      if (!still) {
        m.touchZoomRotate.disableRotation();
        m.keyboard.disableRotation();
        m.addControl(new libre.NavigationControl({ showCompass: false }), 'top-right');
      }
      timer = setTimeout(() => !dead && setNote(MAP_NO_NET), LOAD_MS);
      m.on('load', () => {
        if (dead) return;
        clearTimeout(timer);
        m.resize();
        fit(keep.current);
        setNote(null);
        setReady(true);
        // Ô xem trước: thu dòng nguồn thành nút nhỏ (bấm để xem).
        if (still)
          el.querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show');
        calls.current.onReady?.();
        calls.current.onMove?.(visible());
      });
      m.on('moveend', (e) => {
        if ((e as { originalEvent?: unknown }).originalEvent) keep.current = visible();
        calls.current.onMove?.(visible());
      });
      m.on('click', (e) => {
        const at = e.lngLat.wrap();
        calls.current.onPick?.({
          lat: Math.round(at.lat * 1e5) / 1e5,
          lng: Math.round(at.lng * 1e5) / 1e5,
        });
      });
      watch = new ResizeObserver(() => {
        const box = keep.current;
        m.resize();
        fit(box);
      });
      watch.observe(el);
    };
    start().catch(() => !dead && setNote(MAP_NO_NET));
    return () => {
      dead = true;
      clearTimeout(timer);
      watch?.disconnect();
      pin.current = null;
      map.current?.remove();
      map.current = null;
    };
  }, [styleUrl, still]);

  const lat = marker?.lat;
  const lng = marker?.lng;
  useEffect(() => {
    const m = map.current;
    if (!ready || !m || !lib.current) return;
    pin.current?.remove();
    pin.current =
      lat === undefined || lng === undefined
        ? null
        : new lib.current.Marker({ color: markerColor }).setLngLat([lng, lat]).addTo(m);
  }, [ready, lat, lng, markerColor]);

  useEffect(() => {
    const m = map.current;
    if (!ready || !m || !country) return;
    let dead = false;
    loadAtlas()
      .then((atlas) => {
        if (dead || map.current !== m) return;
        m.addSource(BORDER, {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'MultiLineString',
              coordinates: outlineOf(countryPolygons(atlas, country)),
            },
          },
        });
        // Đường biên nằm dưới chữ của bản đồ.
        const words = m.getStyle().layers.find((l) => l.type === 'symbol')?.id;
        m.addLayer(
          {
            id: BORDER,
            type: 'line',
            source: BORDER,
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': markerColor, 'line-width': 3 },
          },
          words,
        );
        setDrawn(country);
      })
      .catch(() => {
        // Không tải được đường biên: bản đồ vẫn dùng được, chỉ không tô.
      });
    return () => {
      dead = true;
      setDrawn(null);
      // Bản đồ đã bỏ thì không còn gì để gỡ.
      if (map.current !== m) return;
      if (m.getLayer(BORDER)) m.removeLayer(BORDER);
      if (m.getSource(BORDER)) m.removeSource(BORDER);
    };
  }, [ready, country, markerColor]);

  return (
    <div
      className="map-view"
      ref={setFrame}
      data-testid="map"
      data-ready={ready && !note ? '1' : undefined}
      data-country={drawn ?? undefined}
    >
      <div
        className="map-view__host"
        ref={host}
        style={
          shrink === 1
            ? undefined
            : {
                width: `${shrink * 100}%`,
                height: `${shrink * 100}%`,
                right: 'auto',
                bottom: 'auto',
                transform: `scale(${1 / shrink})`,
                transformOrigin: '0 0',
              }
        }
      />
      {note && (
        <div className="map-view__note" role="status" data-testid="map-note">
          {note}
        </div>
      )}
    </div>
  );
}
