// Trình duyệt, tài nguyên Hệ thống, trang Kiểm duyệt (kế hoạch Giáo trình và Kiểm duyệt, mục 2).
// - Trình duyệt ở mục cha, cả set đi theo; mục ẩn ngay. Học vụ Duyệt (kèm Công khai ngay hay không) hoặc Trả lại.
// - Kiểm duyệt phần 2 "Tài nguyên mới": mục của giáo viên, Vận hành chưa lướt (hoặc đã đổi nội dung); mặc định
//   đạt, chỉ Từ chối khi có vấn đề. Mục của người kiêm Học vụ / Admin coi như đã chấp nhận.
import { readReading } from '../../../src/core/readingKit';
import { randomHex } from '../secret';
import { can } from '../can';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { flagOf, flags, markOf, setFlag } from './libFlags';
import {
  itemMeta,
  itemOf,
  lessonCounts,
  moveStatus,
  noOtherHolder,
  sys,
  userNames,
  type ItemRow,
  notFresh,
} from './library';
import {
  applyShare,
  copyItem,
  loadLinks,
  managerShare,
  needSource,
  rowsOf,
  withLinks,
  type Links,
} from './libShare';
import { readGrades, viewOf } from './readingGrades';
import { criteriaOf } from './readingSettings';

const now = () => Date.now();
const me = (c: Ctx) => c.user!.id;

/** Mục và các mục con của nó (cả set đi theo mục cha). */
const setOf = (L: Links, origin: string) => [origin, ...(L.children.get(origin) ?? [])];

/** Đổi mã đường chiếu Storyline: đường cũ (không cần đăng nhập) hết dùng được. */
async function newTokens(c: Ctx, origins: string[]) {
  for (const o of origins)
    for (const r of await sys(c).all<{ id: string }>(
      "SELECT id FROM library_items WHERE origin_id = ? AND kind = 'storyline'",
      [o],
    ))
      await sys(c).run('UPDATE library_items SET token = ? WHERE id = ?', [randomHex(16), r.id]);
}

/** Người dùng giữ vai Học vụ / Admin trong số `ids`. */
export async function managersOf(c: Ctx, ids: string[]) {
  const out = new Set<string>();
  const list = [...new Set(ids)];
  for (let i = 0; i < list.length; i += 90) {
    const part = list.slice(i, i + 90);
    for (const u of await sys(c).all<{ id: string }>(
      `SELECT id FROM users WHERE (is_academic = 1 OR sys_admin = 1)
       AND id IN (${part.map(() => '?').join(',')})`,
      part,
    ))
      out.add(u.id);
  }
  return out;
}

/** Bản mới nhất của mọi dòng bài chưa xóa. */
async function latestRows(c: Ctx) {
  const out = new Map<string, ItemRow>();
  for (const r of await sys(c).all<ItemRow>(
    'SELECT * FROM library_items WHERE deleted_at IS NULL ORDER BY rev DESC, updated_at DESC',
  ))
    if (!out.has(r.origin_id)) out.set(r.origin_id, r);
  return out;
}

/** Ba danh sách của trang Kiểm duyệt. */
async function queue(c: Ctx) {
  const all = await flags(c);
  const rows = [...(await latestRows(c)).values()];
  const managers = await managersOf(
    c,
    rows.map((r) => r.owner_id),
  );
  const submitted: ItemRow[] = [];
  const rejected: ItemRow[] = [];
  const fresh: ItemRow[] = [];
  const L = await loadLinks(c);
  for (const r of rows) {
    // Bài mới chưa áp dụng chưa vào Kiểm duyệt.
    if (r.fresh) continue;
    const f = all.get(r.origin_id);
    if (f?.submit_state === 'wait') {
      // Mục con đi theo mục cha đang chờ.
      const p = L.parent.get(r.origin_id);
      if (!p || all.get(p)?.submit_state !== 'wait') submitted.push(r);
    } else if (!f?.system && !managers.has(r.owner_id)) {
      if (f?.reject_at) rejected.push(r);
      else if (f?.seen_mark !== markOf(r)) fresh.push(r);
    }
  }
  submitted.sort(
    (a, b) => (all.get(a.origin_id)?.submitted_at ?? 0) - (all.get(b.origin_id)?.submitted_at ?? 0),
  );
  fresh.sort((a, b) => b.updated_at - a.updated_at);
  rejected.sort(
    (a, b) => (all.get(b.origin_id)?.reject_at ?? 0) - (all.get(a.origin_id)?.reject_at ?? 0),
  );
  return { submitted, rejected, fresh, all };
}

