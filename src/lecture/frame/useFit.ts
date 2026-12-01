// Thu khung bài giảng vừa chỗ trống (giữ tỉ lệ). Dùng chung cho trình dạy và khung sửa.
import { useEffect, useRef, useState } from 'react';
import type { Course } from '../../core/types';

/** Khung hẹp hơn tỉ lệ này (rộng / cao) thì khung tương tác không chia đôi màn (SPEC §11.7). */
const NARROW_RATIO = 1.1;

export function useFit(frame: Course['frame']) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      setScale(Math.min(el.clientWidth / frame.w, el.clientHeight / frame.h));
      setNarrow(el.clientHeight > 0 && el.clientWidth / el.clientHeight < NARROW_RATIO);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [frame.w, frame.h]);
  return { ref, scale, narrow };
}
