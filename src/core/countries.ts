// Quốc gia của icon Map (SPEC §11.7 "Ảnh: icon Map"): danh sách tên tiếng Việt, đường biên và khung nhìn của một
// nước từ bộ dữ liệu Natural Earth (gói `world-atlas`, dạng TopoJSON). Hàm thuần, không tải gì.
import { ISLANDS, wrapLng, type MapBox } from './mapKit';

// Mã ISO hai chữ kèm mã số dùng trong bộ dữ liệu.
const CODES = `AF004 AL008 DZ012 AS016 AD020 AO024 AG028 AZ031 AR032 AU036 AT040 BS044 BH048 BD050 AM051
BB052 BE056 BM060 BT064 BO068 BA070 BW072 BR076 BZ084 IO086 SB090 VG092 BN096 BG100 MM104 BI108 BY112 KH116
CM120 CA124 CV132 KY136 CF140 LK144 TD148 CL152 CN156 TW158 CO170 KM174 CG178 CD180 CK184 CR188 HR191 CU192
CY196 CZ203 BJ204 DK208 DM212 DO214 EC218 SV222 GQ226 ET231 ER232 EE233 FO234 FK238 GS239 FJ242 FI246 AX248
FR250 PF258 TF260 DJ262 GA266 GE268 GM270 PS275 DE276 GH288 GI292 KI296 GR300 GL304 GD308 GU316 GT320 GN324
GY328 HT332 HM334 VA336 HN340 HK344 HU348 IS352 IN356 ID360 IR364 IQ368 IE372 IL376 IT380 CI384 JM388 JP392
KZ398 JO400 KE404 KP408 KR410 KW414 KG417 LA418 LB422 LS426 LV428 LR430 LY434 LI438 LT440 LU442 MO446 MG450
MW454 MY458 MV462 ML466 MT470 MR478 MU480 MX484 MC492 MN496 MD498 ME499 MS500 MA504 MZ508 OM512 NA516 NR520
NP524 NL528 CW531 AW533 SX534 NC540 VU548 NZ554 NI558 NE562 NG566 NU570 NF574 NO578 MP580 UM581 FM583 MH584
PW585 PK586 PA591 PG598 PY600 PE604 PH608 PN612 PL616 PT620 GW624 TL626 PR630 QA634 RO642 RU643 RW646 BL652
SH654 KN659 AI660 LC662 MF663 PM666 VC670 SM674 ST678 SA682 SN686 RS688 SC690 SL694 SG702 SK703 VN704 SI705
SO706 ZA710 ZW716 ES724 SS728 SD729 EH732 SR740 SZ748 SE752 CH756 SY760 TJ762 TH764 TG768 TO776 TT780 AE784
TN788 TR792 TM795 TC796 TV798 UG800 UA804 MK807 EG818 GB826 GG831 JE832 IM833 TZ834 US840 VI850 BF854 UY858
UZ860 VE862 WF876 WS882 YE887 ZM894`;

const NUMBER = new Map(
  CODES.split(/\s+/).map((x) => [x.slice(0, 2), x.slice(2)] as [string, string]),
);
/** Nước không có mã số trong bộ dữ liệu: tìm theo tên. */
const BY_NAME: Record<string, string> = { XK: 'Kosovo' };

export const HOME_COUNTRY = 'VN';
export const isCountry = (v: unknown): v is string =>
  typeof v === 'string' && (NUMBER.has(v) || v in BY_NAME);

let cached: { code: string; name: string }[] | null = null;
/** Việt Nam đứng đầu, các nước còn lại theo abc của tên tiếng Việt. */
export function countryList(): { code: string; name: string }[] {
  if (cached) return cached;
  const names = new Intl.DisplayNames(['vi'], { type: 'region' });
  const all = [...NUMBER.keys(), ...Object.keys(BY_NAME)].map((code) => ({
    code,
    name: names.of(code) ?? code,
  }));
  all.sort((a, b) =>
    a.code === HOME_COUNTRY ? -1 : b.code === HOME_COUNTRY ? 1 : a.name.localeCompare(b.name, 'vi'),
  );
  return (cached = all);
}

// ---------- Đường biên ----------

export type Point = [number, number];
type Ring = Point[];
type Polygon = Ring[];

export interface Atlas {
  transform: { scale: Point; translate: Point };
  arcs: Point[][];
  objects: {
    countries: {
      geometries: {
        id?: string;
        type: string;
        arcs: unknown;
        properties?: { name?: string };
      }[];
    };
  };
}

/** Giải các cung (tọa độ ghi theo độ lệch) thành vòng tọa độ. */
function ringOf(atlas: Atlas, refs: number[]): Ring {
  const { scale, translate } = atlas.transform;
  const out: Ring = [];
  for (const ref of refs) {
    let x = 0;
    let y = 0;
    const arc: Ring = atlas.arcs[ref < 0 ? ~ref : ref].map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
    });
    if (ref < 0) arc.reverse();
    // Điểm đầu của cung sau trùng điểm cuối của cung trước.
    out.push(...(out.length ? arc.slice(1) : arc));
  }
  return out;
}