async function describe(c: Ctx, rows: ItemRow[]) {
  const names = await userNames(
    c,
    rows.map((r) => r.owner_id),
  );
  const all = await flags(c);
  const criteria = rows.some((r) => r.kind === 'reading') ? await criteriaOf(c.env) : null;
  /** Mục Reading: cấp, thể loại và kết quả chấm cho cột của trang Kiểm duyệt. */
  const reading = (r: ItemRow) => {
    if (r.kind !== 'reading' || !criteria) return {};
    const data = readReading(r.interactive);
    const grade = readGrades(r.reading_grade).current;
    const genre = criteria.genres.find((g) => g.id === (data.genre ?? grade?.genre));
    return {
      reading: {
        level: data.bodyLevel ?? grade?.level ?? null,
        genre: genre?.name ?? grade?.genreName ?? null,
        grade: grade ? viewOf(grade, criteria, data) : null,
      },
    };
  };
  const list = rows.map((r) => ({
    ...itemMeta(r, names),
    url: r.kind === 'link' ? r.url : null,
    size: r.size,
    submittedAt: all.get(r.origin_id)?.submitted_at ?? null,
    ...reading(r),
  }));
  return withLinks(c, rows, list);
}

/** Mục người gọi (giáo viên) được trình / rút: của mình, chưa thành Hệ thống. */
async function ownSubmit(c: Ctx) {
  const row = await itemOf(c, c.params.iid);
  const f = await flagOf(c, row.origin_id);
  if (row.owner_id !== me(c) || f?.system || !can(c.principal!, 'course.author'))
    throw fail(403, 'forbidden', 'Chỉ giáo viên trình duyệt được mục của mình.');
  return { row, f };
}

async function managed(c: Ctx) {
  const row = await itemOf(c, c.params.iid);
  return { row, f: await flagOf(c, row.origin_id), L: await loadLinks(c) };
}

