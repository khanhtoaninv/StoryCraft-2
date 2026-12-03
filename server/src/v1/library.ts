// Thư viện chung và "Của tôi" (mốc 12 đợt 2; KIEN-TRUC.md 12.1, 12.2, B1–B4; SPEC §11.3). Thay bài giảng
// theo trường của mốc 11 (`courses.ts` cũ): mọi bài và mục nằm ở D1 `sys`, đi theo tài khoản qua các trường.
// - Bài app: nội dung = bản chụp R2 `library/<origin>/<bài>/<seq>.json` (ở `snap_seq`) + các gói
//   `course_packs` có `seq` lớn hơn (như KIEN-TRUC 5.2). Khóa sửa `CourseLock` đặt tên theo `origin_id` (B4).
// - Vòng đời (§11.3 bản 3.0): `my` (Của tôi, sửa được) → Trình duyệt → `pending` (khóa) → Học vụ Duyệt →
//   `approved` (trong thư viện chung, khóa) hoặc Đề nghị sửa (kèm ghi chú) → `needs_fix` (sửa được, lớp của
//   chủ bài vẫn dùng) → Trình lại. Bài đã duyệt muốn sửa thì "Bản mới" (`rev + 1`, cùng `origin_id`); duyệt
//   bản mới thì thư viện dùng bản mới, buổi cũ giữ `rev` đã dùng.
// - Tài nguyên `data:` tách ra R2 `assets/<sha256>`, ghi `library_assets` (B2): ai đọc được mục thì đọc được
//   tài nguyên của mục.
// Ai đọc được mục: xem `mayRead`. Chia sẻ bằng khóa, tag, set, Thùng rác của mọi loại mục: `libShare.ts`.
// Trình duyệt, Hệ thống, Kiểm duyệt: `libReview.ts`, trạng thái ở `libFlags.ts`.
import { applyPatches, enablePatches, type Patch } from 'immer';
import { assetBytes } from '../../../src/core/assetHash';
import { checkInteractive, readInteractive, type AudioImage } from '../../../src/core/audioKit';
import { checkVideo, readVideo } from '../../../src/core/videoKit';
import { checkPdf, pdfFiles } from '../../../src/core/pdfKit';
import { PIN_VIDEO_MAX } from '../../../src/core/imageKit';
import { checkStored, storedFiles, type StoredImage } from '../../../src/core/imageSet';
import { checkTour, tourFiles, type MapTour } from '../../../src/core/mapTourKit';
import { checkReading, readingFiles } from '../../../src/core/readingKit';
import { allEntries, normalizeData } from '../../../src/core/curriculumData';
import { DONE_MSG, markDone, nextRev, unlockDone } from '../../../src/core/courseLife';
import type { Asset, Course } from '../../../src/core/types';
import { validateWith } from '../../../src/core/validateRules';
import { can } from '../can';
import { lockOf, type Holder } from '../courseLock';
import check from '../gen/courseCheck.js';
import { hex, randomHex } from '../secret';
import { d1Store, type Store } from '../sysStore';
import { schoolDb } from '../schoolDb';
import { schoolsUsing } from '../schoolRefs';
import type { Ctx, Handler } from './api';
import { fail, json, str } from './http';
import { disabledOf, flagOf, flags, markOf, opened } from './libFlags';
import { withFolders } from './libFolders';
import { managerShare, owns, trashItem, withLinks } from './libShare';
import { reachOrigins, refCounts, taughtRefs, VISIBILITIES, type Visibility } from './visibility';

enablePatches();

export const SNAP_EVERY = 50;
export const TRASH_DAYS = 30;
const DAY = 24 * 60 * 60_000;
const now = () => Date.now();

export type LibStatus = 'my' | 'pending' | 'needs_fix' | 'approved';
export const ITEM_KINDS = [
  'course',
  'storyline',
  'audio',
  'image',
  'video',
  'pdf',
  'link',
  'reading',
  'maptour',
] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export interface ItemRow {
  id: string;
  origin_id: string;
  kind: ItemKind;
  rev: number;
  title: string;
  status: LibStatus;
  owner_id: string;
  r2_key: string | null;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: number | null;
  submitted_at: number | null;
  updated_at: number;
  last_seq: number;
  snap_seq: number;
  from_id: string | null;
  deleted_at: number | null;
  ratio: string;
  edit_client: string | null;
  streak_from: number;
  url: string | null;
  file: string | null;
  entry: string | null;
  token: string | null;
  size: number;
  /** Thông tin mô tả (S1b): khối, chủ đề, thời lượng (phút), mô tả. */
  grade?: string | null;
  topic?: string | null;
  minutes?: number | null;
  description?: string | null;
  /** Bản 3.2 D1: chế độ hiển thị; chủ bài đã trình duyệt công khai, chờ Học vụ. */
  visibility: Visibility;
  pending_public: number;
  /** Học vụ đã đặt khóa cho set chứa mục. */
  ruled: number;
  /** Dấu nội dung (`libFlags.markOf`). */
  content_mark?: string | null;
  /** Phần tương tác của mục Audio (SPEC §11.7), JSON. */
  interactive?: string | null;
  /** Kết quả chấm bài đọc (`readingGrades.ts`), JSON. */
  reading_grade?: string | null;
  /** Bản đang sửa, chưa áp dụng (`libDraft.ts`), JSON. */
  draft?: string | null;
  /** Số phiên bản nội dung: ghi nội dung hoặc bản đang sửa thì tăng. */
  edit_rev?: number;
  /** 1: bài mới chưa áp dụng lần nào, chưa đến ai ngoài người tạo (§11.8). */
  fresh?: number;
  /** Tệp vừa bị thay, còn đọc được tới hạn (`draftKit.ts`), JSON. */
  prev_files?: string | null;
}

const MSG = {
  item: 'Không có mục này.',
  trash: 'Bài đang ở Thùng rác. Khôi phục trước khi sửa.',
  lock: (name: string) => `${name} đang sửa bài này.`,
  seq: 'Bài trên máy chủ đã đổi. Tải lại bản mới.',
  invalid: (e: string) => `Dữ liệu bài không hợp lệ: ${e}`,
  locked:
    'Bài đang chờ duyệt hoặc đã duyệt nên bị khóa. Chờ duyệt thì "Rút lại"; đã duyệt thì tạo "Bản mới".',
  status:
    'Trạng thái bài đổi bằng nút "Trình duyệt" / "Rút lại" (và Học vụ duyệt), không qua gói sửa bài.',
  owner: 'Bạn không có quyền với mục này.',
  waiting: 'Mục đang chờ duyệt: rút lại rồi mới đổi được.',
};

export const sys = (c: Ctx): Store => d1Store(c.env.SYS);
const me = (c: Ctx) => c.user!.id;

/** Học vụ hoặc Admin (duyệt bài, quản thư viện chung; bảng 12.4 hàng 2). */
export const isManager = (c: Ctx) => can(c.principal!, 'library.manage');
/** Mục sửa được (nội dung bài app mở khóa). */
export const editable = (r: Pick<ItemRow, 'status'>) =>
  r.status === 'my' || r.status === 'needs_fix';

