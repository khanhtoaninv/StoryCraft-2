-- Mốc 11 đợt 5: bài giảng trên máy chủ (KIEN-TRUC.md 5.2). Nội dung = bản chụp R2 `r2_key` (ở `snap_seq`)
-- + các gói `course_packs` có `seq` lớn hơn. `deleted_at`: Thùng rác 30 ngày. `edit_client` /
-- `streak_from`: máy gửi gói gần nhất và `seq` bắt đầu chuỗi gói liền của máy đó (để biết có người khác
-- đã sửa trong lúc mất mạng, K2). `client`: máy gửi gói (gửi lại cùng gói thì không ghi hai lần).
ALTER TABLE courses ADD COLUMN snap_seq INTEGER NOT NULL DEFAULT 0;
ALTER TABLE courses ADD COLUMN deleted_at INTEGER;
ALTER TABLE courses ADD COLUMN ratio TEXT NOT NULL DEFAULT '16:9';
ALTER TABLE courses ADD COLUMN edit_client TEXT;
ALTER TABLE courses ADD COLUMN streak_from INTEGER NOT NULL DEFAULT 0;
ALTER TABLE course_packs ADD COLUMN client TEXT NOT NULL DEFAULT '';
CREATE INDEX courses_owner ON courses (owner_id);