export const LIB_REVIEW_H: Record<string, Handler> = {
  /** Trình duyệt: mục (và mục con) ẩn ngay, chờ Học vụ. */
  async libSubmit(c) {
    const { row, f } = await ownSubmit(c);
    const L = await loadLinks(c);
    const p = L.parent.get(row.origin_id);
    if (p)
      throw fail(409, 'child', `Mục con không trình riêng. Trình ở "${L.rows.get(p)![0].title}".`);
    if (f?.submit_state === 'wait') throw fail(409, 'status', 'Mục đang chờ duyệt.');
    if (f?.reject_at) throw fail(409, 'rejected', 'Mục bị từ chối: sửa và mở khóa lại trước.');
    const set = setOf(L, row.origin_id);
    for (const o of set) {
      const latest = (await rowsOf(c, [o])).get(o)?.[0];
      if (latest) {
        notFresh(latest);
        needSource([latest]);
      }
      if (latest?.kind === 'course') await noOtherHolder(c, latest, str(c.body.client, 64));
      if (latest?.draft)
        throw fail(
          409,
          'draft',
          `"${latest.title}" còn thay đổi chưa áp dụng. Bấm "Áp dụng" hoặc "Bỏ" rồi trình duyệt.`,
        );
    }
    await setFlag(c, set, { submit_state: 'wait', submit_note: null, submitted_at: now() });
    await newTokens(c, set);
    return { ok: true, state: 'wait' };
  },

  /** Rút lại: mục dùng được như trước. */
  async libWithdraw(c) {
    const { row, f } = await ownSubmit(c);
    if (f?.submit_state !== 'wait')
      throw fail(409, 'status', 'Chỉ rút lại được mục đang chờ duyệt.');
    const L = await loadLinks(c);
    await setFlag(c, setOf(L, row.origin_id), { submit_state: null, submitted_at: null });
    return { ok: true };
  },

  /**
   * Học vụ quyết định mục đang chờ: `approve` (Duyệt, Công khai ngay), `curriculum` (Duyệt, chưa công khai),
   * `fix` (Trả lại, ghi chú bắt buộc). Duyệt thì cả set thành Hệ thống.
   */
  async libReview(c) {
    const { row, f, L } = await managed(c);
    const decision = str(c.body.decision, 20);
    const note = str(c.body.note, 2000).trim();
    if (!['approve', 'curriculum', 'fix'].includes(decision))
      throw fail(400, 'decision', 'Thiếu quyết định duyệt.');
    if (f?.submit_state !== 'wait') throw fail(409, 'status', 'Mục không ở danh sách chờ duyệt.');
    const set = setOf(L, row.origin_id);
    if (decision === 'fix') {
      if (!note) throw fail(400, 'note', 'Trả lại cần ghi chú cho người soạn.');
      await setFlag(c, set, { submit_state: 'back', submit_note: note, submitted_at: null });
      return { ok: true, state: 'back' };
    }
    const open = decision === 'approve';
    await managerShare(c, row, open ? 'public' : 'private');
    await setFlag(c, set, {
      system: 1,
      submit_state: 'approved',
      submit_note: note || null,
      submitted_at: null,
      held: open ? 0 : 1,
      released: 0,
    });
    for (const o of set)
      await sys(c).run(
        'UPDATE library_items SET reviewed_by = ?, reviewed_at = ? WHERE origin_id = ?',
        [me(c), now(), o],
      );
    return { ok: true, state: 'approved', visibility: open ? 'public' : 'private' };
  },

  /** Học vụ đưa mục của chính mình vào Hệ thống (KD-7). */
  async libSystemMark(c) {
    const { row, L } = await managed(c);
    if (row.owner_id !== me(c))
      throw fail(
        403,
        'forbidden',
        'Mục của người khác vào Hệ thống khi được duyệt hoặc đưa vào lesson.',
      );
    const p = L.parent.get(row.origin_id);
    if (p) throw fail(409, 'child', 'Đưa mục cha vào Hệ thống; mục con đi theo.');
    await setFlag(c, setOf(L, row.origin_id), { system: 1 });
    return { ok: true };
  },

  /** Nhân bản một mục vào Hệ thống để Học vụ sửa; bản gốc không đổi (KD-21). */
  async libSystemCopy(c) {
    const row = await itemOf(c, c.params.iid);
    const made = await copyItem(c, row);
    await setFlag(c, [made.origin_id], { system: 1 });
    return itemMeta(made, await userNames(c, [made.owner_id]));
  },

  /** Mục Hệ thống đã sửa bằng "Bản mới": cho lớp dùng bản này (giữ Công khai nếu mục đang công khai). */
  async libSystemApply(c) {
    const { row, f } = await managed(c);
    if (!f?.system) throw fail(409, 'status', 'Mục không phải tài nguyên Hệ thống.');
    const open = await sys(c).first(
      "SELECT 1 FROM library_items WHERE origin_id = ? AND visibility = 'public' AND deleted_at IS NULL",
      [row.origin_id],
    );
    const used = (await lessonCounts(c)).has(row.origin_id);
    await applyShare(c, row, !!open, false, used);
    if (!open && !used)
      await moveStatus(c, row, 'approved', { note: row.review_note, visibility: 'private' });
    return { ok: true };
  },

  /** Cho phép sửa (KD-22): mục không còn ở lesson nào thì rời Hệ thống, về "Của tôi" của tác giả, khóa. */
  async libRelease(c) {
    const { row, f, L } = await managed(c);
    if (!f?.system) throw fail(409, 'status', 'Mục không phải tài nguyên Hệ thống.');
    const p = L.parent.get(row.origin_id);
    if (p) throw fail(409, 'child', 'Làm ở mục cha; mục con đi theo.');
    if ((await managersOf(c, [row.owner_id])).size)
      throw fail(409, 'owner', 'Tác giả là Học vụ / Admin: sửa thẳng ở mục Hệ thống.');
    const set = setOf(L, row.origin_id);
    const used = await lessonCounts(c);
    if (set.some((o) => used.has(o)))
      throw fail(409, 'lesson', 'Mục còn nằm trong lesson. Gỡ khỏi lesson trước.');
    for (const o of set) {
      const latest = (await rowsOf(c, [o])).get(o)?.[0];
      if (!latest) continue;
      await applyShare(c, latest, false, false, false);
      await sys(c).run('UPDATE library_items SET ruled = 0 WHERE origin_id = ?', [o]);
    }
    await setFlag(c, set, { system: 0, submit_state: null, held: 0, released: 1 });
    await newTokens(c, set);
    return { ok: true };
  },

  /** Trang Kiểm duyệt. `?count=1`: chỉ số bài trình duyệt đang chờ (menu). */
  async libQueue(c) {
    const q = await queue(c);
    if (c.url.searchParams.get('count')) return { wait: q.submitted.length };
    return {
      wait: q.submitted.length,
      submitted: await describe(c, q.submitted),
      fresh: await describe(c, q.fresh),
      rejected: await describe(c, q.rejected),
    };
  },

  /**
   * Chấp nhận các mục đã thấy: `list` = `[{ originId, mark }]`. Chỉ mục còn ở danh sách mới và còn đúng dấu nội
   * dung đã thấy (mục tải lên hay đổi sau khi mở trang thì ở lại; KD-15, KD-16).
   */
  async libAccept(c) {
    const list = Array.isArray(c.body.list) ? c.body.list.slice(0, 1000) : [];
    const seen = new Map(
      list.map((x) => {
        const o = (x ?? {}) as Record<string, unknown>;
        return [str(o.originId, 64), str(o.mark, 64)] as const;
      }),
    );
    const { fresh } = await queue(c);
    let accepted = 0;
    for (const r of fresh)
      if (seen.get(r.origin_id) === markOf(r)) {
        await setFlag(c, [r.origin_id], { seen_mark: markOf(r), seen_at: now() });
        accepted++;
      }
    return { ok: true, accepted };
  },

  /** Từ chối một tài nguyên (lý do bắt buộc): khóa lại; nơi đang dùng thành Vô hiệu, không bị gỡ (KD-18). */
  async libReject(c) {
    const { row, f } = await managed(c);
    const reason = str(c.body.reason, 2000).trim();
    if (!reason) throw fail(400, 'note', 'Từ chối cần ghi lý do.');
    if (f?.system || f?.submit_state === 'wait' || (await managersOf(c, [row.owner_id])).size)
      throw fail(409, 'status', 'Chỉ từ chối được tài nguyên ở mục "Tài nguyên mới".');
    const latest = (await rowsOf(c, [row.origin_id])).get(row.origin_id)![0];
    await applyShare(c, latest, false, false, false);
    await sys(c).run('UPDATE library_items SET ruled = 0 WHERE origin_id = ?', [row.origin_id]);
    const after = (await rowsOf(c, [row.origin_id])).get(row.origin_id)![0];
    await setFlag(c, [row.origin_id], {
      reject_reason: reason,
      reject_by: me(c),
      reject_at: now(),
      reject_mark: markOf(after),
    });
    await newTokens(c, [row.origin_id]);
    return { ok: true };
  },

  /** Bỏ từ chối: dùng lại được; mục vẫn khóa. */
  async libUnreject(c) {
    const { row, f } = await managed(c);
    if (!f?.reject_at) throw fail(409, 'status', 'Mục không bị từ chối.');
    await setFlag(c, [row.origin_id], {
      reject_reason: null,
      reject_by: null,
      reject_at: null,
      reject_mark: null,
    });
    return { ok: true };
  },
};
