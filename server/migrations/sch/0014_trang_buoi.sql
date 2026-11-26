-- Mốc 12, Trang buổi bốn tab (kế hoạch "Lịch dạy và Trang buổi", 26/11/2026).
-- `content_note`: phần giáo viên viết thêm ở ô Nội dung. `lesson_plan`: Lesson Plan của buổi (HTML đã lọc theo
-- danh sách thẻ cho phép; thay "Ghi chú chuẩn bị"). `homework_text`: bài tập về nhà giao ở buổi này.
-- `issues`: "Vấn đề và Kiến nghị" (nội bộ). Nhận xét chung gửi phụ huynh vẫn ở `sessions.summary`.
ALTER TABLE sessions ADD COLUMN content_note TEXT;
ALTER TABLE sessions ADD COLUMN lesson_plan TEXT;
ALTER TABLE sessions ADD COLUMN homework_text TEXT;
ALTER TABLE sessions ADD COLUMN issues TEXT;
-- Điểm trên lớp và điểm bài về nhà (thang 10, giáo viên tự đánh giá); độc lập với đã làm / chưa làm.
CREATE TABLE session_scores (
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  class_score REAL,
  hw_score REAL,
  by TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (session_id, student_id)
);
-- Ghi chú chuẩn bị đã nhập chuyển thành Lesson Plan (bảng `session_prep` giữ nguyên, không ghi thêm).
UPDATE sessions SET lesson_plan = (
  SELECT '<p>' || replace(replace(replace(replace(replace(p.text, '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), char(13), ''), char(10), '<br>') || '</p>'
  FROM session_prep p WHERE p.session_id = sessions.id
) WHERE id IN (SELECT session_id FROM session_prep);
