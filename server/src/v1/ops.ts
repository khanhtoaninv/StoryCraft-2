// Sao lưu và khôi phục (mốc 11 đợt 9; KIEN-TRUC 9.2, 9.3).
// - Sao lưu: mỗi trường một tệp `backup/<lúc>/sch/<trường>.json` (mọi bảng của kho SQLite trường), cộng
//   `backup/<lúc>/sys.json` (D1 `sys`, bỏ phiên đăng nhập). Rồi chép các tệp R2 chưa có sang bucket dự
//   phòng (`R2_BACKUP`, nếu có). Chạy theo lệnh hẹn giờ của Worker (hằng tuần) hoặc gọi tay.
// - Khôi phục một trường: bật `maintenance` (mọi ghi trả 503) → nạp bản sao lưu → kiểm chéo `r2_key`,
//   `r2_events` có tệp thật → mở lại → ghi `access_log`. `access_log` chỉ ghi thêm nên giữ dòng hiện có.
// Quản trị hệ thống gọi được, nhưng không đọc được nội dung (K4): đường chỉ trả số dòng, tên tệp.
import { USER_TABLES, schoolDb, type Dump, type SqlValue } from '../schoolDb';
import type { Ctx, Handler, V1Env } from './api';
import { logAccess } from './consent';
import { fail, str } from './http';

export const BACKUP_FORMAT = 1;
/** Bảng của `sys` không sao lưu: mã phiên đăng nhập (chỉ băm, nhưng khôi phục lại cũng vô ích). */
const SYS_SKIP = new Set(['auth_sessions']);

export interface BackupFile {
  format: number;
  kind: 'school' | 'sys';
  school?: string;
  at: number;
  tables: Dump;
}

/** Tên thư mục một lần sao lưu: giờ UTC, sắp theo chữ là theo thời gian. */
export const stampOf = (at: number) =>
  new Date(at)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z');
export const schoolKey = (stamp: string, school: string) => `backup/${stamp}/sch/${school}.json`;

async function dumpSys(db: D1Database): Promise<Dump> {
  const out: Dump = {};
  const names = (await db.prepare(USER_TABLES).all<{ name: string }>()).results;
  for (const { name } of names) {
    if (SYS_SKIP.has(name)) continue;
    const [columns, ...rows] = await db
      .prepare(`SELECT * FROM "${name}"`)
      .raw({ columnNames: true });
    out[name] = { columns: columns as string[], rows: rows as SqlValue[][] };
  }
  return out;
}

const putJson = (r2: R2Bucket, key: string, v: unknown) =>
  r2.put(key, JSON.stringify(v), { httpMetadata: { contentType: 'application/json' } });

