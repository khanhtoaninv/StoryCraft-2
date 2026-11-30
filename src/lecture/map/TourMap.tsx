// Bản đồ 3D của Map tour (SPEC §11.7 "Map tour: bản đồ và góc nhìn"), dùng ở khung dạy và màn sửa: MapLibre GL JS
// đóng gói trong app, kiểu bản đồ sửa chữ trước khi vẽ (giữ khối nhà), điểm đánh số, bay tới góc nhìn đã lưu. Góc
// lưu theo khung chuẩn 16:10 nên mức phóng bù theo cỡ vùng thấy được (trừ phần thẻ che bên trái).
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from 'react';
import type { Map as LibreMap, Marker } from 'maplibre-gl';
import { MAP_STYLE_URL, restyle, wrapLng, type MapPoint } from '../../core/mapKit';
import { fitZoom, MAX_PITCH, saveView, TILT, type TourView } from '../../core/mapTourKit';
import { MAP_NO_GL, MAP_NO_NET } from './mapText';
import { hasWebGl, unshrink, useShrink } from './shrink';
import './mapView.css';
import './tourMap.css';

const LOAD_MS = 25_000;
/** Tốc độ "Bay quanh" (độ mỗi giây). */
const ORBIT_SPEED = 6;

export interface TourMarker {
  id: string;
  no: number;
  name: string;
  pin: MapPoint;
  quiz?: boolean;
  /** Điểm đang đứng. */
  now?: boolean;
  /** Đã xong (✓). */
  done?: boolean;
}

export interface FlyOptions {
  /** Phần bề rộng khung bị thẻ che bên trái (0–1). */
  left?: number;
  /** Thời gian bay (mili giây); 0 = tới ngay. */
  duration?: number;
  /** Máy quay đã tới (hoặc chuyến bay bị cắt ngang bằng tay). */
  done?: () => void;
}

export interface TourMapHandle {
  fly: (view: TourView, opts?: FlyOptions) => void;
  /** Góc đang thấy, quy về khung chuẩn; chưa tải xong thì null. */
  read: () => TourView | null;
  /** Xoay, nghiêng thêm (độ). */
  turn: (bearing: number, pitch: number) => void;
  /** Tới một tọa độ. */
  go: (at: MapPoint, zoom?: number) => void;
}

