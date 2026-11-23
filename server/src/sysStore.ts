// D1 `sys` dưới cùng giao diện với kho trường (`SchoolStore`): mã thư viện chung (mốc 12) viết như mã bài
// giảng trên kho trường của mốc 11.
import type { SqlValue, Stmt } from './schoolDb';

export interface Store {
  all<T = Record<string, SqlValue>>(sql: string, params?: SqlValue[]): Promise<T[]>;
  first<T = Record<string, SqlValue>>(sql: string, params?: SqlValue[]): Promise<T | null>;
  run(sql: string, params?: SqlValue[]): Promise<number>;
  batch(list: Stmt[]): Promise<number>;
}

export function d1Store(db: D1Database): Store {
  const prep = (sql: string, params: SqlValue[] = []) => db.prepare(sql).bind(...params);
  return {
    all: async <T>(sql: string, params: SqlValue[] = []) =>
      (await prep(sql, params).all<T>()).results,
    first: async <T>(sql: string, params: SqlValue[] = []) => prep(sql, params).first<T>(),
    run: async (sql, params = []) => (await prep(sql, params).run()).meta.changes,
    batch: async (list) =>
      list.length
        ? (await db.batch(list.map((s) => prep(s.sql, s.params ?? [])))).reduce(
            (n, r) => n + r.meta.changes,
            0,
          )
        : 0,
  };
}
