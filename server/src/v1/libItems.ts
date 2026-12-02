// Mục ngoài app, Mẫu của tôi, Take note, tầng "Của lớp" (mốc 12 đợt 2; SPEC §10.3, §11.4, §11.6, §16c;
// KIEN-TRUC 12.1 B1, B3; P5).
// - Mục ngoài app trong "Của tôi" (PDF, video, audio, HTML: tệp ở R2 `assets/<sha256>`; link) và bài
//   Storyline (B3: `library_items.kind = 'storyline'`, đường chiếu cô lập có mã ngẫu nhiên). Cùng luồng
//   Trình duyệt → Duyệt / Đề nghị sửa như bài app (`library.ts`).
// - Mẫu của tôi, Take note theo tài khoản ở `sys` (B1), đi theo giáo viên qua các trường.
// - "Của lớp": tệp, link riêng của một lớp ở kho trường (`class_files`); chỉ giáo viên lớp và Vận hành.
import {
  cleanPath,
  findEntry,
  htmlPaths,
  mimeOf,
  NO_ENTRY_MSG,
  SL_MAX_FILE,
  SL_MAX_FILES,
  SL_MAX_TOTAL,
  type StorylineFile,
} from '../../../src/core/storyline';
import type { ReadingData } from '../../../src/core/readingKit';
import { filesOf, nextPrev, usesDraft } from '../../../src/core/draftKit';
import type { Asset, Template } from '../../../src/core/types';
import { hex, randomHex } from '../secret';
import { can } from '../can';
import type { Ctx, Handler } from './api';
import { fail, str } from './http';
import { flagOf, setFlag } from './libFlags';
import { withFolders } from './libFolders';
import {
  checkedInteractive,
  editable,
  itemMeta,
  itemOf,
  libToR2,
  notWaiting,
  registerAsset,
  sys,
  userNames,
  type ItemKind,
  type ItemRow,
} from './library';
import { checkRev, servableFile, STALE } from './libVersion';
import { owns, withLinks } from './libShare';
import { adoptGrade } from './readingGrades';

const now = () => Date.now();
const me = (c: Ctx) => c.user!.id;
const ID = /^[\w-]{1,64}$/;
const HASH = /^[0-9a-f]{64}$/;
/** Cỡ tối đa một tệp ngoài app (PDF, video…), như một tệp Storyline. */
const FILE_MAX = SL_MAX_FILE;

/** Loại tệp ngoài app → kiểu MIME chấp nhận (theo đuôi tên tệp khi trình duyệt không báo). */
type FileKind = 'pdf' | 'video' | 'audio' | 'image';
const FILE_KINDS: Record<FileKind, (mime: string) => boolean> = {
  // Không nhận SVG (chạy được mã khi mở thẳng).
  image: (m) => ['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(m),
  pdf: (m) => m === 'application/pdf',
  video: (m) => m.startsWith('video/'),
  audio: (m) => m.startsWith('audio/'),
};
const EXT_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  html: 'text/html',
  htm: 'text/html',
};
const mimeByName = (name: string) =>
  EXT_MIME[(/\.([a-z0-9]+)$/i.exec(name)?.[1] ?? '').toLowerCase()] ?? '';

function readTitle(v: unknown) {
  const t = str(v, 200).trim();
  if (!t) throw fail(400, 'title', 'Thiếu tên.');
  return t;
}
function readUrl(v: unknown) {
  const u = str(v, 2000).trim();
  if (!/^https?:\/\/[^\s]+$/i.test(u))
    throw fail(400, 'url', 'Link phải bắt đầu bằng http:// hoặc https://.');
  return u;
}

