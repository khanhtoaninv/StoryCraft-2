// Thư viện: chia sẻ bằng khóa (thay luồng duyệt), tag, set cha con, Thùng rác cho mọi loại mục, nhân bản tệp
// (docs/KE-HOACH-THU-VIEN.md). Khóa, tag, set đi theo dòng bài (`origin_id`), áp cho mọi bản.
// - Khóa mở = `visibility` `public` (bản đã khóa nội dung, `status = approved`). Khóa đóng = `private`; mục đang
//   nằm trong giáo trình thì thành `curriculum` (chỉ ẩn khỏi thư viện), sau đó chỉ Học vụ đổi.
// - Set: một cha nhiều con, một con một cha, một cấp, cha và con cùng chủ.
// - Học vụ đổi khóa mục cha: mọi con theo cha (`ruled = 1`), chủ set là giáo viên không tự đổi.
import { unlockDone } from '../../../src/core/courseLife';
import { readReading } from '../../../src/core/readingKit';
import { randomHex } from '../secret';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { flagOf, flags, markOf, opened } from './libFlags';
import {
  content,
  editable,
  insertCourse,
  isManager,
  itemMeta,
  itemOf,
  lessonCounts,
  mayRead,
  moveStatus,
  noOtherHolder,
  notWaiting,
  purge,
  sys,
  userNames,
  type ItemRow,
  notFresh,
} from './library';
import { managersOf } from './libReview';

export const MAX_TAGS = 10;
export const TAG_LEN = 30;
export const MAX_CHILDREN = 30;
const now = () => Date.now();
const me = (c: Ctx) => c.user!.id;
const inList = (n: number) => Array.from({ length: n }, () => '?').join(',');

/** Reading phải có Nguồn mới chia sẻ, trình duyệt được (SPEC §11.7). */
export function needSource(rows: ItemRow[]) {
  for (const r of rows)
    if (r.kind === 'reading' && !readReading(r.interactive).source)
      throw fail(409, 'source', `"${r.title}" cần Nguồn của bài trước khi chia sẻ.`, {
        item: r.id,
      });
}

/** Người quản mục: mục Hệ thống thì Học vụ / Admin; mục khác thì chủ mục. */
export async function owns(c: Ctx, r: Pick<ItemRow, 'owner_id' | 'origin_id'>) {
  if ((await flagOf(c, r.origin_id))?.system) return isManager(c);
  return r.owner_id === me(c);
}

export interface Links {
  /** Tag của từng dòng bài. */
  tags: Map<string, string[]>;
  /** Con → cha (chỉ khi cả hai còn mục chưa xóa). */
  parent: Map<string, string>;
  /** Cha → con theo thứ tự. */
  children: Map<string, string[]>;
  /** Mọi bản chưa xóa của các dòng bài trong set, bản mới trước. */
  rows: Map<string, ItemRow[]>;
}

/** Mọi bản chưa xóa của các dòng bài `origins`, bản mới trước. */
export async function rowsOf(c: Ctx, origins: string[]) {
  const out = new Map<string, ItemRow[]>();
  const list = [...new Set(origins)];
  for (let i = 0; i < list.length; i += 90) {
    const part = list.slice(i, i + 90);
    for (const r of await sys(c).all<ItemRow>(
      `SELECT * FROM library_items WHERE deleted_at IS NULL AND origin_id IN (${inList(part.length)})
       ORDER BY rev DESC, updated_at DESC`,
      part,
    ))
      out.set(r.origin_id, [...(out.get(r.origin_id) ?? []), r]);
  }
  return out;
}

export async function loadLinks(c: Ctx): Promise<Links> {
  const tags = new Map<string, string[]>();
  for (const t of await sys(c).all<{ origin_id: string; tag: string }>(
    'SELECT origin_id, tag FROM library_tags ORDER BY rowid',
  ))
    tags.set(t.origin_id, [...(tags.get(t.origin_id) ?? []), t.tag]);
  const sets = await sys(c).all<{ child: string; parent: string }>(
    'SELECT child, parent FROM library_sets ORDER BY parent, pos',
  );
  const rows = await rowsOf(
    c,
    sets.flatMap((s) => [s.child, s.parent]),
  );
  const parent = new Map<string, string>();
  const children = new Map<string, string[]>();
  for (const s of sets) {
    if (!rows.has(s.child) || !rows.has(s.parent)) continue;
    parent.set(s.child, s.parent);
    children.set(s.parent, [...(children.get(s.parent) ?? []), s.child]);
  }
  return { tags, parent, children, rows };
}

