-- Mốc 12 bản 3.2 đợt 6 (KIEN-TRUC.md 12.8 D7, D8): chuẩn bị buổi ba nhóm, chế độ buổi.
-- `session_items.grp` ∈ `curriculum` (mục của set lesson tick vào buổi), `library` (thư viện, tệp của lớp, link,
-- tài nguyên tự thêm), `student` (để dành; sản phẩm học sinh nằm ở `student_works`); `pos` là thứ tự chiếu
-- trong nhóm. **Chỉnh tên so với D7:** cột là `grp` (`group` là từ khóa SQL). `lesson_ref`: lesson chứa mục
-- của set (nhóm Giáo trình). Mục cũ (S1a) đều là `library`.
-- `sessions.live_mode` ∈ `present` (trình chiếu), `live_course`, `live_quiz` (D8; tách khỏi `sessions.mode`
-- là hình thức tại lớp / từ xa). Buổi đang `live` lúc chuyển dữ liệu thành `live_course` (Q9).
-- `student_works`: nhiều sản phẩm mỗi em mỗi buổi, có tên hiển thị (`title`); `kind` ∈ `link`, `file`
-- (`hash`: tệp ở R2 `assets/<sha256>`).
ALTER TABLE session_items ADD COLUMN grp TEXT NOT NULL DEFAULT 'library';
ALTER TABLE session_items ADD COLUMN lesson_ref TEXT;
ALTER TABLE sessions ADD COLUMN live_mode TEXT NOT NULL DEFAULT 'present';
UPDATE sessions SET live_mode = 'live_course' WHERE status = 'live';
ALTER TABLE student_works ADD COLUMN title TEXT;
ALTER TABLE student_works ADD COLUMN kind TEXT NOT NULL DEFAULT 'link';
ALTER TABLE student_works ADD COLUMN hash TEXT;
