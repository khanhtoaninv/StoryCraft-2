// Gọi API v1 của máy chủ (mốc 11). Cùng gốc với app: Vite chuyển `/api` sang `wrangler dev` trên máy.
// Cookie phiên do trình duyệt tự gửi (HttpOnly, không đọc được từ mã).

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; message: string; extra: Record<string, unknown> };

export async function api<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<ApiResult<T>> {
  try {
    const r = await fetch(`/api/v1${path}`, {
      method,
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = (await r.json().catch(() => null)) as Record<string, unknown> | null;
    if (r.ok) return { ok: true, data: data as T };
    const { error, message, ...extra } = data ?? {};
    return {
      ok: false,
      status: r.status,
      error: typeof error === 'string' ? error : 'http',
      message:
        typeof message === 'string'
          ? message
          : r.status >= 500
            ? 'Chưa nối được máy chủ. Trên máy: chạy "npm run dev:server".'
            : `Lỗi ${r.status}.`,
      extra,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'network',
      message: 'Chưa nối được máy chủ. Kiểm tra mạng, hoặc trên máy chạy "npm run dev:server".',
      extra: {},
    };
  }
}

export type SchoolRole = 'school_admin' | 'author' | 'teacher';
export const ROLE_NAME: Record<SchoolRole, string> = {
  school_admin: 'Quản trị trường',
  author: 'Người soạn',
  teacher: 'Giáo viên',
};

export interface Me {
  user: { id: string; email: string; name: string; sysAdmin: boolean };
  schools: { id: string; name: string; status: string; roles: SchoolRole[] }[];
}
