// Mốc 11 đợt 7: những thứ khác của trường trên máy chủ, ngoài bài giảng (KIEN-TRUC.md 4.2).
// - Giáo trình (SPEC §11.5): `curricula.data` = `{ units: [{ id, name, lessons: [id bài] }] }`.
// - Mẫu (§11.4): `templates.scope` ∈ `teacher` (Mẫu của tôi, chỉ chủ mẫu) / `school` (người soạn chia sẻ
//   cho cả trường). Tài nguyên nhúng của mẫu tách ra R2 như bài giảng.
// - Take note (§6.12): một dòng `notes` cho mỗi (tài khoản, bài); chỉ chủ note đọc / ghi (bảng 7.1).
// - Bài Storyline (§16c): tệp tải lên R2 theo băm (`assets/<sha256>`, trùng thì không tải lại), rồi ghi
//   danh sách tệp; chiếu qua đường có mã ngẫu nhiên, không mang cookie phiên (khung chiếu chạy cô lập).
import {
  cleanPath,
  findEntry,
  mimeOf,
  NO_ENTRY_MSG,
  SL_MAX_FILE,
  SL_MAX_FILES,
  SL_MAX_TOTAL,
  type StorylineFile,
} from '../../../src/core/storyline';
import type { Asset, Template } from '../../../src/core/types';
import { can } from '../can';
import { schoolDb } from '../schoolDb';
import { hex, randomHex } from '../secret';
import type { Ctx, Handler } from './api';
import { libToR2, ownerNames } from './courses';
import { fail, str } from './http';

const now = () => Date.now();
const store = (c: Ctx) => c.db!;
const me = (c: Ctx) => c.user!.id;
const ID = /^[\w-]{1,64}$/;

// ---------- Giáo trình ----------

interface CurriculumRow {
  id: string;
  name: string;
  data: string;
  updated_at: number;
}
interface Unit {
  id: string;
  name: string;
  lessons: string[];
}
const MAX_UNITS = 200;
const MAX_LESSONS = 200;

const curriculumOut = (r: CurriculumRow) => ({
  id: r.id,
  name: r.name,
  units: (JSON.parse(r.data) as { units?: Unit[] }).units ?? [],
  updatedAt: r.updated_at,
});

function readName(v: unknown, what: string) {
  const name = str(v, 200).trim();
  if (!name) throw fail(400, 'name', `Thiếu tên ${what}.`);
  return name;
}

/** Kiểm cấu trúc `units` (§11.5) và mọi bài trỏ tới đều có trong trường. */
async function readUnits(c: Ctx, v: unknown): Promise<Unit[]> {
  if (!Array.isArray(v) || v.length > MAX_UNITS)
    throw fail(400, 'units', 'Danh sách Unit không hợp lệ.');
  const units: Unit[] = v.map((u: unknown) => {
    const o = (u ?? {}) as Record<string, unknown>;
    const id = str(o.id, 64);
    if (!ID.test(id)) throw fail(400, 'units', 'Unit thiếu mã.');
    const lessons = o.lessons;
    if (!Array.isArray(lessons) || lessons.length > MAX_LESSONS)
      throw fail(400, 'units', `Unit "${str(o.name)}" có danh sách bài không hợp lệ.`);
    return {
      id,
      name: readName(o.name, 'Unit'),
      lessons: lessons.map((x) => {
        const s = str(x, 64);
        if (!ID.test(s)) throw fail(400, 'units', 'Mã bài không hợp lệ.');
        return s;
      }),
    };
  });
  const ids = [...new Set(units.flatMap((u) => u.lessons))];
  if (ids.length) {
    const marks = ids.map(() => '?').join(',');
    const have = new Set(
      [
        ...(await store(c).all<{ id: string }>(
          `SELECT id FROM courses WHERE deleted_at IS NULL AND id IN (${marks})`,
          ids,
        )),
        ...(await store(c).all<{ id: string }>(
          `SELECT id FROM storylines WHERE id IN (${marks})`,
          ids,
        )),
      ].map((r) => r.id),
    );
    const miss = ids.filter((id) => !have.has(id));
    if (miss.length)
      throw fail(422, 'lesson', 'Có bài không còn trong Kho bài của trường.', { miss });
  }
  return units;
}

async function curriculumOf(c: Ctx): Promise<CurriculumRow> {
  const row = await store(c).first<CurriculumRow>('SELECT * FROM curricula WHERE id = ?', [
    c.params.cuid,
  ]);
  if (!row) throw fail(404, 'curriculum', 'Không có giáo trình này.');
  return row;
}

// ---------- Mẫu ----------

