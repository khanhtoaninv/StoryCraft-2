// Trạng thái mở Thư viện tài nguyên (mốc 10 đợt 9, D4-03 / D4-08): mở từ thanh trên, từ tên tệp ở Panel (tới
// đúng tệp, mở sẵn "Nơi dùng") hoặc từ nút "Chọn từ thư viện" (chế độ chọn một tệp cùng loại).
import { resolveSrc } from '../core/assetUrl';
import { useSyncExternalStore } from 'react';
import type { Asset } from '../core/types';

export interface AssetPick {
  /** Loại tệp chọn được (ảnh / âm / video); không đặt = mọi loại. */
  types: Asset['type'][];
  /** Nhận tệp đã chọn (đọc lại như một tệp tải lên: trùng nội dung nên dùng lại đúng tài nguyên đó). */
  onPick: (f: File) => void;
}
export interface AssetLibView {
  open: boolean;
  /** Tài nguyên cần tới (cuộn tới, mở sẵn "Nơi dùng"). */
  focus: string | null;
  pick: AssetPick | null;
}

let view: AssetLibView = { open: false, focus: null, pick: null };
const subs = new Set<() => void>();
function set(next: AssetLibView) {
  view = next;
  for (const f of subs) f();
}
export const assetLib = {
  get: () => view,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  open(opts: { focus?: string | null; pick?: AssetPick | null } = {}) {
    set({ open: true, focus: opts.focus ?? null, pick: opts.pick ?? null });
  },
  close() {
    set({ open: false, focus: null, pick: null });
  },
};
export const useAssetLib = () => useSyncExternalStore(assetLib.subscribe, assetLib.get);

/** Loại tài nguyên theo thuộc tính `accept` của ô chọn tệp ("image/*", "audio/*,video/*"…). */
export function typesOfAccept(accept: string): Asset['type'][] {
  const out: Asset['type'][] = [];
  for (const t of ['image', 'audio', 'video'] as const) if (accept.includes(`${t}/`)) out.push(t);
  return out;
}

/** Tệp tạo lại từ tài nguyên (data URL) để đi qua đường tải lên sẵn có. */
export async function assetFile(a: Asset): Promise<File> {
  const blob = await (await fetch(resolveSrc(a.src))).blob();
  return new File([blob], a.name, { type: blob.type });
}
