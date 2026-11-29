// Thư mục trong Thư viện (docs/KE-HOACH-THU-MUC-THU-VIEN.md): kiểm cây dùng chung máy chủ và app.
// Thư mục chỉ là lớp sắp xếp: mỗi mục nằm một thư mục hoặc ở gốc; lồng tối đa `FOLDER_MAX_DEPTH` cấp.

export const FOLDER_MAX_DEPTH = 3;
export const FOLDER_MAX_COUNT = 200;
export const FOLDER_MAX_ITEMS = 1000;
export const FOLDER_NAME_MAX = 60;
/** Số mục chuyển trong một lần gọi. */
export const FOLDER_MOVE_MAX = 100;

export interface FolderNode {
  id: string;
  /** null = ở gốc. */
  parent: string | null;
  name: string;
  pos: number;
}

/** Tên sạch: bỏ khoảng trắng thừa, 1 đến `FOLDER_NAME_MAX` ký tự, không có `/`. Sai thì trả null. */
export function cleanFolderName(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  // Ký tự điều khiển (mã < 32 hoặc 127) coi như khoảng trắng.
  const s = Array.from(v, (ch) => (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 ? ' ' : ch))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s || s.length > FOLDER_NAME_MAX || s.includes('/')) return null;
  return s;
}

const key = (s: string) => s.toLocaleLowerCase('vi');
const byId = (list: FolderNode[]) => new Map(list.map((f) => [f.id, f]));

/** Thư mục con trực tiếp của `parent` (null = gốc), theo `pos` rồi theo tên. */
export function childFolders(list: FolderNode[], parent: string | null): FolderNode[] {
  return list
    .filter((f) => f.parent === parent)
    .sort((a, b) => a.pos - b.pos || a.name.localeCompare(b.name, 'vi'));
}

/** Đường từ gốc tới `id` (gồm cả `id`). Rỗng khi không có thư mục. Thoát khi gặp vòng. */
export function folderPath(list: FolderNode[], id: string | null): FolderNode[] {
  const m = byId(list);
  const out: FolderNode[] = [];
  const seen = new Set<string>();
  let cur = id ? m.get(id) : undefined;
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    out.unshift(cur);
    cur = cur.parent ? m.get(cur.parent) : undefined;
  }
  return out;
}

/** Độ sâu của thư mục (con của gốc = 1). */
export const folderDepth = (list: FolderNode[], id: string) => folderPath(list, id).length;

/** Chiều cao của cây con bắt đầu từ `id` (thư mục không có con = 1). */
export function folderHeight(list: FolderNode[], id: string, seen = new Set<string>()): number {
  if (seen.has(id)) return 1;
  seen.add(id);
  const kids = list.filter((f) => f.parent === id);
  return 1 + (kids.length ? Math.max(...kids.map((k) => folderHeight(list, k.id, seen))) : 0);
}

/** Mã của `id` và mọi thư mục con cháu. */
export function folderTree(list: FolderNode[], id: string, seen = new Set<string>()): string[] {
  if (seen.has(id)) return [];
  seen.add(id);
  const out = [id];
  for (const k of list.filter((f) => f.parent === id)) out.push(...folderTree(list, k.id, seen));
  return out;
}

export type FolderCheck = { ok: true } | { ok: false; code: string; message: string };
const bad = (code: string, message: string): FolderCheck => ({ ok: false, code, message });

/**
 * Tạo thư mục `name` trong `parent` (hoặc dời / đổi tên thư mục `moving` vào `parent`): kiểm vòng, độ sâu, tên
 * trùng cùng cấp, số lượng.
 */
export function checkPlace(
  list: FolderNode[],
  parent: string | null,
  name: string,
  moving?: string,
): FolderCheck {
  const m = byId(list);
  if (parent && !m.has(parent)) return bad('parent', 'Không có thư mục này.');
  if (moving) {
    if (!m.has(moving)) return bad('folder', 'Không có thư mục này.');
    if (parent && folderTree(list, moving).includes(parent))
      return bad('cycle', 'Không dời thư mục vào chính nó hoặc thư mục con của nó.');
  } else if (list.length >= FOLDER_MAX_COUNT) {
    return bad('count', `Tối đa ${FOLDER_MAX_COUNT} thư mục.`);
  }
  const top = parent ? folderDepth(list, parent) : 0;
  const own = moving ? folderHeight(list, moving) : 1;
  if (top + own > FOLDER_MAX_DEPTH)
    return bad('depth', `Thư mục lồng tối đa ${FOLDER_MAX_DEPTH} cấp.`);
  if (list.some((f) => f.id !== moving && f.parent === parent && key(f.name) === key(name)))
    return bad('name', 'Đã có thư mục cùng tên ở đây.');
  return { ok: true };
}

/** Nơi hợp lệ để dời `moving` tới (null = gốc), trừ chỗ đang ở: để app chỉ hiện lựa chọn đúng. */
export function placeTargets(list: FolderNode[], moving: string): (string | null)[] {
  const me = list.find((f) => f.id === moving);
  if (!me) return [];
  return [null, ...list.map((f) => f.id)].filter(
    (p) => p !== me.parent && checkPlace(list, p, me.name, moving).ok,
  );
}

/** Đường dẫn dạng chữ ("Unit 3 › Reading"); gốc là chuỗi rỗng. */
export const pathLabel = (list: FolderNode[], id: string | null) =>
  folderPath(list, id)
    .map((f) => f.name)
    .join(' › ');
