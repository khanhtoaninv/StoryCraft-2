// Trạng thái tài khoản đang đăng nhập (mốc 11 đợt 2). Không đăng nhập thì app chạy như cũ ("Dùng trên
// máy": course lưu trong IndexedDB). Máy chủ không chạy thì coi như chưa đăng nhập, không báo lỗi.
import { useEffect, useSyncExternalStore } from 'react';
import { api, type Me } from '../core/apiClient';

type State = { status: 'loading' } | { status: 'out' } | { status: 'in'; me: Me };

let state: State = { status: 'loading' };
const subs = new Set<() => void>();
const set = (s: State) => {
  state = s;
  subs.forEach((f) => f());
};

export async function refreshMe(): Promise<Me | null> {
  const r = await api<Me>('GET', '/me');
  set(r.ok ? { status: 'in', me: r.data } : { status: 'out' });
  return r.ok ? r.data : null;
}

export function setMe(me: Me) {
  set({ status: 'in', me });
}

export async function logout() {
  await api('POST', '/auth/logout');
  set({ status: 'out' });
  location.hash = '#/dang-nhap';
}

let started = false;
function start() {
  if (started) return;
  started = true;
  void refreshMe();
}

export function useAccount(): State {
  useEffect(start, []);
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
  );
}
