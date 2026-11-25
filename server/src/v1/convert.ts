// Chuyển dữ liệu mốc 11 sang mô hình bản 3.0 (mốc 12 đợt 8; KIEN-TRUC.md 12.6, B1–B4; kế hoạch P7, T4).
// Phần nằm gọn trong một kho được tệp di chuyển làm tự động khi khởi động (`sys/0002`–`0006`, `sch/0004`–
// `0007`: vai trò, lớp, học sinh, buổi, `class_teachers`, mã lớp). Phần chép chéo kho (kho trường → D1 `sys`
// + R2) làm ở đây, theo lệnh của Admin (`POST /sys/convert`), sau một lần sao lưu:
// - Bài app (`courses` + `course_packs`): một mục thư viện mỗi bài, nội dung = bản đầy đủ (bản chụp cũ + gói
//   sau đó) ghi thành bản chụp mới `library/<origin>/<bài>/<seq>.json`. Hoàn thành → `approved` (thư viện
//   chung, P7); nháp → `my` (Của tôi của chủ bài). Thùng rác giữ ngày bỏ vào.
// - Storyline → mục `storyline` đã duyệt (mốc 11 là bài của Kho bài trường); mã chiếu giữ nguyên.
// - Giáo trình → `sys.curricula`; lesson là mã bài cũ → tham chiếu `{ ref: origin }` mới.
// - Mẫu (của tôi và của trường, B1) → "Mẫu của tôi" của chủ mẫu; Take note → `user_notes`.
// - Tài nguyên `r2:` của bài, mẫu → `library_assets` (B2); tệp R2 đã có, không chép lại.
// Mã trùng với mục đã có ở `sys` (cùng bài nhập ở hai trường) thì lấy mã mới. Mỗi dòng đã chép ghi ở
// `m11_moves`: chạy lại không chép lần hai. Báo cáo: số dòng trước (kho trường) / sau (đã có ở `sys`).
import { applyPatches, enablePatches, type Patch } from 'immer';
import { newId } from '../../../src/core/ids';
import type { Asset, Course } from '../../../src/core/types';
import { schoolDb, type SchoolStore } from '../schoolDb';
import { d1Store, type Store } from '../sysStore';
import type { Handler, V1Env } from './api';
import { fail } from './http';
import { runBackup } from './ops';

enablePatches();

const HASH = /^[0-9a-f]{64}$/;

export interface TableCount {
  /** Số dòng ở kho trường (mốc 11). */
  before: number;
  /** Số dòng đã có ở `sys` (chép lần này + lần trước). */
  after: number;
  /** Chép lần này. */
  moved: number;
  /** Dòng không chép được (kèm lý do ở `errors`). */
  failed: number;
}
export interface SchoolReport {
  school: string;
  name: string;
  tables: Record<'courses' | 'storylines' | 'curricula' | 'templates' | 'notes', TableCount>;
  /** Lesson trỏ tới bài không có (đã thiếu từ mốc 11): giữ, màn giáo trình báo "Thiếu bài". */
  lessonsMissing: number;
  errors: string[];
}

interface OldCourse {
  id: string;
  origin_id: string;
  rev: number;
  title: string;
  status: string;
  owner_id: string;
  r2_key: string | null;
  last_seq: number;
  snap_seq: number;
  updated_at: number;
  from_id: string | null;
  deleted_at: number | null;
  ratio: string;
}
interface OldStoryline {
  id: string;
  title: string;
  entry: string;
  files: string;
  size: number;
  token: string;
  owner_id: string;
  created_at: number;
}
interface OldTemplate {
  id: string;
  scope: string;
  owner_id: string;
  kind: string;
  name: string;
  tags: string;
  version: number;
  data: string;
  updated_at: number;
}
interface OldAsset {
  hash: string;
  name: string;
  kind: string;
  size: number;
  mime: string;
}

const count = (): TableCount => ({ before: 0, after: 0, moved: 0, failed: 0 });

/** Bảng mốc 11 còn ở kho trường (trường lập ở bản mới vẫn có, rỗng). */
async function hasTable(store: SchoolStore, name: string) {
  return !!(await store.first("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?", [
    name,
  ]));
}

