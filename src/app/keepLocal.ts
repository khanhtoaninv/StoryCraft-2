// Giữ trên máy phần chưa gửi được lên máy chủ (SPEC §11.8 "Mất mạng · đã giữ trên máy"): theo người dùng và mục,
// kèm số phiên bản lúc sửa để biết bản trên máy chủ có đổi nơi khác không. Bộ nhớ đầy hay bị chặn thì bỏ qua.

export interface Kept<T> {
  editRev: number;
  data: T;
}

const keyOf = (user: string, item: string) => `sc-sua:${user}:${item}`;

export function readKept<T>(user: string, item: string): Kept<T> | null {
  try {
    const v = JSON.parse(localStorage.getItem(keyOf(user, item)) ?? 'null') as Kept<T> | null;
    return v && typeof v.editRev === 'number' && v.data ? v : null;
  } catch {
    return null;
  }
}

/** Trả false khi máy không giữ được. */
export function writeKept<T>(user: string, item: string, v: Kept<T>): boolean {
  try {
    localStorage.setItem(keyOf(user, item), JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}

export function dropKept(user: string, item: string) {
  try {
    localStorage.removeItem(keyOf(user, item));
  } catch {
    /* không có bộ nhớ */
  }
}