/** Tệp đã tải lên R2 (băm, cỡ, tên) của mục ngoài app, kiểm loại. */
export async function readFile(c: Ctx, kind: keyof typeof FILE_KINDS, v: unknown) {
  const o = (v ?? {}) as Record<string, unknown>;
  const hash = str(o.hash, 64);
  const size = Number(o.size);
  const name = str(o.name, 200) || 'tep';
  if (!HASH.test(hash) || !Number.isInteger(size) || size < 0 || size > FILE_MAX)
    throw fail(400, 'file', 'Tệp không hợp lệ (tối đa 50 MB).');
  const mime = str(o.mime, 100) || mimeByName(name);
  if (!FILE_KINDS[kind](mime)) throw fail(400, 'file', 'Loại tệp không khớp loại mục.');
  if (!(await c.env.R2.head(`assets/${hash}`)))
    throw fail(422, 'blob', 'Tệp chưa tải lên xong. Thử lại.');
  return { hash, size, name, mime };
}

function readSlFiles(v: unknown): StorylineFile[] {
  if (!Array.isArray(v) || !v.length) throw fail(400, 'files', 'Bài Storyline chưa có tệp nào.');
  if (v.length > SL_MAX_FILES) throw fail(413, 'files', `Bài Storyline quá ${SL_MAX_FILES} tệp.`);
  const seen = new Set<string>();
  let total = 0;
  const out = v.map((x: unknown) => {
    const o = (x ?? {}) as Record<string, unknown>;
    const path = cleanPath(str(o.path, 1000));
    const hash = str(o.hash, 64);
    const size = Number(o.size);
    if (!path || !HASH.test(hash) || !Number.isInteger(size) || size < 0 || size > SL_MAX_FILE)
      throw fail(400, 'files', 'Danh sách tệp không hợp lệ.');
    if (seen.has(path)) throw fail(400, 'files', `Tệp "${path}" lặp lại.`);
    seen.add(path);
    total += size;
    return { path, hash, size, mime: mimeOf(path) };
  });
  if (total > SL_MAX_TOTAL) throw fail(413, 'files', 'Bài Storyline quá lớn (tối đa 500 MB).');
  return out;
}

/**
 * Gói Storyline đã tải lên: danh sách tệp (theo đường dẫn), tệp khởi chạy, tổng cỡ. `known`: bảng tệp đã kiểm
 * (bản đang sửa đã ghi); trùng thì không hỏi lại kho từng tệp.
 */
export async function readPack(c: Ctx, v: unknown, chosen?: unknown, known?: string | null) {
  const files = readSlFiles(v);
  const given = typeof chosen === 'string' ? cleanPath(chosen) : null;
  // Người tải chọn tệp khởi chạy khi gói không có tên chuẩn: phải là tệp HTML có trong gói.
  const entry =
    given && htmlPaths(files.map((f) => f.path)).includes(given)
      ? given
      : findEntry(files.map((f) => f.path));
  if (!entry) throw fail(422, 'entry', NO_ENTRY_MSG);
  const map: Record<string, Omit<StorylineFile, 'path'>> = {};
  for (const f of files) map[f.path] = { hash: f.hash, mime: f.mime, size: f.size };
  const file = JSON.stringify(map);
  if (file !== known)
    for (const h of new Set(files.map((f) => f.hash)))
      if (!(await c.env.R2.head(`assets/${h}`)))
        throw fail(422, 'blob', 'Còn tệp chưa tải lên xong. Thử tải lại bài.');
  return { file, entry, size: files.reduce((n, f) => n + f.size, 0) };
}

