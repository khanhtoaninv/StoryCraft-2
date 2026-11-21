// Ô lệnh nhanh Ctrl K (mốc 10 đợt 12; SPEC §8.9): tìm lệnh, nơi (slide, layer, Task, đối tượng theo tên) và mẫu.
// Tệp này chỉ có phần xếp hạng (hàm thuần) và trạng thái mở / đóng; danh sách mục dựng ở CommandBox.tsx.

export type CmdGroup = 'Lệnh' | 'Nơi' | 'Mẫu';
export const CMD_GROUPS: CmdGroup[] = ['Lệnh', 'Nơi', 'Mẫu'];

export interface CmdItem {
  id: string;
  group: CmdGroup;
  label: string;
  /** Dòng phụ (đường dẫn, loại). */
  hint?: string;
  /** Chữ thêm để tìm (không hiện). */
  keywords?: string;
  run: () => void;
}

/** Chữ thường, bỏ dấu tiếng Việt, gộp khoảng trắng. */
export const foldText = (s: string) =>
  s
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Điểm khớp của một mục với ô tìm (0 = không khớp): mọi từ của ô tìm phải có trong nhãn / dòng phụ / từ khóa.
 * Nhãn bắt đầu bằng ô tìm > từ của nhãn bắt đầu bằng từ tìm > có trong nhãn > chỉ có trong dòng phụ / từ khóa.
 */
export function scoreItem(
  item: Pick<CmdItem, 'label' | 'hint' | 'keywords'>,
  query: string,
): number {
  const q = foldText(query);
  if (!q) return 1;
  const label = foldText(item.label);
  const hay = `${label} ${foldText(item.hint ?? '')} ${foldText(item.keywords ?? '')}`;
  const words = q.split(' ');
  if (!words.every((w) => hay.includes(w))) return 0;
  if (label === q) return 100;
  if (label.startsWith(q)) return 80;
  const starts = label.split(/[\s›·/().,-]+/);
  const allStart = words.every((w) => starts.some((s) => s.startsWith(w)));
  if (allStart) return 60;
  if (words.every((w) => label.includes(w))) return 40;
  return 20;
}

/** Mục hiện theo ô tìm: lọc, xếp theo nhóm (Lệnh, Nơi, Mẫu) rồi điểm; mỗi nhóm tối đa `perGroup` mục. */
export function rankItems(items: CmdItem[], query: string, perGroup = 8): CmdItem[] {
  const out: CmdItem[] = [];
  for (const g of CMD_GROUPS) {
    const hit = items
      .filter((it) => it.group === g)
      .map((it, i) => ({ it, i, s: scoreItem(it, query) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || a.i - b.i)
      .slice(0, perGroup)
      .map((x) => x.it);
    out.push(...hit);
  }
  return out;
}

// ---------- Mở / đóng ----------

let open = false;
const listeners = new Set<() => void>();
export const cmdkStore = {
  get: () => open,
  set(v: boolean) {
    if (open === v) return;
    open = v;
    for (const f of listeners) f();
  },
  subscribe(f: () => void) {
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  },
};
