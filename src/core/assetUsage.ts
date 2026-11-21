// Nơi dùng của tài nguyên (mốc 10 đợt 4; SPEC §11.6): mọi chỗ trong course trỏ `asset:<id>`, kể cả trong HTML,
// layer, trigger, thùng rác của slide, Mẫu của tôi trong course, theme. Không đụng DOM.
import { assetRefs } from './assetHash';
import type { Course } from './types';

export interface AssetPlace {
  /** Mô tả cho người dùng: "Slide 2 · Layer Bài học · Ảnh mèo". */
  label: string;
  slideId?: string;
  layerId?: string;
  objId?: string;
}

/** Bảng id tài nguyên → các nơi dùng (mỗi đối tượng / layer / mẫu tính một nơi). */
export function assetUsage(course: Course): Map<string, AssetPlace[]> {
  const out = new Map<string, AssetPlace[]>();
  const add = (value: unknown, place: AssetPlace) => {
    for (const id of assetRefs(value)) {
      const list = out.get(id) ?? [];
      list.push(place);
      out.set(id, list);
    }
  };
  add(course.theme, { label: 'Theme' });
  let n = 0;
  for (const scene of course.scenes)
    for (const slide of scene.slides) {
      n += 1;
      const sl = `Slide ${n}`;
      const { layers, triggers, trash, ...rest } = slide;
      add(rest, { label: sl, slideId: slide.id });
      add(triggers, { label: `${sl} · trigger`, slideId: slide.id });
      for (const o of trash ?? [])
        add(o, { label: `${sl} · Thùng rác · ${o.name}`, slideId: slide.id });
      for (const layer of layers) {
        const { objects, ...props } = layer;
        const ll = `${sl} · ${layer.base ? 'Layer nền' : `Layer ${layer.name}`}`;
        add(props, { label: ll, slideId: slide.id, layerId: layer.id });
        for (const o of objects)
          add(o, { label: `${ll} · ${o.name}`, slideId: slide.id, layerId: layer.id, objId: o.id });
      }
    }
  for (const t of course.templates ?? []) add(t, { label: `Mẫu của tôi: ${t.name}` });
  return out;
}

/** Id tài nguyên không còn dùng ở đâu. */
export function unusedAssets(course: Course): string[] {
  const used = assetUsage(course);
  return Object.keys(course.library).filter((id) => !used.has(id) && !course.library[id]?.trashed);
}

/** Số ngày tài nguyên nằm trong thùng rác trước khi bị xóa hẳn (mốc 10 đợt 9, D4-05). */
export const ASSET_TRASH_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;
/** Tài nguyên trong thùng rác, mới bỏ trước. */
export const trashedAssets = (course: Course): string[] =>
  Object.keys(course.library)
    .filter((id) => course.library[id]?.trashed)
    .sort((a, b) => (course.library[b].trashed ?? 0) - (course.library[a].trashed ?? 0));
/** Tài nguyên đã nằm trong thùng rác quá hạn (xóa hẳn). */
export const expiredAssets = (course: Course, now = Date.now()): string[] =>
  trashedAssets(course).filter(
    (id) => now - (course.library[id].trashed ?? now) > ASSET_TRASH_DAYS * DAY,
  );
/** Số ngày còn lại trước khi tài nguyên trong thùng rác bị xóa hẳn. */
export const daysLeft = (a: { trashed?: number }, now = Date.now()): number =>
  Math.max(0, Math.ceil((ASSET_TRASH_DAYS * DAY - (now - (a.trashed ?? now))) / DAY));
