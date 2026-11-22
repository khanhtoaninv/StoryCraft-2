// Tiện ích HTTP của API v1: trả JSON, báo lỗi tiếng Việt, đọc thân yêu cầu, cookie phiên.

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers,
    },
  });

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}
export const fail = (status: number, code: string, message: string, extra = {}) =>
  new HttpError(status, code, message, extra);

export const toResponse = (e: HttpError) =>
  json({ error: e.code, message: e.message, ...e.extra }, e.status);

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  if (req.method === 'GET' || req.method === 'HEAD') return {};
  try {
    const v = (await req.json()) as unknown;
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');

export const COOKIE = 'sc_sid';

export function readCookie(req: Request, name = COOKIE): string | null {
  const raw = req.headers.get('cookie') ?? '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=') || null;
  }
  return null;
}

/**
 * Cookie phiên (KIEN-TRUC 6.1): `HttpOnly`, `SameSite=Lax`; `Secure` khi chạy HTTPS (trên máy
 * `http://localhost` thì bỏ để trình duyệt nào cũng nhận). Máy dùng chung: không có `Max-Age`, nên hết
 * khi đóng trình duyệt.
 */
export function sessionCookie(req: Request, token: string, maxAgeSec: number | null): string {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  const age = maxAgeSec === null ? '' : `; Max-Age=${maxAgeSec}`;
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax${secure}${age}`;
}
export function clearCookie(req: Request): string {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax${secure}; Max-Age=0`;
}
