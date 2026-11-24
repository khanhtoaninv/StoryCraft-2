-- Mốc 12 đợt 8 (KIEN-TRUC.md 12.6 bước 3, 5; K13): dọn dữ liệu mốc 11 trong kho trường. Chạy một lần khi
-- `SchoolDb` khởi động ở bản mới (bảng `_migrations`).
-- 1. Giáo viên thứ hai trở đi của lớp (`class_teachers`, đợt 4 chỉ giữ người đầu làm chủ nhiệm): buổi cũ họ
--    đã dạy ghi thành buổi dạy thay của họ (hạn sửa 3 ngày từ lúc kết thúc, K15; buổi cũ thì đã hết hạn).
--    Từ đây họ không còn quyền với lớp; Điều hành phân dạy thay theo buổi nếu cần.
UPDATE sessions SET substitute_id = teacher_id,
    edit_until = COALESCE(ended_at, started_at, 0) + 259200000
  WHERE substitute_id IS NULL AND teacher_id IS NOT NULL AND class_id IS NOT NULL
    AND teacher_id != COALESCE((SELECT c.homeroom_id FROM classes c WHERE c.id = sessions.class_id), '')
    AND teacher_id IN (SELECT t.user_id FROM class_teachers t WHERE t.class_id = sessions.class_id);
-- 2. Buổi cũ còn mở của mốc 11 (không có mã buổi) kết thúc: học sinh chỉ vào được buổi có mã (K13).
UPDATE sessions SET status = 'done',
    ended_at = COALESCE(ended_at, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
    end_reason = COALESCE(end_reason, 'm12-convert')
  WHERE status = 'live' AND join_code IS NULL;
-- 3. Bỏ `class_teachers` và mã lớp cố định (`classes.join_code`; SQLite không bỏ được cột UNIQUE nên dựng
--    lại bảng).
DROP TABLE class_teachers;
CREATE TABLE classes_v3 (
  id TEXT PRIMARY KEY,
  grade_id TEXT,
  name TEXT NOT NULL,
  school_year TEXT NOT NULL,
  homeroom_id TEXT,
  status TEXT NOT NULL DEFAULT 'open'
);
INSERT INTO classes_v3 (id, grade_id, name, school_year, homeroom_id, status)
  SELECT id, grade_id, name, school_year, homeroom_id, status FROM classes;
DROP TABLE classes;
ALTER TABLE classes_v3 RENAME TO classes;
-- Bảng bài, giáo trình, mẫu, note, Storyline của mốc 11 (`courses`, `course_packs`, `curricula`, `templates`,
-- `notes`, `storylines`, `assets`) giữ nguyên, chỉ đọc: lệnh chuyển (`server/src/v1/convert.ts`) chép sang
-- `sys`. Bỏ ở mốc sau, khi đã chuyển xong trên máy chủ thật.
