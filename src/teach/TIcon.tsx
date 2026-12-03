// Biểu tượng nét 1,5 của màn dạy (đúng bộ trong bản phác `man-dang-day.html`).
const P = {
  cursor: 'M5 3l14 7-6 2-2 6z',
  pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z',
  hl: 'M9 11l-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 01-2.8 0l-5.2-5.2a2 2 0 010-2.8L14 4',
  er: 'M20 20H9l-5-5a2 2 0 010-2.8l9-9a2 2 0 012.8 0l5 5a2 2 0 010 2.8z M8 8l8 8',
  tr: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14',
  spot: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z',
  zoom: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3M11 8v6M8 11h6',
  text: 'M4 7V4h16v3M9 20h6M12 4v16',
  cover:
    'M3 3l18 18M10.6 6.1A9.6 9.6 0 0112 6c6 0 9.5 6 9.5 6a16 16 0 01-3.2 3.8M6.6 6.7A15.6 15.6 0 002.5 12S6 18 12 18a9.3 9.3 0 004.4-1.1',
  moon: 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z',
  board: 'M3 4h18v12H3zM12 16v5M8 21l4-5 4 5',
  timer: 'M12 5a8 8 0 100 16 8 8 0 000-16zM12 9v4l3 2M9 2h6',
  down: 'M6 9l6 6 6-6',
  right: 'M9 6l6 6-6 6',
  left: 'M15 6l-6 6 6 6',
  up: 'M6 15l6-6 6 6',
  help: 'M12 3a9 9 0 100 18 9 9 0 000-18zM9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01',
  undo: 'M3 7v6h6M3 13a9 9 0 119 8',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 4l13 8-13 8z',
  party:
    'M5.8 11.3L2 22l10.7-3.8M4 3h.01M22 8h.01M15 2h.01M22 20h.01M22 2l-2.2.7a2.9 2.9 0 00-2 2.7v.1c0 1.2-.8 2.3-1.9 2.6l-.4.1M11 13c1.9 1.9 3 3.5 3 3.5M9 11l4 4',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18M6 6l12 12',
  shape:
    'M4 3h8a1 1 0 011 1v8a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1zM15 9a6 6 0 100 12 6 6 0 000-12z',
  rect: 'M4 6h16a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1z',
  circ: 'M12 3a9 9 0 100 18 9 9 0 000-18z',
  vol: 'M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13',
  mute: 'M11 5L6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6',
  expand: 'M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5',
  plus: 'M12 5v14M5 12h14',
} as const;
export type TIconName = keyof typeof P;

export function TIcon({ name }: { name: TIconName }) {
  return (
    <svg
      className="tw-i"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={P[name]} />
    </svg>
  );
}
