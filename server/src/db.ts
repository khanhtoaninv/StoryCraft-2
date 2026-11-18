// Lược đồ D1 tối thiểu của bản chạy thử (mốc 8 đợt 4): lớp, học sinh, buổi, mã vào buổi, sự kiện.
// Bản thật theo KIEN-TRUC mục 4.2 (mốc 11). Bản thử tự tạo bảng và nạp lớp giả ở lần chạy đầu.
import { THU_CLASS, THU_STUDENTS } from './roster';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS classes (id TEXT PRIMARY KEY, name TEXT NOT NULL, join_code TEXT NOT NULL UNIQUE)`,
  `CREATE TABLE IF NOT EXISTS students (id TEXT PRIMARY KEY, class_id TEXT NOT NULL, display_name TEXT NOT NULL,
     pin_salt TEXT NOT NULL, pin_hash TEXT NOT NULL, pin_fail INTEGER NOT NULL DEFAULT 0,
     pin_locked_until INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS students_class ON students (class_id)`,
  `CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, class_id TEXT NOT NULL, teacher_id TEXT NOT NULL,
     teacher_token TEXT NOT NULL, course_id TEXT NOT NULL, rev INTEGER NOT NULL, started_at INTEGER NOT NULL,
     ended_at INTEGER, r2_events TEXT)`,
  `CREATE INDEX IF NOT EXISTS sessions_class ON sessions (class_id, started_at)`,
  `CREATE TABLE IF NOT EXISTS joins (token TEXT PRIMARY KEY, session_id TEXT NOT NULL, student_id TEXT NOT NULL,
     at INTEGER NOT NULL)`,
  // Sự kiện đã nhận (bản thử ghi từng sự kiện; bản thật gom cuối buổi, KIEN-TRUC mục 8.2 luật 6).
  `CREATE TABLE IF NOT EXISTS events (session_id TEXT NOT NULL, actor TEXT NOT NULL, seq INTEGER NOT NULL,
     verb TEXT NOT NULL, t INTEGER NOT NULL, tc INTEGER NOT NULL, obj TEXT, q TEXT, data TEXT NOT NULL,
     PRIMARY KEY (session_id, actor, seq))`,
];

/** Băm PIN có muối (SHA-256, Web Crypto). Đủ cho bản thử vì đã giới hạn 5 lần / phút. */
export async function hashPin(salt: string, pin: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${pin}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const randomHex = (bytes = 16) =>
  [...crypto.getRandomValues(new Uint8Array(bytes))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

let ready: Promise<void> | null = null;

/** Tạo bảng và nạp lớp giả (một lần mỗi tiến trình). */
export function ensureDb(db: D1Database): Promise<void> {
  ready ??= (async () => {
    for (const sql of SCHEMA) await db.prepare(sql).run();
    const has = await db.prepare('SELECT id FROM classes WHERE id = ?').bind(THU_CLASS.id).first();
    if (has) return;
    const rows = [
      db
        .prepare('INSERT OR IGNORE INTO classes (id, name, join_code) VALUES (?, ?, ?)')
        .bind(THU_CLASS.id, THU_CLASS.name, THU_CLASS.code),
    ];
    for (const s of THU_STUDENTS) {
      const salt = randomHex(8);
      rows.push(
        db
          .prepare(
            'INSERT OR IGNORE INTO students (id, class_id, display_name, pin_salt, pin_hash) VALUES (?, ?, ?, ?, ?)',
          )
          .bind(s.id, THU_CLASS.id, s.name, salt, await hashPin(salt, s.pin)),
      );
    }
    await db.batch(rows);
  })().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}
