// Đọc theme chung của hệ thống (SPEC §7.6) cho mọi màn vẽ bài: đang đăng nhập thì hỏi máy chủ mỗi lần mở (mất
// mạng thì dùng bản nhớ lần trước); "Dùng trên máy" không có theme chung, vẽ theo bản sao của bài.
import { api } from '../core/apiClient';
import { withSystemTheme } from '../core/systemTheme';
import type { Course, Theme } from '../core/types';
import { DEFAULT_THEME } from '../lecture/theme';
import { signedIn } from './accountState';

const CACHE = 'sc.theme';
let last: Theme | null = null;

function cached(): Theme | null {
  try {
    const raw = localStorage.getItem(CACHE);
    return raw ? (JSON.parse(raw) as Theme) : null;
  } catch {
    return null;
  }
}

/** Theme chung đang áp; null khi chưa đăng nhập. Admin chưa chọn thì là Soft Mono. */
export async function systemTheme(): Promise<Theme | null> {
  if (!(await signedIn())) return (last = null);
  const r = await api<{ theme: Theme | null }>('GET', '/theme');
  if (!r.ok) return (last = r.status === 0 ? cached() : null);
  last = r.data.theme ?? DEFAULT_THEME;
  try {
    localStorage.setItem(CACHE, JSON.stringify(last));
  } catch {
    /* trình duyệt chặn lưu */
  }
  return last;
}

/** Bản đọc gần nhất (cho chỗ không chờ được). */
export const lastSystemTheme = () => last;

/** Bài để soạn, dạy, xuất. */
export const themed = async <T extends Course>(course: T) =>
  withSystemTheme(course, await systemTheme());
