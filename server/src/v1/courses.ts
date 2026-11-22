// Bài giảng trên máy chủ (mốc 11 đợt 5, 6; KIEN-TRUC.md 4.2, 4.3, 5.2).
// - Nội dung một bài = bản chụp R2 `courses/<trường>/<bài>/<seq>.json` (ở `snap_seq`) + các gói thay đổi
//   `course_packs` có `seq` lớn hơn. Mỗi 50 gói hoặc khi đóng bài thì ghi bản chụp mới, xóa gói cũ.
// - Gửi gói: đúng `seq` kế tiếp + đúng máy đang giữ khóa (`CourseLock`) → áp gói → tách tài nguyên
//   nhúng ra R2 → kiểm schema → ghi. Sai `seq` trả "lệch" kèm cờ `foreign` (có người khác đã sửa, K2).
// - Tài nguyên `data:` trong `library` được tách ra R2 `assets/<sha256>` (trùng băm thì không ghi lại),
//   `src` thành `r2:<sha256>`: JSON bài trên máy chủ không chứa `data:`. Đọc qua `/assets/:hash` (kiểm
//   tài nguyên đã đăng ký ở trường).
import { applyPatches, enablePatches, type Patch } from 'immer';
import { assetBytes } from '../../../src/core/assetHash';
import { DONE_MSG, markDone, nextRev, unlockDone } from '../../../src/core/courseLife';
import type { Asset, Course } from '../../../src/core/types';
import { validateWith } from '../../../src/core/validateRules';
import { can } from '../can';
import { lockOf, type Holder } from '../courseLock';
import check from '../gen/courseCheck.js';
import { schoolDb } from '../schoolDb';
import { hex, randomHex } from '../secret';
import type { Ctx, Handler } from './api';
import { fail, json, str } from './http';

enablePatches();

export const SNAP_EVERY = 50;
export const TRASH_DAYS = 30;
const DAY = 24 * 60 * 60_000;
const now = () => Date.now();

export interface CourseRow {
  id: string;
  origin_id: string;
  rev: number;
  title: string;
  status: string;
  owner_id: string;
  r2_key: string | null;
  last_seq: number;
  updated_at: number;
  from_id: string | null;
  snap_seq: number;
  deleted_at: number | null;
  ratio: string;
  edit_client: string | null;
  streak_from: number;
}

const MSG = {
  course: 'Không có bài này.',
  trash: 'Bài đang ở Thùng rác. Khôi phục trước khi sửa.',
  lock: (name: string) => `${name} đang sửa bài này.`,
  seq: 'Bài trên máy chủ đã đổi. Tải lại bản mới.',
  invalid: (e: string) => `Dữ liệu bài không hợp lệ: ${e}`,
  done: DONE_MSG,
  status:
    'Đổi trạng thái Nháp / Hoàn thành bằng nút "Hoàn thành" / "Mở khóa", không qua gói sửa bài.',
};

const sch = (c: Ctx) => c.school!.id;
const store = (c: Ctx) => c.db!;

/** Người gọi có được soạn bài của `ownerId` không (bảng 7.1: giáo viên chỉ bài của mình). */
const mayAuthor = (c: Ctx, ownerId: string) =>
  can(c.principal!, 'course.author', { ownerId, read: c.req.method === 'GET' });

/**
 * Dòng bài theo `:crid`, đã kiểm quyền soạn. `shared`: bài Hoàn thành của trường thì mọi thành viên được
 * đọc (Kho bài dùng chung, đợt 7).
 */
async function rowOf(
  c: Ctx,
  opts: { deleted?: boolean; shared?: boolean } = {},
): Promise<CourseRow> {
  const row = await store(c).first<CourseRow>('SELECT * FROM courses WHERE id = ?', [
    c.params.crid,
  ]);
  if (!row || (row.deleted_at !== null && !opts.deleted)) throw fail(404, 'course', MSG.course);
  const shared = opts.shared && row.status === 'done' && row.deleted_at === null;
  if (!shared && !mayAuthor(c, row.owner_id))
    throw fail(403, 'forbidden', 'Bạn không có quyền với bài này.');
  return row;
}

