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

/**
 * Bấm một phần của Content Card / Quiz Card (SPEC §12.2): mở Panel và cuộn tới ô của phần đó
 * (ô riêng của phần, không có thì dòng bật / tắt phần), nhấp sáng.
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
    return (
      root.querySelector<HTMLElement>('[data-part-fields]') ??
      (field ? root.querySelector<HTMLElement>(`[aria-label="${field}"]`) : null) ??
      root.querySelector<HTMLElement>('.pc-part[data-current]')
    );
  };
  const go = (tries: number) => {
    const el = find();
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
