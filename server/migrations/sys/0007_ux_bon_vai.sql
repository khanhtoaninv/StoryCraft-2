-- Sửa UX bốn vai (phiên 47, đợt S1b, S4; SPEC bản 3.1). Chỉ thêm cột, bảng.
-- S1b: thông tin mô tả của mục thư viện (Học vụ sửa; không đụng dữ liệu course): khối, chủ đề, thời lượng
-- (phút), mô tả ngắn.
ALTER TABLE library_items ADD COLUMN grade TEXT;
ALTER TABLE library_items ADD COLUMN topic TEXT;
ALTER TABLE library_items ADD COLUMN minutes INTEGER;
ALTER TABLE library_items ADD COLUMN description TEXT;
-- S4: lần đăng nhập cuối (tìm tài khoản); `users.status` ∈ active, locked (Admin khóa).
ALTER TABLE users ADD COLUMN last_login_at INTEGER;
-- S4: liên kết đặt lại mật khẩu do Admin tạo (dùng một lần, hết hạn sau 3 ngày; chưa gửi email, K9).
CREATE TABLE password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
-- S4: nhật ký hệ thống (chỉ thêm): cấp / gỡ vai, tạo / đổi tên / khóa / lưu trữ trường, đặt lại mật khẩu,
-- khóa / mở khóa tài khoản. Không có dữ liệu học sinh (K4).
CREATE TABLE sys_log (
  id TEXT PRIMARY KEY,
  at INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_kind TEXT NOT NULL,
  target_id TEXT NOT NULL,
  note TEXT
);
CREATE INDEX sys_log_at ON sys_log (at);
