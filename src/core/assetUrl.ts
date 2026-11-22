// Tài nguyên trên máy chủ (mốc 11 đợt 6; KIEN-TRUC 4.3): `library[id].src = "r2:<sha256>"`, đọc qua
// đường tài nguyên của Worker (`/api/v1/schools/<trường>/assets/<sha256>`, có kiểm quyền). Bài cục bộ vẫn
// là `data:` / link như cũ. Gốc đường do app đặt khi đăng nhập trường (`setAssetBase`).
import type { Course } from './types';

let base: string | null = null;

/** Gốc đường tài nguyên của trường đang dùng; null = chế độ cục bộ. */
export function setAssetBase(b: string | null) {
  base = b;
}

export const isR2 = (src: string | undefined | null): src is string =>
  typeof src === 'string' && src.startsWith('r2:');

/** Đường dùng được cho `<img>`, `<audio>`, `fetch` của một `src` trong thư viện. */
export function resolveSrc(src: string): string {
  if (!isR2(src)) return src;
  return base ? `${base}/${src.slice(3)}` : '';
}

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/**
 * Bản course tự đủ để xuất tệp (SPEC §11.2, chỗ hở H4): tải tài nguyên `r2:` về, nhúng lại `data:`.
 * Tài nguyên không tải được thì giữ nguyên và báo trong `missing`.
 */
export async function inlineAssets(course: Course): Promise<{ course: Course; missing: string[] }> {
  const missing: string[] = [];
  const entries = Object.entries(course.library);
  if (!entries.some(([, a]) => isR2(a?.src))) return { course, missing };
  const library = { ...course.library };
  const done = new Map<string, string>();
  for (const [id, a] of entries) {
    if (!isR2(a?.src)) continue;
    let data = done.get(a.src);
    if (!data) {
      try {
        const r = await fetch(resolveSrc(a.src), { credentials: 'same-origin' });
        if (!r.ok) throw new Error(String(r.status));
        const mime = r.headers.get('content-type') || 'application/octet-stream';
        data = `data:${mime};base64,${toBase64(await r.arrayBuffer())}`;
        done.set(a.src, data);
      } catch {
        missing.push(a.name);
        continue;
      }
    }
    library[id] = { ...a, src: data };
  }
  return { course: { ...course, library }, missing };
}

/** Tải trước mọi tài nguyên `r2:` của bài vào bộ nhớ đệm của trình duyệt (chuẩn bị dạy). */
export async function prefetchAssets(course: Course): Promise<number> {
  const urls = [
    ...new Set(
      Object.values(course.library)
        .map((a) => a?.src)
        .filter(isR2)
        .map(resolveSrc),
    ),
  ];
  const got = await Promise.all(
    urls.map((u) =>
      fetch(u, { credentials: 'same-origin' }).then(
        (r) => r.ok,
        () => false,
      ),
    ),
  );
  return got.filter(Boolean).length;
}
