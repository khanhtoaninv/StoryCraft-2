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

const STEPS: Record<number, (d: Raw) => Raw> = { 1: v1to2 };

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
