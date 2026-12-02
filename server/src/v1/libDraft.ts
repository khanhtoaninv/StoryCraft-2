// Bản đang sửa của một tài nguyên (SPEC §11.8 "Vận hành: lưu, bản đang sửa và bản đang dùng"): người sửa đọc,
// ghi, "Áp dụng", "Bỏ". Chỉ loại đã chuyển (`draftKit.DRAFT_KINDS`); người khác chỉ thấy bản đang dùng.
// "Lưu thành bản sao" dùng nhân bản mục (`libItemCopy`) rồi ghi bản đang sửa vào mục mới.
import {
  checkDraftData,
  filesOf,
  isWebKind,
  isWebUrl,
  nextPrev,
  usesDraft,
  type FileRef,
} from '../../../src/core/draftKit';
import type { AudioImage } from '../../../src/core/audioKit';
import { randomHex } from '../secret';
import type { Ctx, Handler } from './api';
import { canEdit, editItem, fileViews, services, type FileInfo } from './audio';
import { fail, str } from './http';
import {
  checkedInteractive,
  itemOf,
  notWaiting,
  purge,
  registerAsset,
  sys,
  type ItemRow,
} from './library';
import { launchUrl, readFile, readPack } from './libItems';
import { owns } from './libShare';
import { STALE } from './libVersion';

/** Gói HTML trong bản đang sửa: bảng tệp (cột `file` của mục), tệp khởi chạy, tổng cỡ. */
interface PackDraft {
  file: string;
  entry: string;
  size: number;
}

/**
 * Nội dung cột `draft`: chỉ ghi phần đã khác bản đang dùng. `file: null` = đã gỡ tệp chính (Video, Hình ảnh).
 * Link, HTML: `url` (có thể chưa đủ), `pack` (gói mới thay gói đang dùng).
 */
interface Draft {
  title?: string;
  file?: FileInfo | null;
  interactive?: unknown;
  url?: string;
  pack?: PackDraft;
}

const draftOf = (row: ItemRow): Draft | null =>
  row.draft ? (JSON.parse(row.draft) as Draft) : null;
const hashOf = (f: FileInfo | null) => f?.hash ?? null;
const liveFile = (row: ItemRow) => (row.file ? (JSON.parse(row.file) as FileInfo) : null);
/** Phần tương tác của mục chưa soạn gì. */
const blank = (kind: string): unknown => (kind === 'image' ? { v: 1, pins: [] } : { v: 1 });
const parsed = (kind: string, raw: string | null | undefined) =>
  raw ? (JSON.parse(raw) as unknown) : blank(kind);

/** Phần tương tác ở dạng chuẩn để so hai bản (rỗng hoặc hỏng thì coi như chưa có gì). */
function canon(kind: string, v: unknown) {
  const checked = checkDraftData(kind, v);
  return JSON.stringify(checked.ok ? checked.value : blank(kind));
}

async function draftItem(c: Ctx): Promise<ItemRow> {
  const first = await itemOf(c, c.params.iid);
  if (isWebKind(first.kind)) {
    // Link, HTML không có tệp chính nên không qua `editItem` (chỉ dành cho mục có phần tương tác).
    if (!(await owns(c, first))) throw fail(403, 'forbidden', 'Bạn không có quyền với mục này.');
    await notWaiting(c, first.origin_id);
    const why = await canEdit(c, first);
    if (why) throw fail(409, 'done', why);
    return first;
  }
  const row = await editItem(c);
  if (!usesDraft(row.kind) || !row.file)
    throw fail(400, 'kind', 'Loại này chưa lưu theo bản đang sửa.');
  return row;
}

/** Địa chỉ của bản đang sửa: bản chưa đủ (trống, sai dạng) vẫn nhận, chỉ cắt cỡ. */
const draftUrl = (v: unknown) => str(v, 2000).trim();

/** Bản người sửa đang thấy của Link, HTML. */
function webMerged(row: ItemRow) {
  const d = draftOf(row);
  const url = d?.url ?? row.url ?? '';
  const pack =
    d?.pack ??
    (row.url || !row.file ? null : { file: row.file, entry: row.entry ?? '', size: row.size });
  const count = pack ? Object.keys(JSON.parse(pack.file) as object).length : 0;
  return {
    title: d?.title ?? row.title,
    url,
    pack,
    count,
    packChanged: !!d?.pack,
  };
}

