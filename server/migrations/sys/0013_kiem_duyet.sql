-- Thư viện, Kiểm duyệt (kế hoạch docs/KE-HOACH-GIAO-TRINH-KIEM-DUYET.md mục 4.1).
-- Dấu nội dung của một bản: đổi khi sửa nội dung (không đổi khi đổi tên, tag, khóa). Trống = mã của bản.
ALTER TABLE library_items ADD COLUMN content_mark TEXT;
-- Trạng thái theo dòng bài (`origin_id`).
CREATE TABLE library_flags (
  origin_id TEXT PRIMARY KEY,
  -- Tài nguyên Hệ thống: chủ mục mất quyền chủ, Học vụ / Admin quản.
  system INTEGER NOT NULL DEFAULT 0,
  -- Trình duyệt: wait (đang chờ), back (bị trả lại), approved (đã duyệt).
  submit_state TEXT,
  submit_note TEXT,
  submitted_at INTEGER,
  -- Đã duyệt mà chưa từng công khai: chỗ giáo viên tự thêm vẫn Vô hiệu.
  held INTEGER NOT NULL DEFAULT 0,
  -- Trả lại tác giả (cho phép sửa): Vô hiệu đến khi tác giả chia sẻ lại.
  released INTEGER NOT NULL DEFAULT 0,
  reject_reason TEXT,
  reject_by TEXT,
  reject_at INTEGER,
  reject_mark TEXT,
  -- Dấu nội dung đã được chấp nhận khi lướt "Tài nguyên mới".
  seen_mark TEXT,
  seen_at INTEGER
);
-- Mục của giáo viên đang nằm trong giáo trình thành Hệ thống (GT-23); khóa / công khai giữ nguyên.
INSERT INTO library_flags (origin_id, system)
SELECT DISTINCT i.origin_id, 1 FROM library_items i JOIN users u ON u.id = i.owner_id
WHERE u.is_academic = 0 AND u.sys_admin = 0
  AND EXISTS (SELECT 1 FROM curricula c WHERE instr(c.data, '"' || i.origin_id || '"') > 0);
