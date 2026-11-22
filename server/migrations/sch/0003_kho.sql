-- Mốc 11 đợt 7: bài Storyline (SPEC §16c) là một loại bài trong Kho bài / Giáo trình. Tệp của bài nằm ở R2
-- `assets/<sha256>` (đặt tên theo băm, dùng chung khi trùng); `files` = JSON `{ "<đường>": { hash, mime,
-- size } }`; `entry` = tệp khởi chạy (story.html / index_lms.html / index.html). `token`: mã ngẫu nhiên
-- trong đường chiếu bài (khung chiếu chạy ở gốc riêng, không mang cookie phiên).
CREATE TABLE storylines (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  entry TEXT NOT NULL,
  files TEXT NOT NULL,
  size INTEGER NOT NULL DEFAULT 0,
  token TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX templates_scope ON templates (scope);
