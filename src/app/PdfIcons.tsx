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

/** Nút Play đỏ (hình chữ nhật bo góc, tam giác trắng) dùng làm dấu Video trên trang phiếu. */
export function PlayMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1.500" y="4" width="21" height="16" rx="5" fill="var(--ui-danger)" />
      <path d="M10 8.600v6.800l5.600-3.400z" fill="var(--ui-onDanger)" />
    </svg>
  );
}
