// Trạng thái tài khoản đang đăng nhập (mốc 11 đợt 2). Không đăng nhập thì app chạy như cũ ("Dùng trên
// máy": course lưu trong IndexedDB). Máy chủ không chạy thì coi như chưa đăng nhập, không báo lỗi.
// Đợt 6: đã đăng nhập mà mất mạng thì dùng tài khoản nhớ lần trước (`sc.me`) để vẫn mở được bài đang
// soạn dở trên máy; đăng xuất / phiên hết thì xóa.
import { useEffect, useSyncExternalStore } from 'react';
import { api, type Me } from '../core/apiClient';

type State =
  { status: 'loading' } | { status: 'out' } | { status: 'in'; me: Me; offline?: boolean };

const CACHE = 'sc.me';
let state: State = { status: 'loading' };
const subs = new Set<() => void>();
const watchers = new Set<(me: Me | null) => void>();
const set = (s: State) => {
  state = s;
  const me = s.status === 'in' ? s.me : null;
  // Người theo dõi (ctx: nơi lưu, `libApi`) chạy trước, rồi mới báo giao diện vẽ lại: màn vẽ lần đầu sau khi
  // đăng nhập đã thấy `libApi()` đúng, không rơi vào "cần tài khoản".
  if (s.status !== 'loading') watchers.forEach((f) => f(me));
  subs.forEach((f) => f());
};

function cached(): Me | null {
  try {
    const raw = localStorage.getItem(CACHE);
    return raw ? (JSON.parse(raw) as Me) : null;
  } catch {
    return null;
  }
}
function remember(me: Me | null) {
  try {
    if (me) localStorage.setItem(CACHE, JSON.stringify(me));
    else localStorage.removeItem(CACHE);
  } catch {
    /* trình duyệt chặn lưu */
  }
}

export async function refreshMe(): Promise<Me | null> {
  const r = await api<Me>('GET', '/me');
  if (r.ok) {
    remember(r.data);
    set({ status: 'in', me: r.data });
    return r.data;
  }
  // Mất mạng (không phải phiên hết): dùng tài khoản đã nhớ.
  const old = r.status === 0 ? cached() : null;
  if (!old) {
    if (r.status === 401) remember(null);
    set({ status: 'out' });
    return null;
  }
  set({ status: 'in', me: old, offline: true });
  return old;
}

export function setMe(me: Me) {
  remember(me);
  set({ status: 'in', me });
}

export async function logout() {
  await api('POST', '/auth/logout');
  remember(null);
  set({ status: 'out' });
  location.hash = '#/dang-nhap';
}

/** Đang dùng tài khoản đã nhớ vì mất mạng. */
export const accountOffline = () => state.status === 'in' && state.offline === true;

let first: Promise<Me | null> | null = null;
/** Lần đọc tài khoản đầu tiên (dùng chung, chỉ gọi máy chủ một lần khi mở app). */
export function ensureAccount(): Promise<Me | null> {
  return (first ??= refreshMe());
}

/**
 * Tài khoản đang đăng nhập lúc này (chờ lần đọc đầu tiên xong). Khác `ensureAccount`: không giữ kết quả lúc
 * mở app, nên đăng nhập / đổi tài khoản không tải lại trang vẫn thấy đúng.
 */
export async function currentMe(): Promise<Me | null> {
  await ensureAccount();
  return state.status === 'in' ? state.me : null;
}

/** Gọi `fn` mỗi khi tài khoản đổi (đăng nhập, đăng xuất, đọc lại). */
export function watchAccount(fn: (me: Me | null) => void): () => void {
  watchers.add(fn);
  return () => watchers.delete(fn);
}

/** Đang đăng nhập không (chờ lần đọc tài khoản đầu tiên). */
export async function signedIn() {
  await ensureAccount();
  return state.status === 'in';
}

export function useAccount(): State {
  useEffect(() => void ensureAccount(), []);
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
  );
}
