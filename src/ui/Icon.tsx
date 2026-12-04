import type { ReactNode } from 'react';

// Bộ icon nét 1,5 px kiểu Lucide, cỡ 16 / 20. Icon chỉ trang trí: nhãn nằm ở nút chứa nó.
const PATHS = {
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  link: (
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  ),
  unlink: (
    <path d="m13 6 1-1a4 4 0 0 1 5.7 5.7l-1 1M11 18l-1 1a4 4 0 0 1-5.7-5.7l1-1M8 4v2M4 8h2M16 20v-2M20 16h-2" />
  ),
  undo: <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />,
  redo: <path d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />,
  play: <path d="M7 5v14l12-7z" />,
  check: <path d="m5 12 5 5 9-10" />,
  // Chấm đậm hơn nét thường để "⋯" thấy rõ.
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3.5" />,
  book: <path d="M5 5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0-2 2zM5 20a2 2 0 0 0 2 1h12v-3" />,
  list: <path d="M4 6h16M4 12h16M4 18h16" />,
  grid: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />,
  panelLeft: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </>
  ),
  panelRight: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M15 4v16" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  grip: <path d="M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01" strokeWidth="3" />,
  turnLeft: <path d="M4 8v5h5M5 13a7 7 0 1 0 3-7" />,
  turnRight: <path d="M20 8v5h-5M19 13a7 7 0 1 1-3-7" />,
  minus: <path d="M5 12h14" />,
  eye: (
    <>
      <path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <path d="M3 3l18 18M10.600 5.200A9.700 9.700 0 0 1 12 5c6.400 0 10 7 10 7a17 17 0 0 1-3.200 4M6.600 6.600C3.700 8.500 2 12 2 12s3.600 7 10 7a9.700 9.700 0 0 0 4.200-1" />
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 7.500-2" />
    </>
  ),
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  toTop: <path d="M5 4h14M12 20V9M7 13l5-5 5 5" />,
  toBottom: <path d="M5 20h14M12 4v11M7 11l5 5 5-5" />,
  group: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="3 3" />
      <rect x="7" y="7" width="5" height="5" />
      <rect x="12" y="12" width="5" height="5" />
    </>
  ),
  ungroup: (
    <>
      <rect x="3" y="3" width="8" height="8" rx="1" />
      <rect x="13" y="13" width="8" height="8" rx="1" />
      <path d="M14 6h4M16 4v4" opacity="0" />
    </>
  ),
  matchLook: <path d="M4 5h12v5H4zM16 7h4v6h-8v3M10 16h4v5h-4z" />,
  matchSize: (
    <>
      <rect x="3" y="8" width="8" height="8" rx="1" />
      <rect x="13" y="8" width="8" height="8" rx="1" />
      <path d="M5 4h14M5 20h14" />
    </>
  ),
  wrapBlock: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M8 12h8M12 8v8" />
    </>
  ),
  dirRow: <path d="M4 12h16M15 7l5 5-5 5" />,
  dirColumn: <path d="M12 4v16M7 15l5 5 5-5" />,
  gap: <path d="M5 4v16M19 4v16M9 12h6M9 12l2-2M9 12l2 2M15 12l-2-2M15 12l-2 2" />,
  addCol: (
    <>
      <rect x="3" y="4" width="8" height="16" rx="1" />
      <path d="M17 9v6M14 12h6" />
    </>
  ),
  addRow: (
    <>
      <rect x="4" y="3" width="16" height="8" rx="1" />
      <path d="M12 14v6M9 17h6" />
    </>
  ),
  fitText: <path d="M5 4h14M5 20h14M12 7v10M9 10l3-3 3 3M9 14l3 3 3-3" />,
  table: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="1" />
      <path d="M3 10h18M3 15h18M9 5v14M15 5v14" />
    </>
  ),
  divider: <path d="M3 12h18M7 7h10M7 17h10" opacity="1" />,
  linkVideo: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M10 9.500v5l4.500-2.500z" />
    </>
  ),
  fontSize: <path d="M3 18 8 6l5 12M5 14h6M15 18l3-7 3 7M16 16h4" />,
  trigger: <path d="M13 3 5 13h6l-1 8 8-10h-6z" />,
  press: (
    <path d="M9 11V5a2 2 0 0 1 4 0v6M13 9a2 2 0 0 1 4 0v2M17 11a2 2 0 0 1 3 1v3a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-3-5a1.500 1.500 0 0 1 2.500-1.500L9 13" />
  ),
  swap: <path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />,
  tag: (
    <>
      <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z" />
      <circle cx="8" cy="8" r="1.5" />
    </>
  ),
  layerAdd: <path d="M12 3 3 8l9 5 9-5zM3 13l9 5 9-5M19 17v4M17 19h4" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </>
  ),
  layers: <path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5" />,
  reset: <path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v5h5" />,
  home: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  block: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18M12 10v10" />
    </>
  ),
  text: <path d="M5 6V4h14v2M12 4v16M9 20h6" />,
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="m3 16 5-5 5 5 3-3 5 5" />
      <circle cx="15.500" cy="9" r="1.500" />
    </>
  ),
  line: <path d="M4 19 20 5" />,
  backdrop: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9l5-5M3 15 14 4M5 20 21 4M11 20 21 10M17 20l4-4" />
    </>
  ),
  audio: <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6" />,
  video: (
    <>
      <rect x="3" y="5" width="13" height="14" rx="2" />
      <path d="m16 10 5-3v10l-5-3" />
    </>
  ),
  icon: (
    <path d="m12 3 2.700 5.600 6.100.800-4.500 4.300 1.100 6.100L12 16.900 6.600 19.800l1.100-6.100L3.200 9.400l6.100-.800z" />
  ),
  button: (
    <>
      <rect x="3" y="8" width="18" height="8" rx="4" />
      <path d="M9 12h6" />
    </>
  ),
  hotspot: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" strokeDasharray="3 3" />
      <circle cx="12" cy="12" r="1.500" />
    </>
  ),
  card: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M4 12h16M8 16h8" />
    </>
  ),
  quiz: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.400-1 1-1 1.700M12 17h.01" />
    </>
  ),
  alignLeft: <path d="M4 4v16M8 8h10v3H8zM8 14h6v3H8z" />,
  alignHCenter: <path d="M12 4v16M6 8h12v3H6zM8 14h8v3H8z" />,
  alignRight: <path d="M20 4v16M6 8h10v3H6zM10 14h6v3h-6z" />,
  alignTop: <path d="M4 4h16M8 8h3v10H8zM14 8h3v6h-3z" />,
  alignVCenter: <path d="M4 12h16M8 6h3v12H8zM14 8h3v8h-3z" />,
  alignBottom: <path d="M4 20h16M8 6h3v10H8zM14 10h3v6h-3z" />,
  distH: <path d="M4 4v16M20 4v16M10 8h4v8h-4z" />,
  distV: <path d="M4 4h16M4 20h16M8 10h8v4H8z" />,
  aroundH: <path d="M3 4v16M21 4v16M7 8h3v8H7zM14 8h3v8h-3z" />,
  aroundV: <path d="M4 3h16M4 21h16M8 7h8v3H8zM8 14h8v3H8z" />,
  stretchH: <path d="M4 4v16M20 4v16M7 9h10v6H7z" />,
  stretchV: <path d="M4 4h16M4 20h16M9 7h6v10H9z" />,
  textLeft: <path d="M4 6h16M4 10h10M4 14h16M4 18h8" />,
  textCenter: <path d="M4 6h16M7 10h10M4 14h16M8 18h8" />,
  textRight: <path d="M4 6h16M10 10h10M4 14h16M12 18h8" />,
  textTop: <path d="M4 4h16M12 20V8M8 12l4-4 4 4" />,
  textMiddle: <path d="M4 12h16M12 3v5M10 6l2 2 2-2M12 21v-5M10 18l2-2 2 2" />,
  textBottom: <path d="M4 20h16M12 4v12M8 12l4 4 4-4" />,
  boxFixed: <rect x="4" y="6" width="16" height="12" rx="1" />,
  boxFitH: <path d="M4 8h16v8H4zM12 2v4M10 4l2 2 2-2M12 22v-4M10 20l2-2 2 2" />,
  boxFitW: <path d="M8 6h8v12H8zM2 12h4M4 10l2 2-2 2M22 12h-4M20 10l-2 2 2 2" />,
  shadowNone: (
    <>
      <rect x="5" y="5" width="14" height="14" rx="2" />
      <path d="M5 19 19 5" />
    </>
  ),
  shadowSoft: (
    <>
      <rect x="4" y="4" width="13" height="13" rx="2" />
      <path d="M8 20h10a2 2 0 0 0 2-2V8" strokeDasharray="2 2" />
    </>
  ),
  shadowSolid: (
    <>
      <rect x="4" y="4" width="13" height="13" rx="2" />
      <path d="M8 20h10a2 2 0 0 0 2-2V8" />
    </>
  ),
  shapeRect: <rect x="4" y="6" width="16" height="12" rx="1" />,
  ratio: <path d="M4 7h16v10H4zM7 10v1.500M7 10h1.500M17 14v-1.500M17 14h-1.500" />,
  shapeCircle: <circle cx="12" cy="12" r="8" />,
  volume: (
    <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" />
  ),
  upload: <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />,
  up: <path d="M12 19V5M6 11l6-6 6 6" />,
  down: <path d="M12 5v14M6 13l6 6 6-6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  warn: <path d="M12 4 2.500 20h19zM12 10v4M12 17h.01" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronUp: <path d="m6 15 6-6 6 6" />,
  chevronLeft: <path d="m15 6-6 6 6 6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  tools: <path d="M3 4h18v12H3zM12 16v4M8 20h8" />,
  fitWidth: <path d="M4 5v14M20 5v14M8 12h8M8 12l3-3M8 12l3 3M16 12l-3-3M16 12l-3 3" />,
  fitHeight: <path d="M5 4h14M5 20h14M12 8v8M12 8 9 11M12 8l3 3M12 16l-3-3M12 16l3-3" />,
  pageOne: <rect x="6" y="3" width="12" height="18" rx="1.500" />,
  pageTwo: (
    <>
      <rect x="3" y="4" width="8" height="16" rx="1.500" />
      <rect x="13" y="4" width="8" height="16" rx="1.500" />
    </>
  ),
  fullscreen: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  cover: <path d="M3 8h18v8H3zM7 16l8-8M12 16l7-7" />,
  splitLine: <path d="M4 5h16M4 19h16M12 9v6M9 12.5l3 3 3-3" />,
  mergeLine: <path d="M4 19h16M4 14.5h16M12 3v7M9 6l3-3 3 3" />,
  mapPin: (
    <path d="M12 21s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 16 }: { name: IconName; size?: 16 | 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
