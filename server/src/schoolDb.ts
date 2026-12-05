// Kho SQLite của một trường (KIEN-TRUC.md bản 2, K1′): mỗi trường một Durable Object `SchoolDb`, tạo theo
// tên lúc chạy (không khai báo từng trường trong wrangler.toml). Chỉ Worker gọi tới (RPC); kiểm quyền
// làm ở Worker trước khi gọi. Mọi truy cập dữ liệu trường đi qua `schoolDb(env, schoolId)`.
import { DurableObject } from 'cloudflare:workers';
import { migrateSql, SCHOOL_MIGRATIONS } from './migrate';
import { dropRefs, writesRefs } from './schoolRefs';
import { dropStats, writesStats } from './schoolStats';

export type SqlValue = string | number | null;
export type Row = Record<string, SqlValue>;
export interface Stmt {
  sql: string;
  params?: SqlValue[];
}

/** Bản xuất các bảng (sao lưu, đợt 9): tên cột và các dòng theo đúng thứ tự cột. */
export interface TableDump {
  columns: string[];
  rows: SqlValue[][];
}
export type Dump = Record<string, TableDump>;

/** Bảng của kho (bỏ bảng nội bộ của SQLite / Cloudflare). */
export const USER_TABLES =
  "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT LIKE 'd1_%' ORDER BY name";

export class SchoolDb extends DurableObject {
  private ran: string[] = [];
  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as never);
    ctx.blockConcurrencyWhile(async () => {
      this.ran = migrateSql(ctx.storage, SCHOOL_MIGRATIONS);
    });
  }
  /** Tệp di chuyển đã chạy (để kiểm chạy lại không đổi gì) và tệp vừa chạy khi khởi động. */
  migrations(): { applied: string[]; ranNow: string[] } {
    const applied = this.ctx.storage.sql
      .exec<{ id: string }>('SELECT id FROM _migrations ORDER BY id')
      .toArray()
      .map((r) => r.id);
    return { applied, ranNow: this.ran };
  }
  all(sql: string, params: SqlValue[] = []): Row[] {
    return this.ctx.storage.sql.exec<Row>(sql, ...params).toArray();
  }
  first(sql: string, params: SqlValue[] = []): Row | null {
    return this.all(sql, params)[0] ?? null;
  }
  run(sql: string, params: SqlValue[] = []): number {
    return this.ctx.storage.sql.exec(sql, ...params).rowsWritten;
  }
  /** Xuất mọi bảng (gồm `_migrations`) để sao lưu. */
  dump(): Dump {
    const out: Dump = {};
    const sql = this.ctx.storage.sql;
    for (const { name } of sql.exec<{ name: string }>(USER_TABLES).toArray()) {
      const cur = sql.exec(`SELECT * FROM "${name}"`);
      out[name] = { columns: cur.columnNames, rows: [...cur.raw()] as SqlValue[][] };
    }
    return out;
  }
  /**
   * Nạp lại bản xuất (khôi phục, KIEN-TRUC 9.3) trong một giao dịch: xóa dòng của mọi bảng hiện có rồi chép
   * dòng của bản xuất vào theo tên cột (cột có ở cả hai). Cấu trúc bảng giữ theo bản hiện tại; `_migrations`
   * không đổi. Bảng trong `keep` (chỉ ghi thêm, như `access_log`) giữ dòng hiện có và chỉ thêm dòng còn
   * thiếu. Lỗi giữa chừng thì không bảng nào bị đổi. Trả số dòng đã nạp theo bảng.
   */
  restore(dump: Dump, keep: string[] = []): Record<string, number> {
    const sql = this.ctx.storage.sql;
    return this.ctx.storage.transactionSync(() => {
      const counts: Record<string, number> = {};
      for (const { name } of sql.exec<{ name: string }>(USER_TABLES).toArray()) {
        if (name === '_migrations') continue;
        const have = sql.exec(`SELECT * FROM "${name}" LIMIT 0`).columnNames;
        const add = keep.includes(name);
        if (!add) sql.exec(`DELETE FROM "${name}"`);
        const t = dump[name];
        counts[name] = 0;
        if (!t) continue;
        const pick = t.columns
          .map((col, i) => [col, i] as const)
          .filter(([col]) => have.includes(col));
        if (!pick.length) continue;
        const ins = `INSERT ${add ? 'OR IGNORE ' : ''}INTO "${name}" (${pick.map(([col]) => `"${col}"`).join(', ')}) VALUES (${pick.map(() => '?').join(', ')})`;
        for (const row of t.rows)
          counts[name] += sql.exec(ins, ...pick.map(([, i]) => row[i] ?? null)).rowsWritten;
      }
      return counts;
    });
  }
  /** Nhiều câu lệnh trong một giao dịch: lỗi một câu thì không câu nào được ghi. */
  batch(list: Stmt[]): number {
    return this.ctx.storage.transactionSync(() => {
      let n = 0;
      for (const s of list) n += this.ctx.storage.sql.exec(s.sql, ...(s.params ?? [])).rowsWritten;
      return n;
    });
  }
}

export interface SchoolStore {
  all<T = Row>(sql: string, params?: SqlValue[]): Promise<T[]>;
  first<T = Row>(sql: string, params?: SqlValue[]): Promise<T | null>;
  run(sql: string, params?: SqlValue[]): Promise<number>;
  batch(list: Stmt[]): Promise<number>;
  migrations(): Promise<{ applied: string[]; ranNow: string[] }>;
  dump(): Promise<Dump>;
  restore(dump: Dump, keep?: string[]): Promise<Record<string, number>>;
}

/** Cửa duy nhất vào dữ liệu của một trường. Đổi cách lưu (ví dụ sang D1) chỉ sửa hàm này. */
export function schoolDb(
  env: { SCHOOL_DB: DurableObjectNamespace<SchoolDb>; SYS: D1Database },
  schoolId: string,
): SchoolStore {
  const stub = env.SCHOOL_DB.get(env.SCHOOL_DB.idFromName(`school:${schoolId}`));
  // Ghi đụng con trỏ mục / giáo trình hoặc bảng số đếm: bỏ bộ đệm tương ứng ("Đang dùng ở", số đếm của Admin) của
  // trường, trước và sau khi ghi (lượt đọc chen giữa không để lại dữ liệu cũ).
  const guard = async <T>(sql: string[], op: () => Promise<T>, all = false): Promise<T> => {
    const refs = all || sql.some(writesRefs);
    const stats = all || sql.some(writesStats);
    if (!refs && !stats) return op();
    const drop = () =>
      Promise.all([
        refs ? dropRefs(env.SYS, schoolId) : null,
        stats ? dropStats(env.SYS, schoolId) : null,
      ]);
    await drop();
    try {
      return await op();
    } finally {
      await drop();
    }
  };
  return {
    all: <T>(sql: string, params: SqlValue[] = []) =>
      guard([sql], async () => (await stub.all(sql, params)) as unknown as T[]),
    first: <T>(sql: string, params: SqlValue[] = []) =>
      guard([sql], async () => (await stub.first(sql, params)) as unknown as T | null),
    run: (sql, params = []) => guard([sql], async () => await stub.run(sql, params)),
    batch: (list) =>
      guard(
        list.map((x) => x.sql),
        async () => await stub.batch(list),
      ),
    migrations: async () => await stub.migrations(),
    dump: () => stub.dump() as Promise<Dump>,
    restore: (d, keep = []) => guard([], async () => await stub.restore(d, keep), true),
  };
}
