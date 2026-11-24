-- Mốc 12 đợt 5–6 (KIEN-TRUC.md 12.2): mẫu báo cáo, câu mẫu nhận xét (Học vụ quản, mốc 15: chỉ tạo bảng);
-- mã vào buổi (K13): `join_codes` thêm `session_id`. Mã lớp cũ (`session_id` trống) thôi dùng từ đợt 6, đợt 8
-- dọn.
CREATE TABLE report_templates (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  data TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE comment_snippets (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  text TEXT NOT NULL
);
ALTER TABLE join_codes ADD COLUMN session_id TEXT;
CREATE INDEX join_codes_session ON join_codes (session_id);
