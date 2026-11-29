// Thư mục trong Thư viện (docs/KE-HOACH-THU-MUC-THU-VIEN.md): lớp sắp xếp cho "Của tôi" và "Hệ thống".
// - Thư mục của ai người đó quản; thư mục Hệ thống do Học vụ / Admin quản. Không chia sẻ cho người khác.
// - Mỗi dòng bài (`origin_id`) nằm một thư mục hoặc ở gốc (`library_placement`); mục con của set theo mục cha.
// - Xóa thư mục: mục và thư mục con dời lên một cấp, không xóa mục.
import {
  FOLDER_MAX_ITEMS,
  FOLDER_MOVE_MAX,
  checkPlace,
  cleanFolderName,
  type FolderNode,
} from '../../../src/core/folderKit';
import { randomHex } from '../secret';
import type { Stmt } from '../schoolDb';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { flags } from './libFlags';
import { isManager, sys, type ItemRow } from './library';
import { loadLinks } from './libShare';

const now = () => Date.now();
const me = (c: Ctx) => c.user!.id;

type Scope = 'mine' | 'system';
interface FolderRow {
  id: string;
  owner: string;
  scope: Scope;
  parent: string | null;
  name: string;
  pos: number;
}

const MSG = {
  none: 'Không có thư mục này.',
  scope: 'Thư mục Hệ thống chỉ dành cho Học vụ và Quản trị.',
  full: `Thư mục chứa tối đa ${FOLDER_MAX_ITEMS} mục.`,
};

function scopeOf(v: unknown): Scope {
  if (v === undefined || v === null || v === '' || v === 'mine') return 'mine';
  if (v === 'system') return 'system';
  throw fail(400, 'scope', 'Phạm vi thư mục không đúng.');
}

/** Chủ của các thư mục trong phạm vi: tài khoản người gọi, hoặc rỗng cho Hệ thống. */
function ownerOf(c: Ctx, scope: Scope) {
  if (scope === 'system') {
    if (!isManager(c)) throw fail(403, 'forbidden', MSG.scope);
    return '';
  }
  return me(c);
}

async function listOf(c: Ctx, scope: Scope): Promise<FolderRow[]> {
  return sys(c).all<FolderRow>(
    'SELECT id, owner, scope, parent, name, pos FROM library_folders WHERE scope = ? AND owner = ? ORDER BY pos, name',
    [scope, ownerOf(c, scope)],
  );
}

const nodes = (rows: FolderRow[]): FolderNode[] =>
  rows.map((r) => ({ id: r.id, parent: r.parent, name: r.name, pos: r.pos }));

async function folderOf(c: Ctx, id: string): Promise<FolderRow> {
  const row = await sys(c).first<FolderRow>(
    'SELECT id, owner, scope, parent, name, pos FROM library_folders WHERE id = ?',
    [id],
  );
  // Thư mục của người khác coi như không có.
  if (!row || (row.scope === 'mine' ? row.owner !== me(c) : !isManager(c)))
    throw fail(404, 'folder', MSG.none);
  return row;
}

/** Số dòng bài trong mỗi thư mục (không tính mục đã vào Thùng rác). */
async function counts(c: Ctx, ids: string[]): Promise<Map<string, number>> {
  if (!ids.length) return new Map();
  const rows = await sys(c).all<{ folder_id: string; n: number }>(
    `SELECT p.folder_id, count(*) AS n FROM library_placement p
     WHERE p.folder_id IN (${ids.map(() => '?').join(',')})
     AND EXISTS (SELECT 1 FROM library_items i WHERE i.origin_id = p.origin_id AND i.deleted_at IS NULL)
     GROUP BY p.folder_id`,
    ids,
  );
  return new Map(rows.map((r) => [r.folder_id, r.n]));
}

/** Thư mục của từng dòng bài (null = gốc). Dùng cho danh sách "Của tôi" và Hệ thống. */
export async function folderOfOrigins(c: Ctx, origins: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const list = [...new Set(origins)];
  for (let i = 0; i < list.length; i += 80) {
    const part = list.slice(i, i + 80);
    const rows = await sys(c).all<{ origin_id: string; folder_id: string }>(
      `SELECT origin_id, folder_id FROM library_placement WHERE origin_id IN (${part.map(() => '?').join(',')})`,
      part,
    );
    for (const r of rows) out.set(r.origin_id, r.folder_id);
  }
  return out;
}

