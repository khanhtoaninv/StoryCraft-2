-- Sửa UX bốn vai (phiên 47, đợt S1a, S1c, S2a, S3; SPEC bản 3.1). Chỉ thêm bảng, cột; không đổi dữ liệu cũ.
-- `sessions.current_title` (S1c): mục giáo viên đang chiếu, để màn chờ của học sinh hiện tên bài.
-- Mục của buổi (S1a): ngoài bài theo lộ trình (tính từ giáo trình, không lưu ở đây) buổi chứa thêm bài thư
-- viện, tài nguyên, tệp của lớp, link. `kind` ∈ lesson, item, file, link; `ref`: mã mục thư viện / tệp của lớp,
-- hoặc URL với `link`. `pos`: thứ tự trong buổi.
CREATE TABLE session_items (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  ref TEXT NOT NULL,
  title TEXT NOT NULL,
  pos INTEGER NOT NULL DEFAULT 0,
  by TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX session_items_session ON session_items (session_id, pos);
-- Ghi chú chuẩn bị theo buổi (S1a): một ghi chú mỗi buổi, ghi đè.
CREATE TABLE session_prep (
  session_id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  by TEXT NOT NULL,
  at INTEGER NOT NULL
);
-- Sản phẩm học sinh (S3; SPEC §16.0): link theo buổi, theo em. `by`: người lớn thêm, hoặc `student` khi em tự
-- gửi từ màn vào buổi.
CREATE TABLE student_works (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  url TEXT NOT NULL,
  note TEXT,
  by TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX student_works_session ON student_works (session_id);
CREATE INDEX student_works_student ON student_works (student_id, at);
-- Nhắc nhở giữa các vai (S2a): Điều hành nhắc giáo viên chốt buổi, báo Học vụ lớp sắp hết bài. `to_user`:
-- người nhận (trống = mọi Học vụ với `kind = 'academic'`). `done_at`: người nhận đã xử lý / ẩn.
CREATE TABLE notices (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  to_user TEXT,
  class_id TEXT,
  session_id TEXT,
  text TEXT NOT NULL,
  by TEXT NOT NULL,
  at INTEGER NOT NULL,
  done_at INTEGER
);
CREATE INDEX notices_to ON notices (to_user, done_at);
ALTER TABLE sessions ADD COLUMN current_title TEXT;