class Mover {
  readonly sys: Store;
  readonly moves = new Map<string, string>();
  /** Mã bài cũ → `origin_id` cũ (lesson của giáo trình cũ trỏ mã bài; mới trỏ dòng bài). */
  readonly originOf = new Map<string, string>();
  constructor(
    readonly env: V1Env,
    readonly school: string,
    readonly store: SchoolStore,
  ) {
    this.sys = d1Store(env.SYS);
  }
  async load() {
    const rows = await this.sys.all<{ kind: string; old_id: string; new_id: string }>(
      'SELECT kind, old_id, new_id FROM m11_moves WHERE school_id = ?',
      [this.school],
    );
    for (const r of rows) this.moves.set(`${r.kind}:${r.old_id}`, r.new_id);
  }
  get(kind: string, old: string) {
    return this.moves.get(`${kind}:${old}`);
  }
  async record(kind: string, old: string, next: string) {
    await this.sys.run(
      'INSERT OR IGNORE INTO m11_moves (school_id, kind, old_id, new_id) VALUES (?, ?, ?, ?)',
      [this.school, kind, old, next],
    );
    this.moves.set(`${kind}:${old}`, next);
  }
  /** Mã còn trống ở bảng `table` của `sys`: giữ mã cũ nếu được, trùng thì mã mới. */
  async freeId(table: string, col: string, id: string, prefix: string) {
    const used = await this.sys.first(`SELECT 1 FROM ${table} WHERE ${col} = ? LIMIT 1`, [id]);
    return used ? newId(prefix) : id;
  }
  /** Thông tin tài nguyên theo băm ở bảng `assets` của trường (tên, loại, cỡ, kiểu). */
  async assetInfo(hash: string, fallback?: Partial<Asset>): Promise<OldAsset> {
    const row = (await hasTable(this.store, 'assets'))
      ? await this.store.first<OldAsset>(
          'SELECT hash, name, kind, size, mime FROM assets WHERE hash = ? LIMIT 1',
          [hash],
        )
      : null;
    if (row) return row;
    const head = await this.env.R2.head(`assets/${hash}`);
    return {
      hash,
      name: fallback?.name ?? hash.slice(0, 12),
      kind: fallback?.type ?? 'file',
      size: head?.size ?? 0,
      mime: head?.httpMetadata?.contentType ?? 'application/octet-stream',
    };
  }
  /** Ghi `library_assets` cho mọi tài nguyên `r2:` của một bảng tài nguyên. */
  async adopt(itemId: string, owner: string, lib: Record<string, Asset> | undefined, at: number) {
    const seen = new Set<string>();
    for (const a of Object.values(lib ?? {})) {
      const h = a?.src?.startsWith('r2:') ? a.src.slice(3) : null;
      if (!h || !HASH.test(h) || seen.has(h)) continue;
      seen.add(h);
      const info = await this.assetInfo(h, a);
      await this.sys.run(
        `INSERT OR IGNORE INTO library_assets (item_id, hash, name, kind, size, mime, owner_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [itemId, h, info.name, info.kind, info.size, info.mime, owner, at],
      );
    }
  }
}

/** Nội dung đầy đủ của bài cũ: bản chụp R2 + gói của kho trường sau bản chụp. */
async function oldContent(m: Mover, r: OldCourse): Promise<Course> {
  const obj = r.r2_key ? await m.env.R2.get(r.r2_key) : null;
  if (!obj) throw new Error(`thiếu bản chụp ${r.r2_key ?? '(trống)'}`);
  let course = (await obj.json()) as Course;
  const packs = await m.store.all<{ patches: string }>(
    'SELECT patches FROM course_packs WHERE course_id = ? AND seq > ? ORDER BY seq',
    [r.id, r.snap_seq],
  );
  for (const p of packs) course = applyPatches(course, JSON.parse(p.patches) as Patch[]);
  return course;
}

async function moveCourses(m: Mover, t: TableCount, errors: string[]) {
  if (!(await hasTable(m.store, 'courses'))) return;
  const rows = await m.store.all<OldCourse>('SELECT * FROM courses ORDER BY origin_id, rev, id');
  t.before = rows.length;
  for (const r of rows) m.originOf.set(r.id, r.origin_id);
  for (const r of rows) {
    if (m.get('course', r.id)) continue;
    try {
      let origin = m.get('origin', r.origin_id);
      if (!origin) {
        origin = await m.freeId('library_items', 'origin_id', r.origin_id, 'c');
        await m.record('origin', r.origin_id, origin);
      }
      const id = await m.freeId('library_items', 'id', r.id, 'c');
      const course = { ...(await oldContent(m, r)), id };
      const key = `library/${origin}/${id}/${r.last_seq}.json`;
      await m.env.R2.put(key, JSON.stringify(course), {
        httpMetadata: { contentType: 'application/json' },
      });
      await m.adopt(id, r.owner_id, course.library, r.updated_at);
      const done = r.status === 'done';
      const from = r.from_id ? (m.get('course', r.from_id) ?? null) : null;
      await m.sys.run(
        `INSERT INTO library_items (id, origin_id, kind, rev, title, status, owner_id, r2_key, reviewed_by,
         reviewed_at, submitted_at, updated_at, last_seq, snap_seq, from_id, deleted_at, ratio, streak_from,
         visibility)
         VALUES (?, ?, 'course', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        [
          id,
          origin,
          r.rev,
          r.title,
          done ? 'approved' : 'my',
          r.owner_id,
          key,
          done ? 'm11' : null,
          done ? r.updated_at : null,
          done ? r.updated_at : null,
          r.updated_at,
          r.last_seq,
          r.last_seq,
          from,
          r.deleted_at,
          r.ratio || '16:9',
          done ? 'public' : 'private',
        ],
      );
      await m.record('course', r.id, id);
      t.moved++;
    } catch (e) {
      t.failed++;
      errors.push(`Bài ${r.id}: ${(e as Error).message}`);
    }
  }
  t.after = rows.filter((r) => m.get('course', r.id)).length;
}

async function moveStorylines(m: Mover, t: TableCount, errors: string[]) {
  if (!(await hasTable(m.store, 'storylines'))) return;
  const rows = await m.store.all<OldStoryline>('SELECT * FROM storylines ORDER BY id');
  t.before = rows.length;
  for (const r of rows) {
    if (m.get('storyline', r.id)) continue;
    try {
      const id = await m.freeId('library_items', 'id', r.id, 'sl');
      const files = JSON.parse(r.files) as Record<
        string,
        { hash: string; mime: string; size: number }
      >;
      await m.sys.run(
        `INSERT INTO library_items (id, origin_id, kind, rev, title, status, owner_id, reviewed_by, reviewed_at,
         submitted_at, updated_at, file, entry, token, size, visibility)
         VALUES (?, ?, 'storyline', 1, ?, 'approved', ?, 'm11', ?, ?, ?, ?, ?, ?, ?, 'public')`,
        [
          id,
          id,
          r.title,
          r.owner_id,
          r.created_at,
          r.created_at,
          r.created_at,
          r.files,
          r.entry,
          r.token,
          r.size,
        ],
      );
      const seen = new Set<string>();
      for (const [path, f] of Object.entries(files)) {
        if (!HASH.test(f.hash) || seen.has(f.hash)) continue;
        seen.add(f.hash);
        await m.sys.run(
          `INSERT OR IGNORE INTO library_assets (item_id, hash, name, kind, size, mime, owner_id, created_at)
           VALUES (?, ?, ?, 'storyline', ?, ?, ?, ?)`,
          [id, f.hash, path.split('/').pop() ?? path, f.size, f.mime, r.owner_id, r.created_at],
        );
      }
      await m.record('storyline', r.id, id);
      t.moved++;
    } catch (e) {
      t.failed++;
      errors.push(`Storyline ${r.id}: ${(e as Error).message}`);
    }
  }
  t.after = rows.filter((r) => m.get('storyline', r.id)).length;
}

async function moveCurricula(m: Mover, t: TableCount, errors: string[], schoolName: string) {
  if (!(await hasTable(m.store, 'curricula'))) return 0;
  const rows = await m.store.all<{ id: string; name: string; data: string; updated_at: number }>(
    'SELECT id, name, data, updated_at FROM curricula ORDER BY id',
  );
  t.before = rows.length;
  let missing = 0;
  for (const r of rows) {
    if (m.get('curriculum', r.id)) continue;
    try {
      const id = await m.freeId('curricula', 'id', r.id, 'cur');
      const same = await m.sys.first('SELECT 1 FROM curricula WHERE name = ?', [r.name]);
      const name = same ? `${r.name} (${schoolName})`.slice(0, 200) : r.name;
      const units = ((JSON.parse(r.data) as { units?: unknown[] }).units ?? []).map((u) => {
        const o = u as { id: string; name: string; lessons?: unknown[] };
        return {
          id: o.id,
          name: o.name,
          lessons: (o.lessons ?? []).map((x) => {
            const old = typeof x === 'string' ? x : String((x as { ref?: unknown })?.ref ?? '');
            const course = m.get('course', old);
            const ref = course
              ? (m.get('origin', m.originOf.get(old) ?? '') ?? course)
              : (m.get('storyline', old) ?? null);
            if (!ref) missing++;
            return { ref: ref ?? old };
          }),
        };
      });
      await m.sys.run('INSERT INTO curricula (id, name, data, updated_at) VALUES (?, ?, ?, ?)', [
        id,
        name,
        JSON.stringify({ units, milestones: [] }),
        r.updated_at,
      ]);
      await m.record('curriculum', r.id, id);
      t.moved++;
    } catch (e) {
      t.failed++;
      errors.push(`Giáo trình ${r.id}: ${(e as Error).message}`);
    }
  }
  t.after = rows.filter((r) => m.get('curriculum', r.id)).length;
  return missing;
}

async function moveTemplates(m: Mover, t: TableCount, errors: string[]) {
  if (!(await hasTable(m.store, 'templates'))) return;
  const rows = await m.store.all<OldTemplate>('SELECT * FROM templates ORDER BY id');
  t.before = rows.length;
  for (const r of rows) {
    if (m.get('template', r.id)) continue;
    try {
      const id = await m.freeId('user_templates', 'id', r.id, 'tpl');
      const data: Record<string, unknown> = { ...(JSON.parse(r.data) as object), id };
      await m.sys.run(
        `INSERT INTO user_templates (id, owner_id, kind, name, tags, version, data, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, r.owner_id, r.kind, r.name, r.tags, r.version, JSON.stringify(data), r.updated_at],
      );
      await m.adopt(
        `tpl:${id}`,
        r.owner_id,
        data.assets as Record<string, Asset> | undefined,
        r.updated_at,
      );
      await m.record('template', r.id, id);
      t.moved++;
    } catch (e) {
      t.failed++;
      errors.push(`Mẫu ${r.id}: ${(e as Error).message}`);
    }
  }
  t.after = rows.filter((r) => m.get('template', r.id)).length;
}

async function moveNotes(m: Mover, t: TableCount, errors: string[]) {
  if (!(await hasTable(m.store, 'notes'))) return;
  const rows = await m.store.all<{
    user_id: string;
    course_origin: string;
    data: string;
    updated_at: number;
  }>('SELECT * FROM notes ORDER BY user_id, course_origin');
  t.before = rows.length;
  const key = (r: { user_id: string; course_origin: string }) => `${r.user_id}|${r.course_origin}`;
  for (const r of rows) {
    if (m.get('note', key(r))) continue;
    try {
      const origin = m.get('origin', r.course_origin) ?? r.course_origin;
      // Đã có note của người này cho bài này ở `sys` (ghi ở bản mới) thì giữ bản ở `sys`.
      await m.sys.run(
        `INSERT OR IGNORE INTO user_notes (user_id, course_origin, data, updated_at) VALUES (?, ?, ?, ?)`,
        [r.user_id, origin, r.data, r.updated_at],
      );
      await m.record('note', key(r), `${r.user_id}|${origin}`);
      t.moved++;
    } catch (e) {
      t.failed++;
      errors.push(`Note ${key(r)}: ${(e as Error).message}`);
    }
  }
  t.after = rows.filter((r) => m.get('note', key(r))).length;
}

/** Chuyển một trường (chạy lại được: dòng đã chép thì bỏ qua). */
export async function convertSchool(env: V1Env, school: { id: string; name: string }) {
  const store = schoolDb(env.SCHOOL_DB, school.id);
  await store.migrations(); // khởi động kho (chạy tệp di chuyển còn thiếu, gồm `sch/0007`)
  const m = new Mover(env, school.id, store);
  await m.load();
  const errors: string[] = [];
  const tables: SchoolReport['tables'] = {
    courses: count(),
    storylines: count(),
    curricula: count(),
    templates: count(),
    notes: count(),
  };
  await moveCourses(m, tables.courses, errors);
  await moveStorylines(m, tables.storylines, errors);
  const lessonsMissing = await moveCurricula(m, tables.curricula, errors, school.name);
  await moveTemplates(m, tables.templates, errors);
  await moveNotes(m, tables.notes, errors);
  const report: SchoolReport = {
    school: school.id,
    name: school.name,
    tables,
    lessonsMissing,
    errors,
  };
  await m.sys.run(
    `INSERT INTO m11_convert (school_id, at, report) VALUES (?, ?, ?)
     ON CONFLICT(school_id) DO UPDATE SET at = excluded.at, report = excluded.report`,
    [school.id, Date.now(), JSON.stringify(report)],
  );
  return report;
}

/**
 * Chuyển mọi trường. Có trường chưa chuyển lần nào thì sao lưu trước (KIEN-TRUC 9.2: khôi phục được về
 * lúc trước khi chuyển). Trả bản sao lưu (nếu có) và báo cáo từng trường.
 */
export async function convertAll(env: V1Env) {
  const schools = (
    await env.SYS.prepare(
      "SELECT id, name FROM schools WHERE status != 'deleted' ORDER BY id",
    ).all<{ id: string; name: string }>()
  ).results;
  const done = new Set(
    (
      await env.SYS.prepare('SELECT school_id FROM m11_convert').all<{ school_id: string }>()
    ).results.map((r) => r.school_id),
  );
  const backup = schools.some((s) => !done.has(s.id)) ? (await runBackup(env)).stamp : null;
  const reports: SchoolReport[] = [];
  for (const s of schools) reports.push(await convertSchool(env, s));
  const ok = reports.every(
    (r) => !r.errors.length && Object.values(r.tables).every((t) => t.before === t.after),
  );
  return { ok, backup, schools: reports };
}

export const CONVERT_H: Record<string, Handler> = {
  /** Admin: chạy lệnh chuyển (mốc 12 đợt 8). Báo cáo chỉ có số dòng, mã trường (K4). */
  sysConvert: async (c) => {
    return convertAll(c.env);
  },
  /** Admin: báo cáo lần chuyển gần nhất của từng trường. */
  sysConvertReport: async (c) => {
    const rows = await c.env.SYS.prepare(
      'SELECT school_id, at, report FROM m11_convert ORDER BY school_id',
    ).all<{ school_id: string; at: number; report: string }>();
    return rows.results.map((r) => ({ at: r.at, ...(JSON.parse(r.report) as SchoolReport) }));
  },
  /** Dev: chạy câu lệnh trên kho trường (dựng dữ liệu mốc 11 cho kiểm chuyển). */
  devSchoolSql: async (c) => {
    const school = String(c.body.school ?? '');
    const list = Array.isArray(c.body.stmts) ? c.body.stmts : [];
    const store = schoolDb(c.env.SCHOOL_DB, school);
    let n = 0;
    for (const s of list as { sql: string; params?: (string | number | null)[] }[])
      n += await store.run(String(s.sql), s.params ?? []);
    return { ok: true, rows: n };
  },
  /** Dev: ghi một tệp JSON vào R2 (bản chụp bài mốc 11). */
  devR2Put: async (c) => {
    const key = String(c.body.key ?? '');
    if (!/^(courses|assets)\//.test(key))
      throw fail(400, 'key', 'Chỉ ghi được courses/… hoặc assets/….');
    await c.env.R2.put(key, String(c.body.text ?? ''), {
      httpMetadata: { contentType: String(c.body.mime ?? 'application/json') },
    });
    return { ok: true };
  },
};