/** Bản người gọi thấy của một dòng bài trong set (không tính quyền đọc nhờ buổi dạy). */
export async function seen(c: Ctx, L: Links, origin: string): Promise<ItemRow | null> {
  for (const r of L.rows.get(origin) ?? []) if (await mayRead(c, r, { sessions: false })) return r;
  return null;
}

/** Tag, mục cha, số mục con, trạng thái kiểm duyệt của một dòng bài (để hiện trên thẻ). */
async function cardLinks(
  c: Ctx,
  L: Links,
  r: ItemRow,
  inCurriculum: Set<string>,
  managers: Set<string>,
) {
  const p = L.parent.get(r.origin_id);
  const parent = p ? await seen(c, L, p) : null;
  const all = L.children.get(r.origin_id) ?? [];
  let shown = 0;
  for (const o of all) if (await seen(c, L, o)) shown++;
  const f = (await flags(c)).get(r.origin_id);
  // Dấu nội dung xét ở bản mới nhất của dòng bài (khớp trang Kiểm duyệt).
  const latest = L.rows.get(r.origin_id)?.[0] ?? r;
  const mark = markOf(latest);
  return {
    tags: L.tags.get(r.origin_id) ?? [],
    parent: parent ? { id: parent.id, originId: parent.origin_id, title: parent.title } : null,
    hasParent: !!p,
    children: shown,
    allChildren: all.length,
    ruled: !!r.ruled,
    inCurriculum: inCurriculum.has(r.origin_id),
    system: !!f?.system,
    submit: f?.submit_state ?? null,
    submitNote: f?.submit_note ?? null,
    rejected: f?.reject_at ? (f.reject_reason ?? '') : null,
    /** Bị từ chối và chưa sửa nội dung: chủ mục chưa mở khóa lại được. */
    rejectedSame: !!f?.reject_at && f.reject_mark === mark,
    /** Học vụ đưa được vào lesson: Hệ thống, đã chấp nhận, hoặc của người kiêm Học vụ (C9, GT-6). */
    accepted:
      !f?.reject_at &&
      f?.submit_state !== 'wait' &&
      (!!f?.system || managers.has(r.owner_id) || f?.seen_mark === mark),
    mark,
  };
}

/** Thêm tag, set, giáo trình, trạng thái cho một danh sách mục đã mô tả (cùng thứ tự với `rows`). */
export async function withLinks<T>(c: Ctx, rows: ItemRow[], list: T[]) {
  const L = await loadLinks(c);
  const missing = rows.map((r) => r.origin_id).filter((o) => !L.rows.has(o));
  for (const [o, v] of await rowsOf(c, missing)) L.rows.set(o, v);
  const used = new Set((await lessonCounts(c)).keys());
  const managers = await managersOf(
    c,
    rows.map((r) => r.owner_id),
  );
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    // Còn bản đang sửa chưa áp dụng (SPEC §11.8): chỉ người sửa được biết.
    const waits = (!!r.draft || !!r.fresh) && (await owns(c, r));
    out.push({
      ...list[i],
      ...(await cardLinks(c, L, r, used, managers)),
      ...(waits ? { pending: true, editRev: r.edit_rev ?? 0 } : {}),
    });
  }
  return out;
}

