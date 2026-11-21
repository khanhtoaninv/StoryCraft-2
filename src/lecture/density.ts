// Mật độ chữ tự động của trang tài liệu (SPEC §7.5, §6.5; mốc 10 đợt 17). Kết quả đo được ghi nhớ theo
// dữ liệu của layer (không lưu vào course): đổi Task khi dạy không phải đo lại, không nhảy cỡ.
import { useSyncExternalStore } from 'react';
import type { Density } from '../core/typeScale';

export interface DensityInfo {
  /** Mức đang dùng. */
  d: Density;
  /** true = tự động (không chọn tay). */
  auto: boolean;
  /** Tràn cả ở mức Rất gọn (báo tràn). */
  over: boolean;
}

/** Kết quả đo theo chữ ký dữ liệu của layer. */
export const densityMemo = new Map<string, { d: Density; over: boolean }>();

const info = new Map<string, DensityInfo>();
const subs = new Set<() => void>();
const same = (a?: DensityInfo, b?: DensityInfo) =>
  !!a && !!b && a.d === b.d && a.auto === b.auto && a.over === b.over;

/** LayerView báo mức của layer (id layer). */
export function reportDensity(layerId: string, v: DensityInfo) {
  if (same(info.get(layerId), v)) return;
  info.set(layerId, v);
  subs.forEach((f) => f());
}
export const densityInfo = (layerId: string | null | undefined) =>
  layerId ? info.get(layerId) : undefined;

/** Mức đang dùng của một layer (Panel Task, cảnh báo tràn ở khung soạn). */
export function useDensityInfo(layerId: string | null | undefined): DensityInfo | undefined {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => densityInfo(layerId),
  );
}

/**
 * Trang thử có tràn không (đo trên bản vẽ ẩn, mọi đối tượng hiện hết): Block hay chữ có nội dung vượt
 * khung, chữ không xuống dòng được (từ dài hơn khung, vì không ngắt giữa từ), card phải ẩn bớt phần.
 */
export function probeOverflows(root: HTMLElement): boolean {
  const over = (el: HTMLElement, tol = 2) =>
    el.scrollHeight > el.clientHeight + tol || el.scrollWidth > el.clientWidth + tol;
  for (const el of root.querySelectorAll<HTMLElement>('[data-fit]')) if (over(el)) return true;
  if (root.querySelector('[data-over]')) return true;
  for (const el of root.querySelectorAll<HTMLElement>('.lt-obj[data-type="block"], .lt-text'))
    if (over(el)) return true;
  return false;
}
