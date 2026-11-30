// Icon Video của phiếu PDF: thân máy quay như icon `video` của app, bên trong là nút play đỏ hình chữ nhật bo góc.
export function VideoMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="13" height="14" rx="2" />
      <path d="m16 10 5-3v10l-5-3" />
      <rect x="5.5" y="8.5" width="8" height="7" rx="2" fill="var(--ui-danger)" stroke="none" />
      <path d="M8.600 10.600v2.800l2.600-1.400z" fill="var(--ui-onDanger)" stroke="none" />
    </svg>
  );
}

/** Tam giác Play đỏ dùng làm dấu Video trên trang phiếu. */
export function PlayMark() {
  return (
    <svg viewBox="0 0 24 18" aria-hidden="true">
      <path
        d="M6 1.500v15l13-7.500z"
        fill="var(--ui-danger)"
        stroke="var(--ui-danger)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
