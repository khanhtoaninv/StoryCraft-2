// Trình chạy tệp di chuyển có đánh số (KIEN-TRUC.md 9.1). Dùng chung cho D1 `sys` và kho SQLite của
// từng trường (Durable Object `SchoolDb`, K1′). Mỗi tệp chạy một lần, ghi vào bảng `_migrations`.
import sys0001 from '../migrations/sys/0001_init.sql';
import sys0002 from '../migrations/sys/0002_roles.sql';
import sys0003 from '../migrations/sys/0003_library.sql';
import sys0004 from '../migrations/sys/0004_curricula.sql';
import sys0005 from '../migrations/sys/0005_sessions.sql';
import sys0006 from '../migrations/sys/0006_m11_convert.sql';
import sys0007 from '../migrations/sys/0007_ux_bon_vai.sql';
import sys0008 from '../migrations/sys/0008_van_hanh.sql';
import sys0009 from '../migrations/sys/0009_hien_thi.sql';
import sys0010 from '../migrations/sys/0010_chuyen_32.sql';
import sys0011 from '../migrations/sys/0011_dien_thoai.sql';
import sys0012 from '../migrations/sys/0012_thu_vien.sql';
import sys0013 from '../migrations/sys/0013_kiem_duyet.sql';
import sys0014 from '../migrations/sys/0014_audio_tuong_tac.sql';
import sys0015 from '../migrations/sys/0015_cai_dat.sql';
import sys0016 from '../migrations/sys/0016_so_dung.sql';
import sys0017 from '../migrations/sys/0017_cham_bai.sql';
import sys0018 from '../migrations/sys/0018_gop_html.sql';
import sys0019 from '../migrations/sys/0019_thu_muc.sql';
import sys0020 from '../migrations/sys/0020_ban_dang_sua.sql';
import sys0021 from '../migrations/sys/0021_bai_moi.sql';
import sys0022 from '../migrations/sys/0022_ho_so.sql';
import sys0023 from '../migrations/sys/0023_mat_khau_tam.sql';
import sys0024 from '../migrations/sys/0024_ten_dang_nhap.sql';
import sys0025 from '../migrations/sys/0025_so_dem.sql';
import sch0001 from '../migrations/sch/0001_init.sql';
import sch0002 from '../migrations/sch/0002_courses.sql';
import sch0003 from '../migrations/sch/0003_kho.sql';
import sch0004 from '../migrations/sch/0004_class_files.sql';
import sch0005 from '../migrations/sch/0005_classes.sql';
import sch0006 from '../migrations/sch/0006_sessions.sql';
import sch0007 from '../migrations/sch/0007_m11_cleanup.sql';
import sch0008 from '../migrations/sch/0008_ux_bon_vai.sql';
import sch0009 from '../migrations/sch/0009_xep_lop.sql';
import sch0010 from '../migrations/sch/0010_tien_do.sql';
import sch0011 from '../migrations/sch/0011_chuan_bi.sql';
import sch0012 from '../migrations/sch/0012_diem_danh.sql';
import sch0013 from '../migrations/sch/0013_nhan_xet.sql';
import sch0014 from '../migrations/sch/0014_trang_buoi.sql';
import sch0015 from '../migrations/sch/0015_lesson_buoi.sql';
import sch0016 from '../migrations/sch/0016_ten_buoi.sql';
import sch0017 from '../migrations/sch/0017_chot_buoi.sql';
import sch0018 from '../migrations/sch/0018_thung_rac.sql';

export interface Migration {
  id: string;
  sql: string;
}

