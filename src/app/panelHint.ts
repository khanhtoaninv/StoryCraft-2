// Liên kết Panel → màn thao tác (SPEC §12.2 ý 3; mốc 10 đợt 10): rê / đặt con trỏ vào một dòng của Panel trỏ tới
// đối tượng thì màn thao tác viền sáng đối tượng đó. Chỉ là trạng thái hiển thị, không ghi vào course.
let hint: string | null = null;
const subs = new Set<() => void>();

export const panelHint = {
  get: () => hint,
  subscribe: (f: () => void) => {
    subs.add(f);
    return () => void subs.delete(f);
  },
};

/** Viền sáng đối tượng `id` trên màn thao tác (null = bỏ). */
export function hintObject(id: string | null) {
  if (hint === id) return;
  hint = id;
  subs.forEach((f) => f());
}
