-- Buổi đi theo lesson của giáo trình (kế hoạch Giáo trình và Kiểm duyệt, mục 4.3). Tài nguyên của lesson tính
-- lúc đọc; `removed`: mã dòng bài giáo viên bỏ riêng ở buổi này; `gone`: lesson đã bị xóa khỏi giáo trình (tài
-- nguyên đã chép thành mục cố định của buổi). `code`, `name`: tên lúc thêm, hiện khi lesson không còn.
CREATE TABLE session_lesson_links (
  session_id TEXT NOT NULL,
  curriculum_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  pos INTEGER NOT NULL DEFAULT 0,
  removed TEXT NOT NULL DEFAULT '[]',
  gone INTEGER NOT NULL DEFAULT 0,
  code TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (session_id, curriculum_id, lesson_id)
);
CREATE INDEX session_lesson_links_lesson ON session_lesson_links (curriculum_id, lesson_id);
-- Lesson lấy bằng "@" ở tab Thông tin: chỉ lấy Thông tin, không đổi bài của buổi. JSON [{ curriculumId, lessonId }].
ALTER TABLE sessions ADD COLUMN info_refs TEXT;