/** Chép tệp R2 chưa có sang bucket dự phòng (tệp không bao giờ ghi đè nên chỉ cần chép tệp mới). */
async function mirror(env: V1Env): Promise<number> {
  const to = env.R2_BACKUP;
  if (!to) return 0;
  let copied = 0;
  let cursor: string | undefined;
  do {
    const page = await env.R2.list({ cursor, limit: 500 });
    for (const o of page.objects) {
      const had = await to.head(o.key);
      if (had && had.etag === o.etag) continue;
      const got = await env.R2.get(o.key);
      if (!got) continue;
      await to.put(o.key, got.body, { httpMetadata: got.httpMetadata });
      copied++;
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return copied;
}

/** Một lần sao lưu đầy đủ. `at` cho kiểm (mặc định bây giờ). */
export async function runBackup(env: V1Env, at = Date.now()) {
  const stamp = stampOf(at);
  const schools = (
    await env.SYS.prepare("SELECT id FROM schools WHERE status != 'deleted' ORDER BY id").all<{
      id: string;
    }>()
  ).results;
  const files: string[] = [];
  for (const s of schools) {
    const tables = await schoolDb(env.SCHOOL_DB, s.id).dump();
    const key = schoolKey(stamp, s.id);
    await putJson(env.R2, key, {
      format: BACKUP_FORMAT,
      kind: 'school',
      school: s.id,
      at,
      tables,
    } satisfies BackupFile);
    files.push(key);
  }
  const sysKey = `backup/${stamp}/sys.json`;
  await putJson(env.R2, sysKey, {
    format: BACKUP_FORMAT,
    kind: 'sys',
    at,
    tables: await dumpSys(env.SYS),
  } satisfies BackupFile);
  files.push(sysKey);
  const copied = await mirror(env);
  return { stamp, files, copied };
}

/** Các bản sao lưu của một trường (mới trước). */
async function backupsOf(env: V1Env, school: string) {
  const out: { key: string; stamp: string; size: number }[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.R2.list({ prefix: 'backup/', cursor, limit: 1000 });
    for (const o of page.objects) {
      const m = /^backup\/([^/]+)\/sch\/(.+)\.json$/.exec(o.key);
      if (m && m[2] === school) out.push({ key: o.key, stamp: m[1], size: o.size });
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return out.sort((a, b) => (a.stamp < b.stamp ? 1 : -1));
}

async function schoolRow(c: Ctx) {
  const s = await c.env.SYS.prepare(
    "SELECT id, name, status FROM schools WHERE id = ? AND status != 'deleted'",
  )
    .bind(c.params.sid)
    .first<{ id: string; name: string; status: string }>();
  if (!s) throw fail(404, 'school', 'Không có trường này.');
  return s;
}
const setStatus = (env: V1Env, id: string, status: string) =>
  env.SYS.prepare('UPDATE schools SET status = ? WHERE id = ?').bind(status, id).run();

/**
 * Kiểm chéo: mọi `courses.r2_key` (bài cũ của mốc 11), `sessions.r2_events`, tệp "Của lớp" của trường trỏ
 * tới tệp R2 có thật. Tệp thiếu mà
 * bucket dự phòng còn thì chép về (`recovered`); không còn ở đâu thì báo (`missing`).
 */
async function crossCheck(env: V1Env, school: string) {
  const store = schoolDb(env.SCHOOL_DB, school);
  const keys = [
    ...(await store.all<{ k: string }>('SELECT r2_key AS k FROM courses WHERE r2_key IS NOT NULL')),
    ...(await store.all<{ k: string }>(
      'SELECT r2_events AS k FROM sessions WHERE r2_events IS NOT NULL',
    )),
    ...(await store.all<{ k: string }>(
      "SELECT 'assets/' || hash AS k FROM class_files WHERE hash IS NOT NULL",
    )),
  ].map((r) => r.k);
  const missing: string[] = [];
  const recovered: string[] = [];
  for (const k of keys) {
    if (await env.R2.head(k)) continue;
    const spare = await env.R2_BACKUP?.get(k);
    if (spare) {
      await env.R2.put(k, spare.body, { httpMetadata: spare.httpMetadata });
      recovered.push(k);
    } else missing.push(k);
  }
  return { missing, recovered };
}

/**
 * Mã vào buổi nằm ở D1 `sys` (`join_codes`) để học sinh tìm ra trường: sau khi khôi phục kho trường thì khớp
 * lại theo các buổi đang dạy (`sessions.join_code`) vừa nạp: bỏ mọi mã cũ của trường, thêm mã của buổi `live`.
 * Mã đã có trường khác dùng (hiếm: mã 6 số được cấp lại trong lúc chờ khôi phục) thì giữ cho trường kia.
 */
async function syncJoinCodes(env: V1Env, school: string) {
  const live = await schoolDb(env.SCHOOL_DB, school).all<{
    id: string;
    class_id: string | null;
    join_code: string;
  }>(
    "SELECT id, class_id, join_code FROM sessions WHERE status = 'live' AND join_code IS NOT NULL",
  );
  await env.SYS.batch([
    env.SYS.prepare('DELETE FROM join_codes WHERE school_id = ?').bind(school),
    ...live.map((s) =>
      env.SYS.prepare(
        'INSERT OR IGNORE INTO join_codes (code, school_id, class_id, session_id) VALUES (?, ?, ?, ?)',
      ).bind(s.join_code, school, s.class_id ?? '', s.id),
    ),
  ]);
}

export const OPS_H: Record<string, Handler> = {
  opsBackup: async (c) => runBackup(c.env),

  opsBackups: async (c) => {
    const school = str(c.url.searchParams.get('school'), 64);
    if (!school) throw fail(400, 'school', 'Thiếu mã trường (?school=…).');
    return backupsOf(c.env, school);
  },

  /** Bật / tắt chặn ghi của một trường (KIEN-TRUC 9.3 bước 1). */
  opsMaintenance: async (c) => {
    const s = await schoolRow(c);
    const on = c.body.on === true;
    await setStatus(c.env, s.id, on ? 'maintenance' : 'active');
    return { ok: true, status: on ? 'maintenance' : 'active' };
  },

  /** Khôi phục một trường từ bản sao lưu (mặc định bản mới nhất). */
  opsRestore: async (c) => {
    const s = await schoolRow(c);
    const key = str(c.body.key, 300) || (await backupsOf(c.env, s.id))[0]?.key;
    if (!key) throw fail(404, 'backup', 'Trường này chưa có bản sao lưu.');
    if (!new RegExp(`^backup/[^/]+/sch/${s.id.replace(/[^\w-]/g, '')}\\.json$`).test(key))
      throw fail(400, 'backup', 'Tệp sao lưu không phải của trường này.');
    const obj = await c.env.R2.get(key);
    if (!obj) throw fail(404, 'backup', 'Không có tệp sao lưu này.');
    const file = (await obj.json()) as BackupFile;
    if (file.format !== BACKUP_FORMAT || file.kind !== 'school' || file.school !== s.id)
      throw fail(400, 'backup', 'Tệp sao lưu không đúng dạng hoặc không phải của trường này.');
    const before = s.status === 'maintenance' ? 'active' : s.status;
    await setStatus(c.env, s.id, 'maintenance');
    try {
      const store = schoolDb(c.env.SCHOOL_DB, s.id);
      const counts = await store.restore(file.tables, ['access_log']);
      await syncJoinCodes(c.env, s.id);
      const { missing, recovered } = await crossCheck(c.env, s.id);
      await logAccess(
        store,
        c.user!.id,
        'restore',
        { kind: 'school', id: s.id },
        { key, at: file.at, missing, recovered },
      );
      return { ok: true, key, at: file.at, counts, missing, recovered };
    } finally {
      await setStatus(c.env, s.id, before);
    }
  },
};
