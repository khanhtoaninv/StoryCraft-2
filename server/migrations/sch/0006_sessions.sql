-- Mốc 12 đợt 5 (KIEN-TRUC.md 12.2, B5, B6): lịch lớp, buổi theo kế hoạch, dạy thay; bảng khung cho mốc 13–16.
-- `sessions` dựng lại (SQLite không đổi được ràng buộc cột): `class_id` có thể trống (phiên phụ đạo, mốc 16),
-- `started_at` trống với buổi chưa dạy. Cột mới:
-- - `kind` ∈ `class`, `remedial`; `status` ∈ `planned`, `live`, `done`, `cancelled` (buổi nghỉ giữ dòng).
-- - `scheduled_at`, `minutes`: giờ và độ dài theo kế hoạch; `schedule_id`: dòng lịch sinh ra buổi (null =
--   buổi mở tay); `branch_ids`: JSON các nhánh lộ trình buổi học (trống = nhánh mặc định).
-- - `lesson_ref`: JSON lesson của buổi (null = theo lộ trình; `src/core/schedule.ts`), ghi cố định khi bắt đầu.
-- - `mode` ∈ `onsite`, `remote`, `hybrid`; `meet_link`; `substitute_id`, `edit_until` (dạy thay, K15);
--   `is_exam`; `join_code`: mã vào buổi 6 số khi `live` (đợt 6; bản chính ở `sys.join_codes`).
-- Buổi cũ: chưa kết thúc → `live`, đã kết thúc → `done` (12.6 bước 5).
CREATE TABLE sessions_v3 (
  id TEXT PRIMARY KEY,
  class_id TEXT,
  teacher_id TEXT,
  course_id TEXT,
  rev INTEGER,
  started_at INTEGER,
  ended_at INTEGER,
  end_reason TEXT,
  r2_events TEXT,
  kind TEXT NOT NULL DEFAULT 'class',
  status TEXT NOT NULL DEFAULT 'planned',
  scheduled_at INTEGER,
  minutes INTEGER NOT NULL DEFAULT 0,
  schedule_id TEXT,
  branch_ids TEXT NOT NULL DEFAULT '[]',
  lesson_ref TEXT,
  mode TEXT NOT NULL DEFAULT 'onsite',
  meet_link TEXT,
  substitute_id TEXT,
  edit_until INTEGER,
  is_exam INTEGER NOT NULL DEFAULT 0,
  join_code TEXT
);
INSERT INTO sessions_v3 (id, class_id, teacher_id, course_id, rev, started_at, ended_at, end_reason, r2_events, status, scheduled_at)
  SELECT id, class_id, teacher_id, course_id, rev, started_at, ended_at, end_reason, r2_events,
    CASE WHEN ended_at IS NULL THEN 'live' ELSE 'done' END, started_at FROM sessions;
DROP INDEX sessions_class;
DROP INDEX sessions_teacher;
DROP TABLE sessions;
ALTER TABLE sessions_v3 RENAME TO sessions;
CREATE INDEX sessions_class ON sessions (class_id, scheduled_at);
CREATE INDEX sessions_status ON sessions (status, scheduled_at);
CREATE INDEX sessions_sub ON sessions (substitute_id, edit_until);
-- Lịch lớp (B5): mẫu tuần lặp. `weekday` 1 = Thứ 2 … 7 = Chủ nhật; `start` `HH:MM`; ngày `YYYY-MM-DD`.
CREATE TABLE class_schedules (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  weekday INTEGER NOT NULL,
  start TEXT NOT NULL,
  minutes INTEGER NOT NULL,
  branch_ids TEXT NOT NULL DEFAULT '[]',
  mode TEXT NOT NULL DEFAULT 'onsite',
  from_date TEXT NOT NULL,
  to_date TEXT NOT NULL
);
CREATE INDEX class_schedules_class ON class_schedules (class_id);
-- Danh sách riêng của buổi / phiên (phiên phụ đạo, mốc 16).
CREATE TABLE session_students (
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  PRIMARY KEY (session_id, student_id)
);
-- Điểm danh (đợt 6 ghi khi học sinh vào buổi; sửa tay ở mốc 14). `state` ∈ present, late, excused, absent.
CREATE TABLE attendance (
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  state TEXT NOT NULL,
  mode TEXT,
  by TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (session_id, student_id)
);
CREATE INDEX attendance_student ON attendance (student_id);
-- Ghi chú học sinh (mốc 15): chỉ thêm, không sửa, không xóa (K15).
CREATE TABLE student_notes (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  by TEXT NOT NULL,
  at INTEGER NOT NULL,
  text TEXT NOT NULL
);
CREATE INDEX student_notes_student ON student_notes (student_id, at);
CREATE TABLE homework_results (
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  state TEXT NOT NULL,
  score REAL,
  note TEXT,
  PRIMARY KEY (session_id, student_id)
);
CREATE TABLE exam_scores (
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  score REAL,
  max REAL,
  PRIMARY KEY (session_id, student_id)
);
CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  class_id TEXT,
  student_id TEXT,
  template_id TEXT,
  status TEXT NOT NULL,
  data TEXT NOT NULL DEFAULT '{}',
  reviewed_by TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX reports_class ON reports (class_id, created_at);
-- Phụ đạo (mốc 16; K16: mạch phụ đạo suy ra từ các phiên `remedial`).
CREATE TABLE remedial_nominations (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  goal TEXT NOT NULL,
  by TEXT NOT NULL,
  at INTEGER NOT NULL,
  status TEXT NOT NULL
);
CREATE TABLE remedial_results (
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  outcome TEXT NOT NULL,
  note TEXT,
  PRIMARY KEY (session_id, student_id)
);