const meta = (r: CourseRow, names: Map<string, string>) => ({
  id: r.id,
  title: r.title,
  updatedAt: r.updated_at,
  status: r.status === 'done' ? 'done' : 'draft',
  rev: r.rev,
  ratio: r.ratio,
  ownerId: r.owner_id,
  ownerName: names.get(r.owner_id) ?? '',
  ...(r.deleted_at !== null ? { deletedAt: r.deleted_at } : {}),
});

export async function ownerNames(c: Ctx, rows: { owner_id: string }[]) {
  const ids = [...new Set(rows.map((r) => r.owner_id))];
  const names = new Map<string, string>();
  if (!ids.length) return names;
  const res = await c.env.SYS.prepare(
    `SELECT id, name FROM users WHERE id IN (${ids.map(() => '?').join(',')})`,
  )
    .bind(...ids)
    .all<{ id: string; name: string }>();
  for (const u of res.results) names.set(u.id, u.name);
  return names;
}

// ---------- nội dung bài ----------

/** Bản đang có của vài bài vừa dùng (theo `seq`: nội dung chỉ đổi khi `seq` đổi). */
const cache = new Map<string, { seq: number; course: Course }>();
const cacheKey = (c: Ctx, id: string) => `${sch(c)}:${id}`;
function remember(c: Ctx, id: string, seq: number, course: Course) {
  const k = cacheKey(c, id);
  cache.delete(k);
  cache.set(k, { seq, course });
  while (cache.size > 16) cache.delete(cache.keys().next().value!);
}

/** Bỏ bản nhớ của mọi bài một trường (sau khi khôi phục kho của trường, đợt 9). */
export function forgetSchool(schoolId: string) {
  for (const k of [...cache.keys()]) if (k.startsWith(`${schoolId}:`)) cache.delete(k);
}

async function content(c: Ctx, row: CourseRow): Promise<Course> {
  const hit = cache.get(cacheKey(c, row.id));
  if (hit && hit.seq === row.last_seq) return hit.course;
  const obj = row.r2_key ? await c.env.R2.get(row.r2_key) : null;
  if (!obj) throw fail(500, 'snapshot', 'Không đọc được bản lưu của bài trên máy chủ.');
  let course = (await obj.json()) as Course;
  const packs = await store(c).all<{ patches: string }>(
    'SELECT patches FROM course_packs WHERE course_id = ? AND seq > ? ORDER BY seq',
    [row.id, row.snap_seq],
  );
  for (const p of packs) course = applyPatches(course, JSON.parse(p.patches) as Patch[]);
  remember(c, row.id, row.last_seq, course);
  return course;
}

const snapKey = (c: Ctx, id: string, seq: number) => `courses/${sch(c)}/${id}/${seq}.json`;

async function writeSnapshot(c: Ctx, id: string, seq: number, course: Course) {
  const key = snapKey(c, id, seq);
  await c.env.R2.put(key, JSON.stringify(course), {
    httpMetadata: { contentType: 'application/json' },
  });
  return key;
}

/** Ghi bản chụp nếu còn gói sau bản chụp cũ (đóng bài hoặc đủ 50 gói), rồi xóa gói cũ. */
async function snapshotNow(c: Ctx, row: CourseRow) {
  if (row.last_seq <= row.snap_seq) return;
  const course = await content(c, row);
  const key = await writeSnapshot(c, row.id, row.last_seq, course);
  await store(c).batch([
    {
      sql: 'UPDATE courses SET snap_seq = ?, r2_key = ? WHERE id = ? AND last_seq = ?',
      params: [row.last_seq, key, row.id, row.last_seq],
    },
    {
      sql: 'DELETE FROM course_packs WHERE course_id = ? AND seq <= ?',
      params: [row.id, row.last_seq],
    },
  ]);
}

/** Ghi cả bài đè lên dòng có sẵn: bản chụp mới ở `seq` kế tiếp, xóa gói cũ. Trả `seq` mới. */
async function rewrite(c: Ctx, old: CourseRow, course: Course, client: string) {
  const seq = old.last_seq + 1;
  const key = await writeSnapshot(c, course.id, seq, course);
  const [title, ratio, status, rev] = summary(course);
  await store(c).batch([
    {
      sql: `UPDATE courses SET title = ?, ratio = ?, status = ?, rev = ?, last_seq = ?, snap_seq = ?,
            r2_key = ?, updated_at = ?, edit_client = ?, streak_from = ? WHERE id = ?`,
      params: [title, ratio, status, rev, seq, seq, key, now(), `put:${client}`, seq, course.id],
    },
    { sql: 'DELETE FROM course_packs WHERE course_id = ?', params: [course.id] },
  ]);
  remember(c, course.id, seq, course);
  return seq;
}

