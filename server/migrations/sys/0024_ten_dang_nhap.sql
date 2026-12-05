-- Tên đăng nhập (0.13.13): đăng nhập bằng username hoặc email. Chỉ thêm cột; duy nhất, không phân biệt hoa thường (lưu chữ thường).
ALTER TABLE users ADD COLUMN username TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS users_username ON users (username) WHERE username IS NOT NULL;
