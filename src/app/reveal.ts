// Đưa một chỗ của Panel ra cho người dùng thấy (mở Panel nếu đang thu, mở mục, cuộn tới).
// Dùng sau thao tác ở quick menu cần chỉnh chi tiết ở Panel (ví dụ "+ Trigger khi bấm").
import { revealSection } from '../ui/fields';

const openers = new Set<() => void>();
/** Editor đăng ký việc mở Panel khi đang thu. */
export function onPanelReveal(f: () => void): () => void {
  openers.add(f);
  return () => void openers.delete(f);
}

/** Mở Panel, mở mục `section`, rồi cuộn tới phần tử `selector` trong Panel (chờ Panel vẽ xong). */
export function revealInPanel(section: string, selector: string) {
  openers.forEach((f) => f());
  revealSection(section);
  const go = (tries: number) => {
    const el = document.querySelector<HTMLElement>(`[data-testid="panel"] ${selector}`);
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
      el.dataset.reveal = '1';
      setTimeout(() => delete el.dataset.reveal, 1200);
      return;
    }
    if (tries > 0) requestAnimationFrame(() => go(tries - 1));
  };
  requestAnimationFrame(() => go(10));
}
