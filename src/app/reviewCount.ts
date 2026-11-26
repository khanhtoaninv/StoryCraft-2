// Số bài trình duyệt đang chờ, cạnh mục menu "Kiểm duyệt" (kế hoạch TV-5). Đọc lại khi đổi trang và sau mỗi
// quyết định (`reviewChanged`).
import { useEffect, useState } from 'react';
import { libApi } from './ctx';

const EVENT = 'sc-review';
export const reviewChanged = () => dispatchEvent(new Event(EVENT));

export function useReviewCount(on: boolean, hash: string): number {
  const [n, setN] = useState(0);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((x) => x + 1);
    addEventListener(EVENT, bump);
    return () => removeEventListener(EVENT, bump);
  }, []);
  useEffect(() => {
    if (!on) return;
    let stale = false;
    void libApi()
      ?.reviewCount()
      .then(
        (x) => !stale && setN(x),
        () => undefined,
      );
    return () => {
      stale = true;
    };
  }, [on, hash, tick]);
  return on ? n : 0;
}
