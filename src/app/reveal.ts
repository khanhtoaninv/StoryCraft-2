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
export function revealInPanel(
  section: string,
  selector: string,
  block: ScrollLogicalPosition = 'nearest',
) {
  openers.forEach((f) => f());
  revealSection(section);
  const go = (tries: number) => {
    const el = document.querySelector<HTMLElement>(`[data-testid="panel"] ${selector}`);
    if (el) {
      el.scrollIntoView({ block });
      el.dataset.reveal = '1';
      setTimeout(() => delete el.dataset.reveal, 1200);
      return;
    }
    if (tries > 0) requestAnimationFrame(() => go(tries - 1));
  };
  requestAnimationFrame(() => go(10));
}

/** Mục của Panel cấp Câu ứng với phần của Quiz Card vừa bấm (SPEC §8.5.1). */
const QUESTION_SECTIONS: Record<string, string> = {
  q: 'Câu hỏi',
  img: 'Câu hỏi',
  aud: 'Câu hỏi',
  opts: 'Đáp án',
  hint: 'Gợi ý, giải thích, điểm',
  expl: 'Gợi ý, giải thích, điểm',
};

/** Cuộn khung cuộn của Panel để `el` nằm ở đầu vùng nhìn (cách mép trên 8 px). */
function scrollToTop(el: HTMLElement) {
  let box: HTMLElement | null = el.parentElement;
  while (box) {
    const oy = getComputedStyle(box).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && box.scrollHeight > box.clientHeight) break;
    box = box.parentElement;
  }
  if (!box) {
    el.scrollIntoView({ block: 'start' });
    return;
  }
  box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
}

/**
 * Bấm một phần của Content Card / Quiz Card (SPEC §12.2, §8.5.1): mở Panel (đang thu thì mở ra).
 * Panel tự chuyển sang cấp của phần đó; phần thuộc câu của Quiz Card thì mở đúng mục của Panel cấp
 * Câu, đưa mục đó lên đầu vùng nhìn và nhấp sáng.
 */
export function revealPart(part: string) {
  openers.forEach((f) => f());
  const title = QUESTION_SECTIONS[part.split(':')[0]];
  if (!title) return;
  revealSection(title);
  const find = () => {
    const root = document.querySelector<HTMLElement>('[data-testid="panel"]');
    if (!root) return null;
    for (const head of root.querySelectorAll<HTMLElement>('.ui-section__head'))
      if (head.textContent?.trim() === title) return head.closest<HTMLElement>('.ui-section');
    return null;
  };
  const go = (tries: number) => {
    const el = find();
    if (el) {
      // Chờ một khung hình cho mục vừa mở vẽ xong rồi mới cuộn.
      requestAnimationFrame(() => scrollToTop(el));
      el.dataset.reveal = '1';
      setTimeout(() => delete el.dataset.reveal, 1200);
      return;
    }
    if (tries > 0) requestAnimationFrame(() => go(tries - 1));
  };
  requestAnimationFrame(() => go(10));
}
