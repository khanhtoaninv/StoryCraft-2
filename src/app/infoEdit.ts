// Soạn Task thông tin tại chỗ trên màn thao tác (SPEC §6.12 bản 1.9): layer bài học nào đang có
// Lesson plan / Take note mở để soạn ngay trong khung bài học. Mục đang soạn (Lesson plan hay Take
// note) là `infoTabStore` ở taskOps.ts, dùng chung với Panel. Chỉ là trạng thái giao diện, không thuộc
// course và không vào hoàn tác.
import { store } from './ctx';

let lessonId: string | null = null;
const subs = new Set<() => void>();
export const infoEditStore = {
  /** id layer bài học đang soạn tại chỗ; null = không soạn. */
  get: () => lessonId,
  subscribe: (fn: () => void) => {
    subs.add(fn);
    return () => void subs.delete(fn);
  },
  set: (id: string | null) => {
    if (lessonId === id) return;
    lessonId = id;
    subs.forEach((fn) => fn());
  },
};

// Thoát khi rời layer bài học (đổi Task, layer, slide), khi chọn một đối tượng, hoặc khi Xem trước.
store.subscribe(() => {
  if (!lessonId) return;
  const s = store.getState();
  if (s.layerId !== lessonId || s.sel.length > 0 || s.preview) infoEditStore.set(null);
});