/** Thêm `folder` (mã thư mục hoặc null) vào từng dòng của danh sách đã mô tả (cùng thứ tự với `rows`). */
export async function withFolders<T>(c: Ctx, rows: ItemRow[], list: T[]) {
  const at = await folderOfOrigins(
    c,
    rows.map((r) => r.origin_id),
  );
  return list.map((x, i) => ({ ...x, folder: at.get(rows[i].origin_id) ?? null }));
}

async function itemsIn(c: Ctx, folder: string): Promise<number> {
  return (await counts(c, [folder])).get(folder) ?? 0;
}

/** Tên chưa trùng ở `parent`: thêm " (2)", " (3)"… khi cần (dùng khi dời thư mục con lên). */
function freeName(list: FolderNode[], parent: string | null, name: string) {
  const used = new Set(
    list.filter((f) => f.parent === parent).map((f) => f.name.toLocaleLowerCase('vi')),
  );
  let out = name;
  for (let n = 2; used.has(out.toLocaleLowerCase('vi')); n++) {
    const tail = ` (${n})`;
    out = name.slice(0, 60 - tail.length) + tail;
  }
  return out;
}

export const LIB_FOLDER_H: Record<string, Handler> = {
  /** Cây thư mục của người gọi (`?scope=mine|system`), kèm số mục trong mỗi thư mục. */
  async libFolderList(c) {
    const scope = scopeOf(c.url.searchParams.get('scope'));
    const rows = await listOf(c, scope);
    const n = await counts(
      c,
      rows.map((r) => r.id),
    );
    return rows.map((r) => ({
      id: r.id,
      parent: r.parent,
      name: r.name,
      pos: r.pos,
      items: n.get(r.id) ?? 0,
    }));
  },

  async libFolderCreate(c) {
    const scope = scopeOf(c.body.scope);
    const owner = ownerOf(c, scope);
    const name = cleanFolderName(c.body.name);
    if (!name) throw fail(400, 'name', 'Tên thư mục từ 1 đến 60 ký tự, không có dấu "/".');
    const parent = c.body.parent ? str(c.body.parent, 64) : null;
    const list = nodes(await listOf(c, scope));
    const ok = checkPlace(list, parent, name);
    if (!ok.ok) throw fail(ok.code === 'parent' ? 404 : 409, ok.code, ok.message);
    const id = `fo_${randomHex(8)}`;
    const last = Math.max(-1, ...list.filter((f) => f.parent === parent).map((f) => f.pos));
    await sys(c).run(
      `INSERT INTO library_folders (id, owner, scope, parent, name, pos, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, owner, scope, parent, name, last + 1, now(), now()],
    );
    return { id, parent, name, pos: last + 1, items: 0 };
  },

  /** Đổi tên, dời (`parent`), đổi thứ tự (`pos`). */
  async libFolderPatch(c) {
    const row = await folderOf(c, c.params.fid);
    const list = nodes(await listOf(c, row.scope));
    const name = c.body.name === undefined ? row.name : cleanFolderName(c.body.name);
    if (!name) throw fail(400, 'name', 'Tên thư mục từ 1 đến 60 ký tự, không có dấu "/".');
    const parent =
      c.body.parent === undefined ? row.parent : c.body.parent ? str(c.body.parent, 64) : null;
    const pos =
      c.body.pos === undefined ? row.pos : Math.max(0, Math.trunc(Number(c.body.pos)) || 0);
    const ok = checkPlace(list, parent, name, row.id);
    if (!ok.ok) throw fail(ok.code === 'parent' ? 404 : 409, ok.code, ok.message);
    await sys(c).run(
      'UPDATE library_folders SET name = ?, parent = ?, pos = ?, updated_at = ? WHERE id = ?',
      [name, parent, pos, now(), row.id],
    );
    return { ok: true };
  },

  /** Xóa thư mục: mục và thư mục con dời lên một cấp (không xóa mục). */
  async libFolderDelete(c) {
    const row = await folderOf(c, c.params.fid);
    const list = nodes(await listOf(c, row.scope));
    const up = row.parent;
    const here = await sys(c).all<{ origin_id: string }>(
      'SELECT origin_id FROM library_placement WHERE folder_id = ?',
      [row.id],
    );
    if (up && here.length + (await itemsIn(c, up)) > FOLDER_MAX_ITEMS)
      throw fail(409, 'full', MSG.full);
    const kids = list.filter((f) => f.parent === row.id);
    const taken = list.filter((f) => f.parent === up && f.id !== row.id);
    const stmts: Stmt[] = [];
    for (const k of kids) {
      const name = freeName(taken, up, k.name);
      taken.push({ ...k, parent: up, name });
      stmts.push({
        sql: 'UPDATE library_folders SET parent = ?, name = ?, updated_at = ? WHERE id = ?',
        params: [up, name, now(), k.id],
      });
    }
    stmts.push(
      up
        ? {
            sql: 'UPDATE library_placement SET folder_id = ? WHERE folder_id = ?',
            params: [up, row.id],
          }
        : { sql: 'DELETE FROM library_placement WHERE folder_id = ?', params: [row.id] },
      { sql: 'DELETE FROM library_folders WHERE id = ?', params: [row.id] },
    );
    await sys(c).batch(stmts);
    return { ok: true, moved: here.length, folders: kids.length };
  },

  /**
   * Chuyển mục vào thư mục (`folder` null = ra gốc). `ids`: mã mục (tối đa 100). Mục của mình vào thư mục
   * "Của tôi"; mục Hệ thống vào thư mục Hệ thống (Học vụ, Admin). Mục con của set không chuyển riêng.
   */
  async libFolderMove(c) {
    const ids = Array.isArray(c.body.ids) ? [...new Set(c.body.ids.map((x) => str(x, 64)))] : null;
    if (!ids?.length || ids.length > FOLDER_MOVE_MAX)
      throw fail(400, 'ids', `Chọn từ 1 đến ${FOLDER_MOVE_MAX} mục.`);
    const target = c.body.folder ? str(c.body.folder, 64) : null;
    const dest = target ? await folderOf(c, target) : null;
    const rows = await sys(c).all<ItemRow>(
      `SELECT * FROM library_items WHERE id IN (${ids.map(() => '?').join(',')})`,
      ids,
    );
    if (rows.length !== ids.length) throw fail(404, 'item', 'Không có mục này.');
    const all = await flags(c);
    const L = await loadLinks(c);
    const origins = new Set<string>();
    for (const r of rows) {
      const system = !!all.get(r.origin_id)?.system;
      const allowed = system ? isManager(c) : r.owner_id === me(c);
      if (!allowed) throw fail(403, 'forbidden', 'Bạn không có quyền với mục này.');
      if (dest && dest.scope !== (system ? 'system' : 'mine'))
        throw fail(
          409,
          'scope',
          system
            ? 'Mục Hệ thống chỉ vào thư mục Hệ thống.'
            : 'Mục của bạn chỉ vào thư mục "Của tôi".',
        );
      if (r.deleted_at !== null) throw fail(409, 'trash', 'Mục đang ở Thùng rác: khôi phục trước.');
      if (L.parent.has(r.origin_id))
        throw fail(
          409,
          'child',
          `"${r.title}" là mục con của set: chuyển mục cha, mục con đi theo.`,
        );
      origins.add(r.origin_id);
    }
    if (dest) {
      const at = await sys(c).all<{ origin_id: string }>(
        'SELECT origin_id FROM library_placement WHERE folder_id = ?',
        [dest.id],
      );
      const fresh = [...origins].filter((o) => !at.some((a) => a.origin_id === o));
      if ((await itemsIn(c, dest.id)) + fresh.length > FOLDER_MAX_ITEMS)
        throw fail(409, 'full', MSG.full);
    }
    await sys(c).batch(
      [...origins].map((o) =>
        dest
          ? {
              sql: `INSERT INTO library_placement (origin_id, folder_id) VALUES (?, ?)
                    ON CONFLICT(origin_id) DO UPDATE SET folder_id = excluded.folder_id`,
              params: [o, dest.id],
            }
          : { sql: 'DELETE FROM library_placement WHERE origin_id = ?', params: [o] },
      ),
    );
    return { ok: true, moved: origins.size };
  },
};