function polygonsOf(atlas: Atlas, g: Atlas['objects']['countries']['geometries'][number]) {
  const arcs =
    g.type === 'Polygon'
      ? [g.arcs as number[][]]
      : g.type === 'MultiPolygon'
        ? (g.arcs as number[][][])
        : [];
  return arcs.map((p): Polygon => p.map((r) => ringOf(atlas, r)));
}

function insideRing([x, y]: Point, ring: readonly (readonly number[])[]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Đảo nằm trong vùng hai quần đảo Hoàng Sa, Trường Sa. */
const isOurIsland = (p: Polygon) =>
  p[0].every((at) => ISLANDS.coordinates.some((zone) => insideRing(at, zone[0])));

/**
 * Các mảng đất của một nước. Mọi đảo trong vùng Hoàng Sa, Trường Sa (bộ dữ liệu ghi dưới nước nào cũng vậy) thuộc
 * Việt Nam và không tính cho nước khác.
 */
export function countryPolygons(atlas: Atlas, code: string): Polygon[] {
  const all = atlas.objects.countries.geometries;
  const id = NUMBER.get(code);
  const own = all.filter((g) =>
    id === undefined ? g.properties?.name === BY_NAME[code] : g.id === id,
  );
  const mine = own.flatMap((g) => polygonsOf(atlas, g)).filter((p) => !isOurIsland(p));
  if (code !== HOME_COUNTRY) return mine;
  return [...mine, ...all.flatMap((g) => polygonsOf(atlas, g)).filter(isOurIsland)];
}

/** Đường vẽ: bỏ đoạn cắt giả dọc kinh tuyến 180. */
export function outlineOf(polygons: Polygon[]): Point[][] {
  const cut = (a: Point, b: Point) => Math.abs(a[0]) > 179.99 && Math.abs(b[0]) > 179.99;
  const lines: Point[][] = [];
  for (const ring of polygons.flat()) {
    let line: Point[] = [];
    for (const at of ring) {
      if (line.length && cut(line[line.length - 1], at)) {
        if (line.length > 1) lines.push(line);
        line = [];
      }
      line.push(at);
    }
    if (line.length > 1) lines.push(line);
  }
  return lines;
}

interface Bounds {
  w: number;
  e: number;
  s: number;
  n: number;
  area: number;
}
function boundsOfRing(ring: readonly (readonly number[])[]): Bounds {
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
    sum += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  const [s, n] = [Math.min(...ys), Math.max(...ys)];
  return {
    w: Math.min(...xs),
    e: Math.max(...xs),
    s,
    n,
    area: (Math.abs(sum) / 2) * Math.cos((((s + n) / 2) * Math.PI) / 180),
  };
}

/** Đảo cách phần đã chọn không quá chừng này (độ) thì lấy vào khung. */
const NEAR = 3.5;
/** Mảng đất lớn (so với mảng lớn nhất) thì lấy cả khi xa hơn. */
const BIG = 0.15;
const FAR = 15;
const EDGE = 0.04;

/**
 * Khung nhìn của một nước: bắt đầu từ mảng đất lớn nhất rồi gộp các đảo gần và các mảng lớn; lãnh thổ nhỏ ở xa
 * không kéo khung ra. Việt Nam luôn thấy cả hai quần đảo.
 */
export function countryBox(polygons: Polygon[], code: string): MapBox | null {
  if (!polygons.length) return null;
  const parts = polygons.map((p) => boundsOfRing(p[0])).sort((a, b) => b.area - a.area);
  const main = parts[0];
  const box = { ...main };
  const middle = (b: Bounds) => (b.w + b.e) / 2;
  // Mảng bên kia kinh tuyến 180: dời 360 độ cho gần mảng chính.
  const rest = parts.slice(1).map((p) => {
    const d = middle(p) - middle(main);
    const shift = d > 180 ? -360 : d < -180 ? 360 : 0;
    return { ...p, w: p.w + shift, e: p.e + shift };
  });
  const add = (p: Bounds) => {
    box.w = Math.min(box.w, p.w);
    box.e = Math.max(box.e, p.e);
    box.s = Math.min(box.s, p.s);
    box.n = Math.max(box.n, p.n);
  };
  for (let grew = true; grew;) {
    grew = false;
    for (let i = rest.length - 1; i >= 0; i--) {
      const p = rest[i];
      const gap = Math.max(p.w - box.e, box.w - p.e, p.s - box.n, box.s - p.n, 0);
      if (gap > NEAR && !(p.area >= main.area * BIG && gap <= FAR)) continue;
      add(p);
      rest.splice(i, 1);
      grew = true;
    }
  }
  if (code === HOME_COUNTRY) for (const zone of ISLANDS.coordinates) add(boundsOfRing(zone[0]));
  const x = (box.e - box.w) * EDGE;
  const y = (box.n - box.s) * EDGE;
  const wide = box.e - box.w + 2 * x >= 360;
  const r = (v: number) => Math.round(v * 1e5) / 1e5;
  return {
    n: r(Math.min(85, box.n + y)),
    s: r(Math.max(-85, box.s - y)),
    w: wide ? -180 : r(wrapLng(box.w - x)),
    e: wide ? 180 : r(wrapLng(box.e + x)),
  };
}
