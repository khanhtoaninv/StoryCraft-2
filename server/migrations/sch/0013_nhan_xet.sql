-- Sau buổi (màn 15): nhận xét ngắn của từng em trong một buổi (gửi phụ huynh). Tách khỏi lý do vắng
-- (`attendance.note`), bài về nhà (`homework_results`) và ghi chú hồ sơ (chỉ thêm, `student_notes`).
CREATE TABLE session_comments (
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  text TEXT NOT NULL,
  by TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (session_id, student_id)
);
