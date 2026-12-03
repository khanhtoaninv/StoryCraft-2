// "Thoát" trở về đúng nơi đã vào (SPEC §11.8 "← Thoát lùi một bước"). Mỗi mục lịch sử của app ghi độ sâu và địa
// chỉ trước nó; mở thẳng từ ngoài app (độ sâu 0) thì "Thoát" tới trang dự phòng, không văng khỏi app.

import { useEffect, useState } from 'react';

interface Mark {
  scDepth?: number;
  scFrom?: string;
  /** Trang buổi mở bằng cách bấm ngay ở trang lớp: đóng thì ở lại trang lớp. */
  scStay?: boolean;
  [k: string]: unknown;
}
const mark = (): Mark => (history.state ?? {}) as Mark;

let depth = 0;
let replacing = false;
let waiting = false;

export function initNav() {
  const s = mark();
  depth = typeof s.scDepth === 'number' ? s.scDepth : 0;
  // `scLayer` còn lại sau khi tải lại trang: lớp xem đè không còn.
  history.replaceState({ ...s, scDepth: depth, scLayer: false }, '');
  addEventListener('hashchange', (e) => {
    const now = mark();
    waiting = false;
    if (typeof now.scDepth === 'number') depth = now.scDepth;
    else {
      if (!replacing) depth += 1;
      const from = new URL(e.oldURL).hash;
      history.replaceState({ ...now, scDepth: depth, ...(replacing ? {} : { scFrom: from }) }, '');
    }
    replacing = false;
  });
}

/** Đổi địa chỉ tại chỗ (không thêm mục lịch sử). */
export function replaceHash(hash: string) {
  replacing = true;
  location.replace(hash);
}

/** Địa chỉ đã đứng trước mục lịch sử đang mở. */
export const cameFrom = (): string => mark().scFrom ?? '';

/** Lùi một bước trong app; không có bước nào thì tới `fallback`. Gọi dồn dập chỉ lùi một lần. */
export function goBack(fallback: string) {
  if (waiting) return;
  if ((mark().scDepth ?? 0) > 0) {
    waiting = true;
    setTimeout(() => (waiting = false), 600);
    history.back();
  } else replaceHash(fallback);
}

/**
 * Sắp rời trang lớp để dạy buổi `seid`: nếu Trang buổi mở bằng cách bấm tại chỗ (địa chỉ chưa ghi buổi) thì ghi
 * vào địa chỉ, để "Thoát" khỏi màn dạy mở lại đúng Trang buổi.
 */
export function keepSessionPage(sid: string, cid: string, seid: string) {
  if (location.hash.split('?')[0] !== `#/truong/${sid}/lop/${cid}`) return;
  if (location.hash.includes(`buoi=${seid}`)) return;
  history.replaceState({ ...mark(), scStay: true }, '', `#/truong/${sid}/lop/${cid}?buoi=${seid}`);
}

/** Trang chứa lịch: Hôm nay, tổng quan trường, lưới lịch của trường. */
const CALENDAR = /^#\/(hom-nay|truong\/[\w-]+(\/lich)?)$/;

/** Đóng Trang buổi: mở từ một trang lịch thì về đúng trang đó, còn lại ở trang lớp. */
export function closeSessionPage(classPage: string, byAddress: boolean) {
  if (mark().scStay) {
    history.replaceState({ ...mark(), scStay: false }, '', classPage);
  } else if (byAddress) {
    if (CALENDAR.test(cameFrom())) goBack(classPage);
    else location.hash = classPage;
  }
}

/** Trạng thái xem của một trang (chữ tìm, bộ lọc, tuần) gắn với mục lịch sử: lùi về thì còn nguyên. */
export function useEntryState<T>(key: string, init: () => T) {
  const [v, set] = useState<T>(() => (key in mark() ? (mark()[key] as T) : init()));
  useEffect(() => {
    if (JSON.stringify(mark()[key]) !== JSON.stringify(v))
      history.replaceState({ ...mark(), [key]: v }, '');
  });
  return [v, set] as const;
}
