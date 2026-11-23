-- Mốc 12 đợt 4 (KIEN-TRUC.md 12.2, 12.6 bước 3–4): lớp và hồ sơ học sinh bản 3.0.
-- - `students` không gắn một lớp (K14): quan hệ lớp qua `student_classes` (chuyển lớp: dòng cũ có `to_at`,
--   hồ sơ và PIN đi theo, dữ liệu buổi giữ nguyên). Thêm `parent_contact` (JSON `{ name, phone, other }`),
--   `profile` (JSON `{ birth, nickname }`). PIN dùng chung mọi lớp của trường.
-- - `classes.homeroom_id`: đúng một giáo viên chủ nhiệm (lấy giáo viên đầu tiên của `class_teachers`);
--   `classes.status` ∈ `open`, `archived` (lưu trữ: chỉ xem).
-- - `class_curricula`: mỗi giáo trình một nhánh lộ trình của lớp, một nhánh mặc định.
-- `class_teachers` không còn dùng; giữ dòng cũ để đợt 8 chuyển giáo viên thứ hai trở đi thành dạy thay.
ALTER TABLE students ADD COLUMN parent_contact TEXT NOT NULL DEFAULT '{}';
ALTER TABLE students ADD COLUMN profile TEXT NOT NULL DEFAULT '{}';
CREATE TABLE student_classes (
  student_id TEXT NOT NULL,
  class_id TEXT NOT NULL,
  from_at INTEGER NOT NULL,
  to_at INTEGER,
  PRIMARY KEY (student_id, class_id, from_at)
);
CREATE INDEX student_classes_class ON student_classes (class_id, to_at);
CREATE INDEX student_classes_student ON student_classes (student_id);
INSERT INTO student_classes (student_id, class_id, from_at) SELECT id, class_id, 0 FROM students;
DROP INDEX students_class;
ALTER TABLE students DROP COLUMN class_id;
ALTER TABLE classes ADD COLUMN homeroom_id TEXT;
ALTER TABLE classes ADD COLUMN status TEXT NOT NULL DEFAULT 'open';
UPDATE classes SET homeroom_id = (SELECT t.user_id FROM class_teachers t WHERE t.class_id = classes.id ORDER BY t.rowid LIMIT 1);
CREATE TABLE class_curricula (
  class_id TEXT NOT NULL,
  branch_id TEXT NOT NULL,
  curriculum_id TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (class_id, branch_id)
);