// ---------- tài nguyên ----------

const dataMime = (src: string) => /^data:([^;,]*)/.exec(src)?.[1] || 'application/octet-stream';

/**
 * Tách tài nguyên nhúng `data:` của `library` ra R2 (`assets/<sha256>`, trùng băm thì không ghi lại),
 * đăng ký vào bảng `assets` của trường và thay `src` bằng `r2:<sha256>`. Trả bản mới và bảng
 * chuỗi `data:` cũ → `r2:` mới (để sửa theo trong gói thay đổi).
 */
async function extractAssets(
  c: Ctx,
  course: Course,
): Promise<{ course: Course; map: Map<string, string> }> {
  const { lib, map } = await libToR2(c, course.library ?? {}, {
    scope: 'course',
    origin: course.id,
  });
  return { course: map.size ? { ...course, library: lib } : course, map };
}

/** Như `extractAssets`, cho một bảng tài nguyên bất kỳ (bài, Mẫu của tôi). */
export async function libToR2(
  c: Ctx,
  lib: Record<string, Asset>,
  reg: { scope: 'course' | 'teacher' | 'school'; origin: string | null },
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
      await store(c).run(
        `INSERT OR IGNORE INTO assets (hash, name, kind, size, mime, scope, owner_id, course_origin, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [hash, a.name, a.type, bytes.length, mime, reg.scope, c.user!.id, reg.origin, now()],
      );
      ref = `r2:${hash}`;
      map.set(a.src, ref);
    }
    library[id] = { ...a, src: ref, hash: hash! };
  }
  return { lib: library, map };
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

const lockStub = (c: Ctx, id: string) => lockOf(c.env.COURSE_LOCK, sch(c), id);
const holderOut = (h: Holder | null) => (h ? { name: h.name, userId: h.userId } : null);

/** Cột tóm tắt lấy từ nội dung bài. */
const summary = (course: Course) => [
  (course.title ?? '').slice(0, 200),
  course.frame.ratio,
  course.status === 'done' ? 'done' : 'draft',
  course.rev ?? 1,
];

// ---------- đường dẫn ----------

export const COURSE_H: Record<string, Handler> = {
  async courses(c) {
    const rows = (
      await store(c).all<CourseRow>(
        'SELECT * FROM courses WHERE deleted_at IS NULL ORDER BY updated_at DESC',
      )
    ).filter((r) => mayAuthor(c, r.owner_id));
    const names = await ownerNames(c, rows);
    return rows.map((r) => meta(r, names));
  },

  async courseTrash(c) {
    const old = now() - TRASH_DAYS * DAY;
    const all = (
      await store(c).all<CourseRow>(
        'SELECT * FROM courses WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC',
      )
    ).filter((r) => mayAuthor(c, r.owner_id));
    for (const r of all.filter((r) => r.deleted_at! < old)) await purge(c, r);
    const rows = all.filter((r) => r.deleted_at! >= old);
    const names = await ownerNames(c, rows);
    return rows.map((r) => meta(r, names));
  },

  async courseGet(c) {
    const row = await rowOf(c, { shared: true });
    const course = await content(c, row);
    const holder = await lockStub(c, row.id).peek();
    return { course, seq: row.last_seq, holder: holderOut(holder) };
  },

  /** Ghi cả bài (tạo mới, nhân bản, nhập tệp, đổi tên ở danh sách). Người khác đang sửa thì từ chối. */
  async coursePut(c) {
    const client = str(c.body.client, 64);
    let course = checkCourse(c.body.course);
    if (course.id !== c.params.crid) throw fail(400, 'id', 'Mã bài không khớp đường dẫn.');
    const old = await store(c).first<CourseRow>('SELECT * FROM courses WHERE id = ?', [course.id]);
    if (old) {
      if (!mayAuthor(c, old.owner_id))
        throw fail(403, 'forbidden', 'Bạn không có quyền với bài này.');
      if (old.deleted_at !== null) throw fail(409, 'trash', MSG.trash);
      if (old.status === 'done') throw fail(409, 'done', MSG.done);
      if ((course.status ?? 'draft') !== old.status) throw fail(422, 'status', MSG.status);
      const h = await lockStub(c, old.id).peek();
      if (h && h.client !== client)
        throw fail(409, 'lock', MSG.lock(h.name), { holder: holderOut(h) });
    }
    course = (await extractAssets(c, course)).course;
    if (old) return { ok: true, seq: await rewrite(c, old, course, client) };
    const seq = 0;
    const key = await writeSnapshot(c, course.id, seq, course);
    const [title, ratio, status, rev] = summary(course);
    await store(c).run(
      `INSERT INTO courses (id, origin_id, rev, title, status, owner_id, r2_key, last_seq, updated_at,
       from_id, snap_seq, ratio, edit_client, streak_from) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?, ?, 0)`,
      [
        course.id,
        course.id,
        rev,
        title,
        status,
        c.user!.id,
        key,
        now(),
        course.from ?? null,
        ratio,
        `put:${client}`,
      ],
    );
    remember(c, course.id, seq, course);
    return { ok: true, seq };
  },

  async courseTrashMove(c) {
    const row = await rowOf(c);
    const h = await lockStub(c, row.id).peek();
    const client = str(c.body.client, 64);
    if (h && h.client !== client)
      throw fail(409, 'lock', MSG.lock(h.name), { holder: holderOut(h) });
    await store(c).run('UPDATE courses SET deleted_at = ? WHERE id = ?', [now(), row.id]);
    return { ok: true };
  },

  async courseRestore(c) {
    const row = await rowOf(c, { deleted: true });
    await store(c).run('UPDATE courses SET deleted_at = NULL WHERE id = ?', [row.id]);
    return { ok: true };
  },

  /** Xóa hẳn: chỉ bài đã ở Thùng rác (hỏi xác nhận ở app, SPEC 8.8). */
  async courseDelete(c) {
    const row = await rowOf(c, { deleted: true });
    if (row.deleted_at === null)
      throw fail(409, 'notTrash', 'Chỉ xóa hẳn được bài đã ở Thùng rác.');
    await purge(c, row);
    return { ok: true };
  },

  /** Một gói thay đổi (KIEN-TRUC 5.2). */
  async coursePack(c) {
    const row = await rowOf(c);
    const client = str(c.body.client, 64);
    const seq = Number(c.body.seq);
    const base = Number(c.body.base);
    const patches = c.body.patches;
    if (!client || !Number.isInteger(seq) || seq < 1 || !Array.isArray(patches))
      throw fail(400, 'pack', 'Gói thay đổi thiếu dữ liệu.');
    if (row.status === 'done') throw fail(409, 'done', MSG.done);
    // Gửi lại gói đã ghi (mất trả lời lần trước): coi như đạt, không ghi hai lần.
    const had = await store(c).first<{ client: string }>(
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
    const claim = await lockStub(c, row.id).claim(client, c.user!.id, c.user!.name);
    if (!claim.ok)
      throw fail(409, 'lock', MSG.lock(claim.holder.name), { holder: holderOut(claim.holder) });
    let next: Course;
    try {
      next = applyPatches(await content(c, row), patches as Patch[]);
    } catch {
      throw fail(422, 'patch', 'Gói thay đổi không áp được lên bài trên máy chủ.');
    }
    if ((next.status ?? 'draft') !== row.status) throw fail(422, 'status', MSG.status);
    const ex = await extractAssets(c, next);
    const course = checkCourse(ex.course);
    const stored = ex.map.size ? swapStrings(patches, ex.map) : patches;
    const [title, ratio, status, rev] = summary(course);
    await store(c).batch([
      {
        sql: 'INSERT INTO course_packs (course_id, seq, label, patches, by, at, client) VALUES (?, ?, ?, ?, ?, ?, ?)',
        params: [
          row.id,
          seq,
          str(c.body.label, 200),
          JSON.stringify(stored),
          c.user!.id,
          now(),
          client,
        ],
      },
      {
        sql: `UPDATE courses SET last_seq = ?, title = ?, ratio = ?, status = ?, rev = ?, updated_at = ?,
              edit_client = ?, streak_from = ? WHERE id = ?`,
        params: [
          seq,
          title,
          ratio,
          status,
          rev,
          now(),
          client,
          ownStreak ? row.streak_from : seq,
          row.id,
        ],
      },
    ]);
    remember(c, row.id, seq, course);
    if (seq - row.snap_seq >= SNAP_EVERY)
      await snapshotNow(c, { ...row, last_seq: seq, edit_client: client });
    return { ok: true, seq };
  },

  /** Xin khóa / gửi tín hiệu (30 giây một lần). */
  async courseLock(c) {
    const row = await rowOf(c);
    const client = str(c.body.client, 64);
    if (!client) throw fail(400, 'client', 'Thiếu mã máy.');
    const claim = await lockStub(c, row.id).claim(client, c.user!.id, c.user!.name);
    return claim.ok
      ? { ok: true, seq: row.last_seq }
      : { ok: false, seq: row.last_seq, holder: holderOut(claim.holder) };
  },

  /** Nhả khóa khi đóng bài; ghi bản chụp R2 (K8). */
  async courseUnlock(c) {
    const row = await rowOf(c);
    await lockStub(c, row.id).release(str(c.body.client, 64));
    await snapshotNow(c, row);
    return { ok: true };
  },

  /**
   * Hoàn thành / Mở khóa (SPEC §11.3, bảng 7.1 "Hoàn thành / mở khóa / bản mới": giáo viên, người soạn chỉ
   * bài của mình). Ghi bản chụp mới như ghi cả bài. Người khác đang sửa thì từ chối.
   */
  async courseStatus(c) {
    const row = await rowOf(c);
    if (!can(c.principal!, 'course.status', { ownerId: row.owner_id }))
      throw fail(403, 'forbidden', 'Chỉ chủ bài (hoặc quản trị trường) đổi được trạng thái bài.');
    const to = c.body.to === 'done' ? 'done' : c.body.to === 'draft' ? 'draft' : null;
    if (!to) throw fail(400, 'to', 'Thiếu trạng thái mới.');
    if (row.status === to) return { ok: true, seq: row.last_seq };
    const client = str(c.body.client, 64);
    const h = await lockStub(c, row.id).peek();
    if (h && h.client !== client)
      throw fail(409, 'lock', MSG.lock(h.name), { holder: holderOut(h) });
    const cur = await content(c, row);
    const course = to === 'done' ? markDone(cur) : unlockDone(cur);
    const seq = await rewrite(c, row, course, client);
    return { ok: true, seq };
  },

  /** Bản mới (§11.3): bài mới `rev + 1`, `from` = bản trước, cùng dòng bài (`origin_id`). */
  async courseNewRev(c) {
    const row = await rowOf(c, { shared: true });
    if (row.status !== 'done') throw fail(409, 'notDone', 'Chỉ tạo bản mới từ bài đã Hoàn thành.');
    // Bảng 7.1 "Hoàn thành / mở khóa / bản mới": người soạn, giáo viên chỉ bài của mình. Bài của người khác
    // thì dùng "Nhân bản" (bản sao về nháp của mình).
    if (!can(c.principal!, 'course.status', { ownerId: row.owner_id }))
      throw fail(
        403,
        'forbidden',
        'Chỉ chủ bài (hoặc quản trị trường) tạo được bản mới. Dùng "Nhân bản".',
      );
    const want = str(c.body.id, 64);
    const id = /^[\w-]{4,64}$/.test(want) ? want : `c_${randomHex(8)}`;
    if (await store(c).first('SELECT id FROM courses WHERE id = ?', [id]))
      throw fail(409, 'id', 'Mã bài mới đã có.');
    const course = checkCourse(nextRev(await content(c, row), id));
    const key = await writeSnapshot(c, id, 0, course);
    const [title, ratio, status, rev] = summary(course);
    await store(c).run(
      `INSERT INTO courses (id, origin_id, rev, title, status, owner_id, r2_key, last_seq, updated_at,
       from_id, snap_seq, ratio, edit_client, streak_from) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?, NULL, 0)`,
      [id, row.origin_id, rev, title, status, c.user!.id, key, now(), row.id, ratio],
    );
    remember(c, id, 0, course);
    return { ok: true, id, rev };
  },

  /** Kho bài (§11.3): bài Hoàn thành của trường và bài Storyline; mọi thành viên trường xem được. */
  async kho(c) {
    const rows = await store(c).all<CourseRow>(
      "SELECT * FROM courses WHERE deleted_at IS NULL AND status = 'done' ORDER BY updated_at DESC",
    );
    const sl = await store(c).all<{
      id: string;
      title: string;
      owner_id: string;
      created_at: number;
      size: number;
    }>('SELECT id, title, owner_id, created_at, size FROM storylines ORDER BY created_at DESC');
    const names = await ownerNames(c, [...rows, ...sl.map((x) => ({ owner_id: x.owner_id }))]);
    return [
      ...rows.map((r) => ({
        kind: 'course',
        id: r.id,
        title: r.title,
        rev: r.rev,
        ratio: r.ratio,
        doneAt: r.updated_at,
        ownerId: r.owner_id,
        ownerName: names.get(r.owner_id) ?? '',
        originId: r.origin_id,
      })),
      ...sl.map((x) => ({
        kind: 'storyline',
        id: x.id,
        title: x.title,
        rev: 1,
        doneAt: x.created_at,
        size: x.size,
        ownerId: x.owner_id,
        ownerName: names.get(x.owner_id) ?? '',
      })),
    ];
  },

  /** Đọc tài nguyên của trường (đã đăng ký trong bảng `assets`). */
  async assetGet(c) {
    const hash = c.params.hash;
    if (!/^[0-9a-f]{64}$/.test(hash)) throw fail(404, 'asset', 'Không có tài nguyên này.');
    const row = await store(c).first<{ mime: string }>(
      'SELECT mime FROM assets WHERE hash = ? LIMIT 1',
      [hash],
    );
    const obj = row ? await c.env.R2.get(`assets/${hash}`) : null;
    if (!row || !obj) throw fail(404, 'asset', 'Không có tài nguyên này.');
    return new Response(obj.body, {
      headers: {
        'content-type': row.mime,
        // Đặt tên theo băm nội dung nên không bao giờ đổi: trình duyệt giữ được lâu (tải trước khi dạy).
        'cache-control': 'private, max-age=31536000, immutable',
        etag: `"${hash}"`,
      },
    });
  },
};

async function purge(c: Ctx, row: CourseRow) {
  const prefix = `courses/${sch(c)}/${row.id}/`;
  for (let cursor: string | undefined; ;) {
    const page = await c.env.R2.list({ prefix, cursor });
    if (page.objects.length) await c.env.R2.delete(page.objects.map((o) => o.key));
    if (!page.truncated) break;
    cursor = page.cursor;
  }
  await store(c).batch([
    { sql: 'DELETE FROM course_packs WHERE course_id = ?', params: [row.id] },
    { sql: 'DELETE FROM courses WHERE id = ?', params: [row.id] },
  ]);
  cache.delete(cacheKey(c, row.id));
}

// ---------- chỉ cho kiểm (DEV_TOOLS) ----------

export const COURSE_DEV_H: Record<string, Handler> = {
  /** Lùi giờ tín hiệu của khóa (đồng hồ giả: "A mất tín hiệu 2 phút"). */
  async devLockAge(c) {
    await lockOf(c.env.COURSE_LOCK, str(c.body.school), str(c.body.course)).age(
      Number(c.body.ms) || 0,
    );
    return { ok: true };
  },
  /** Dữ liệu thô của một bài: dòng `courses`, bản chụp R2, các gói. */
  async devCourseRaw(c) {
    const school = c.url.searchParams.get('school') ?? '';
    const id = c.url.searchParams.get('course') ?? '';
    const db = schoolDb(c.env.SCHOOL_DB, school);
    const row = await db.first<CourseRow>('SELECT * FROM courses WHERE id = ?', [id]);
    if (!row) return json({ error: 'course' }, 404);
    const snap = row.r2_key ? await (await c.env.R2.get(row.r2_key))?.text() : null;
    const packs = await db.all(
      'SELECT seq, label, client, patches FROM course_packs WHERE course_id = ? ORDER BY seq',
      [id],
    );
    return { row, snapshot: snap ?? null, packs };
  },
  /** Khóa trong R2 theo tiền tố. */
  async devR2(c) {
    const page = await c.env.R2.list({ prefix: c.url.searchParams.get('prefix') ?? '' });
    return { keys: page.objects.map((o) => o.key) };
  },
};
