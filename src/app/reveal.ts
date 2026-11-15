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

/** Ô của Panel Quiz Card ứng với từng phần trên card: [mục, tên ô (aria-label)]. */
const QUIZ_PART_FIELDS: Record<string, [string, string]> = {
  chip: ['Chữ của card', 'Nhãn'],
  guide: ['Chữ của card', 'Hướng dẫn'],
  check: ['Chữ của card', 'Chữ nút Submit'],
  q: ['Câu và đáp án', 'Câu hỏi'],
  opts: ['Câu và đáp án', 'Đáp án'],
  hint: ['Câu và đáp án', 'Gợi ý'],
  expl: ['Câu và đáp án', 'Giải thích'],
  img: ['Câu và đáp án', 'Ảnh câu hỏi'],
  shared: ['Nội dung chung', 'Chữ chung'],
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
 * Bấm một phần của Content Card / Quiz Card (SPEC §12.2, kiểm tay 0.6.20–0.6.24 D8): mở Panel,
 * mở khối điều chỉnh riêng của phần đó (Content Card: mục "Phần: …"; Quiz Card: ô của phần)
 * và đưa khối đó lên đầu vùng nhìn của Panel, nhấp sáng. Phần không có khối riêng thì dùng dòng
 * bật / tắt phần ở mục Phần.
 */
export function revealPart(part: string) {
  openers.forEach((f) => f());
  const key = part.split(':')[0];
  const [section, field] = QUIZ_PART_FIELDS[key] ?? [];
  revealSection('Phần');
  if (section) revealSection(section);
  const find = () => {
    const root = document.querySelector<HTMLElement>('[data-testid="panel"]');
    if (!root) return null;
    const own = root.querySelector<HTMLElement>('[data-part-fields]');
    if (own) {
      // Mục "Phần: …" đang gập thì mở ra.
      const head = own.querySelector<HTMLButtonElement>('.ui-section__head[aria-expanded="false"]');
      head?.click();
      return own;
    }
    const input = field ? root.querySelector<HTMLElement>(`[aria-label="${field}"]`) : null;
    // Quiz Card (0.6.26, kiểm tay H7): đưa cả khối chứa ô (tiêu đề mục, dòng "Câu x / y") lên đầu,
    // không chỉ riêng ô. Nhấp sáng vẫn ở ô để thấy đúng chỗ.
    if (input) return (input.closest('.ui-section') as HTMLElement | null) ?? input;
    return root.querySelector<HTMLElement>('.pc-part[data-current]');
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
