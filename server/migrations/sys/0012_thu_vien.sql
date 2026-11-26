-- Thư viện (kế hoạch docs/KE-HOACH-THU-VIEN.md): chia sẻ bằng khóa thay luồng duyệt, tag, set cha con.
-- Tạm bỏ duyệt: mục đang chờ duyệt / đề nghị sửa về "Của tôi", Riêng tư (nội dung bài app mở khóa khi đọc).
UPDATE library_items SET status = 'my', pending_public = 0, visibility = 'private' WHERE status IN ('pending', 'needs_fix');
-- `ruled` = 1: Học vụ đã đặt khóa cho set chứa mục; chủ mục là giáo viên không tự đổi.
ALTER TABLE library_items ADD COLUMN ruled INTEGER NOT NULL DEFAULT 0;
-- Tag theo dòng bài (`origin_id`), viết thường.
CREATE TABLE library_tags (
  origin_id TEXT NOT NULL,
  tag TEXT NOT NULL,
  PRIMARY KEY (origin_id, tag)
);
-- Set: một cha nhiều con, một con một cha (`child` là khóa chính). Cả hai là `origin_id`.
CREATE TABLE library_sets (
  child TEXT PRIMARY KEY,
  parent TEXT NOT NULL,
  pos INTEGER NOT NULL
);
CREATE INDEX library_sets_parent ON library_sets (parent);
