-- Hồ sơ tài khoản (0.12.171): tên hiển thị, múi giờ, giới thiệu ngắn, ảnh đại diện (ảnh nhỏ dạng data URL, ≤ 120 KB). Chỉ thêm cột.
ALTER TABLE users ADD COLUMN display_name TEXT;
ALTER TABLE users ADD COLUMN timezone TEXT;
ALTER TABLE users ADD COLUMN bio TEXT;
ALTER TABLE users ADD COLUMN avatar TEXT;