/** Đường chiếu bài Storyline (không cần cookie): `/api/v1/sl/<mục>/<mã>/<tệp khởi chạy>`. */
export const launchUrl = (r: Pick<ItemRow, 'id' | 'token' | 'entry'>) =>
  `/api/v1/sl/${encodeURIComponent(r.id)}/${r.token}/${(r.entry ?? '')
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;

/** Khung chiếu chạy ở gốc riêng (sandbox), không đọc được cookie hay dữ liệu của app. */
const SL_CSP =
  "sandbox allow-scripts allow-forms allow-popups allow-pointer-lock allow-modals; frame-ancestors 'self'";

/** Trả một tệp trong kho. Audio, video: trình phát cần đọc từng khúc (`Range`) để tua tới giữa tệp. */
export async function serveBlob(
  c: Ctx,
  hash: string,
  mime: string,
  extra: Record<string, string> = {},
): Promise<Response> {
  const key = `assets/${hash}`;
  const m = /^bytes=(\d*)-(\d*)$/.exec(c.req.headers.get('range') ?? '');
  const total = m ? (await c.env.R2.head(key))?.size : undefined;
  let range: { offset: number; length: number } | null = null;
  if (m && total !== undefined && (m[1] || m[2])) {
    const from = m[1] ? Number(m[1]) : Math.max(0, total - Number(m[2]));
    const to = m[1] && m[2] ? Math.min(total - 1, Number(m[2])) : total - 1;
    if (from > to || from >= total)
      return new Response(null, { status: 416, headers: { 'content-range': `bytes */${total}` } });
    range = { offset: from, length: to - from + 1 };
  }
  const obj = await c.env.R2.get(key, range ? { range } : undefined);
  if (!obj) throw fail(404, 'file', 'Không có tệp này.');
  return new Response(obj.body, {
    status: range ? 206 : 200,
    headers: {
      'content-type': mime,
      'x-content-type-options': 'nosniff',
      'cache-control': 'private, max-age=3600',
      'accept-ranges': 'bytes',
      ...(range
        ? {
            'content-range': `bytes ${range.offset}-${range.offset + range.length - 1}/${total}`,
            'content-length': String(range.length),
          }
        : {}),
      ...extra,
    },
  });
}

const fileUrl = (id: string) => `/api/v1/lib/items/${encodeURIComponent(id)}/file`;

/** Mô tả một mục cho app: thêm đường mở tệp / chiếu / link. */
function itemOut(r: ItemRow, names: Map<string, string>) {
  return {
    ...itemMeta(r, names),
    grade: r.grade ?? null,
    topic: r.topic ?? null,
    minutes: r.minutes ?? null,
    description: r.description ?? null,
    size: r.size,
    editRev: r.edit_rev ?? 0,
    url: r.kind === 'link' || r.kind === 'storyline' ? r.url : null,
    fileUrl: Object.hasOwn(FILE_KINDS, r.kind) ? fileUrl(r.id) : null,
    // HTML nguồn link: khung chiếu mở thẳng địa chỉ đó; nguồn zip, tệp lẻ: đường chiếu có mã.
    launchUrl: r.kind === 'storyline' ? (r.url ?? launchUrl(r)) : null,
    entry: r.kind === 'storyline' ? r.entry : null,
  };
}

// ---------- Mẫu của tôi ----------

interface TemplateRow {
  id: string;
  owner_id: string;
  kind: string;
  name: string;
  data: string;
  updated_at: number;
}
const TPL_KINDS = ['block', 'contentCard', 'quizCard', 'object', 'task', 'slide', 'lesson'];
/** Cỡ tối đa của một mẫu sau khi tách tài nguyên. */
const TPL_MAX = 1_500_000;

// ---------- "Của lớp" ----------

interface ClassFileRow {
  id: string;
  class_id: string;
  kind: string;
  title: string;
  url: string | null;
  hash: string | null;
  mime: string | null;
  size: number;
  by: string;
  at: number;
}
const classFileOut = (r: ClassFileRow, names: Map<string, string>, sid: string) => ({
  id: r.id,
  kind: r.kind,
  title: r.title,
  url: r.kind === 'link' ? r.url : null,
  fileUrl:
    r.kind === 'link'
      ? null
      : `/api/v1/schools/${encodeURIComponent(sid)}/classes/${encodeURIComponent(r.class_id)}/files/${encodeURIComponent(r.id)}/raw`,
  size: r.size,
  byName: names.get(r.by) ?? '',
  at: r.at,
});
async function classFileOf(c: Ctx): Promise<ClassFileRow> {
  const row = await c.db!.first<ClassFileRow>(
    'SELECT * FROM class_files WHERE id = ? AND class_id = ?',
    [c.params.fid, c.params.cid],
  );
  if (!row) throw fail(404, 'file', 'Không có tệp này.');
  return row;
}
const IMAGE = (m: string) => m.startsWith('image/');

// ---------- đường dẫn ----------

export const LIB_ITEM_H: Record<string, Handler> = {
  /** Băm nào chưa có trên R2 (để không tải lại tệp trùng). */
  async libBlobCheck(c) {
    const list = Array.isArray(c.body.hashes) ? c.body.hashes.slice(0, SL_MAX_FILES) : [];
    const missing: string[] = [];
    for (const h of new Set(list.map((x) => str(x, 64))))
      if (HASH.test(h) && !(await c.env.R2.head(`assets/${h}`))) missing.push(h);
    return { missing };
  },
  /** Tải một tệp lên (thân là dữ liệu thô); kiểm băm khớp nội dung. */
  async libBlobPut(c) {
    const hash = c.params.hash;
    if (!HASH.test(hash)) throw fail(400, 'hash', 'Mã băm không hợp lệ.');
    const len = Number(c.req.headers.get('content-length') ?? 0);
    if (len > FILE_MAX) throw fail(413, 'size', 'Tệp quá lớn (tối đa 50 MB).');
    const bytes = new Uint8Array(await c.req.arrayBuffer());
    if (bytes.length > FILE_MAX) throw fail(413, 'size', 'Tệp quá lớn (tối đa 50 MB).');
    if (hex(await crypto.subtle.digest('SHA-256', bytes)) !== hash)
      throw fail(400, 'hash', 'Nội dung tệp không khớp mã băm.');
    const key = `assets/${hash}`;
    if (!(await c.env.R2.head(key))) await c.env.R2.put(key, bytes);
    return { ok: true };
  },

  /**
   * Thêm mục ngoài app vào "Của tôi" (P5): `link` (`url`), `pdf` / `video` / `audio` / `image` (`file`: băm,
   * cỡ, tên, kiểu), `storyline` = loại HTML (`files`: tệp của gói zip hoặc một tệp HTML lẻ, `entry`: tệp khởi chạy do người tải chọn;
   hoặc `url`: trang web dán link). Tệp tải lên trước qua `/lib/blobs`.
   */
  async libItemCreate(c) {
    const kind = str(c.body.kind, 20) as ItemKind;
    const title = readTitle(c.body.title);
    const id = `it_${randomHex(8)}`;
    const base: Partial<ItemRow> = { url: null, file: null, entry: null, token: null, size: 0 };
    // Link mới của app: chưa có địa chỉ, nhập ở màn sửa (bài chưa đến ai tới khi "Thoát").
    if (kind === 'link')
      base.url = c.body.fresh === true && c.body.url === undefined ? null : readUrl(c.body.url);
    else if (Object.hasOwn(FILE_KINDS, kind)) {
      const f = await readFile(c, kind as FileKind, c.body.file);
      base.file = JSON.stringify(f);
      base.size = f.size;
      await registerAsset(c, id, f.hash, { name: f.name, kind, size: f.size, mime: f.mime });
    } else if (kind === 'storyline') {
      if (!can(c.principal!, 'course.author'))
        throw fail(403, 'forbidden', 'Chỉ giáo viên tạo bài Storyline.');
      if (c.body.url !== undefined) base.url = readUrl(c.body.url);
      else
        Object.assign(base, await readPack(c, c.body.files, c.body.entry), {
          token: randomHex(16),
        });
    } else if (kind !== 'reading' && kind !== 'maptour')
      throw fail(400, 'kind', 'Loại mục không có.');
    // Mục mới của mọi vai đều khóa (C7, C8); Học vụ / Admin đánh dấu đưa vào Hệ thống ngay khi tạo (KD-7).
    await sys(c).run(
      `INSERT INTO library_items (id, origin_id, kind, rev, title, status, owner_id, updated_at, url, file,
       entry, token, size, visibility, fresh)
       VALUES (?, ?, ?, 1, ?, 'my', ?, ?, ?, ?, ?, ?, ?, 'private', ?)`,
      [
        id,
        id,
        kind,
        title,
        me(c),
        now(),
        base.url!,
        base.file!,
        base.entry!,
        base.token!,
        base.size!,
        // App tạo để vào thẳng màn sửa: bài chưa đến ai tới khi "Thoát" (loại lưu theo bản đang sửa).
        c.body.fresh === true && usesDraft(kind) ? 1 : 0,
      ],
    );
    if (c.body.system === true && can(c.principal!, 'library.manage'))
      await setFlag(c, [id], { system: 1 });
    const row = (await sys(c).first<ItemRow>('SELECT * FROM library_items WHERE id = ?', [id]))!;
    return (await withLinks(c, [row], [itemOut(row, await userNames(c, [me(c)]))]))[0];
  },

  async libItemGet(c) {
    const row = await itemOf(c, c.params.iid);
    const out = itemOut(row, await userNames(c, [row.owner_id]));
    const linked = (await withLinks(c, [row], [out]))[0];
    // Người quản mục thấy thư mục chứa mục (đường dẫn của màn xem, màn sửa).
    return (await owns(c, row)) ? (await withFolders(c, [row], [linked]))[0] : linked;
  },

  /**
   * Đổi tên (người quản mục, mọi lúc); đổi link / tệp khi mục đang khóa. Mục Hệ thống: Học vụ đổi nội dung bất
   * cứ lúc nào, Storyline tải lại để thay thế (KD-9).
   */
  async libItemPatch(c) {
    const row = await itemOf(c, c.params.iid);
    if (!(await owns(c, row))) throw fail(403, 'forbidden', 'Bạn không có quyền với mục này.');
    await notWaiting(c, row.origin_id);
    if (row.kind === 'course') throw fail(400, 'kind', 'Bài app sửa trong trình soạn.');
    const system = !!(await flagOf(c, row.origin_id))?.system;
    // Màn sửa Audio, Video, Hình ảnh gửi tên, tệp và phần tương tác trong một lần lưu (SPEC §11.7).
    const parts = c.body.interactive !== undefined;
    const media = ['audio', 'video', 'pdf', 'image'].includes(row.kind);
    // Reading, Map tour không có tệp chính.
    if (parts && !media && row.kind !== 'reading' && row.kind !== 'maptour')
      throw fail(
        400,
        'kind',
        'Chỉ mục Audio, Video, Reading, PDF, Hình ảnh, Map tour có phần tương tác.',
      );
    const changed =
      c.body.url !== undefined || c.body.file !== undefined || c.body.files !== undefined || parts;
    if (row.kind === 'storyline' && !row.url && changed && !system)
      throw fail(400, 'kind', 'Bài HTML tải lại thành mục mới.');
    if (changed && !system && !editable(row))
      throw fail(409, 'done', 'Mục đang chia sẻ: khóa lại rồi sửa link / tệp.');
    // Đổi nội dung kèm số phiên bản thì không đè bản đã đổi nơi khác (chỉ đổi tên thì không kiểm).
    const guard = changed ? checkRev(c, row) : null;
    const title = c.body.title === undefined ? row.title : readTitle(c.body.title);
    let { url, file, size, entry, token } = row;
    if ((row.kind === 'link' || (row.kind === 'storyline' && row.url)) && c.body.url !== undefined)
      url = readUrl(c.body.url);
    if (Object.hasOwn(FILE_KINDS, row.kind) && c.body.file !== undefined) {
      const f = await readFile(c, row.kind as keyof typeof FILE_KINDS, c.body.file);
      file = JSON.stringify(f);
      size = f.size;
      await registerAsset(c, row.id, f.hash, { name: f.name, kind: row.kind, size, mime: f.mime });
    }
    if (row.kind === 'storyline' && !row.url && c.body.files !== undefined) {
      ({ file, entry, size } = await readPack(c, c.body.files, c.body.entry));
      token = randomHex(16);
    }
    const given = parts
      ? JSON.stringify(await checkedInteractive(c, row, c.body.interactive))
      : null;
    const mark =
      url !== row.url || file !== row.file || parts
        ? `m_${randomHex(8)}`
        : (row.content_mark ?? null);
    // Đổi sang tệp có nội dung khác: ảnh (ảnh bìa), script, mốc, quiz đi theo tệp cũ bị bỏ hết (SPEC §11.7;
    // app hỏi trước).
    const hashOf = (f: string | null) => (f ? (JSON.parse(f) as { hash?: string }).hash : null);
    const dropped = media && hashOf(file) !== hashOf(row.file);
    const interactive = parts ? given : dropped ? null : (row.interactive ?? null);
    const bump = changed ? 1 : 0;
    const done = await sys(c).run(
      `UPDATE library_items SET title = ?, url = ?, file = ?, size = ?, entry = ?, token = ?,
       content_mark = ?, updated_at = ?, interactive = ?, prev_files = ?, edit_rev = edit_rev + ?
       WHERE id = ? AND (? IS NULL OR edit_rev = ?)`,
      [
        title,
        url,
        file,
        size,
        entry,
        token,
        mark,
        now(),
        interactive,
        nextPrev(
          row.prev_files,
          filesOf(row.kind, row.file, row.interactive),
          filesOf(row.kind, file, interactive),
          now(),
        ),
        bump,
        row.id,
        guard,
        guard,
      ],
    );
    if (!done) throw STALE();
    if (row.kind === 'reading' && given) await adoptGrade(c, row, JSON.parse(given) as ReadingData);
    return { ok: true, editRev: (row.edit_rev ?? 0) + bump };
  },

  /** Tệp của mục ngoài app (PDF, video, audio, ảnh). */
  async libItemFile(c) {
    const row = await itemOf(c, c.params.iid);
    const f = row.file ? (JSON.parse(row.file) as { hash?: string; mime?: string }) : null;
    if (!f?.hash || row.kind === 'storyline') throw fail(404, 'file', 'Không có tệp này.');
    // `?v=<đầu mã băm>`: người đang mở bản trước vẫn nhận đúng tệp của bản đó (giữ 24 giờ).
    const want = c.url.searchParams.get('v');
    const got = want ? await servableFile(c, row, want) : null;
    return got
      ? serveBlob(c, got.hash, got.mime)
      : serveBlob(c, f.hash, f.mime ?? 'application/octet-stream');
  },

  /** Một tệp của bài Storyline (đường có mã ngẫu nhiên; khung chiếu sandbox nên không có cookie). */
  async storylineFile(c) {
    const row = await sys(c).first<ItemRow>(
      "SELECT * FROM library_items WHERE id = ? AND kind = 'storyline' AND deleted_at IS NULL",
      [c.params.slid],
    );
    if (!row || row.token !== c.params.tok) throw fail(404, 'file', 'Không có tệp này.');
    const path = cleanPath(c.params.file);
    const f = path
      ? (JSON.parse(row.file ?? '{}') as Record<string, StorylineFile>)[path]
      : undefined;
    const obj = f ? await c.env.R2.get(`assets/${f.hash}`) : null;
    if (!f || !obj) throw fail(404, 'file', 'Không có tệp này.');
    return new Response(obj.body, {
      headers: {
        'content-type': f.mime,
        'content-security-policy': SL_CSP,
        // Khung sandbox có gốc rỗng: tệp đọc bằng XHR / fetch cần cho phép mọi gốc (đường đã có mã).
        'access-control-allow-origin': '*',
        'x-content-type-options': 'nosniff',
        'cache-control': 'private, max-age=3600',
      },
    });
  },

  // ----- Mẫu của tôi (theo tài khoản, B1) -----

  async myTemplates(c) {
    const rows = await sys(c).all<TemplateRow>(
      'SELECT * FROM user_templates WHERE owner_id = ? ORDER BY updated_at',
      [me(c)],
    );
    return rows.map((r) => ({
      scope: 'teacher',
      ownerId: r.owner_id,
      ownerName: c.user!.name,
      mine: true,
      template: JSON.parse(r.data) as Template,
    }));
  },
  async myTemplatePut(c) {
    const id = c.params.tid;
    const tpl = c.body.template as Template | undefined;
    if (!tpl || typeof tpl !== 'object' || tpl.id !== id || !ID.test(id))
      throw fail(400, 'template', 'Mẫu không hợp lệ (thiếu mã hoặc mã không khớp).');
    if (!TPL_KINDS.includes(String(tpl.kind)) || typeof tpl.name !== 'string')
      throw fail(400, 'template', 'Mẫu không hợp lệ (loại hoặc tên).');
    const old = await sys(c).first<TemplateRow>('SELECT * FROM user_templates WHERE id = ?', [id]);
    if (old && old.owner_id !== me(c))
      throw fail(403, 'forbidden', 'Mẫu này của người khác; bạn không sửa được.');
    let data: Template = tpl;
    if (tpl.assets && typeof tpl.assets === 'object') {
      const { lib } = await libToR2(c, tpl.assets as Record<string, Asset>, `tpl:${id}`);
      data = { ...tpl, assets: lib };
    }
    const text = JSON.stringify(data);
    if (text.length > TPL_MAX) throw fail(413, 'size', 'Mẫu quá lớn để lưu lên máy chủ.');
    await sys(c).run(
      `INSERT INTO user_templates (id, owner_id, kind, name, tags, version, data, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET kind = excluded.kind, name = excluded.name, tags = excluded.tags,
       version = excluded.version, data = excluded.data, updated_at = excluded.updated_at`,
      [
        id,
        me(c),
        String(tpl.kind),
        tpl.name.slice(0, 200),
        JSON.stringify(tpl.tags ?? []),
        Number(tpl.version) || 1,
        text,
        now(),
      ],
    );
    return { ok: true, scope: 'teacher', template: data };
  },
  async myTemplateDelete(c) {
    const n = await sys(c).run('DELETE FROM user_templates WHERE id = ? AND owner_id = ?', [
      c.params.tid,
      me(c),
    ]);
    if (!n) throw fail(404, 'template', 'Không có mẫu này.');
    return { ok: true };
  },

  // ----- Take note (theo tài khoản, B1): không có đường đọc note của người khác -----

  async myNoteGet(c) {
    const row = await sys(c).first<{ data: string }>(
      'SELECT data FROM user_notes WHERE user_id = ? AND course_origin = ?',
      [me(c), c.params.crid],
    );
    return { lessons: row ? (JSON.parse(row.data) as Record<string, string>) : {} };
  },
  async myNotePut(c) {
    const lesson = str(c.body.lesson, 64);
    if (!ID.test(lesson)) throw fail(400, 'lesson', 'Thiếu mã layer bài học.');
    const body = str(c.body.body, 100_000);
    const row = await sys(c).first<{ data: string }>(
      'SELECT data FROM user_notes WHERE user_id = ? AND course_origin = ?',
      [me(c), c.params.crid],
    );
    const lessons = row ? (JSON.parse(row.data) as Record<string, string>) : {};
    if (body) lessons[lesson] = body;
    else delete lessons[lesson];
    if (!Object.keys(lessons).length)
      await sys(c).run('DELETE FROM user_notes WHERE user_id = ? AND course_origin = ?', [
        me(c),
        c.params.crid,
      ]);
    else
      await sys(c).run(
        `INSERT INTO user_notes (user_id, course_origin, data, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id, course_origin) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
        [me(c), c.params.crid, JSON.stringify(lessons), now()],
      );
    return { ok: true };
  },

  // ----- "Của lớp" (kho trường): giáo viên của lớp (L, B) và Vận hành -----

  async classFiles(c) {
    const rows = await c.db!.all<ClassFileRow>(
      'SELECT * FROM class_files WHERE class_id = ? ORDER BY at DESC',
      [c.params.cid],
    );
    const names = await userNames(
      c,
      rows.map((r) => r.by),
    );
    return rows.map((r) => classFileOut(r, names, c.school!.id));
  },
  /** Thêm tệp (ảnh, PDF, video, audio; đã tải lên `/lib/blobs`) hoặc link cho lớp. */
  async classFileAdd(c) {
    const cls = await c.db!.first('SELECT id FROM classes WHERE id = ?', [c.params.cid]);
    if (!cls) throw fail(404, 'class', 'Không có lớp này.');
    const kind = str(c.body.kind, 20);
    const title = readTitle(c.body.title);
    let url: string | null = null;
    let f: { hash: string; size: number; mime: string } | null = null;
    if (kind === 'link') url = readUrl(c.body.url);
    else if (kind === 'image' || kind === 'pdf' || kind === 'video' || kind === 'audio') {
      const o = (c.body.file ?? {}) as Record<string, unknown>;
      const name = str(o.name, 200);
      const mime = str(o.mime, 100) || mimeByName(name);
      const ok = kind === 'image' ? IMAGE(mime) : FILE_KINDS[kind](mime);
      if (!ok) throw fail(400, 'file', 'Loại tệp không khớp.');
      const hash = str(o.hash, 64);
      const size = Number(o.size);
      if (!HASH.test(hash) || !Number.isInteger(size) || size < 0 || size > FILE_MAX)
        throw fail(400, 'file', 'Tệp không hợp lệ (tối đa 50 MB).');
      if (!(await c.env.R2.head(`assets/${hash}`)))
        throw fail(422, 'blob', 'Tệp chưa tải lên xong. Thử lại.');
      f = { hash, size, mime };
    } else throw fail(400, 'kind', 'Loại tệp không có.');
    const row: ClassFileRow = {
      id: `cf_${randomHex(6)}`,
      class_id: c.params.cid,
      kind,
      title,
      url,
      hash: f?.hash ?? null,
      mime: f?.mime ?? null,
      size: f?.size ?? 0,
      by: me(c),
      at: now(),
    };
    await c.db!.run(
      `INSERT INTO class_files (id, class_id, kind, title, url, hash, mime, size, by, at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        row.id,
        row.class_id,
        row.kind,
        row.title,
        row.url,
        row.hash,
        row.mime,
        row.size,
        row.by,
        row.at,
      ],
    );
    return classFileOut(row, await userNames(c, [me(c)]), c.school!.id);
  },
  /** Xóa tệp của lớp (app hỏi xác nhận). */
  async classFileDelete(c) {
    const row = await classFileOf(c);
    await c.db!.run('DELETE FROM class_files WHERE id = ?', [row.id]);
    return { ok: true };
  },
  async classFileRaw(c) {
    const row = await classFileOf(c);
    const obj = row.hash ? await c.env.R2.get(`assets/${row.hash}`) : null;
    if (!obj) throw fail(404, 'file', 'Không có tệp này.');
    return new Response(obj.body, {
      headers: {
        'content-type': row.mime ?? 'application/octet-stream',
        'x-content-type-options': 'nosniff',
        'cache-control': 'private, max-age=3600',
      },
    });
  },
};