/** Tag sạch: bỏ dấu `#`, viết thường, tối đa `TAG_LEN` ký tự, không trùng, tối đa `MAX_TAGS`. */
export function cleanTags(v: unknown): string[] {
  if (!Array.isArray(v)) throw fail(400, 'tags', 'Danh sách tag không hợp lệ.');
  const out: string[] = [];
  for (const x of v) {
    const t = str(x, 200)
      .trim()
      .replace(/^#+/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLocaleLowerCase('vi')
      .slice(0, TAG_LEN)
      .trim();
    if (t && !out.includes(t)) out.push(t);
  }
  if (out.length > MAX_TAGS) throw fail(400, 'tags', `Mỗi mục tối đa ${MAX_TAGS} tag.`);
  return out;
}

/** Đổi khóa của một dòng bài, bắt đầu từ bản `row`. `ruled`: do Học vụ đặt cho set. */
export async function applyShare(
  c: Ctx,
  row: ItemRow,
  shared: boolean,
  ruled: boolean,
  inCurriculum: boolean,
) {
  const visibility = shared ? 'public' : inCurriculum ? 'curriculum' : 'private';
  if (visibility !== 'private') {
    // Chia sẻ thì khóa nội dung bài app (sửa tiếp bằng "Bản mới").
    if (row.status !== 'approved')
      await moveStatus(c, row, 'approved', { note: row.review_note, visibility });
  } else if (!ruled && row.status !== 'my') {
    // Khóa lại bản mới nhất: sửa thẳng được. Bản cũ hơn giữ nguyên.
    const latest = (await rowsOf(c, [row.origin_id])).get(row.origin_id)?.[0];
    if (latest?.id === row.id) await moveStatus(c, row, 'my');
  }
  // Bản nháp khác của dòng bài giữ nguyên (chưa chia sẻ).
  await sys(c).run(
    `UPDATE library_items SET visibility = ?, pending_public = 0
     WHERE origin_id = ? AND deleted_at IS NULL AND (status = 'approved' OR id = ?)`,
    [visibility, row.origin_id, row.id],
  );
  if (ruled)
    await sys(c).run('UPDATE library_items SET ruled = 1 WHERE origin_id = ?', [row.origin_id]);
  if (shared) await opened(c, row.origin_id);
}

/** Bài app đang được máy khác sửa thì dừng trước khi đổi mục nào. */
async function checkHolders(c: Ctx, rows: ItemRow[]) {
  for (const r of rows)
    if (r.kind === 'course' && r.owner_id === me(c))
      await noOtherHolder(c, r, str(c.body.client, 64));
}

/**
 * Học vụ đổi khóa một dòng bài: mục cha thì mọi con theo (đánh dấu set Học vụ đặt). Mục con của set Học vụ đặt
 * thì đổi ở mục cha. Trả số mục đã đổi.
 */
export async function managerShare(c: Ctx, row: ItemRow, visibility: ItemRow['visibility']) {
  const L = await loadLinks(c);
  const p = L.parent.get(row.origin_id);
  if (p && row.ruled) {
    const parent = L.rows.get(p)![0];
    throw fail(409, 'ruled', `Mục con theo mục cha. Đổi khóa ở "${parent.title}".`);
  }
  const kids = (L.children.get(row.origin_id) ?? []).map((o) => L.rows.get(o)![0]);
  const targets = [row, ...kids];
  const shared = visibility === 'public';
  if (shared) needSource(targets);
  await checkHolders(c, targets);
  const used = await lessonCounts(c);
  for (const t of targets)
    await applyShare(c, t, shared, kids.length > 0 || !!t.ruled, used.has(t.origin_id));
  return targets.length;
}

/** Đặt mục `child` vào set `parent` (null: bỏ khỏi set). Mục thêm vào set Học vụ đặt thì theo cha. */
async function moveChild(c: Ctx, L: Links, child: ItemRow, parent: ItemRow | null, pos: number) {
  const had = L.parent.get(child.origin_id) ?? null;
  if (!parent) {
    await sys(c).run('DELETE FROM library_sets WHERE child = ?', [child.origin_id]);
    // Học vụ bỏ khỏi set thì chủ mục đổi khóa được lại; giáo viên bỏ thì mục giữ nguyên.
    if (had && isManager(c))
      await sys(c).run('UPDATE library_items SET ruled = 0 WHERE origin_id = ?', [child.origin_id]);
    return;
  }
  // Mục con theo mục cha: không có thư mục riêng.
  await sys(c).run('DELETE FROM library_placement WHERE origin_id = ?', [child.origin_id]);
  await sys(c).run(
    `INSERT INTO library_sets (child, parent, pos) VALUES (?, ?, ?)
     ON CONFLICT(child) DO UPDATE SET parent = excluded.parent, pos = excluded.pos`,
    [child.origin_id, parent.origin_id, pos],
  );
  if (had !== parent.origin_id && parent.ruled) {
    const used = await lessonCounts(c);
    await applyShare(c, child, parent.visibility === 'public', true, used.has(child.origin_id));
  }
}

/** Kiểm luật set: cùng chủ, một cấp. */
function checkChild(L: Links, parent: ItemRow, child: ItemRow) {
  notFresh(child);
  if (child.origin_id === parent.origin_id)
    throw fail(400, 'set', 'Mục không làm mục con của chính nó.');
  if (child.owner_id !== parent.owner_id)
    throw fail(400, 'set', 'Mục cha và mục con phải cùng một chủ.');
  if (L.children.get(child.origin_id)?.length)
    throw fail(409, 'set', `"${child.title}" đang có mục con nên không làm mục con được.`);
  if (L.parent.has(parent.origin_id))
    throw fail(409, 'set', `"${parent.title}" đang là mục con nên không làm mục cha được.`);
}

const brief = (r: ItemRow, names: Map<string, string>) => ({
  id: r.id,
  originId: r.origin_id,
  kind: r.kind,
  title: r.title,
  ownerId: r.owner_id,
  ownerName: names.get(r.owner_id) ?? '',
  visibility: r.visibility,
});

/** Mục mình quản, để đổi set / Thùng rác. */
async function ownItem(c: Ctx, id: string, deleted = false) {
  const row = await itemOf(c, id, { deleted });
  if (!(await owns(c, row))) throw fail(403, 'forbidden', 'Bạn không có quyền với mục này.');
  return row;
}

/** Cha và con cùng ở Hệ thống hoặc cùng không (cả set đi theo nhau). */
async function sameShelf(c: Ctx, a: ItemRow, b: ItemRow) {
  const all = await flags(c);
  if (!!all.get(a.origin_id)?.system !== !!all.get(b.origin_id)?.system)
    throw fail(400, 'set', 'Mục Hệ thống chỉ ghép set với mục Hệ thống.');
  await notWaiting(c, a.origin_id);
  await notWaiting(c, b.origin_id);
}

/** Bản sao của một mục (người gọi làm chủ, khóa). Bài app chép cả nội dung. */
export async function copyItem(c: Ctx, row: ItemRow): Promise<ItemRow> {
  const title = `${row.title} (bản sao)`.slice(0, 200);
  let id = `it_${randomHex(8)}`;
  if (row.kind === 'course') {
    id = `c_${randomHex(8)}`;
    const src = unlockDone(await content(c, row));
    await insertCourse(c, { ...src, id, title }, '', id, row.id);
  } else
    await sys(c).batch([
      {
        sql: `INSERT INTO library_items (id, origin_id, kind, rev, title, status, owner_id, updated_at, url,
              file, entry, token, size, interactive, reading_grade, visibility)
              VALUES (?, ?, ?, 1, ?, 'my', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'private')`,
        params: [
          id,
          id,
          row.kind,
          title,
          me(c),
          now(),
          row.url,
          row.file,
          row.entry,
          row.kind === 'storyline' ? randomHex(16) : null,
          row.size,
          row.interactive ?? null,
          // Nhân bản giữ kết quả chấm.
          row.reading_grade ?? null,
        ],
      },
      {
        sql: `INSERT INTO library_assets (item_id, hash, name, kind, size, mime, owner_id, created_at)
              SELECT ?, hash, name, kind, size, mime, ?, ? FROM library_assets WHERE item_id = ?`,
        params: [id, me(c), now(), row.id],
      },
    ]);
  return (await sys(c).first<ItemRow>('SELECT * FROM library_items WHERE id = ?', [id]))!;
}

export const LIB_SHARE_H: Record<string, Handler> = {
  /** Mở / đóng khóa: `shared`; `set`: chủ mục cha mở khóa cả các mục con của mình. */
  async libShare(c) {
    const row = await itemOf(c, c.params.iid);
    const shared = c.body.shared === true;
    if (shared) notFresh(row);
    if (isManager(c)) {
      await notWaiting(c, row.origin_id);
      const changed = await managerShare(c, row, shared ? 'public' : 'private');
      // Khóa mục đang nằm trong giáo trình: còn "Theo giáo trình".
      const after = await sys(c).first<ItemRow>('SELECT * FROM library_items WHERE id = ?', [
        row.id,
      ]);
      return { ok: true, changed, visibility: after!.visibility };
    }
    if (!(await owns(c, row))) throw fail(403, 'forbidden', 'Chỉ chủ mục đổi khóa được.');
    await notWaiting(c, row.origin_id);
    if (row.ruled) throw fail(409, 'ruled', 'Set do Học vụ đặt: chỉ Học vụ đổi được.');
    if (row.visibility === 'curriculum')
      throw fail(409, 'curriculum', 'Mục trong giáo trình: chỉ Học vụ đổi được.');
    const L = await loadLinks(c);
    const targets = [row];
    if (shared && c.body.set === true)
      for (const o of L.children.get(row.origin_id) ?? []) {
        const k = L.rows.get(o)![0];
        if (!k.ruled && k.visibility === 'private') targets.push(k);
      }
    if (shared)
      for (const t of targets) {
        const f = await flagOf(c, t.origin_id);
        const latest = (await rowsOf(c, [t.origin_id])).get(t.origin_id)![0];
        if (f?.reject_at && f.reject_mark === markOf(latest))
          throw fail(
            409,
            'rejected',
            `"${t.title}" bị từ chối: sửa nội dung rồi mới mở khóa lại được.`,
          );
      }
    if (shared) needSource(targets);
    await checkHolders(c, targets);
    const used = await lessonCounts(c);
    for (const t of targets) await applyShare(c, t, shared, false, used.has(t.origin_id));
    return {
      ok: true,
      changed: targets.length,
      visibility: shared ? 'public' : used.has(row.origin_id) ? 'curriculum' : 'private',
    };
  },

  /** Đặt tag (chủ mục, Học vụ). */
  async libTags(c) {
    const row = await itemOf(c, c.params.iid);
    if (!(await owns(c, row)) && !isManager(c))
      throw fail(403, 'forbidden', 'Chỉ chủ mục hoặc Học vụ đặt tag.');
    if (!isManager(c)) await notWaiting(c, row.origin_id);
    const tags = cleanTags(c.body.tags);
    await sys(c).batch([
      { sql: 'DELETE FROM library_tags WHERE origin_id = ?', params: [row.origin_id] },
      ...tags.map((t) => ({
        sql: 'INSERT INTO library_tags (origin_id, tag) VALUES (?, ?)',
        params: [row.origin_id, t],
      })),
    ]);
    return { ok: true, tags };
  },

  /** Mọi tag đang dùng (gợi ý khi đặt tag). */
  async libTagList(c) {
    const rows = await sys(c).all<{ tag: string }>(
      `SELECT DISTINCT t.tag FROM library_tags t JOIN library_items i ON i.origin_id = t.origin_id
       WHERE i.deleted_at IS NULL AND (i.owner_id = ? OR i.visibility != 'private') ORDER BY t.tag`,
      [me(c)],
    );
    return rows.map((r) => r.tag);
  },

  /** Mục cha và các mục con người gọi thấy; `hidden`: số mục con đang khóa. */
  async libSetGet(c) {
    const row = await itemOf(c, c.params.iid);
    const L = await loadLinks(c);
    const p = L.parent.get(row.origin_id);
    const parent = p ? await seen(c, L, p) : null;
    const all = L.children.get(row.origin_id) ?? [];
    const kids: ItemRow[] = [];
    for (const o of all) {
      const k = await seen(c, L, o);
      if (k) kids.push(k);
    }
    const names = await userNames(
      c,
      [...kids, ...(parent ? [parent] : [])].map((r) => r.owner_id),
    );
    return {
      parent: parent ? brief(parent, names) : null,
      children: kids.map((k) => brief(k, names)),
      hidden: all.length - kids.length,
    };
  },

  /** Ghi danh sách mục con theo thứ tự (`children`: mã dòng bài). Chỉ chủ mục cha. */
  async libSetPut(c) {
    const row = await ownItem(c, c.params.iid);
    const list = Array.isArray(c.body.children)
      ? [...new Set(c.body.children.map((x) => str(x, 64)))]
      : null;
    if (!list) throw fail(400, 'set', 'Danh sách mục con không hợp lệ.');
    if (list.length > MAX_CHILDREN)
      throw fail(400, 'set', `Mỗi set tối đa ${MAX_CHILDREN} mục con.`);
    const L = await loadLinks(c);
    const found = await rowsOf(c, list);
    const kids = list.map((o) => {
      const k = found.get(o)?.[0];
      if (!k) throw fail(404, 'item', 'Không có mục này.');
      checkChild(L, row, k);
      L.rows.set(o, found.get(o)!);
      return k;
    });
    await notWaiting(c, row.origin_id);
    for (const k of kids) await sameShelf(c, row, k);
    await checkHolders(c, kids);
    for (const o of L.children.get(row.origin_id) ?? [])
      if (!list.includes(o)) await moveChild(c, L, L.rows.get(o)![0], null, 0);
    for (let i = 0; i < kids.length; i++) await moveChild(c, L, kids[i], row, i);
    return { ok: true };
  },

  /** Chọn mục cha cho một mục (`parent`: mã dòng bài, null = bỏ khỏi set). Chủ mục. */
  async libParentPut(c) {
    const row = await ownItem(c, c.params.iid);
    const want = c.body.parent ? str(c.body.parent, 64) : null;
    const L = await loadLinks(c);
    await notWaiting(c, row.origin_id);
    if (!want) {
      await moveChild(c, L, row, null, 0);
      return { ok: true };
    }
    const parent = (await rowsOf(c, [want])).get(want)?.[0];
    if (!parent) throw fail(404, 'item', 'Không có mục này.');
    checkChild(L, parent, row);
    await sameShelf(c, parent, row);
    const siblings = L.children.get(want) ?? [];
    if (!siblings.includes(row.origin_id) && siblings.length >= MAX_CHILDREN)
      throw fail(400, 'set', `Mỗi set tối đa ${MAX_CHILDREN} mục con.`);
    await checkHolders(c, [row]);
    const last = await sys(c).first<{ m: number | null }>(
      'SELECT max(pos) AS m FROM library_sets WHERE parent = ?',
      [want],
    );
    await moveChild(c, L, row, parent, (last?.m ?? -1) + 1);
    return { ok: true };
  },

  /** Xóa vào Thùng rác (mọi loại; app hỏi xác nhận kèm số buổi, số set). */
  async libItemDelete(c) {
    const row = await ownItem(c, c.params.iid);
    await trashItem(c, row);
    return { ok: true };
  },

  async libItemRestore(c) {
    const row = await ownItem(c, c.params.iid, true);
    await sys(c).run('UPDATE library_items SET deleted_at = NULL WHERE id = ?', [row.id]);
    return { ok: true };
  },

  /** Xóa hẳn: chỉ mục đã ở Thùng rác. */
  async libItemPurge(c) {
    const row = await ownItem(c, c.params.iid, true);
    if (row.deleted_at === null)
      throw fail(409, 'notTrash', 'Chỉ xóa hẳn được mục đã ở Thùng rác.');
    await purge(c, row);
    return { ok: true };
  },

  /**
   * Nhân bản mục ngoài app (bài app nhân bản ở trình soạn). Bản sao khóa, về "Của tôi" của người gọi. Mục của
   * người khác nhân bản được khi đã chia sẻ chung (khóa mở) hoặc thuộc Hệ thống.
   */
  async libItemCopy(c) {
    const row = await itemOf(c, c.params.iid);
    if (
      !(await owns(c, row)) &&
      row.visibility !== 'public' &&
      !(await flagOf(c, row.origin_id))?.system
    )
      throw fail(403, 'forbidden', 'Mục chưa chia sẻ chung, không nhân bản được.');
    if (row.kind === 'course') throw fail(400, 'kind', 'Bài app nhân bản trong app.');
    const made = await copyItem(c, row);
    return itemMeta(made, await userNames(c, [me(c)]));
  },
};

/**
 * Chuyển một mục vào Thùng rác. Mục đang nằm trong giáo trình (và không còn bản khác dùng được) thì giáo viên
 * không xóa: lesson sẽ thiếu bài.
 */
export async function trashItem(c: Ctx, row: ItemRow) {
  await notWaiting(c, row.origin_id);
  if (!isManager(c) && (await lessonCounts(c)).has(row.origin_id)) {
    const other = (await rowsOf(c, [row.origin_id]))
      .get(row.origin_id)
      ?.some((r) => r.id !== row.id && r.status === 'approved');
    if (row.status === 'approved' && !other)
      throw fail(409, 'curriculum', 'Mục đang nằm trong giáo trình: nhờ Học vụ gỡ trước khi xóa.');
  }
  if (row.kind === 'course' && editable(row)) await noOtherHolder(c, row, str(c.body.client, 64));
  await sys(c).run('UPDATE library_items SET deleted_at = ? WHERE id = ?', [now(), row.id]);
}