/**
 * Người gọi đọc được mục này không. Chủ mục (trừ mục đã thành Hệ thống); Học vụ / Admin mọi mục; người lớn khi
 * mục Công khai hoặc nằm trong giáo trình của lớp mình; người dạy buổi đã thêm mục. Mục đang chờ duyệt, bị từ
 * chối hay Vô hiệu thì người khác không đọc được (`libFlags.ts`; tác giả vẫn xem được mục của mình).
 */
export async function mayRead(
  c: Ctx,
  r: ItemRow,
  /** `sessions: false`: không tính quyền đọc nhờ buổi dạy (danh sách thư viện, thêm vào buổi khác). */
  opts: { sessions?: boolean } = {},
): Promise<boolean> {
  const f = await flagOf(c, r.origin_id);
  if (r.owner_id === me(c) && !f?.system) return true;
  if (r.deleted_at !== null) return false;
  if (isManager(c)) return true;
  if (f && (f.reject_at || f.submit_state === 'wait')) return r.owner_id === me(c);
  if (r.status === 'approved') {
    if (r.visibility === 'public') return true;
    if (r.visibility === 'curriculum' && (await reachOrigins(c)).has(r.origin_id)) return true;
  }
  if (opts.sessions === false) return false;
  const how = (await taughtRefs(c)).get(r.id);
  return !!how && !disabledOf(f, how === 'lesson');
}
/** Chủ mục có quyền soạn; mục Hệ thống thì chỉ Học vụ / Admin. */
async function mayOwn(c: Ctx, r: ItemRow) {
  if ((await flagOf(c, r.origin_id))?.system) return isManager(c);
  return r.owner_id === me(c) && can(c.principal!, 'course.author', { ownerId: r.owner_id });
}
/** Mục đang chờ duyệt thì không ai sửa (C5). */
export async function notWaiting(c: Ctx, origin: string) {
  if ((await flagOf(c, origin))?.submit_state === 'wait') throw fail(409, 'waiting', MSG.waiting);
}

export async function itemOf(
  c: Ctx,
  id: string,
  opts: { deleted?: boolean; own?: boolean } = {},
): Promise<ItemRow> {
  const row = await sys(c).first<ItemRow>('SELECT * FROM library_items WHERE id = ?', [id]);
  if (!row || (row.deleted_at !== null && !opts.deleted)) throw fail(404, 'item', MSG.item);
  // Thùng rác của mục Hệ thống do Học vụ, Admin quản (khôi phục, xóa hẳn); `mayRead` chỉ cho chủ mục.
  const binned =
    row.deleted_at !== null && isManager(c) && !!(await flagOf(c, row.origin_id))?.system;
  if (!binned && !(await mayRead(c, row))) throw fail(404, 'item', MSG.item);
  if (opts.own && !(await mayOwn(c, row))) throw fail(403, 'forbidden', MSG.owner);
  return row;
}
const courseOf = async (c: Ctx, opts: { deleted?: boolean; own?: boolean } = {}) => {
  const row = await itemOf(c, c.params.crid, opts);
  if (row.kind !== 'course') throw fail(404, 'item', MSG.item);
  return row;
};

export async function userNames(c: Ctx, ids: (string | null | undefined)[]) {
  const list = [...new Set(ids.filter((x): x is string => !!x))];
  const names = new Map<string, string>();
  if (!list.length) return names;
  const res = await c.env.SYS.prepare(
    `SELECT id, name FROM users WHERE id IN (${list.map(() => '?').join(',')})`,
  )
    .bind(...list)
    .all<{ id: string; name: string }>();
  for (const u of res.results) names.set(u.id, u.name);
  return names;
}

/** Như `userNames`, danh sách dài thì hỏi từng đợt (D1 giới hạn số tham số). */
export async function namesOf(c: Ctx, ids: (string | null | undefined)[]) {
  const list = [...new Set(ids.filter((x): x is string => !!x))];
  const out = new Map<string, string>();
  for (let i = 0; i < list.length; i += 90)
    for (const [k, v] of await userNames(c, list.slice(i, i + 90))) out.set(k, v);
  return out;
}

/** Ảnh bìa tải lên của mục Video, để hiện trên thẻ Thư viện (SPEC §11.7); không có thì không gửi khóa. */
export function coverOf(r: ItemRow): { coverUrl?: string } {
  if (r.kind !== 'video' || !r.interactive?.includes('"cover":')) return {};
  const hash = readVideo(r.interactive).cover?.hash;
  return hash
    ? {
        coverUrl: `/api/v1/lib/items/${encodeURIComponent(r.id)}/image?v=${hash.slice(0, 12)}`,
      }
    : {};
}

/** Dòng cho danh sách "Của tôi" (kiểu `CourseMeta` của app, thêm trạng thái thư viện). */
export const itemMeta = (r: ItemRow, names: Map<string, string>) => ({
  id: r.id,
  kind: r.kind,
  originId: r.origin_id,
  title: r.title,
  updatedAt: r.updated_at,
  status: editable(r) ? 'draft' : 'done',
  libStatus: r.status,
  reviewNote: r.review_note,
  rev: r.rev,
  ratio: r.ratio,
  ownerId: r.owner_id,
  ownerName: names.get(r.owner_id) ?? '',
  visibility: r.visibility,
  pendingPublic: !!r.pending_public,
  ...coverOf(r),
  ...(r.fresh ? { fresh: true } : {}),
  ...(r.deleted_at !== null ? { deletedAt: r.deleted_at } : {}),
});

// ---------- nội dung bài ----------

/** Bản đang có của vài bài vừa dùng (theo `seq`: nội dung chỉ đổi khi `seq` đổi). */
const cache = new Map<string, { seq: number; course: Course }>();
function remember(id: string, seq: number, course: Course) {
  cache.delete(id);
  cache.set(id, { seq, course });
  while (cache.size > 16) cache.delete(cache.keys().next().value!);
}
/** Bỏ bản nhớ (sau khi khôi phục `sys`). */
export const forgetLibrary = () => cache.clear();

export async function content(c: Ctx, row: ItemRow): Promise<Course> {
  const hit = cache.get(row.id);
  if (hit && hit.seq === row.last_seq) return hit.course;
  const obj = row.r2_key ? await c.env.R2.get(row.r2_key) : null;
  if (!obj) throw fail(500, 'snapshot', 'Không đọc được bản lưu của bài trên máy chủ.');
  let course = (await obj.json()) as Course;
  const packs = await sys(c).all<{ patches: string }>(
    'SELECT patches FROM course_packs WHERE course_id = ? AND seq > ? ORDER BY seq',
    [row.id, row.snap_seq],
  );
  for (const p of packs) course = applyPatches(course, JSON.parse(p.patches) as Patch[]);
  // Mục chuyển từ "chờ duyệt" về nháp (di chuyển 0012): bản chụp còn khóa thì mở.
  if (editable(row) && course.status === 'done') course = unlockDone(course);
  remember(row.id, row.last_seq, course);
  return course;
}