export function TourMap({
  styleUrl,
  initial,
  three,
  orbit,
  markers,
  names,
  placing,
  markerStyle,
  onMarker,
  onReady,
  onTouch,
  onPick,
  handle,
}: {
  styleUrl?: string | null;
  /** Góc lúc mở. */
  initial: TourView;
  three: boolean;
  /** Đang bay quanh. */
  orbit?: boolean;
  markers: TourMarker[];
  names?: boolean;
  /** Chờ bấm lên bản đồ để đặt ghim. */
  placing?: boolean;
  /** Biến CSS màu, cỡ của điểm (`--mt-plain`, `--mt-quiz`…). */
  markerStyle: CSSProperties;
  onMarker?: (id: string) => void;
  onReady?: () => void;
  /** Người dùng vừa chạm bản đồ (kéo, cuộn, bấm). */
  onTouch?: () => void;
  onPick?: (at: MapPoint) => void;
  handle?: Ref<TourMapHandle>;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const shrink = useShrink(frame);
  const map = useRef<LibreMap | null>(null);
  const lib = useRef<typeof import('maplibre-gl') | null>(null);
  const [note, setNote] = useState<string | null>('Đang tải bản đồ…');
  const [ready, setReady] = useState(false);
  /** Góc cần giữ khi khung đổi cỡ (người dùng dời bản đồ thì đổi theo). */
  const keep = useRef<{ view: TourView; left: number }>({ view: initial, left: 0 });
  const flat = useRef(!three);
  const calls = useRef({ onMarker, onReady, onTouch, onPick });
  useEffect(() => {
    calls.current = { onMarker, onReady, onTouch, onPick };
    flat.current = !three;
  });

  /** Tâm, mức phóng… của một góc đã lưu trên khung hiện tại. */
  const camera = (view: TourView, left: number) => {
    const el = host.current!;
    const pad = Math.round(el.clientWidth * left);
    return {
      center: [view.lng, view.lat] as [number, number],
      zoom: view.zoom + fitZoom(el.clientWidth - pad, el.clientHeight),
      bearing: view.bearing,
      pitch: flat.current ? 0 : view.pitch,
      padding: { left: pad, top: 0, right: 0, bottom: 0 },
    };
  };
  const read = (): TourView | null => {
    const m = map.current;
    const el = host.current;
    if (!m || !el || !ready) return null;
    const c = m.getCenter();
    const pad = m.getPadding().left ?? 0;
    return saveView(
      {
        lat: c.lat,
        lng: c.lng,
        zoom: m.getZoom(),
        bearing: m.getBearing(),
        pitch: m.getPitch(),
      },
      el.clientWidth - pad,
      el.clientHeight,
    );
  };

  useImperativeHandle(handle, () => ({
    fly: (view, { left = 0, duration = 2600, done } = {}) => {
      const m = map.current;
      if (!m) return;
      keep.current = { view, left };
      m.stop();
      if (done) m.once('moveend', done);
      if (duration) m.flyTo({ ...camera(view, left), duration });
      else m.jumpTo(camera(view, left));
    },
    read,
    turn: (bearing, pitch) => {
      const m = map.current;
      if (!m) return;
      m.easeTo({
        bearing: m.getBearing() + bearing,
        pitch: flat.current ? 0 : Math.min(MAX_PITCH, Math.max(0, m.getPitch() + pitch)),
        duration: 300,
      });
    },
    go: (at, zoom = 17) => {
      const m = map.current;
      const el = host.current;
      if (!m || !el) return;
      m.flyTo({
        center: [at.lng, at.lat],
        zoom: zoom + fitZoom(el.clientWidth, el.clientHeight),
        pitch: flat.current ? 0 : TILT,
        duration: 1600,
      });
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
          return restyle(await r.json(), { buildings: true });
        }),
        import('maplibre-gl/dist/maplibre-gl.css'),
      ]);
      if (dead || !host.current) return;
      lib.current = libre;
      const el = host.current;
      const rect = el.getBoundingClientRect();
      const scale = el.offsetWidth ? rect.width / el.offsetWidth : 1;
      let m: LibreMap;
      try {
        m = new libre.Map({
          container: el,
          style: style as unknown as import('maplibre-gl').StyleSpecification,
          ...camera(keep.current.view, keep.current.left),
          maxPitch: MAX_PITCH,
          pixelRatio: Math.min(2, Math.max(1, devicePixelRatio * (scale || 1))),
          attributionControl: { compact: true, customAttribution: '© OpenStreetMap' },
        });
      } catch {
        return setNote(MAP_NO_GL);
      }
      map.current = m;
      m.addControl(new libre.NavigationControl({ visualizePitch: true }), 'top-right');
      timer = setTimeout(() => !dead && setNote(MAP_NO_NET), LOAD_MS);
      m.on('load', () => {
        if (dead) return;
        clearTimeout(timer);
        m.resize();
        m.jumpTo(camera(keep.current.view, keep.current.left));
        setNote(null);
        setReady(true);
      });
      const touched = () => calls.current.onTouch?.();
      for (const type of ['mousedown', 'touchstart', 'wheel'] as const) m.on(type, touched);
      m.on('moveend', (e) => {
        if (!(e as { originalEvent?: unknown }).originalEvent) return;
        const c = m.getCenter();
        const pad = m.getPadding().left ?? 0;
        keep.current = {
          view: saveView(
            {
              lat: c.lat,
              lng: c.lng,
              zoom: m.getZoom(),
              bearing: m.getBearing(),
              pitch: flat.current ? keep.current.view.pitch : m.getPitch(),
            },
            el.clientWidth - pad,
            el.clientHeight,
          ),
          left: el.clientWidth ? pad / el.clientWidth : 0,
        };
      });
      m.on('click', (e) => {
        const at = e.lngLat;
        calls.current.onPick?.({
          lat: Math.round(at.lat * 1e6) / 1e6,
          lng: Math.round(wrapLng(at.lng) * 1e6) / 1e6,
        });
      });
      let size = `${el.clientWidth}x${el.clientHeight}`;
      watch = new ResizeObserver(() => {
        const next = `${el.clientWidth}x${el.clientHeight}`;
        if (next === size) return;
        size = next;
        m.resize();
        m.jumpTo(camera(keep.current.view, keep.current.left));
      });
      watch.observe(el);
    };
    start().catch(() => !dead && setNote(MAP_NO_NET));
    return () => {
      dead = true;
      clearTimeout(timer);
      watch?.disconnect();
      map.current?.remove();
      map.current = null;
      setReady(false);
    };
    // Đổi nguồn bản đồ thì dựng lại; các hàm dùng bên trong chỉ đọc ref.
  }, [styleUrl]);

  useEffect(() => {
    if (ready) calls.current.onReady?.();
  }, [ready]);

  // Bật / tắt 3D: ẩn, hiện các lớp khối nhà (góc nghiêng do nơi gọi đặt bằng `fly`).
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    for (const l of m.getStyle().layers)
      if (l.type === 'fill-extrusion')
        m.setLayoutProperty(l.id, 'visibility', three ? 'visible' : 'none');
  }, [ready, three]);

  useEffect(() => {
    const m = map.current;
    if (!ready || !m || !orbit) return;
    let last = performance.now();
    let raf = requestAnimationFrame(function step(t) {
      m.setBearing(m.getBearing() + ((t - last) / 1000) * ORBIT_SPEED);
      last = t;
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [ready, orbit]);

  const made = useRef<Marker[]>([]);
  const shape = JSON.stringify([markers, names]);
  useEffect(() => {
    const m = map.current;
    const libre = lib.current;
    if (!ready || !m || !libre) return;
    made.current = markers.map((p) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mt-pin';
      button.dataset.testid = 'tour-pin';
      button.dataset.stop = p.id;
      if (p.quiz) button.dataset.quiz = '1';
      if (p.now) button.dataset.now = '1';
      if (p.done) button.dataset.done = '1';
      button.textContent = String(p.no);
      button.title = p.name;
      button.setAttribute('aria-label', `Điểm ${p.no}: ${p.name}`);
      if (names) {
        const label = document.createElement('span');
        label.className = 'mt-pin__name';
        label.textContent = p.name;
        button.append(label);
      }
      button.addEventListener('click', (e) => {
        e.stopPropagation();
        calls.current.onMarker?.(p.id);
      });
      const box = document.createElement('div');
      // Điểm đang đứng nằm trên các điểm gần nó.
      if (p.now) box.style.zIndex = '1';
      box.append(button);
      return new libre.Marker({ element: box }).setLngLat([p.pin.lng, p.pin.lat]).addTo(m);
    });
    return () => {
      for (const x of made.current) x.remove();
      made.current = [];
    };
    // `shape` gói mọi thứ làm đổi điểm.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, shape]);

  return (
    <div
      className="map-view mt-map"
      ref={setFrame}
      data-testid="tour-map"
      data-ready={ready && !note ? '1' : undefined}
      data-placing={placing ? '1' : undefined}
      style={markerStyle}
    >
      <div className="map-view__host" ref={host} style={unshrink(shrink)} />
      {note && (
        <div className="map-view__note" role="status" data-testid="map-note">
          {note}
        </div>
      )}
    </div>
  );
}
