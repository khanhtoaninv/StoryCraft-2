// Kho SQLite của một trường (KIEN-TRUC.md bản 2, K1′): mỗi trường một Durable Object `SchoolDb`, tạo theo
// tên lúc chạy (không khai báo từng trường trong wrangler.toml). Chỉ Worker gọi tới (RPC); kiểm quyền
// làm ở Worker trước khi gọi. Mọi truy cập dữ liệu trường đi qua `schoolDb(env, schoolId)`.
import { DurableObject } from 'cloudflare:workers';
import { migrateSql, SCHOOL_MIGRATIONS } from './migrate';

export type SqlValue = string | number | null;
export type Row = Record<string, SqlValue>;
export interface Stmt {
  sql: string;
  params?: SqlValue[];
}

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
}

/** Cửa duy nhất vào dữ liệu của một trường. Đổi cách lưu (ví dụ sang D1) chỉ sửa hàm này. */
export function schoolDb(ns: DurableObjectNamespace<SchoolDb>, schoolId: string): SchoolStore {
  const stub = ns.get(ns.idFromName(`school:${schoolId}`));
  return {
    all: async <T>(sql: string, params: SqlValue[] = []) => (await stub.all(sql, params)) as T[],
    first: async <T>(sql: string, params: SqlValue[] = []) =>
      (await stub.first(sql, params)) as T | null,
    run: (sql, params = []) => stub.run(sql, params),
    batch: (list) => stub.batch(list),
    migrations: () => stub.migrations(),
  };
}
