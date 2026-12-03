/** Phần tử đang nằm dưới lớp xem đè: không nhận phím (Esc, mũi tên) của lớp trên. */
export function covered(el: Element | null): boolean {
  return !!document.querySelector('.play-layer') && !el?.closest('.play-layer');
}

/** Còn hộp, menu nào đang mở ở lớp trên cùng khớp `selector` (hộp xác nhận luôn tính). */
export function openAbove(selector: string): boolean {
  return [...document.querySelectorAll(selector)].some(
    (el) => el.matches('[role="alertdialog"]') || !covered(el),
  );
}
