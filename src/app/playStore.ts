// "Xem", "Dạy" một tài nguyên mở đè lên trang đang đứng, địa chỉ không đổi: "Thoát" trả đúng chỗ đã vào (hộp
// đang mở, ô tìm, thẻ đang chọn còn nguyên). Mở đè thêm một mục lịch sử để nút lùi của trình duyệt cũng đóng.
import type { ItemKind } from '../core/serverLib';

export interface Playing {
  kind: ItemKind;
  id: string;
}

let playing: Playing | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const layered = () => !!(history.state as { scLayer?: boolean } | null)?.scLayer;
const leaveFull = () => {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
};

export const nowPlaying = () => playing;
export function watchPlaying(f: () => void) {
  subs.add(f);
  return () => void subs.delete(f);
}

export function openLayer(item: Playing) {
  playing = item;
  if (!layered()) history.pushState({ ...(history.state as object | null), scLayer: true }, '');
  emit();
}

function drop() {
  if (!playing) return false;
  playing = null;
  leaveFull();
  emit();
  return true;
}

export function closeLayer() {
  if (drop() && layered()) history.back();
}

if (typeof window !== 'undefined') {
  addEventListener('popstate', () => {
    if (!layered()) drop();
  });
  // Trong lúc xem đè mà bấm đường dẫn sang trang khác: đóng lớp, trang mới hiện ra.
  addEventListener('hashchange', () => void drop());
}