interface TemplateRow {
  id: string;
  scope: string;
  owner_id: string;
  kind: string;
  name: string;
  data: string;
  updated_at: number;
}
const KINDS = ['block', 'contentCard', 'quizCard', 'object', 'task', 'slide', 'lesson'];
/** Cỡ tối đa của một mẫu sau khi tách tài nguyên (một dòng SQLite của Durable Object tối đa 2 MB). */
const TPL_MAX = 1_500_000;

/** Được ghi / xóa mẫu này không: Mẫu của tôi chỉ chủ mẫu; mẫu trường thì chủ mẫu hoặc quản trị trường. */
function mayEditTemplate(c: Ctx, row: TemplateRow) {
  if (row.owner_id === me(c)) return true;
  return row.scope === 'school' && c.principal!.roles.includes('school_admin');
}

// ---------- Storyline ----------

interface StorylineRow {
  id: string;
  title: string;
  entry: string;
  files: string;
  size: number;
  token: string;
  owner_id: string;
  created_at: number;
}
const HASH = /^[0-9a-f]{64}$/;

function readFiles(v: unknown): StorylineFile[] {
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

async function storylineOf(c: Ctx): Promise<StorylineRow> {
  const row = await store(c).first<StorylineRow>('SELECT * FROM storylines WHERE id = ?', [
    c.params.slid,
  ]);
  if (!row) throw fail(404, 'storyline', 'Không có bài Storyline này.');
  return row;
}

/** Đường chiếu bài (không cần cookie): `/api/v1/sl/<trường>/<bài>/<mã>/<tệp khởi chạy>`. */
const launchUrl = (school: string, r: StorylineRow) =>
  `/api/v1/sl/${encodeURIComponent(school)}/${encodeURIComponent(r.id)}/${r.token}/${r.entry
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;

/** Khung chiếu chạy ở gốc riêng (sandbox), không đọc được cookie hay dữ liệu của app. */
const SL_CSP =
  "sandbox allow-scripts allow-forms allow-popups allow-pointer-lock allow-modals; frame-ancestors 'self'";

// ---------- đường dẫn ----------

export const KHO_H: Record<string, Handler> = {
  // Giáo trình
  async curricula(c) {
    const rows = await store(c).all<CurriculumRow>('SELECT * FROM curricula ORDER BY name');
    return rows.map(curriculumOut);
  },
  async curriculumCreate(c) {
    const row: CurriculumRow = {
      id: `cu_${randomHex(6)}`,
      name: readName(c.body.name, 'giáo trình'),
      data: JSON.stringify({ units: [] }),
      updated_at: now(),
    };
    await store(c).run('INSERT INTO curricula (id, name, data, updated_at) VALUES (?, ?, ?, ?)', [
      row.id,
      row.name,
      row.data,
      row.updated_at,
    ]);
    return curriculumOut(row);
  },
  async curriculumPut(c) {
    const old = await curriculumOf(c);
    const name = readName(c.body.name, 'giáo trình');
    const units = await readUnits(c, c.body.units);
    const row = { ...old, name, data: JSON.stringify({ units }), updated_at: now() };
    await store(c).run('UPDATE curricula SET name = ?, data = ?, updated_at = ? WHERE id = ?', [
      row.name,
      row.data,
      row.updated_at,
      row.id,
    ]);
    return curriculumOut(row);
  },
  /** Xóa giáo trình (app hỏi xác nhận, SPEC 8.8). Bài trong Kho bài không bị đụng. */
  async curriculumDelete(c) {
    const row = await curriculumOf(c);
    await store(c).run('DELETE FROM curricula WHERE id = ?', [row.id]);
    return { ok: true };
  },

  // Mẫu
  async templates(c) {
    const rows = await store(c).all<TemplateRow>(
      "SELECT * FROM templates WHERE (scope = 'teacher' AND owner_id = ?) OR scope = 'school' ORDER BY updated_at",
      [me(c)],
    );
    const names = await ownerNames(c, rows);
    return rows.map((r) => ({
      scope: r.scope,
      ownerId: r.owner_id,
      ownerName: names.get(r.owner_id) ?? '',
      mine: r.owner_id === me(c),
      template: JSON.parse(r.data) as Template,
    }));
  },
  async templatePut(c) {
    const id = c.params.tid;
    const tpl = c.body.template as Template | undefined;
    if (!tpl || typeof tpl !== 'object' || tpl.id !== id || !ID.test(id))
      throw fail(400, 'template', 'Mẫu không hợp lệ (thiếu mã hoặc mã không khớp).');
    if (!KINDS.includes(String(tpl.kind)) || typeof tpl.name !== 'string')
      throw fail(400, 'template', 'Mẫu không hợp lệ (loại hoặc tên).');
    const old = await store(c).first<TemplateRow>('SELECT * FROM templates WHERE id = ?', [id]);
    if (old && !mayEditTemplate(c, old))
      throw fail(403, 'forbidden', 'Mẫu này của người khác; bạn chỉ dùng được, không sửa được.');
    const scope =
      c.body.scope === 'school'
        ? 'school'
        : c.body.scope === 'teacher'
          ? 'teacher'
          : (old?.scope ?? 'teacher');
    if (scope === 'school' && old?.scope !== 'school' && !can(c.principal!, 'template.share', {}))
      throw fail(403, 'forbidden', 'Chỉ người soạn (hoặc quản trị trường) chia sẻ mẫu cho trường.');
    if (scope === 'teacher' && old && old.scope === 'school' && old.owner_id !== me(c))
      throw fail(403, 'forbidden', 'Chỉ chủ mẫu thôi chia sẻ được mẫu này.');
    let data: Template = tpl;
    if (tpl.assets && typeof tpl.assets === 'object') {
      const { lib } = await libToR2(c, tpl.assets as Record<string, Asset>, {
        scope: scope === 'school' ? 'school' : 'teacher',
        origin: null,
      });
      data = { ...tpl, assets: lib };
    }
    const text = JSON.stringify(data);
    if (text.length > TPL_MAX) throw fail(413, 'size', 'Mẫu quá lớn để lưu lên máy chủ.');
    const owner = old?.owner_id ?? me(c);
    await store(c).run(
      `INSERT INTO templates (id, scope, owner_id, kind, name, tags, version, data, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET scope = excluded.scope, kind = excluded.kind, name = excluded.name,
       tags = excluded.tags, version = excluded.version, data = excluded.data, updated_at = excluded.updated_at`,
      [
        id,
        scope,
        owner,
        String(tpl.kind),
        tpl.name.slice(0, 200),
        JSON.stringify(tpl.tags ?? []),
        Number(tpl.version) || 1,
        text,
        now(),
      ],
    );
    return { ok: true, scope, template: data };
  },
  async templateDelete(c) {
    const old = await store(c).first<TemplateRow>('SELECT * FROM templates WHERE id = ?', [
      c.params.tid,
    ]);
    if (!old || (old.scope === 'teacher' && old.owner_id !== me(c)))
      throw fail(404, 'template', 'Không có mẫu này.');
    if (!mayEditTemplate(c, old))
      throw fail(403, 'forbidden', 'Mẫu này của người khác; bạn không xóa được.');
    await store(c).run('DELETE FROM templates WHERE id = ?', [old.id]);
    return { ok: true };
  },

  // Take note: lọc theo tài khoản người gọi; không có đường đọc note của người khác.
  async noteGet(c) {
    const row = await store(c).first<{ data: string }>(
      'SELECT data FROM notes WHERE user_id = ? AND course_origin = ?',
      [me(c), c.params.crid],
    );
    return { lessons: row ? (JSON.parse(row.data) as Record<string, string>) : {} };
  },
  async notePut(c) {
    const lesson = str(c.body.lesson, 64);
    if (!ID.test(lesson)) throw fail(400, 'lesson', 'Thiếu mã layer bài học.');
    const body = str(c.body.body, 100_000);
    const row = await store(c).first<{ data: string }>(
      'SELECT data FROM notes WHERE user_id = ? AND course_origin = ?',
      [me(c), c.params.crid],
    );
    const lessons = row ? (JSON.parse(row.data) as Record<string, string>) : {};
    if (body) lessons[lesson] = body;
    else delete lessons[lesson];
    if (!Object.keys(lessons).length)
      await store(c).run('DELETE FROM notes WHERE user_id = ? AND course_origin = ?', [
        me(c),
        c.params.crid,
      ]);
    else
      await store(c).run(
        `INSERT INTO notes (user_id, course_origin, data, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id, course_origin) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
        [me(c), c.params.crid, JSON.stringify(lessons), now()],
      );
    return { ok: true };
  },

  // Storyline
  /** Băm nào chưa có trên R2 (để không tải lại tệp trùng). */
  async blobCheck(c) {
    const list = Array.isArray(c.body.hashes) ? c.body.hashes.slice(0, SL_MAX_FILES) : [];
    const missing: string[] = [];
    for (const h of new Set(list.map((x) => str(x, 64))))
      if (HASH.test(h) && !(await c.env.R2.head(`assets/${h}`))) missing.push(h);
    return { missing };
  },
  /** Tải một tệp lên (thân là dữ liệu thô); kiểm băm khớp nội dung. */
  async blobPut(c) {
    const hash = c.params.hash;
    if (!HASH.test(hash)) throw fail(400, 'hash', 'Mã băm không hợp lệ.');
    const len = Number(c.req.headers.get('content-length') ?? 0);
    if (len > SL_MAX_FILE) throw fail(413, 'size', 'Tệp quá lớn (tối đa 50 MB).');
    const bytes = new Uint8Array(await c.req.arrayBuffer());
    if (bytes.length > SL_MAX_FILE) throw fail(413, 'size', 'Tệp quá lớn (tối đa 50 MB).');
    if (hex(await crypto.subtle.digest('SHA-256', bytes)) !== hash)
      throw fail(400, 'hash', 'Nội dung tệp không khớp mã băm.');
    const key = `assets/${hash}`;
    if (!(await c.env.R2.head(key))) await c.env.R2.put(key, bytes);
    return { ok: true };
  },
  async storylineCreate(c) {
    const title = readName(c.body.title, 'bài');
    const files = readFiles(c.body.files);
    const entry = findEntry(files.map((f) => f.path));
    if (!entry) throw fail(422, 'entry', NO_ENTRY_MSG);
    for (const h of new Set(files.map((f) => f.hash)))
      if (!(await c.env.R2.head(`assets/${h}`)))
        throw fail(422, 'blob', 'Còn tệp chưa tải lên xong. Thử tải lại bài.');
    const map: Record<string, Omit<StorylineFile, 'path'>> = {};
    for (const f of files) map[f.path] = { hash: f.hash, mime: f.mime, size: f.size };
    const row: StorylineRow = {
      id: `sl_${randomHex(8)}`,
      title,
      entry,
      files: JSON.stringify(map),
      size: files.reduce((n, f) => n + f.size, 0),
      token: randomHex(16),
      owner_id: me(c),
      created_at: now(),
    };
    await store(c).run(
      `INSERT INTO storylines (id, title, entry, files, size, token, owner_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [row.id, row.title, row.entry, row.files, row.size, row.token, row.owner_id, row.created_at],
    );
    return { id: row.id, title, entry, files: files.length, url: launchUrl(c.school!.id, row) };
  },
  async storylineGet(c) {
    const row = await storylineOf(c);
    const names = await ownerNames(c, [row]);
    return {
      id: row.id,
      title: row.title,
      entry: row.entry,
      size: row.size,
      ownerName: names.get(row.owner_id) ?? '',
      url: launchUrl(c.school!.id, row),
    };
  },
  /** Xóa bài Storyline (app hỏi xác nhận). Chủ bài, người soạn hoặc quản trị trường. Bị gỡ khỏi Giáo trình. */
  async storylineDelete(c) {
    const row = await storylineOf(c);
    if (!can(c.principal!, 'course.author', { ownerId: row.owner_id }))
      throw fail(
        403,
        'forbidden',
        'Chỉ chủ bài (hoặc người soạn, quản trị trường) xóa được bài này.',
      );
    await store(c).run('DELETE FROM storylines WHERE id = ?', [row.id]);
    // Gỡ bài khỏi các giáo trình trỏ tới (tệp R2 đặt tên theo băm, có thể dùng chung nên giữ).
    for (const cu of await store(c).all<CurriculumRow>('SELECT * FROM curricula')) {
      const units = (JSON.parse(cu.data) as { units?: Unit[] }).units ?? [];
      if (!units.some((u) => u.lessons.includes(row.id))) continue;
      const next = units.map((u) => ({ ...u, lessons: u.lessons.filter((l) => l !== row.id) }));
      await store(c).run('UPDATE curricula SET data = ?, updated_at = ? WHERE id = ?', [
        JSON.stringify({ units: next }),
        now(),
        cu.id,
      ]);
    }
    return { ok: true };
  },
  /** Một tệp của bài Storyline (đường có mã ngẫu nhiên; khung chiếu sandbox nên không có cookie). */
  async storylineFile(c) {
    // Trường phải có thật (không tạo kho SQLite cho tên lạ).
    const school = await c.env.SYS.prepare(
      "SELECT id FROM schools WHERE id = ? AND status != 'deleted'",
    )
      .bind(c.params.sid)
      .first<{ id: string }>();
    const row = school
      ? await schoolDb(c.env.SCHOOL_DB, school.id)
          .first<StorylineRow>('SELECT * FROM storylines WHERE id = ?', [c.params.slid])
          .catch(() => null)
      : null;
    if (!row || row.token !== c.params.tok) throw fail(404, 'file', 'Không có tệp này.');
    const path = cleanPath(c.params.file);
    const f = path ? (JSON.parse(row.files) as Record<string, StorylineFile>)[path] : undefined;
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
};
