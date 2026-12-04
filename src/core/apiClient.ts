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
  signal?: AbortSignal,
): Promise<ApiResult<T>> {
  try {
    const r = await fetch(`/api/v1${path}`, {
      method,
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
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

/** Vai trò theo trường (bản 3.0, KIEN-TRUC 12.2). Học vụ là cờ của tài khoản, không theo trường. */
export type SchoolRole = 'ops' | 'teacher';
export const ROLE_NAME: Record<SchoolRole, string> = {
  ops: 'Vận hành',
  teacher: 'Giáo viên',
};

export interface Me {
  user: {
    id: string;
    email: string;
    name: string;
    sysAdmin: boolean;
    academic: boolean;
    /** Tên hiển thị và ảnh đại diện (hồ sơ, 0.12.171). */
    displayName?: string | null;
    avatar?: string | null;
    /** Đang dùng mật khẩu tạm: phải đặt mật khẩu mới trước khi dùng app (0.13.8). */
    mustChangePassword?: boolean;
  };
  schools: { id: string; name: string; status: string; roles: SchoolRole[] }[];
}
