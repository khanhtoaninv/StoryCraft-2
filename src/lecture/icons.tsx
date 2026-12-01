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
  trash: <path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10 11v5M14 11v5" />,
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
  cc: <path d="M3.5 6h17v12h-17zM10.5 10.2a2.6 2.6 0 1 0 0 3.6M17 10.2a2.6 2.6 0 1 0 0 3.6" />,
  stopat: <path d="M6 20V4M6 5h11l-2.5 3.5L17 12H6" />,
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
  // Bộ ký hiệu của menu Task (mốc 10 đợt 9, kế hoạch mục 4.2).
  flame: (
    <path d="M12 21c3.900 0 6.500-2.600 6.500-6.300 0-3.300-2.300-5.600-3.700-7.900-.6 1.900-1.700 3.100-2.900 3.600.3-2.900-.7-5.600-3-7.400.2 3.100-1.600 5.100-3.200 7C4.500 11.400 5.500 13 5.500 14.700 5.500 18.400 8.100 21 12 21zM12 21c-1.700 0-2.900-1.200-2.900-2.900 0-1.600 1.300-2.700 2.200-3.900.4 1 1.100 1.600 1.900 1.900.9.400 1.700 1.100 1.700 2.200 0 1.600-1.200 2.700-2.900 2.700z" />
  ),
  eye: (
    <>
      <path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  board: <path d="M3.500 4.500h17v11h-17zM12 15.500v4M8 20h8M7 9h6M7 12h9" />,
  chart: (
    <path d="M4 20h16M6.500 16.500v-4M11 16.500V8M15.500 16.500v-6M20 4.500l-5 4-4-2.500-5 4.500" />
  ),
  flag: <path d="M5.500 21V4M5.500 4.500h11l-2 4 2 4h-11" />,
  loop: (
    <path d="M17 3.500l3 3-3 3M20 6.500H9a5 5 0 0 0-5 5M7 20.500l-3-3 3-3M4 17.500h11a5 5 0 0 0 5-5" />
  ),
  // Nút của Task chung khi dạy (mốc 10 đợt 9–10).
  pin: <path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7.500" />,
  float: <path d="M3.500 5.500h17v13h-17zM7.500 9h9v6h-9z" />,
  frame: <path d="M3.500 5.500h17v13h-17zM3.500 9.500h17" />,
  evidence: (
    <>
      <circle cx="10.500" cy="10.500" r="6" />
      <path d="M15 15l5.500 5.500M8 10.500h5" />
    </>
  ),
  marker: <path d="M14.500 4.500l5 5L11 18H6v-5zM4 21h16" />,
  // Menu của khung tương tác (SPEC §11.7).
  quiz: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.200 9.200a3 3 0 0 1 5.700 1c0 2-2.900 2.600-2.900 3.800M12 17.200h.01" />
    </>
  ),
  // Menu của khung Ảnh: icon Thông tin, Map, Tên icon, Đặt lại thu phóng.
  pininfo: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.500h.01" />
    </>
  ),
  pinmap: (
    <>
      <path d="M12 21s-6.500-5.800-6.500-11a6.500 6.500 0 0 1 13 0c0 5.200-6.500 11-6.500 11z" />
      <circle cx="12" cy="10" r="2.300" />
    </>
  ),
  orbit: (
    <>
      <ellipse cx="12" cy="13" rx="9" ry="4.5" />
      <path d="M12 3.5v9.5M9.5 6 12 3.5 14.5 6" />
    </>
  ),
  nametag: <path d="M3.500 6h10.500l6.500 6-6.500 6H3.500zM7.500 12h5" />,
  fit: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M9 9h6v6H9z" />,
  pages: <path d="M4 7.500h12v13H4zM8 3.500h12v13" />,
  // Bố cục khung (SPEC §11.8): một trang, hai trang, cao bằng nhau.
  onePage: <path d="M6.500 5h11v14h-11zM9.500 9h5M9.500 12.500h5M9.500 16h3" />,
  twoPages: (
    <path d="M2.500 5H11v14H2.500zM13 5h8.500v14H13zM5 9h3.500M5 12.500h3.500M15.500 9H19M15.500 12.500H19" />
  ),
  split: <path d="M3.500 5h17v14h-17zM12 5v14" />,
  list: <path d="M8 6.500h12M8 12h12M8 17.500h12M4 6.500h.01M4 12h.01M4 17.500h.01" />,
  single: <path d="M4 7h16v10H4zM8 12h8" />,
  rewind: <path d="M6 5v14M18 5.500v13L9.500 12z" />,
  // Tốc độ phát: rùa, người đi bộ, thỏ.
  turtle: (
    <>
      <path d="M4 15.500a6.500 6.500 0 0 1 13 0zM6.500 15.500V18M14.500 15.500V18M4 15.500 2.500 16.500" />
      <path d="M17 14h2.500a2 2 0 0 0 0-4H19a2 2 0 0 0-2 2zM19.500 12h.01" />
    </>
  ),
  walk: (
    <>
      <circle cx="13" cy="4.500" r="1.700" />
      <path d="m12.500 8-1.500 6 3 2.500 1 4.500M11 14l-2.500 6.500M12.500 8 9 10v3M12.500 8l2.500 3.500 3 1" />
    </>
  ),
  rabbit: (
    <>
      <path d="M12.500 9C10 7 8.500 3.500 10 3s3.500 2.500 4 5.500M14.500 8.500c0-3 1.500-6 3-5.500s.5 4-1 6" />
      <path d="M14 9a4 4 0 0 1 4 4c0 1.500-1.200 2.500-3 2.500 0 3-2 5-5 5H5.500c0-2 1-3 2.500-3.200C6 15 6.500 11.500 10 10.500c1.500-.5 2.800-1.500 4-1.500zM15.500 12h.01" />
    </>
  ),
};
/** Icon dùng cho điều khiển của trình dạy, không cho người soạn chọn làm đối tượng Icon. */
const CONTROL_ICONS = new Set([
  'trash',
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
  'cc',
  'stopat',
  'focus',
  'book',
  'flame',
  'eye',
  'board',
  'chart',
  'flag',
  'loop',
  'pin',
  'float',
  'frame',
  'evidence',
  'marker',
  'quiz',
  'pininfo',
  'pinmap',
  'nametag',
  'orbit',
  'fit',
  'pages',
  'split',
  'list',
  'single',
  'rewind',
  'turtle',
  'walk',
  'rabbit',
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
