-- Thùng rác của trường (0.13.15): xóa lớp, học sinh, giáo viên chuyển vào đây (ảnh chụp các dòng đã bỏ), khôi phục được trong 30 ngày.
CREATE TABLE trash (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  ref_id TEXT NOT NULL,
  name TEXT NOT NULL,
  snapshot TEXT NOT NULL,
  deleted_at INTEGER NOT NULL,
  deleted_by TEXT NOT NULL
);
CREATE INDEX trash_at ON trash (deleted_at);