const snapKey = (origin: string, id: string, seq: number) => `library/${origin}/${id}/${seq}.json`;

async function writeSnapshot(c: Ctx, origin: string, id: string, seq: number, course: Course) {
  const key = snapKey(origin, id, seq);
  await c.env.R2.put(key, JSON.stringify(course), {
    httpMetadata: { contentType: 'application/json' },
  });
  return key;
}

/** Ghi bản chụp nếu còn gói sau bản chụp cũ (đóng bài hoặc đủ 50 gói), rồi xóa gói cũ. */
async function snapshotNow(c: Ctx, row: ItemRow) {
  if (row.last_seq <= row.snap_seq) return;
  const course = await content(c, row);
  const key = await writeSnapshot(c, row.origin_id, row.id, row.last_seq, course);
  await sys(c).batch([
    {
      sql: 'UPDATE library_items SET snap_seq = ?, r2_key = ? WHERE id = ? AND last_seq = ?',
      params: [row.last_seq, key, row.id, row.last_seq],
    },
    {
      sql: 'DELETE FROM course_packs WHERE course_id = ? AND seq <= ?',
      params: [row.id, row.last_seq],
    },
  ]);
}

/** Cột tóm tắt lấy từ nội dung bài. */
const summary = (course: Course) =>
  [(course.title ?? '').slice(0, 200), course.frame.ratio, course.rev ?? 1] as const;

/** Ghi cả bài đè lên dòng có sẵn (và đổi trạng thái nếu có): bản chụp mới ở `seq` kế tiếp. Trả `seq`. */
async function rewrite(c: Ctx, old: ItemRow, course: Course, client: string, status?: LibStatus) {
  const seq = old.last_seq + 1;
  const key = await writeSnapshot(c, old.origin_id, old.id, seq, course);
  const [title, ratio, rev] = summary(course);
  await sys(c).batch([
    {
      sql: `UPDATE library_items SET title = ?, ratio = ?, rev = ?, last_seq = ?, snap_seq = ?, r2_key = ?,
            updated_at = ?, edit_client = ?, streak_from = ?, status = ? WHERE id = ?`,
      params: [
        title,
        ratio,
        rev,
        seq,
        seq,
        key,
        now(),
        `put:${client}`,
        seq,
        status ?? old.status,
        old.id,
      ],
    },
    { sql: 'DELETE FROM course_packs WHERE course_id = ?', params: [old.id] },
  ]);
  remember(old.id, seq, course);
  return seq;
}

// ---------- tài nguyên ----------

const dataMime = (src: string) => /^data:([^;,]*)/.exec(src)?.[1] || 'application/octet-stream';

/**
 * Tách tài nguyên nhúng `data:` của một bảng tài nguyên ra R2 (`assets/<sha256>`, trùng băm thì không ghi
 * lại), ghi `library_assets` cho mục `itemId` và thay `src` bằng `r2:<sha256>`. Trả bản mới và bảng chuỗi
 * `data:` cũ → `r2:` mới (để sửa theo trong gói thay đổi).
 */
export async function libToR2(
  c: Ctx,
  lib: Record<string, Asset>,
  itemId: string,
): Promise<{ lib: Record<string, Asset>; map: Map<string, string> }> {
  const map = new Map<string, string>();
  const entries = Object.entries(lib);
  if (!entries.some(([, a]) => a?.src?.startsWith('data:'))) return { lib, map };
  const library = { ...lib };
  for (const [id, a] of entries) {
    if (!a?.src?.startsWith('data:')) continue;
    let ref = map.get(a.src);
    let hash = ref?.slice(3);
    if (!ref) {
      const bytes = assetBytes(a.src);
      hash = hex(await crypto.subtle.digest('SHA-256', bytes));
      const key = `assets/${hash}`;
      const mime = dataMime(a.src);
      if (!(await c.env.R2.head(key)))
        await c.env.R2.put(key, bytes, { httpMetadata: { contentType: mime } });
      await registerAsset(c, itemId, hash, {
        name: a.name,
        kind: a.type,
        size: bytes.length,
        mime,
      });
      ref = `r2:${hash}`;
      map.set(a.src, ref);
    }
    library[id] = { ...a, src: ref, hash: hash! };
  }
  return { lib: library, map };
}

