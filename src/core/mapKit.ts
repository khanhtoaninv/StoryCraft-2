// Bản đồ của icon Map (SPEC §11.7 "Ảnh: icon Map"): khung nhìn, đọc tọa độ dán vào, và sửa kiểu bản đồ trước khi
// vẽ (chữ ưu tiên tiếng Việt, hai quần đảo ghi đúng tên). Hàm thuần, không tải gì.

/** Khung nhìn: cạnh bắc, nam, tây, đông (độ). Không lưu mức phóng: khung to hay nhỏ đều thấy đủ vùng này. */
export interface MapBox {
  n: number;
  s: number;
  w: number;
  e: number;
}
export interface MapPoint {
  lat: number;
  lng: number;
}

/** Nguồn bản đồ mặc định (kiểu bản đồ của OpenFreeMap, dữ liệu OpenStreetMap). */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
/** Khung nhìn "Thế giới". */
export const WORLD: MapBox = { n: 72, s: -55, w: -170, e: 170 };
/** Tỉ lệ rộng / cao của khung bản đồ khi dạy và khi chọn. */
export const MAP_RATIO = 16 / 10;

const num = (v: unknown, max: number) =>
  typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= max
    ? Math.round(v * 1e5) / 1e5
    : null;

export function checkPoint(v: unknown): MapPoint | null {
  const x = v as Partial<MapPoint> | null;
  const lat = num(x?.lat, 90);
  const lng = num(x?.lng, 180);
  return lat === null || lng === null ? null : { lat, lng };
}

export function checkBox(v: unknown): MapBox | null {
  const x = v as Partial<MapBox> | null;
  const n = num(x?.n, 90);
  const s = num(x?.s, 90);
  const w = num(x?.w, 180);
  const e = num(x?.e, 180);
  return n === null || s === null || w === null || e === null || n <= s || w === e
    ? null
    : { n, s, w, e };
}

/** Hai góc [tây, nam], [đông, bắc]; vùng vắt qua kinh tuyến 180 thì cạnh đông cộng 360. */
export const boundsOf = (v: MapBox): [[number, number], [number, number]] => [
  [v.w, v.s],
  [v.e <= v.w ? v.e + 360 : v.e, v.n],
];

/** Đưa kinh độ về khoảng −180 … 180. */
export const wrapLng = (v: number) => ((((v + 180) % 360) + 360) % 360) - 180;

/** Bề ngang của tầm nhìn (km). */
export function spanKm(v: MapBox): number {
  const span = (((v.e - v.w) % 360) + 360) % 360 || 360;
  return Math.round(span * 111.32 * Math.cos((((v.n + v.s) / 2) * Math.PI) / 180));
}

/** Tọa độ đọc từ chữ dán vào: "lat, lng" hoặc link Google Maps có tọa độ; `zoom` theo link nếu có. */
export function readPlace(input: string): (MapPoint & { zoom?: number }) | null {
  let s = input.trim();
  try {
    s = decodeURIComponent(s);
  } catch {
    /* giữ nguyên chữ */
  }
  const m =
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(s) ??
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(s) ??
    /(?:^|[^\d.-])(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)(?![\d.])/.exec(s);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (Math.abs(lat) > 85 || Math.abs(lng) > 180) return null;
  const z = /@[-\d.]+,[-\d.]+,(\d+(?:\.\d+)?)z/.exec(s)?.[1];
  // MapLibre lệch một mức phóng so với Google Maps.
  return { lat, lng, ...(z ? { zoom: Math.max(0, Number(z) - 1) } : {}) };
}

// ---------- Kiểu bản đồ ----------

