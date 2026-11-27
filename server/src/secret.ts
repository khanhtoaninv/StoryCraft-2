// Băm mật khẩu, PIN và mã phiên (KIEN-TRUC.md 6.1, 6.2, 7.2). Chỉ dùng Web Crypto (có sẵn trong Worker).

/** Số vòng PBKDF2 cho mật khẩu: 100.000 là mức tối đa Web Crypto của Worker cho phép. */
export const PASS_ITER = 100_000;
/**
 * PIN 4 số: 10.000 vòng. PIN chỉ có 10.000 giá trị nên lớp chặn chính là giới hạn 5 lần / phút
 * (K3); băm chậm hơn không thêm an toàn mà làm chậm lúc nhập danh sách 40 học sinh.
 */
export const PIN_ITER = 10_000;

const enc = new TextEncoder();
export const hex = (buf: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export const randomHex = (bytes = 16) => hex(crypto.getRandomValues(new Uint8Array(bytes)));

export async function sha256(text: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}

async function pbkdf2(secret: string, salt: string, iter: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: iter },
    key,
    256,
  );
  return hex(bits);
}

/** Chuỗi lưu: `pbkdf2$<vòng>$<muối>$<băm>`. Muối riêng cho mỗi lần băm. */
export async function hashSecret(secret: string, iter = PASS_ITER): Promise<string> {
  const salt = randomHex(16);
  return `pbkdf2$${iter}$${salt}$${await pbkdf2(secret, salt, iter)}`;
}

/** So khớp hằng thời gian. */
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function verifySecret(secret: string, stored: string | null): Promise<boolean> {
  const m = /^pbkdf2\$(\d+)\$([0-9a-f]+)\$([0-9a-f]+)$/.exec(stored ?? '');
  if (!m) return false;
  return same(await pbkdf2(secret, m[2], Number(m[1])), m[3]);
}

const aesKey = async (secret: string) =>
  crypto.subtle.importKey(
    'raw',
    await crypto.subtle.digest('SHA-256', enc.encode(secret)),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  );
const unhex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((x) => parseInt(x, 16)));

/** Mã hóa một chuỗi để cất ở máy chủ: `v1$<iv>$<chữ mã>` (AES-GCM). */
export async function sealSecret(secret: string, text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const out = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await aesKey(secret),
    enc.encode(text),
  );
  return `v1$${hex(iv)}$${hex(out)}`;
}

/** Giải mã; sai bí mật hoặc dữ liệu hỏng thì null. */
export async function openSecret(secret: string, sealed: string): Promise<string | null> {
  const m = /^v1\$([0-9a-f]{24})\$([0-9a-f]+)$/.exec(sealed);
  if (!m) return null;
  try {
    const out = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: unhex(m[1]) },
      await aesKey(secret),
      unhex(m[2]),
    );
    return new TextDecoder().decode(out);
  } catch {
    return null;
  }
}

/** PIN ngẫu nhiên 4 số (0000–9999). */
export function randomPin(): string {
  return String(crypto.getRandomValues(new Uint32Array(1))[0] % 10_000).padStart(4, '0');
}

/** Mã lớp 6 số ngẫu nhiên (không bắt đầu bằng 0, để khỏi mất số khi mở trong Excel). */
export function randomJoinCode(): string {
  return String(100_000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900_000));
}
