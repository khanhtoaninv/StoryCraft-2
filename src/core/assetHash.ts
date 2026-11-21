// Tài nguyên dùng chung theo băm nội dung (mốc 10 đợt 1; SPEC §11.6; KIEN-TRUC 4.3: R2 đặt tên `assets/<sha256>`).
// Băm đồng bộ (hàm chuyển dữ liệu chạy đồng bộ) nên tự cài SHA-256 thay cho `crypto.subtle`.
import { newId } from './ids';
import type { Asset } from './types';

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** SHA-256 (chữ hex thường) của một dãy byte. */
export function sha256Hex(bytes: Uint8Array): string {
  const len = bytes.length;
  const total = Math.ceil((len + 9) / 64) * 64;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(total - 8, Math.floor(len / 0x20000000));
  view.setUint32(total - 4, (len << 3) >>> 0);
  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15];
      const b = w[i - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] += a;
    h[1] += b;
    h[2] += c;
    h[3] += d;
    h[4] += e;
    h[5] += f;
    h[6] += g;
    h[7] += hh;
  }
  return [...h].map((x) => x.toString(16).padStart(8, '0')).join('');
}

/** Byte nội dung của tài nguyên: ảnh / âm nhúng `data:` thì giải base64; link thì lấy chính chuỗi link. */
export function assetBytes(src: string): Uint8Array {
  const m = /^data:[^,]*?(;base64)?,/.exec(src);
  if (m) {
    const body = src.slice(m[0].length);
    if (m[1]) {
      try {
        const bin = atob(body);
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
      } catch {
        /* base64 hỏng: băm nguyên chuỗi */
      }
    } else {
      try {
        return new TextEncoder().encode(decodeURIComponent(body));
      } catch {
        /* rơi xuống */
      }
    }
  }
  return new TextEncoder().encode(src);
}

const memo = new WeakMap<Asset, string>();
/** Băm nội dung của tài nguyên (dùng `hash` đã lưu nếu có; nhớ theo đối tượng để không băm lại). */
export function assetHash(a: Asset): string {
  if (a.hash) return a.hash;
  let h = memo.get(a);
  if (!h) {
    h = sha256Hex(assetBytes(a.src));
    memo.set(a, h);
  }
  return h;
}

/** Id tài nguyên trong thư viện có cùng nội dung, hoặc null. */
export function findSameAsset(library: Record<string, Asset>, hash: string): string | null {
  // Tài nguyên trong thùng rác không được dùng lại (tải lại cùng tệp thì thành tài nguyên mới).
  for (const [id, a] of Object.entries(library))
    if (a && !a.trashed && assetHash(a) === hash) return id;
  return null;
}

/** Bản sao tài nguyên có `hash`. */
export const withHash = (a: Asset): Asset => (a.hash ? a : { ...a, hash: assetHash(a) });

const REF = /asset:([A-Za-z0-9_-]+)/g;

/** Mọi id tài nguyên được trỏ tới (`asset:<id>`) ở bất kỳ chuỗi nào trong giá trị (kể cả trong HTML). */
export function assetRefs(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value === 'string') {
    for (const m of value.matchAll(REF)) out.add(m[1]);
  } else if (Array.isArray(value)) for (const v of value) assetRefs(v, out);
  else if (value && typeof value === 'object')
    for (const v of Object.values(value as Record<string, unknown>)) assetRefs(v, out);
  return out;
}

/** Thay `asset:<cũ>` bằng `asset:<mới>` ở mọi chuỗi (trả bản mới, không sửa bản gốc). */
export function remapRefs<T>(value: T, map: Map<string, string>): T {
  if (!map.size) return value;
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string')
      return v.includes('asset:')
        ? v.replace(REF, (s, id: string) => {
            const to = map.get(id);
            return to ? `asset:${to}` : s;
          })
        : v;
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) out[k] = walk(x);
      return out;
    }
    return v;
  };
  return walk(value) as T;
}

/** Tài nguyên mà `value` trỏ tới, lấy từ `library`, kèm `hash` (để lưu theo mẫu cá nhân). */
export function pickAssets(library: Record<string, Asset>, value: unknown): Record<string, Asset> {
  const out: Record<string, Asset> = {};
  for (const id of assetRefs(value)) if (library[id]) out[id] = withHash(library[id]);
  return out;
}

/**
 * Đưa tài nguyên đi kèm (mẫu cá nhân, Task nhập) vào thư viện của course: trùng băm thì dùng lại tài nguyên
 * đang có; trùng id mà khác nội dung thì cấp id mới. Trả về tài nguyên cần thêm và bảng đổi id để áp lên
 * bản sao đối tượng bằng `remapRefs`. Không sửa `library`.
 */
export function bringAssets(
  library: Record<string, Asset>,
  source: Record<string, Asset> | undefined,
  value: unknown,
): { add: Record<string, Asset>; map: Map<string, string> } {
  const add: Record<string, Asset> = {};
  const map = new Map<string, string>();
  if (!source) return { add, map };
  const refs = [...assetRefs(value)].filter((id) => source[id]);
  if (!refs.length) return { add, map };
  const index = new Map<string, string>();
  for (const [id, a] of Object.entries(library)) {
    if (a.trashed) continue;
    const h = assetHash(a);
    if (!index.has(h)) index.set(h, id);
  }
  for (const id of refs) {
    const a = source[id];
    const h = assetHash(a);
    const same = index.get(h);
    if (same) {
      if (same !== id) map.set(id, same);
      continue;
    }
    const to = library[id] || add[id] ? newId('a') : id;
    add[to] = { ...a, hash: h };
    index.set(h, to);
    if (to !== id) map.set(id, to);
  }
  return { add, map };
}

/**
 * Ghi `hash` cho mọi tài nguyên và gộp các tài nguyên trùng nội dung về một id (giữ id gặp trước; bản nào có
 * Script thì giữ Script). Trả về dữ liệu mới và số tài nguyên đã gộp. Dùng ở hàm chuyển 9 → 10.
 */
export function dedupeLibrary<T extends { library?: unknown }>(
  data: T,
): { data: T; merged: number } {
  const lib = data.library;
  if (!lib || typeof lib !== 'object' || Array.isArray(lib)) return { data, merged: 0 };
  const next: Record<string, Asset> = {};
  const byHash = new Map<string, string>();
  const map = new Map<string, string>();
  for (const [id, raw] of Object.entries(lib as Record<string, Asset>)) {
    if (!raw || typeof raw.src !== 'string') {
      next[id] = raw;
      continue;
    }
    const a = withHash(raw);
    const keep = byHash.get(a.hash!);
    if (keep) {
      map.set(id, keep);
      if (!next[keep].script && a.script) next[keep] = { ...next[keep], script: a.script };
      continue;
    }
    byHash.set(a.hash!, id);
    next[id] = a;
  }
  const rest = remapRefs({ ...data, library: undefined }, map);
  return { data: { ...rest, library: next } as T, merged: map.size };
}