export const SYS_MIGRATIONS: Migration[] = [
  { id: '0001_init', sql: sys0001 },
  { id: '0002_roles', sql: sys0002 },
  { id: '0003_library', sql: sys0003 },
  { id: '0004_curricula', sql: sys0004 },
  { id: '0005_sessions', sql: sys0005 },
  { id: '0006_m11_convert', sql: sys0006 },
  { id: '0007_ux_bon_vai', sql: sys0007 },
  { id: '0008_van_hanh', sql: sys0008 },
  { id: '0009_hien_thi', sql: sys0009 },
  { id: '0010_chuyen_32', sql: sys0010 },
  { id: '0011_dien_thoai', sql: sys0011 },
  { id: '0012_thu_vien', sql: sys0012 },
  { id: '0013_kiem_duyet', sql: sys0013 },
  { id: '0014_audio_tuong_tac', sql: sys0014 },
  { id: '0015_cai_dat', sql: sys0015 },
  { id: '0016_so_dung', sql: sys0016 },
  { id: '0017_cham_bai', sql: sys0017 },
  { id: '0018_gop_html', sql: sys0018 },
  { id: '0019_thu_muc', sql: sys0019 },
  { id: '0020_ban_dang_sua', sql: sys0020 },
  { id: '0021_bai_moi', sql: sys0021 },
  { id: '0022_ho_so', sql: sys0022 },
  { id: '0023_mat_khau_tam', sql: sys0023 },
  { id: '0024_ten_dang_nhap', sql: sys0024 },
  { id: '0025_so_dem', sql: sys0025 },
];
export const SCHOOL_MIGRATIONS: Migration[] = [
  { id: '0001_init', sql: sch0001 },
  { id: '0002_courses', sql: sch0002 },
  { id: '0003_kho', sql: sch0003 },
  { id: '0004_class_files', sql: sch0004 },
  { id: '0005_classes', sql: sch0005 },
  { id: '0006_sessions', sql: sch0006 },
  { id: '0007_m11_cleanup', sql: sch0007 },
  { id: '0008_ux_bon_vai', sql: sch0008 },
  { id: '0009_xep_lop', sql: sch0009 },
  { id: '0010_tien_do', sql: sch0010 },
  { id: '0011_chuan_bi', sql: sch0011 },
  { id: '0012_diem_danh', sql: sch0012 },
  { id: '0013_nhan_xet', sql: sch0013 },
  { id: '0014_trang_buoi', sql: sch0014 },
  { id: '0015_lesson_buoi', sql: sch0015 },
  { id: '0016_ten_buoi', sql: sch0016 },
  { id: '0017_chot_buoi', sql: sch0017 },
  { id: '0018_thung_rac', sql: sch0018 },
];

export const MIGRATIONS_TABLE =
  'CREATE TABLE IF NOT EXISTS _migrations (id TEXT PRIMARY KEY, at INTEGER NOT NULL)';

/** Tách tệp thành từng câu lệnh (bỏ chú thích `--`, cắt ở dấu `;` cuối dòng). */
export function statements(sql: string): string[] {
  return sql
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n')
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Chạy các tệp chưa chạy trên D1 (mỗi tệp một lô, có ghi `_migrations` trong cùng lô). */
export async function migrateD1(db: D1Database, list: Migration[]): Promise<string[]> {
  await db.prepare(MIGRATIONS_TABLE).run();
  const done = new Set(
    (await db.prepare('SELECT id FROM _migrations').all<{ id: string }>()).results.map((r) => r.id),
  );
  const ran: string[] = [];
  for (const m of list) {
    if (done.has(m.id)) continue;
    await db.batch([
      ...statements(m.sql).map((s) => db.prepare(s)),
      db.prepare('INSERT INTO _migrations (id, at) VALUES (?, ?)').bind(m.id, Date.now()),
    ]);
    ran.push(m.id);
  }
  return ran;
}

/** Chạy các tệp chưa chạy trên kho SQLite của Durable Object (đồng bộ, trong một giao dịch mỗi tệp). */
export function migrateSql(storage: DurableObjectStorage, list: Migration[]): string[] {
  const sql = storage.sql;
  sql.exec(MIGRATIONS_TABLE);
  const done = new Set(
    sql
      .exec<{ id: string }>('SELECT id FROM _migrations')
      .toArray()
      .map((r) => r.id),
  );
  const ran: string[] = [];
  for (const m of list) {
    if (done.has(m.id)) continue;
    storage.transactionSync(() => {
      for (const s of statements(m.sql)) sql.exec(s);
      sql.exec('INSERT INTO _migrations (id, at) VALUES (?, ?)', m.id, Date.now());
    });
    ran.push(m.id);
  }
  return ran;
}
