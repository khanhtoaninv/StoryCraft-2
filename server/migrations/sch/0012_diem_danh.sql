-- Mốc 12 bản 3.2 đợt 7 (KIEN-TRUC.md 12.8 D9, D11): điểm danh ba trạng thái, bỏ PIN học sinh.
-- `attendance.state` ∈ `present`, `late`, `absent`: `excused` (có phép) và `unexcused` cũ thành `absent`, lý do
-- giữ ở cột mới `note`.
-- Bỏ PIN: xóa giá trị `pin_hash` (cột giữ tới khi dọn bảng), mở khóa mọi em. Học sinh không đăng nhập; vào
-- buổi Live bằng mã buổi + chọn tên.
-- `sessions.summary`, `closed_at`: nhận xét chung của buổi, lúc "Chốt buổi" (trống = nháp).
ALTER TABLE attendance ADD COLUMN note TEXT;
UPDATE attendance SET note = 'Có phép', state = 'absent' WHERE state = 'excused';
UPDATE attendance SET note = 'Không phép', state = 'absent' WHERE state = 'unexcused';
UPDATE students SET pin_hash = '', pin_fail = 0, pin_locked_until = 0;
ALTER TABLE sessions ADD COLUMN summary TEXT;
ALTER TABLE sessions ADD COLUMN closed_at INTEGER;