/** Số phiên bản app gửi, bắt buộc với bản đang sửa. */
function rev(c: Ctx, row: ItemRow) {
  if (c.body.editRev !== (row.edit_rev ?? 0)) throw STALE();
  return row.edit_rev ?? 0;
}

/** Còn gì chờ áp dụng: bản đang sửa, hoặc bài mới chưa áp dụng lần nào. */
const waiting = (row: ItemRow) => !!row.draft || !!row.fresh;

/** Bản đang sửa đặt lên bản đang dùng: thứ người sửa đang thấy. Đổi tệp mà chưa ghi phần tương tác thì bỏ hết. */
function merged(row: ItemRow) {
  const d = draftOf(row);
  const live = liveFile(row)!;
  const file = d?.file === undefined ? live : d.file;
  const swapped = hashOf(file) !== hashOf(live);
  const interactive =
    d?.interactive !== undefined
      ? d.interactive
      : swapped
        ? blank(row.kind)
        : parsed(row.kind, row.interactive);
  return { title: d?.title ?? row.title, file, swapped, interactive };
}

export const LIB_DRAFT_H: Record<string, Handler> = {
  /** Bản người sửa đang thấy (bản đang sửa, chưa có thì bản đang dùng). */
  async libDraftGet(c) {
    const row = await draftItem(c);
    if (isWebKind(row.kind)) {
      const w = webMerged(row);
      return {
        id: row.id,
        title: w.title,
        liveTitle: row.title,
        canEdit: true,
        editReason: null,
        services: await services(c),
        updatedAt: row.updated_at,
        editRev: row.edit_rev ?? 0,
        pending: waiting(row),
        ...(row.fresh ? { fresh: true } : {}),
        kind: row.kind,
        url: w.url,
        /** HTML nguồn gói (zip, tệp lẻ), không phải trang dán link. */
        packed: row.kind === 'storyline' && !row.url,
        pack: w.pack
          ? {
              count: w.count,
              entry: w.pack.entry,
              size: w.pack.size,
              changed: w.packChanged,
              // Gói mới chưa áp dụng: app giữ danh sách để Hoàn tác, gửi lại đúng gói.
              ...(w.packChanged
                ? {
                    files: Object.entries(
                      JSON.parse(w.pack.file) as Record<
                        string,
                        { hash: string; mime: string; size: number }
                      >,
                    ).map(([path, f]) => ({ path, ...f })),
                  }
                : {}),
            }
          : null,
        /** Đường chiếu bản đang dùng (xem thử khi gói chưa đổi). */
        launchUrl: row.kind === 'storyline' && !row.url ? launchUrl(row) : null,
      };
    }
    const m = merged(row);
    const checked = checkDraftData(row.kind, m.interactive);
    const data = (checked.ok ? checked.value : blank(row.kind)) as object;
    const image =
      (data as { cover?: AudioImage; image?: AudioImage }).cover ??
      (data as { image?: AudioImage }).image ??
      null;
    const view = m.file ? fileViews(c, m.file, image) : { media: null, imageUrl: null };
    return {
      id: row.id,
      title: m.title,
      liveTitle: row.title,
      canEdit: true,
      editReason: null,
      services: await services(c),
      updatedAt: row.updated_at,
      editRev: row.edit_rev ?? 0,
      pending: waiting(row),
      ...(row.fresh ? { fresh: true } : {}),
      [row.kind]: view.media,
      imageUrl: view.imageUrl,
      /** Tệp của bản này: app gửi lại khi ghi nếu khác bản đang dùng. */
      file: m.file,
      data,
    };
  },

  /**
   * Ghi bản đang sửa (app gửi trọn trạng thái: `title`, `file`, `data`). Nhận mục chưa đủ; vẫn kiểm dạng, cỡ,
   * tệp đã tải lên. Trùng bản đang dùng thì không còn gì chờ.
   */
  async libDraftPut(c) {
    const row = await draftItem(c);
    const guard = rev(c, row);
    if (isWebKind(row.kind)) {
      const old = draftOf(row);
      const draft: Draft = {};
      if (c.body.title !== undefined) {
        const title = str(c.body.title, 200).trim();
        if (!title) throw fail(400, 'title', 'Thiếu tên.');
        if (title !== row.title) draft.title = title;
      }
      // Địa chỉ: gói HTML không có địa chỉ; trang dán link và Link thì nhận cả bản chưa đủ.
      if (c.body.url !== undefined && (row.kind === 'link' || row.url)) {
        const url = draftUrl(c.body.url);
        if (url !== (row.url ?? '')) draft.url = url;
      }
      if (row.kind === 'storyline' && !row.url) {
        const sent = c.body.pack as { files?: unknown; entry?: unknown } | undefined | null;
        if (sent) {
          const pack = await readPack(c, sent.files, sent.entry, old?.pack?.file);
          // Trùng bản đang dùng thì không có gì đổi.
          if (pack.file !== row.file || pack.entry !== row.entry) draft.pack = pack;
        } else if (c.body.pack === undefined && old?.pack) draft.pack = old.pack;
      }
      const changed = Object.keys(draft).length > 0;
      const done = await sys(c).run(
        'UPDATE library_items SET draft = ?, edit_rev = edit_rev + 1 WHERE id = ? AND edit_rev = ?',
        [changed ? JSON.stringify(draft) : null, row.id, guard],
      );
      if (!done) throw STALE();
      return { ok: true, editRev: guard + 1, pending: changed || !!row.fresh };
    }
    const live = liveFile(row)!;
    const draft: Draft = {};
    if (c.body.title !== undefined) {
      const title = str(c.body.title, 200).trim();
      if (!title) throw fail(400, 'title', 'Thiếu tên.');
      if (title !== row.title) draft.title = title;
    }
    let file: FileInfo | null = live;
    if (c.body.file === null && (row.kind === 'video' || row.kind === 'image')) {
      // Gỡ video, gỡ ảnh duy nhất: bản đang sửa không có tệp, chưa áp dụng được.
      file = null;
      draft.file = null;
    } else if (c.body.file !== undefined && c.body.file !== null) {
      const sent = c.body.file as { hash?: unknown };
      if (sent.hash !== live.hash) {
        file = await readFile(c, row.kind as 'audio', c.body.file);
        draft.file = file;
      }
    }
    if (c.body.data !== undefined) {
      const checked = checkDraftData(row.kind, c.body.data ?? blank(row.kind));
      if (!checked.ok) throw fail(422, 'invalid', checked.error);
      const swapped = hashOf(file) !== hashOf(live);
      const before = swapped ? null : canon(row.kind, parsed(row.kind, row.interactive));
      if (
        JSON.stringify(checked.value) !== (before ?? canon(row.kind, blank(row.kind))) ||
        swapped
      ) {
        for (const f of filesOf(row.kind, null, JSON.stringify(checked.value)))
          if (!(await c.env.R2.head(`assets/${f.hash}`)))
            throw fail(422, 'blob', 'Tệp chưa tải lên xong. Thử lại.');
        draft.interactive = checked.value;
      }
    }
    const changed = Object.keys(draft).length > 0;
    const done = await sys(c).run(
      'UPDATE library_items SET draft = ?, edit_rev = edit_rev + 1 WHERE id = ? AND edit_rev = ?',
      [changed ? JSON.stringify(draft) : null, row.id, guard],
    );
    if (!done) throw STALE();
    return { ok: true, editRev: guard + 1, pending: changed || !!row.fresh };
  },

  /**
   * "Áp dụng": bản đang sửa thành bản đang dùng, kiểm đủ như khi lưu thẳng. Không còn gì chờ thì không làm gì
   * (gọi lại không áp hai lần).
   */
  async libDraftApply(c) {
    const row = await draftItem(c);
    if (!waiting(row)) return { ok: true, editRev: row.edit_rev ?? 0, applied: false };
    const guard = rev(c, row);
    if (isWebKind(row.kind)) {
      const w = webMerged(row);
      const hasUrl = row.kind === 'link' || !!row.url;
      if (hasUrl && !isWebUrl(w.url))
        throw fail(422, 'invalid', 'Link phải bắt đầu bằng http:// hoặc https://.');
      const url = hasUrl ? w.url.trim() : null;
      const swap = row.kind === 'storyline' && !row.url ? draftOf(row)?.pack : undefined;
      const file = swap ? swap.file : row.file;
      const before = filesOf(row.kind, row.file, null);
      const after = filesOf(row.kind, file, null);
      const same = (url ?? null) === (row.url ?? null) && !swap;
      const done = await sys(c).run(
        `UPDATE library_items SET title = ?, url = ?, file = ?, entry = ?, size = ?, token = ?, content_mark = ?,
         updated_at = ?, prev_files = ?, draft = NULL, fresh = 0, edit_rev = edit_rev + 1
         WHERE id = ? AND edit_rev = ?`,
        [
          w.title,
          url,
          file,
          swap ? swap.entry : row.entry,
          swap ? swap.size : row.size,
          // Gói mới: đường chiếu mới, đường cũ hết hiệu lực.
          swap ? randomHex(16) : row.token,
          // Chỉ đổi tên thì không hiện lại ở Kiểm duyệt.
          same ? (row.content_mark ?? null) : `m_${randomHex(8)}`,
          Date.now(),
          nextPrev(row.prev_files, before, after, Date.now()),
          row.id,
          guard,
        ],
      );
      if (!done) throw STALE();
      return { ok: true, editRev: guard + 1, applied: true };
    }
    const m = merged(row);
    if (!m.file)
      throw fail(
        422,
        'invalid',
        row.kind === 'image'
          ? 'Ảnh 1 chưa có tệp ảnh: tải ảnh lên rồi mới áp dụng được.'
          : 'Chưa có video: tải video lên rồi mới áp dụng được.',
      );
    const checked = await checkedInteractive(c, row, m.interactive);
    const same =
      !m.swapped && canon(row.kind, parsed(row.kind, row.interactive)) === JSON.stringify(checked);
    const interactive = same ? (row.interactive ?? null) : JSON.stringify(checked);
    const file = m.swapped ? JSON.stringify(m.file) : row.file!;
    const { hash, name, size, mime } = m.file;
    if (m.swapped) await registerAsset(c, row.id, hash, { name, kind: row.kind, size, mime });
    const before: FileRef[] = filesOf(row.kind, row.file, row.interactive);
    const done = await sys(c).run(
      `UPDATE library_items SET title = ?, file = ?, size = ?, interactive = ?, content_mark = ?,
       updated_at = ?, prev_files = ?, draft = NULL, fresh = 0, edit_rev = edit_rev + 1
       WHERE id = ? AND edit_rev = ?`,
      [
        m.title,
        file,
        m.swapped ? m.file.size : row.size,
        interactive,
        // Chỉ đổi tên thì không hiện lại ở Kiểm duyệt.
        same ? (row.content_mark ?? null) : `m_${randomHex(8)}`,
        Date.now(),
        nextPrev(row.prev_files, before, filesOf(row.kind, file, interactive), Date.now()),
        row.id,
        guard,
      ],
    );
    if (!done) throw STALE();
    return { ok: true, editRev: guard + 1, applied: true };
  },

  /** "Bỏ": xóa bản đang sửa; bài mới chưa áp dụng thì xóa hẳn bài (app hỏi trước). */
  async libDraftDrop(c) {
    const row = await draftItem(c);
    if (!waiting(row)) return { ok: true, editRev: row.edit_rev ?? 0 };
    const guard = rev(c, row);
    if (row.fresh) {
      await purge(c, row);
      return { ok: true, editRev: guard, removed: true };
    }
    const done = await sys(c).run(
      'UPDATE library_items SET draft = NULL, edit_rev = edit_rev + 1 WHERE id = ? AND edit_rev = ?',
      [row.id, guard],
    );
    if (!done) throw STALE();
    return { ok: true, editRev: guard + 1 };
  },
};
