-- Mốc 12 đợt 2 (SPEC §11.6, KIEN-TRUC 12.1): tầng "Của lớp": tệp riêng của một lớp (ảnh, PDF, link…) do
-- giáo viên của lớp thêm; chỉ giáo viên của lớp (và Điều hành) thấy. Tệp nằm ở R2 `assets/<sha256>`.
CREATE TABLE class_files (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT,
  hash TEXT,
  mime TEXT,
  size INTEGER NOT NULL DEFAULT 0,
  by TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX class_files_class ON class_files (class_id);
