// Chuyển dữ liệu course bản cũ lên bản định dạng hiện tại (CLAUDE.md: đổi cấu trúc thì viết hàm chuyển).
import { FORMAT_VERSION } from './types';

type Raw = Record<string, unknown>;

/**
 * Bản 1 → 2 (12/11/2026): `sizing` thêm `wPct`, `hPct`, `grow`, `minH`, `maxH`; đối tượng thêm `groupName`,
 * `trashLayer`; `templates` có cấu trúc { id, name, kind, objects }. Dữ liệu bản 1 vẫn hợp lệ ở bản 2
 * nên chỉ cần nâng số bản; mẫu thiếu trường bắt buộc (bản 1 không ràng buộc) thì bỏ.
 */
function v1to2(data: Raw): Raw {
  const templates = Array.isArray(data.templates)
    ? data.templates.filter(
        (t) => t && typeof t === 'object' && 'id' in t && 'name' in t && 'kind' in t,
      )
    : data.templates;
  return { ...data, ...(templates !== undefined ? { templates } : {}), formatVersion: 2 };
}

const hasAudio = (v: unknown) =>
  typeof v === 'string' ? v !== '' : !!v && typeof v === 'object' && !Array.isArray(v);

/** Gom `audio` của đối tượng và `img.items[i].audio` thành danh sách `audios` (bản 3). */
export function audiosFromV2(o: Raw): Raw {
  const img = o.img as { items?: unknown } | undefined;
  const items = (Array.isArray(img?.items) ? img.items : []) as Raw[];
  const own = hasAudio(o.audio) ? o.audio : null;
  const perItem = items.map((it) => (it && hasAudio(it.audio) ? it.audio : null));
  // Bản 2: hình không có âm riêng thì phát âm của đối tượng, nên điền âm đó vào ô trống.
  let audios: unknown[] = perItem.some(Boolean) ? perItem.map((a) => a ?? own) : own ? [own] : [];
  while (audios.length && audios[audios.length - 1] == null) audios = audios.slice(0, -1);
  const next: Raw = { ...o };
  delete next.audio;
  if (items.some((it) => it && typeof it === 'object' && 'audio' in it))
    next.img = {
      ...img,
      items: items.map((it) => {
        const copy = { ...it };
        delete copy.audio;
        return copy;
      }),
    };
  if (audios.length) next.audios = audios;
  return next;
}

/**
 * Bản 2 → 3 (12/11/2026): âm của đối tượng lưu thành danh sách `audios` (âm n đi với hình / nội dung n,
 * một âm thì dùng chung), thay cho `audio` của đối tượng và `img.items[i].audio`.
 */
function v2to3(data: Raw): Raw {
  const objs = (list: unknown) =>
    Array.isArray(list)
      ? list.map((o) => (o && typeof o === 'object' ? audiosFromV2(o as Raw) : o))
      : list;
  const scenes = Array.isArray(data.scenes)
    ? (data.scenes as Raw[]).map((sc) => ({
        ...sc,
        slides: Array.isArray(sc?.slides)
          ? (sc.slides as Raw[]).map((sl) => ({
              ...sl,
              layers: Array.isArray(sl?.layers)
                ? (sl.layers as Raw[]).map((l) => ({ ...l, objects: objs(l?.objects) }))
                : sl?.layers,
              ...(sl && 'trash' in sl ? { trash: objs(sl.trash) } : {}),
            }))
          : sc?.slides,
      }))
    : data.scenes;
  const templates = Array.isArray(data.templates)
    ? (data.templates as Raw[]).map((t) =>
        t && 'objects' in t ? { ...t, objects: objs(t.objects) } : t,
      )
    : data.templates;
  return {
    ...data,
    scenes,
    ...(templates !== undefined ? { templates } : {}),
    formatVersion: 3,
  };
}

const STEPS: Record<number, (d: Raw) => Raw> = { 1: v1to2, 2: v2to3 };

/** Trả về dữ liệu đã nâng lên bản hiện tại; bản lạ (mới hơn hoặc không phải số) thì trả nguyên để bước kiểm báo lỗi. */
export function migrateCourse(data: unknown): unknown {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return data;
  let cur = data as Raw;
  while (typeof cur.formatVersion === 'number' && cur.formatVersion < FORMAT_VERSION) {
    const step = STEPS[cur.formatVersion];
    if (!step) return data;
    cur = step(cur);
  }
  return cur;
}
