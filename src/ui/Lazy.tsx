// Vẽ con khi ô cuộn tới (danh sách lớn dần không vẽ hết một lúc; mốc 10 đợt 3, 4).
import { useEffect, useRef, useState, type ReactNode } from 'react';

export function Lazy({ children, height }: { children: ReactNode; height: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (seen || !ref.current) return;
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) setSeen(true);
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  return (
    <span ref={ref} className="ui-lazy" style={{ minHeight: seen ? undefined : height }}>
      {seen ? children : null}
    </span>
  );
}