export async function registerAsset(
  c: Ctx,
  itemId: string,
  hash: string,
  a: { name: string; kind: string; size: number; mime: string },
) {
  await sys(c).run(
    `INSERT OR IGNORE INTO library_assets (item_id, hash, name, kind, size, mime, owner_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [itemId, hash, a.name, a.kind, a.size, a.mime, me(c), now()],
  );
}

export async function checkedInteractive(c: Ctx, row: ItemRow, input: unknown) {
  /** Ảnh (Audio) hoặc ảnh bìa tải lên (Video): đã tải xong thì ghi vào kho của mục. */
  const attach = async (image: AudioImage | null | undefined, old: string | undefined) => {
    if (!image) return;
    const { hash, name, mime } = image;
    const head = await c.env.R2.head(`assets/${hash}`);
    if (!head) throw fail(422, 'blob', 'Ảnh chưa tải lên xong. Thử lại.');
    image.size = head.size;
    // Chỉ gắn ảnh mà người gọi vừa tải hoặc mục đã có (không mượn băm của người khác).
    if (hash !== old)
      await registerAsset(c, row.id, hash, { name, kind: 'image', size: head.size, mime });
  };
  if (row.kind === 'reading') {
    const checked = checkReading(input);
    if (!checked.ok) throw fail(422, 'invalid', checked.error);
    for (const f of readingFiles(checked.value)) {
      const head = await c.env.R2.head(`assets/${f.hash}`);
      if (!head) throw fail(422, 'blob', 'Tệp chưa tải lên xong. Thử lại.');
      await registerAsset(c, row.id, f.hash, {
        name: f.name,
        kind: f.kind,
        size: head.size,
        mime: f.mime,
      });
    }
    return checked.value;
  }
  if (row.kind === 'image' || row.kind === 'maptour') {
    // Ảnh tương tác và Map tour giữ tệp của icon / điểm theo cùng dạng.
    const checked = row.kind === 'image' ? checkStored(input) : checkTour(input);
    if (!checked.ok) throw fail(422, 'invalid', checked.error);
    const files =
      row.kind === 'image'
        ? storedFiles(checked.value as StoredImage)
        : tourFiles(checked.value as MapTour);
    for (const f of files) {
      const head = await c.env.R2.head(`assets/${f.hash}`);
      if (!head) throw fail(422, 'blob', 'Tệp chưa tải lên xong. Thử lại.');
      // Cỡ lấy từ kho, không tin cỡ app gửi.
      if (f.kind === 'video' && head.size > PIN_VIDEO_MAX)
        throw fail(422, 'invalid', 'Video tải lên tối đa 50 MB.');
      await registerAsset(c, row.id, f.hash, {
        name: f.name,
        kind: f.kind,
        size: head.size,
        mime: f.mime,
      });
    }
    return checked.value;
  }
  if (row.kind === 'pdf') {
    const checked = checkPdf(input);
    if (!checked.ok) throw fail(422, 'invalid', checked.error);
    for (const f of pdfFiles(checked.value)) {
      const head = await c.env.R2.head(`assets/${f.hash}`);
      if (!head) throw fail(422, 'blob', 'Tệp chưa tải lên xong. Thử lại.');
      await registerAsset(c, row.id, f.hash, {
        name: f.name,
        kind: f.kind,
        size: head.size,
        mime: f.mime,
      });
    }
    return checked.value;
  }
  if (row.kind === 'video') {
    const checked = checkVideo(input);
    if (!checked.ok) throw fail(422, 'invalid', checked.error);
    await attach(checked.value.cover, readVideo(row.interactive).cover?.hash);
    return checked.value;
  }
  const checked = checkInteractive(input);
  if (!checked.ok) throw fail(422, 'invalid', checked.error);
  await attach(checked.value.image, readInteractive(row.interactive).image?.hash);
  return checked.value;
}

/**
 * Bài mới / bản mới mang theo tài nguyên `r2:` của bài khác (nhân bản, bản mới, nhập lại tệp): ghi
 * `library_assets` cho mục mới, chỉ với băm người gọi đọc được (không mượn tài nguyên của người khác).
 */
async function adoptAssets(c: Ctx, itemId: string, course: Course) {
  const hashes = [
    ...new Set(
      Object.values(course.library ?? {})
        .map((a) => (a?.src?.startsWith('r2:') ? a.src.slice(3) : null))
        .filter((h): h is string => !!h && /^[0-9a-f]{64}$/.test(h)),
    ),
  ];
  for (const h of hashes) {
    const have = await sys(c).first('SELECT 1 FROM library_assets WHERE item_id = ? AND hash = ?', [
      itemId,
      h,
    ]);
    if (have) continue;
    const src = await readableAsset(c, h);
    if (!src) throw fail(422, 'asset', 'Bài có tài nguyên bạn không được dùng.');
    await registerAsset(c, itemId, h, src);
  }
}

/** Dòng `library_assets` của băm này mà người gọi đọc được (qua mục của nó), nếu có. */
export async function readableAsset(c: Ctx, hash: string) {
  const rows = await sys(c).all<{
    item_id: string;
    name: string;
    kind: string;
    size: number;
    mime: string;
    owner_id: string;
  }>('SELECT * FROM library_assets WHERE hash = ?', [hash]);
  for (const r of rows) {
    if (r.owner_id === me(c)) return r;
    if (r.item_id.startsWith('tpl:')) continue;
    const it = await sys(c).first<ItemRow>('SELECT * FROM library_items WHERE id = ?', [r.item_id]);
    if (it && (await mayRead(c, it))) return r;
  }
  return null;
}

/** Thay mọi chuỗi trùng khóa của `map` (chuỗi `data:` đã tách ra R2) ở bất kỳ đâu trong giá trị. */
function swapStrings<T>(v: T, map: Map<string, string>): T {
  if (typeof v === 'string') return (map.get(v) ?? v) as T;
  if (Array.isArray(v)) return v.map((x) => swapStrings(x, map)) as T;
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, swapStrings(x, map)]),
    ) as T;
  return v;
}

function checkCourse(data: unknown): Course {
  const v = validateWith(check, data);
  if (!v.ok) throw fail(422, 'invalid', MSG.invalid(v.errors[0] ?? ''));
  return v.course;
}

const lockStub = (c: Ctx, row: Pick<ItemRow, 'origin_id'>) =>
  lockOf(c.env.COURSE_LOCK, 'lib', row.origin_id);
const holderOut = (h: Holder | null) => (h ? { name: h.name, userId: h.userId } : null);

export async function noOtherHolder(c: Ctx, row: ItemRow, client: string) {
  const h = await lockStub(c, row).peek();
  if (h && h.client !== client) throw fail(409, 'lock', MSG.lock(h.name), { holder: holderOut(h) });
}

/** Nội dung đã đổi (không tính tên, trạng thái): dấu mới, để mục hiện lại ở "Tài nguyên mới" (KD-16). */
const newMark = (c: Ctx, id: string) =>
  sys(c).run('UPDATE library_items SET content_mark = ? WHERE id = ?', [`m_${randomHex(8)}`, id]);
const bodyOf = (course: Course) => JSON.stringify({ ...course, title: '', status: undefined });

/** Thêm một bài app mới vào "Của tôi". */
export async function insertCourse(
  c: Ctx,
  course: Course,
  client: string,
  origin: string,
  from: string | null,
  /** Bản mới: giữ chủ mục và dấu nội dung của bản trước. */
  keep: { owner: string; mark: string } | null = null,
) {
  const { lib } = await libToR2(c, course.library ?? {}, course.id);
  const clean = { ...course, library: lib };
  await adoptAssets(c, course.id, clean);
  const key = await writeSnapshot(c, origin, clean.id, 0, clean);
  const [title, ratio, rev] = summary(clean);
  await sys(c).run(
    `INSERT INTO library_items (id, origin_id, kind, rev, title, status, owner_id, r2_key, updated_at,
     last_seq, snap_seq, from_id, ratio, edit_client, streak_from, content_mark)
     VALUES (?, ?, 'course', ?, ?, 'my', ?, ?, ?, 0, 0, ?, ?, ?, 0, ?)`,
    [
      clean.id,
      origin,
      rev,
      title,
      keep?.owner ?? me(c),
      key,
      now(),
      from,
      ratio,
      client ? `put:${client}` : null,
      keep?.mark ?? null,
    ],
  );
  remember(clean.id, 0, clean);
}

// ---------- đường dẫn: bài app ----------

export const LIB_COURSE_H: Record<string, Handler> = {
  /** "Của tôi": mọi mục của mình (mọi trạng thái), chưa vào Thùng rác. */
  async libMine(c) {
    const [rows, names] = await Promise.all([
      sys(c).all<ItemRow>(
        `SELECT * FROM library_items WHERE owner_id = ? AND deleted_at IS NULL
       AND origin_id NOT IN (SELECT origin_id FROM library_flags WHERE system = 1)
       ORDER BY updated_at DESC`,
        [me(c)],
      ),
      userNames(c, [me(c)]),
    ]);
    return withFolders(
      c,
      rows,
      await withLinks(
        c,
        rows,
        rows.map((r) => itemMeta(r, names)),
      ),
    );
  },

  async libTrash(c) {
    const old = now() - TRASH_DAYS * DAY;
    const all = await sys(c).all<ItemRow>(
      `SELECT * FROM library_items WHERE deleted_at IS NOT NULL AND CASE
         WHEN origin_id IN (SELECT origin_id FROM library_flags WHERE system = 1) THEN ?2
         ELSE owner_id = ?1 END ORDER BY deleted_at DESC`,
      [me(c), isManager(c) ? 1 : 0],
    );
    for (const r of all.filter((r) => r.deleted_at! < old)) await purge(c, r);
    const rows = all.filter((r) => r.deleted_at! >= old);
    const names = await userNames(
      c,
      rows.map((r) => r.owner_id),
    );
    return rows.map((r) => itemMeta(r, names));
  },

  async libCourseGet(c) {
    const row = await courseOf(c);
    const course = await content(c, row);
    const holder = await lockStub(c, row).peek();
    return {
      course,
      seq: row.last_seq,
      holder: holderOut(holder),
      item: itemMeta(row, await userNames(c, [row.owner_id])),
    };
  },

  /** Ghi cả bài (tạo mới, nhân bản, nhập tệp, đổi tên ở danh sách). Người khác đang sửa thì từ chối. */
  async libCoursePut(c) {
    const client = str(c.body.client, 64);
    let course = checkCourse(c.body.course);
    if (course.id !== c.params.crid) throw fail(400, 'id', 'Mã bài không khớp đường dẫn.');
    const old = await sys(c).first<ItemRow>('SELECT * FROM library_items WHERE id = ?', [
      course.id,
    ]);
    if (!old) {
      if (!can(c.principal!, 'course.author')) throw fail(403, 'forbidden', MSG.owner);
      // Bài mới luôn vào "Của tôi" ở dạng sửa được (bài nhập từ tệp đã Hoàn thành cũng về nháp).
      if (course.status === 'done') course = unlockDone(course);
      await insertCourse(c, course, client, course.id, course.from ?? null);
      return { ok: true, seq: 0 };
    }
    if (old.kind !== 'course' || !(await mayOwn(c, old))) throw fail(403, 'forbidden', MSG.owner);
    await notWaiting(c, old.origin_id);
    if (old.deleted_at !== null) throw fail(409, 'trash', MSG.trash);
    if (!editable(old)) throw fail(409, 'done', MSG.locked);
    if ((course.status ?? 'draft') !== 'draft') throw fail(422, 'status', MSG.status);
    await noOtherHolder(c, old, client);
    const { lib } = await libToR2(c, course.library ?? {}, old.id);
    course = { ...course, library: lib };
    await adoptAssets(c, old.id, course);
    const changed = bodyOf(course) !== bodyOf(await content(c, old));
    const seq = await rewrite(c, old, course, client);
    if (changed) await newMark(c, old.id);
    return { ok: true, seq };
  },

  async libTrashMove(c) {
    await trashItem(c, await courseOf(c, { own: true }));
    return { ok: true };
  },

  async libRestore(c) {
    const row = await courseOf(c, { deleted: true, own: true });
    await sys(c).run('UPDATE library_items SET deleted_at = NULL WHERE id = ?', [row.id]);
    return { ok: true };
  },

  /** Xóa hẳn: chỉ bài đã ở Thùng rác (hỏi xác nhận ở app, SPEC 8.8). */
  async libCourseDelete(c) {
    const row = await courseOf(c, { deleted: true, own: true });
    if (row.deleted_at === null)
      throw fail(409, 'notTrash', 'Chỉ xóa hẳn được bài đã ở Thùng rác.');
    await purge(c, row);
    return { ok: true };
  },

  /** Một gói thay đổi (KIEN-TRUC 5.2). */
  async libPack(c) {
    const row = await courseOf(c, { own: true });
    const client = str(c.body.client, 64);
    const seq = Number(c.body.seq);
    const base = Number(c.body.base);
    const patches = c.body.patches;
    if (!client || !Number.isInteger(seq) || seq < 1 || !Array.isArray(patches))
      throw fail(400, 'pack', 'Gói thay đổi thiếu dữ liệu.');
    await notWaiting(c, row.origin_id);
    if (!editable(row)) throw fail(409, 'done', DONE_MSG);
    // Gửi lại gói đã ghi (mất trả lời lần trước): coi như đạt, không ghi hai lần.
    const had = await sys(c).first<{ client: string }>(
      'SELECT client FROM course_packs WHERE course_id = ? AND seq = ?',
      [row.id, seq],
    );
    const ownStreak = row.edit_client === client;
    if (
      had?.client === client ||
      (!had && seq <= row.last_seq && ownStreak && seq >= row.streak_from)
    )
      return { ok: true, seq: row.last_seq, dup: true };
    if (seq !== row.last_seq + 1) {
      const foreign =
        !Number.isInteger(base) ||
        !(row.last_seq === base || (ownStreak && row.streak_from <= base + 1));
      throw fail(409, 'seq', MSG.seq, { lastSeq: row.last_seq, foreign });
    }
    const claim = await lockStub(c, row).claim(client, me(c), c.user!.name);
    if (!claim.ok)
      throw fail(409, 'lock', MSG.lock(claim.holder.name), { holder: holderOut(claim.holder) });
    let next: Course;
    try {
      next = applyPatches(await content(c, row), patches as Patch[]);
    } catch {
      throw fail(422, 'patch', 'Gói thay đổi không áp được lên bài trên máy chủ.');
    }
    if ((next.status ?? 'draft') !== 'draft') throw fail(422, 'status', MSG.status);
    const ex = await libToR2(c, next.library ?? {}, row.id);
    const course = checkCourse(ex.map.size ? { ...next, library: ex.lib } : next);
    await adoptAssets(c, row.id, course);
    const stored = ex.map.size ? swapStrings(patches, ex.map) : patches;
    const [title, ratio, rev] = summary(course);
    await sys(c).batch([
      {
        sql: 'INSERT INTO course_packs (course_id, seq, label, patches, by, at, client) VALUES (?, ?, ?, ?, ?, ?, ?)',
        params: [row.id, seq, str(c.body.label, 200), JSON.stringify(stored), me(c), now(), client],
      },
      {
        sql: `UPDATE library_items SET last_seq = ?, title = ?, ratio = ?, rev = ?, updated_at = ?,
              edit_client = ?, streak_from = ? WHERE id = ?`,
        params: [seq, title, ratio, rev, now(), client, ownStreak ? row.streak_from : seq, row.id],
      },
    ]);
    remember(row.id, seq, course);
    if ((patches as Patch[]).some((x) => !['title', 'status'].includes(String(x.path?.[0]))))
      await newMark(c, row.id);
    if (seq - row.snap_seq >= SNAP_EVERY)
      await snapshotNow(c, { ...row, last_seq: seq, edit_client: client });
    return { ok: true, seq };
  },

  /** Xin khóa / gửi tín hiệu (30 giây một lần). Chỉ chủ bài, bài còn sửa được. */
  async libLock(c) {
    const row = await courseOf(c, { own: true });
    const client = str(c.body.client, 64);
    if (!client) throw fail(400, 'client', 'Thiếu mã máy.');
    if (!editable(row) || (await flagOf(c, row.origin_id))?.submit_state === 'wait')
      return { ok: false, seq: row.last_seq, holder: null, locked: true };
    const claim = await lockStub(c, row).claim(client, me(c), c.user!.name);
    return claim.ok
      ? { ok: true, seq: row.last_seq }
      : { ok: false, seq: row.last_seq, holder: holderOut(claim.holder) };
  },

  /** Nhả khóa khi đóng bài; ghi bản chụp R2 (K8). */
  async libUnlock(c) {
    const row = await courseOf(c, { own: true });
    await lockStub(c, row).release(str(c.body.client, 64));
    await snapshotNow(c, row);
    return { ok: true };
  },

  /** Bản mới (§11.3): bài đã duyệt → bài mới `rev + 1`, `from` = bản trước, cùng `origin_id`, vào Của tôi. */
  async libNewRev(c) {
    const row = await courseOf(c, { own: true });
    if (row.status !== 'approved')
      throw fail(409, 'notDone', 'Chỉ tạo bản mới từ bài đã duyệt. Bài khác thì sửa thẳng.');
    const want = str(c.body.id, 64);
    const id = /^[\w-]{4,64}$/.test(want) ? want : `c_${randomHex(8)}`;
    if (await sys(c).first('SELECT id FROM library_items WHERE id = ?', [id]))
      throw fail(409, 'id', 'Mã bài mới đã có.');
    const course = checkCourse(nextRev(await content(c, row), id));
    await insertCourse(c, course, '', row.origin_id, row.id, {
      owner: row.owner_id,
      mark: markOf(row),
    });
    return { ok: true, id, rev: course.rev ?? row.rev + 1 };
  },
};

export async function purge(c: Ctx, row: ItemRow) {
  const prefix = `library/${row.origin_id}/${row.id}/`;
  for (let cursor: string | undefined; ;) {
    const page = await c.env.R2.list({ prefix, cursor });
    if (page.objects.length) await c.env.R2.delete(page.objects.map((o) => o.key));
    if (!page.truncated) break;
    cursor = page.cursor;
  }
  await sys(c).batch([
    { sql: 'DELETE FROM course_packs WHERE course_id = ?', params: [row.id] },
    { sql: 'DELETE FROM library_assets WHERE item_id = ?', params: [row.id] },
    { sql: 'DELETE FROM library_items WHERE id = ?', params: [row.id] },
    // Hết bản của dòng bài thì bỏ tag và liên kết set.
    ...[
      'DELETE FROM library_tags WHERE origin_id = ?1',
      'DELETE FROM library_sets WHERE (child = ?1 OR parent = ?1)',
      'DELETE FROM library_flags WHERE origin_id = ?1',
      'DELETE FROM library_placement WHERE origin_id = ?1',
    ].map((sql) => ({
      sql: `${sql} AND NOT EXISTS (SELECT 1 FROM library_items WHERE origin_id = ?1)`,
      params: [row.origin_id],
    })),
  ]);
  cache.delete(row.id);
}

// ---------- đường dẫn: luồng duyệt, thư viện chung ----------

/** Bài mới chưa áp dụng thì chưa chia sẻ, chưa trình duyệt, chưa dùng ở đâu (§11.8). */
export function notFresh(row: { fresh?: number; title: string }) {
  if (row.fresh) throw fail(409, 'fresh', `"${row.title}" là bài mới: bấm "Áp dụng" trước.`);
}

/** Đổi trạng thái một mục; bài app thì khóa / mở nội dung theo trạng thái mới (ghi bản chụp mới). */
export async function moveStatus(
  c: Ctx,
  row: ItemRow,
  to: LibStatus,
  extra: { note?: string | null; visibility?: Visibility } = {},
) {
  const at = now();
  if (row.kind === 'course' && editable(row) !== editable({ status: to })) {
    let client = str(c.body.client, 64);
    if (row.owner_id !== me(c)) {
      // Học vụ / Admin quyết định: giải phóng khóa soạn còn sót của chủ bài rồi ghi.
      const h = await lockStub(c, row).peek();
      if (h) {
        await lockStub(c, row).release(h.client);
        client = h.client;
      }
    }
    await noOtherHolder(c, row, client);
    const cur = await content(c, row);
    await rewrite(
      c,
      row,
      editable({ status: to }) ? unlockDone(cur) : markDone(cur, at),
      client,
      to,
    );
  }
  const review = to === 'approved' || to === 'needs_fix';
  await sys(c).run(
    `UPDATE library_items SET status = ?, updated_at = ?,
     submitted_at = CASE WHEN ? = 'pending' THEN ? ELSE submitted_at END,
     review_note = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?`,
    [
      to,
      at,
      to,
      at,
      review ? (extra.note ?? null) : to === 'pending' ? null : row.review_note,
      review ? me(c) : row.reviewed_by,
      review ? at : row.reviewed_at,
      row.id,
    ],
  );
  // Bản 3.2 D1: trình duyệt = xin Công khai; mọi quyết định / rút lại thì hết chờ. Duyệt thì đặt chế độ.
  await sys(c).run(
    'UPDATE library_items SET pending_public = ?, visibility = coalesce(?, visibility) WHERE id = ?',
    [to === 'pending' ? 1 : 0, extra.visibility ?? null, row.id],
  );
}

/** Số lesson trỏ tới từng dòng bài, trên mọi giáo trình ("đang dùng ở"). */
export async function lessonCounts(c: Ctx): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  for (const r of await sys(c).all<{ data: string }>('SELECT data FROM curricula'))
    for (const [k, n] of refCounts(r.data)) out.set(k, (out.get(k) ?? 0) + n);
  return out;
}

export const LIB_FLOW_H: Record<string, Handler> = {
  /**
   * Tab "Chung": mục đang Công khai, mỗi dòng bài lấy bản đã duyệt mới nhất (Học vụ thấy thêm mục đã khóa trong
   * set mình đặt, để mở lại). `?scope=system` (Học vụ, Admin): tài nguyên Hệ thống, bản mới nhất, mọi trạng thái.
   * Lọc theo `q` (tên, tag, tác giả) và `kind`.
   */
  async libLibrary(c) {
    const q = (c.url.searchParams.get('q') ?? '').trim().toLowerCase();
    const kind = c.url.searchParams.get('kind') ?? '';
    const grade = (c.url.searchParams.get('grade') ?? '').trim();
    const topic = (c.url.searchParams.get('topic') ?? '').trim().toLowerCase();
    const vis = c.url.searchParams.get('visibility') ?? '';
    const system = c.url.searchParams.get('scope') === 'system';
    const manager = isManager(c);
    if (system && !manager)
      throw fail(403, 'forbidden', 'Mục Hệ thống chỉ dành cho Học vụ và Quản trị.');
    // Các truy vấn độc lập chạy song song (0.12.175): mỗi truy vấn D1 là một lượt đi về mạng.
    const [all, usedIn, taggedRows, found] = await Promise.all([
      flags(c),
      lessonCounts(c),
      q
        ? sys(c).all<{ origin_id: string }>(
            'SELECT origin_id FROM library_tags WHERE instr(tag, ?) > 0',
            [q.replace(/^#+/, '')],
          )
        : Promise.resolve([] as { origin_id: string }[]),
      sys(c).all<ItemRow>(
        system
          ? `SELECT * FROM library_items i WHERE i.deleted_at IS NULL
           AND i.origin_id IN (SELECT origin_id FROM library_flags WHERE system = 1)
           AND i.rev = (SELECT max(j.rev) FROM library_items j WHERE j.origin_id = i.origin_id
                        AND j.deleted_at IS NULL)
           ORDER BY i.title`
          : `SELECT * FROM library_items i WHERE i.status = 'approved' AND i.deleted_at IS NULL
           AND i.rev = (SELECT max(j.rev) FROM library_items j WHERE j.origin_id = i.origin_id
                        AND j.status = 'approved' AND j.deleted_at IS NULL)
           ORDER BY i.title`,
      ),
    ]);
    const tagged = new Set(taggedRows.map((t) => t.origin_id));
    const names = await userNames(
      c,
      found.map((r) => r.owner_id),
    );
    const rows = found.filter((r) => {
      // Bài mới chưa áp dụng chỉ người tạo thấy.
      if (r.fresh && r.owner_id !== me(c)) return false;
      const f = all.get(r.origin_id);
      const here =
        system ||
        (!f?.reject_at &&
          f?.submit_state !== 'wait' &&
          (r.visibility === 'public' ||
            (manager && !!r.ruled && !f?.system && r.visibility === 'private')));
      return (
        here &&
        (!q ||
          r.title.toLowerCase().includes(q) ||
          tagged.has(r.origin_id) ||
          (names.get(r.owner_id) ?? '').toLowerCase().includes(q) ||
          (r.description ?? '').toLowerCase().includes(q) ||
          (r.topic ?? '').toLowerCase().includes(q)) &&
        (!kind || r.kind === kind) &&
        (!vis || r.visibility === vis) &&
        (!grade || r.grade === grade) &&
        (!topic || (r.topic ?? '').toLowerCase().includes(topic))
      );
    });
    const list = rows.map((r) => ({
      kind: r.kind,
      id: r.id,
      originId: r.origin_id,
      title: r.title,
      rev: r.rev,
      ratio: r.ratio,
      doneAt: r.reviewed_at ?? r.updated_at,
      ownerId: r.owner_id,
      ownerName: names.get(r.owner_id) ?? '',
      size: r.size,
      url: r.kind === 'link' ? r.url : null,
      grade: r.grade ?? null,
      topic: r.topic ?? null,
      minutes: r.minutes ?? null,
      description: r.description ?? null,
      visibility: r.visibility,
      libStatus: r.status,
      lessons: usedIn.get(r.origin_id) ?? 0,
      ...coverOf(r),
      ...(r.fresh ? { fresh: true } : {}),
    }));
    const linked = await withLinks(c, rows, list);
    return system ? withFolders(c, rows, linked) : linked;
  },

  /**
   * Bản 3.2 D1: Học vụ (Admin thay) đổi chế độ hiển thị của mọi bản của một dòng bài. Đưa một bài nháp vào
   * Theo giáo trình / Công khai thì khóa nội dung như bài đã duyệt (chủ bài sửa bằng "Bản mới").
   */
  async libVisibility(c) {
    const row = await itemOf(c, c.params.iid);
    const v = str(c.body.visibility, 20) as Visibility;
    if (!VISIBILITIES.includes(v)) throw fail(400, 'visibility', 'Chế độ hiển thị không đúng.');
    // Mục đang chờ duyệt: duyệt hoặc trả lại trước (C5).
    await notWaiting(c, row.origin_id);
    if (v !== 'private') notFresh(row);
    // Mục cha có mục con: mọi con theo cha.
    const kids = await sys(c).first('SELECT 1 FROM library_sets WHERE parent = ?', [row.origin_id]);
    if (kids && v !== 'curriculum') {
      await managerShare(c, row, v);
      return { ok: true, visibility: v };
    }
    if (v !== 'private' && row.status !== 'approved')
      await moveStatus(c, row, 'approved', { note: row.review_note, visibility: v });
    if (v === 'public') await opened(c, row.origin_id);
    await sys(c).run(
      'UPDATE library_items SET visibility = ?, pending_public = 0 WHERE origin_id = ? AND deleted_at IS NULL',
      [v, row.origin_id],
    );
    return { ok: true, visibility: v };
  },

  /**
   * Thông tin mô tả của mục thư viện (không đụng dữ liệu course). Học vụ / Admin sửa mọi mục; chủ mục sửa mục của
   * mình khi không chờ duyệt (mục đã thành Hệ thống thì chỉ Học vụ / Admin).
   */
  async libItemInfo(c) {
    const row = await itemOf(c, c.params.iid);
    if (!isManager(c)) {
      if (!(await owns(c, row)))
        throw fail(403, 'forbidden', 'Chỉ chủ mục hoặc Học vụ sửa thông tin.');
      await notWaiting(c, row.origin_id);
    }
    const minutes = Number(c.body.minutes);
    await sys(c).run(
      'UPDATE library_items SET grade = ?, topic = ?, minutes = ?, description = ? WHERE origin_id = ?',
      [
        str(c.body.grade, 40).trim() || null,
        str(c.body.topic, 80).trim() || null,
        Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : null,
        str(c.body.description, 1000).trim() || null,
        row.origin_id,
      ],
    );
    return { ok: true };
  },

  /**
   * S1b: mục đang được dùng ở đâu (trước khi gỡ): số giáo trình chứa mục, số lớp (gán giáo trình đó hoặc gắn
   * mục vào buổi) trên mọi trường. Chỉ số đếm và tên lớp / giáo trình, không có dữ liệu học sinh (K4).
   */
  async libUsage(c) {
    const row = await sys(c).first<ItemRow>('SELECT * FROM library_items WHERE id = ?', [
      c.params.iid,
    ]);
    if (!row) throw fail(404, 'item', MSG.item);
    const ids = (
      await sys(c).all<{ id: string }>('SELECT id FROM library_items WHERE origin_id = ?', [
        row.origin_id,
      ])
    ).map((r) => r.id);
    const cur = (
      await sys(c).all<{ id: string; name: string; data: string }>(
        'SELECT id, name, data FROM curricula',
      )
    ).filter(
      (x) => ids.some((id) => x.data.includes(`"${id}"`)) || x.data.includes(`"${row.origin_id}"`),
    );
    const schools = await sys(c).all<{ id: string; name: string }>(
      "SELECT id, name FROM schools WHERE status != 'deleted'",
    );
    // Chỉ hỏi trường có trỏ tới mục hay giáo trình chứa mục (sổ `school_refs`, 0.12.66): đánh thức mọi kho
    // trường thì chậm theo số trường. Mỗi trường một truy vấn (gộp hai nguồn bằng UNION), các trường hỏi song
    // song (0.12.40). Trường có dùng mục mới hỏi thêm danh sách buổi (0.12.48): buổi chứa mục thì lớp của
    // buổi đã có ở truy vấn đầu.
    const q = (n: number) => Array.from({ length: n }, () => '?').join(',');
    const sql =
      (cur.length
        ? `SELECT k.name FROM class_curricula x JOIN classes k ON k.id = x.class_id
           WHERE k.status = 'open' AND x.curriculum_id IN (${q(cur.length)}) UNION `
        : '') +
      `SELECT k.name FROM session_items i JOIN sessions s ON s.id = i.session_id
       JOIN classes k ON k.id = s.class_id WHERE i.ref IN (${q(ids.length)})`;
    const args = [...cur.map((x) => x.id), ...ids];
    // 0.12.44 (màn 2): các buổi đã thêm mục này (chỉ đọc; ngày, lớp, nhóm trong buổi), 20 buổi gần nhất mỗi trường.
    const sessSql = `SELECT DISTINCT s.id, s.scheduled_at AS at, s.status, k.id AS classId, k.name AS klass, i.grp
       FROM session_items i JOIN sessions s ON s.id = i.session_id JOIN classes k ON k.id = s.class_id
       WHERE i.ref IN (${q(ids.length)}) ORDER BY s.scheduled_at DESC LIMIT 20`;
    // Lesson đang chứa mục: buổi đã thêm lesson cũng đang dùng mục (trừ buổi đã bỏ riêng mục này).
    const lessons = cur.flatMap((x) =>
      allEntries(normalizeData(x.data, x.name))
        .filter((k) => k.items.includes(row.origin_id))
        .map((k) => ({ curriculum: x.id, lesson: k.id })),
    );
    const linkSql = `SELECT s.id, s.scheduled_at AS at, s.status, k.id AS classId, k.name AS klass,
       'curriculum' AS grp, l.removed, l.curriculum_id AS curriculum, l.lesson_id AS lesson
       FROM session_lesson_links l JOIN sessions s ON s.id = l.session_id JOIN classes k ON k.id = s.class_id
       WHERE l.gone = 0 AND l.curriculum_id IN (${q(cur.length)})`;
    type Used = {
      id: string;
      at: number | null;
      status: string;
      classId: string;
      klass: string;
      grp: string;
    };
    const using = await schoolsUsing(c.env.SYS, (id) => schoolDb(c.env, id), schools, [
      ...ids,
      ...cur.map((x) => x.id),
    ]);
    const per = await Promise.all(
      using.map(async (sc) => {
        const db = schoolDb(c.env, sc.id);
        const rows = await db.all<{ name: string }>(sql, args);
        const fixed = rows.length ? await db.all<Used>(sessSql, ids) : [];
        const fixedIds = rows.length
          ? await db.all<{ id: string }>(
              `SELECT DISTINCT session_id AS id FROM session_items WHERE ref IN (${q(ids.length)})`,
              ids,
            )
          : [];
        const linked = lessons.length
          ? (
              await db.all<Used & { removed: string; curriculum: string; lesson: string }>(
                linkSql,
                cur.map((x) => x.id),
              )
            ).filter(
              (l) =>
                lessons.some((x) => x.curriculum === l.curriculum && x.lesson === l.lesson) &&
                !l.removed.includes(`"${row.origin_id}"`),
            )
          : [];
        const seen = new Set(fixed.map((x) => x.id));
        const extra = linked.filter((x) => !seen.has(x.id) && !!seen.add(x.id));
        return {
          count: new Set([...fixedIds, ...linked].map((x) => x.id)).size,
          classes: rows.map((r) => ({ school: sc.name, name: r.name })),
          sessions: [...fixed, ...extra].map((r) => ({
            school: sc.name,
            schoolId: sc.id,
            id: r.id,
            at: r.at,
            status: r.status,
            classId: r.classId,
            klass: r.klass,
            group: r.grp,
          })),
        };
      }),
    );
    return {
      curricula: cur.map((x) => ({ id: x.id, name: x.name })),
      classes: per.flatMap((x) => x.classes),
      sessionCount: per.reduce((n, x) => n + x.count, 0),
      sessions: per
        .flatMap((x) => x.sessions)
        .sort((a, b) => (b.at ?? 0) - (a.at ?? 0))
        .slice(0, 20),
    };
  },

  /** Tài nguyên R2 (B2): đọc được nếu đọc được một mục dùng tài nguyên này (hoặc mình tải lên). */
  async libAsset(c) {
    const hash = c.params.hash;
    if (!/^[0-9a-f]{64}$/.test(hash)) throw fail(404, 'asset', 'Không có tài nguyên này.');
    const row = await readableAsset(c, hash);
    const obj = row ? await c.env.R2.get(`assets/${hash}`) : null;
    if (!row || !obj) throw fail(404, 'asset', 'Không có tài nguyên này.');
    return new Response(obj.body, {
      headers: {
        'content-type': row.mime,
        'cache-control': 'private, max-age=31536000, immutable',
        etag: `"${hash}"`,
      },
    });
  },
};

// ---------- chỉ cho kiểm (DEV_TOOLS) ----------

export const LIB_DEV_H: Record<string, Handler> = {
  /** Lùi giờ tín hiệu của khóa (đồng hồ giả: "A mất tín hiệu 2 phút"). `course`: mã bài. */
  async devLockAge(c) {
    const row = await sys(c).first<ItemRow>('SELECT origin_id FROM library_items WHERE id = ?', [
      str(c.body.course, 64),
    ]);
    await lockOf(c.env.COURSE_LOCK, 'lib', row?.origin_id ?? str(c.body.course, 64)).age(
      Number(c.body.ms) || 0,
    );
    return { ok: true };
  },
  /** Dữ liệu thô của một bài: dòng `library_items`, bản chụp R2, các gói. */
  async devCourseRaw(c) {
    const id = c.url.searchParams.get('course') ?? '';
    const row = await sys(c).first<ItemRow>('SELECT * FROM library_items WHERE id = ?', [id]);
    if (!row) return json({ error: 'course' }, 404);
    const snap = row.r2_key ? await (await c.env.R2.get(row.r2_key))?.text() : null;
    const packs = await sys(c).all(
      'SELECT seq, label, client, patches FROM course_packs WHERE course_id = ? ORDER BY seq',
      [id],
    );
    return { row, snapshot: snap ?? null, packs };
  },
  /** Xóa một tệp R2 (kiểm khôi phục: tệp mất ở bucket chính). */
  async devR2Delete(c) {
    await c.env.R2.delete(str(c.body.key, 500));
    return { ok: true };
  },
  /** Khóa trong R2 theo tiền tố. */
  async devR2(c) {
    const page = await c.env.R2.list({ prefix: c.url.searchParams.get('prefix') ?? '' });
    return { keys: page.objects.map((o) => o.key) };
  },
};
