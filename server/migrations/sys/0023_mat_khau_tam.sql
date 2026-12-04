-- Mật khẩu tạm (0.13.8): Admin tạo tài khoản kèm mật khẩu tạm; người dùng phải đổi ở lần đăng nhập đầu. Chỉ thêm cột.
ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;
