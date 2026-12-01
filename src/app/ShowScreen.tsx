// Màn trình chiếu của một tài nguyên (SPEC §11.8 "Vận hành: thanh đầu", "màn sửa" quy tắc 1): "Xem thử" và
// "Toàn màn hình". Thanh đầu chung ("← Thoát", đường dẫn, nhãn), khung đặt giữa, không có thanh dưới. Phủ cả
// cửa sổ; có `fullscreen` thì rời toàn màn hình của trình duyệt cũng là thoát.
import { useEffect, useRef, type ReactNode } from 'react';
import { ScreenHead, type Crumb } from './ScreenHead';
import './ops.css';

/** Xin toàn màn hình: phải gọi ngay trong lúc bấm. Trình duyệt từ chối thì vẫn xem trong cửa sổ. */
export const enterFullscreen = () =>
  void document.documentElement.requestFullscreen?.().catch(() => undefined);
export const leaveFullscreen = () => {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
};

export function ShowScreen({
  crumbs,
  leaf,
  label,
  onExit,
  fullscreen,
  children,
}: {
  crumbs: Crumb[];
  leaf: string;
  /** Nhãn trạng thái ở thanh đầu. */
  label: string;
  onExit: () => void;
  fullscreen?: boolean;
  children: ReactNode;
}) {
  const exit = useRef(onExit);
  useEffect(() => {
    exit.current = onExit;
  });
  const root = useRef<HTMLDivElement>(null);
  // Nút vừa bấm nằm dưới lớp phủ: đưa tiêu điểm vào màn này.
  useEffect(() => root.current?.focus(), []);
  // Đóng trễ một nhịp: React (chế độ phát triển) gỡ rồi gắn lại hiệu ứng ngay, lúc đó không được rời.
  const closer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!fullscreen) return;
    if (closer.current) clearTimeout(closer.current);
    let was = !!document.fullscreenElement;
    const onChange = () => {
      const now = !!document.fullscreenElement;
      if (was && !now) exit.current();
      was = now;
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      closer.current = setTimeout(leaveFullscreen, 0);
    };
  }, [fullscreen]);
  return (
    <div className="show-screen" data-testid="show-screen" ref={root} tabIndex={-1}>
      {/* Esc do trình chiếu xử lý: đóng lớp trong khung trước, hết lớp mới thoát. */}
      <ScreenHead
        testId="show-head"
        backTest="show-exit"
        back={onExit}
        esc={false}
        crumbs={crumbs}
        leaf={leaf}
      >
        <span className="shead__tag" data-testid="show-label">
          {label}
        </span>
      </ScreenHead>
      <div className="show-screen__stage">{children}</div>
    </div>
  );
}
