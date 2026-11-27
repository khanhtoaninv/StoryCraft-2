-- Cài đặt của hệ thống do Admin đặt (SPEC §15, §12.4, §7.6): mỗi khóa một dòng JSON.
CREATE TABLE system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  updated_by TEXT NOT NULL
);
