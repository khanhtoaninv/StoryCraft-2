import type { ReactNode } from 'react';

// Bộ icon nét cho đối tượng Icon / Audio / Video của bài giảng; màu lấy từ theme (currentColor).
export const LECTURE_ICONS: Record<string, ReactNode> = {
  star: <path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z" />,
  note: <path d="M7 3.5h7.5L18 7v13.5H7zM14.5 3.5V7H18M9.5 11.5h6M9.5 15h6M9.5 18h4" />,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.600-7 10-7 10z" />,
  check: <path d="m5 12 5 5 9-10" />,
  cross: <path d="M6 6l12 12M18 6 6 18" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  home: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  smile: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.500 14.500a4.500 4.500 0 0 0 7 0M9 9.500h.01M15 9.500h.01" />
    </>
  ),
  volume: (
    <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" />
  ),
  play: <path d="M8 5.500v13l11-6.500z" />,
  pause: <path d="M8 5.500v13M16 5.500v13" />,
  stop: <rect x="6.500" y="6.500" width="11" height="11" rx="1.500" />,
  replay: <path d="M5 12a7 7 0 1 0 2.500-5.400M5 4.500v4h4" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  left: <path d="m14.500 5-7 7 7 7" />,
  right: <path d="m9.500 5 7 7-7 7" />,
  zoomIn: (
    <>
      <circle cx="11" cy="11" r="6.500" />
      <path d="m20 20-4.200-4.200M11 8.500v5M8.500 11h5" />
    </>
  ),
  zoomOut: (
    <>
      <circle cx="11" cy="11" r="6.500" />
      <path d="m20 20-4.200-4.200M8.500 11h5" />
    </>
  ),
  external: (
    <path d="M14 5h5v5M19 5l-8 8M10 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-4" />
  ),
  picture: (
    <>
      <rect x="3.500" y="5" width="17" height="14" rx="2" />
      <path d="m4 17 5-5 4 4 2.500-2.500L20 18M15.500 9.500h.01" />
    </>
  ),
  expand: <path d="M5 9V5h4M19 9V5h-4M5 15v4h4M19 15v4h-4" />,
  shrink: <path d="M9 5v4H5M15 5v4h4M9 19v-4H5M15 19v-4h4" />,
  script: <path d="M4 6h16M4 10h16M4 14h10M4 18h7" />,
  bulb: (
    <path d="M9.500 18h5M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.900.400-1.600 1-2.100A6 6 0 0 0 12 3z" />
  ),
  book: (
    <path d="M12 6.5C10.300 5.200 8 4.500 4.500 4.500v13c3.500 0 5.800.700 7.500 2 1.700-1.300 4-2 7.500-2v-13c-3.500 0-5.800.700-7.500 2zM12 6.500v13" />
  ),
  focus: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4" />
    </>
  ),
};
/** Icon dùng cho điều khiển của trình dạy, không cho người soạn chọn làm đối tượng Icon. */
const CONTROL_ICONS = new Set([
  'replay',
  'volume',
  'play',
  'pause',
  'stop',
  'close',
  'left',
  'right',
  'zoomIn',
  'zoomOut',
  'external',
  'bulb',
  'picture',
  'expand',
  'shrink',
  'script',
  'focus',
  'book',
]);
export const LECTURE_ICON_NAMES = Object.keys(LECTURE_ICONS).filter((n) => !CONTROL_ICONS.has(n));

export function LectureIcon({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="100%"
      height="100%"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {LECTURE_ICONS[name] ?? LECTURE_ICONS.star}
    </svg>
  );
}
