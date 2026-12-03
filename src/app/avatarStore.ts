// Ảnh đại diện của người lớn (0.12.172): mọi nơi hiện ảnh một tài khoản chỉ cần mã tài khoản; ảnh lấy theo lô từ máy chủ
// (`GET /avatars?ids=`), nhớ trong bộ nhớ trang. Không có ảnh thì trả null (Avatar tự hiện hai chữ đầu).
import { useSyncExternalStore } from 'react';
import { api } from '../core/apiClient';

const cache = new Map<string, string | null>();
const asked = new Set<string>();
const queue = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;
let timer: ReturnType<typeof setTimeout> | null = null;

const notify = () => {
  version++;
  listeners.forEach((f) => f());
};

async function flush() {
  timer = null;
  const ids = [...queue].slice(0, 60);
  ids.forEach((id) => queue.delete(id));
  if (queue.size) timer = setTimeout(() => void flush(), 0);
  if (!ids.length) return;
  const r = await api<Record<string, string>>('GET', `/avatars?ids=${ids.join(',')}`);
  for (const id of ids) cache.set(id, r.ok ? (r.data[id] ?? null) : null);
  notify();
}

function want(id: string) {
  if (asked.has(id)) return;
  asked.add(id);
  queue.add(id);
  if (!timer) timer = setTimeout(() => void flush(), 15);
}

/** Đổi / gỡ ảnh của một tài khoản (sau khi lưu hồ sơ) để mọi nơi cập nhật ngay. */
export function setAvatarOf(id: string, avatar: string | null) {
  cache.set(id, avatar);
  asked.add(id);
  notify();
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};

/** Ảnh đại diện (data URL) của một tài khoản; null khi chưa tải hoặc không có ảnh. */
export function useAvatarOf(id?: string | null): string | null {
  useSyncExternalStore(subscribe, () => version);
  if (!id) return null;
  if (!cache.has(id)) want(id);
  return cache.get(id) ?? null;
}
