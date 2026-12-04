-- Tên buổi học (tab Thông tin của Trang buổi): giáo viên tự đặt; trống thì hiện tên lesson theo kế hoạch.
ALTER TABLE sessions ADD COLUMN title TEXT;