/** Vùng của hai quần đảo: chữ lấy từ dữ liệu bị ẩn trong vùng này. */
export const ISLANDS = {
  type: 'MultiPolygon',
  coordinates: [
    [
      [
        [110.8, 15.2],
        [113.4, 15.2],
        [113.4, 17.4],
        [110.8, 17.4],
        [110.8, 15.2],
      ],
    ],
    [
      [
        [111, 7],
        [114.5, 7],
        [116.5, 9],
        [117.8, 11.5],
        [116, 12.2],
        [111.5, 12.2],
        [109.8, 10.5],
        [109.8, 8],
        [111, 7],
      ],
    ],
  ],
} as const;

/** Chữ app tự ghi ở hai quần đảo. */
export const ISLAND_NAMES: { name: string; lng: number; lat: number }[] = [
  { name: 'Quần đảo Hoàng Sa\n(Việt Nam)', lng: 112.7, lat: 16.45 },
  { name: 'Quần đảo Trường Sa\n(Việt Nam)', lng: 113.3, lat: 9.7 },
];

interface StyleLayer {
  id: string;
  type?: string;
  maxzoom?: number;
  layout?: Record<string, unknown>;
  [k: string]: unknown;
}
export interface MapStyle {
  layers: StyleLayer[];
  sources: Record<string, unknown>;
  [k: string]: unknown;
}

/**
 * Sửa kiểu bản đồ TRƯỚC khi vẽ để chữ gốc không kịp hiện: bỏ nhà 3D (trừ khi `buildings`, bản đồ 3D của Map
 * tour), mọi chữ lấy tên ưu tiên tiếng Việt và ẩn trong vùng hai quần đảo, thêm lớp chữ của app. Kiểu không đúng
 * dạng thì ném lỗi (không vẽ bản đồ chưa sửa).
 */
export function restyle(input: unknown, { buildings = false } = {}): MapStyle {
  const st = structuredClone(input) as MapStyle;
  if (!st || !Array.isArray(st.layers) || !st.sources || typeof st.sources !== 'object')
    throw new Error('Kiểu bản đồ không đúng dạng.');
  if (!buildings) st.layers = st.layers.filter((l) => l.type !== 'fill-extrusion');
  for (const l of st.layers) {
    if (l.id === 'building') delete l.maxzoom;
    // Mọi lớp có chữ (tên đường, số hiệu, tên nơi) đều ẩn chữ trong hai vùng quần đảo.
    const field = l.layout?.['text-field'];
    if (field === undefined || field === '') continue;
    const named = JSON.stringify(field).includes('name');
    l.layout!['text-field'] = [
      'case',
      ['within', ISLANDS],
      '',
      named
        ? ['coalesce', ['get', 'name:vi'], ['get', 'name:latin'], ['get', 'name']]
        : plainField(field),
    ];
  }
  st.sources.sc_islands = {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: ISLAND_NAMES.map((x) => ({
        type: 'Feature',
        properties: { name: x.name },
        geometry: { type: 'Point', coordinates: [x.lng, x.lat] },
      })),
    },
  };
  st.layers.push({
    id: 'sc-islands',
    type: 'symbol',
    source: 'sc_islands',
    minzoom: 2,
    layout: {
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Bold'],
      'text-size': ['interpolate', ['linear'], ['zoom'], 2, 7, 4.5, 13],
      'text-allow-overlap': true,
      'text-ignore-placement': true,
    },
    paint: { 'text-color': '#7a1f1f', 'text-halo-color': '#ffffff', 'text-halo-width': 2 },
  });
  return st;
}

/** Kiểu bản đồ có lớp dựng khối nhà không (không có thì bản đồ 3D chỉ nghiêng được). */
export const hasBuildings = (input: unknown): boolean =>
  !!(input as Partial<MapStyle> | null)?.layers?.some?.((l) => l.type === 'fill-extrusion');

/** Chữ không theo tên: dạng cũ `{ref}` đổi thành biểu thức để lồng được vào `case`. */
function plainField(field: unknown): unknown {
  if (typeof field !== 'string') return field;
  const only = /^\{([^{}]+)\}$/.exec(field)?.[1];
  return only ? ['to-string', ['get', only]] : field;
}
