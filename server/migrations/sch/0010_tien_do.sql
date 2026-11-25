-- Mốc 12 bản 3.2 đợt 5 (KIEN-TRUC.md 12.8 D5, D6): lịch theo giai đoạn, tiến độ theo lesson.
-- `class_schedules.phase`: thứ tự giai đoạn (mỗi giai đoạn một mẫu tuần với `from_date`, `to_date`, nhánh).
-- `session_lessons`: lesson đã dạy ở buổi (`role` ∈ `main`, `extra` (lớp nhanh thêm lesson kế), `reopen` (ôn
-- tập mở lại)), `done` = "Đã dạy xong lesson chính"; `shown`: JSON các mục của set đã chiếu. Lesson có buổi
-- đã dạy mà `done = 0` là "dạy dở". **Chỉnh tên so với D6:** thêm cột `branch` (một buổi dạy nhiều nhánh),
-- `lesson_ref` của D6 là `ref` (mã dòng bài).
-- Q8: buổi `done` cũ coi lesson chính là xong; buổi đang `live` thì chưa xong.
ALTER TABLE class_schedules ADD COLUMN phase INTEGER NOT NULL DEFAULT 1;
CREATE TABLE session_lessons (
  session_id TEXT NOT NULL,
  branch TEXT NOT NULL DEFAULT '',
  ref TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'main',
  done INTEGER NOT NULL DEFAULT 0,
  shown TEXT NOT NULL DEFAULT '[]',
  PRIMARY KEY (session_id, branch, ref)
);
CREATE INDEX session_lessons_ref ON session_lessons (ref);
INSERT OR IGNORE INTO session_lessons (session_id, branch, ref, role, done)
  SELECT s.id, coalesce(json_extract(j.value, '$.branch'), ''), json_extract(j.value, '$.ref'), 'main',
    CASE WHEN s.status = 'done' THEN 1 ELSE 0 END
  FROM sessions s, json_each(json_extract(s.lesson_ref, '$.items')) j
  WHERE s.status IN ('done', 'live') AND json_extract(s.lesson_ref, '$.kind') = 'lesson'
    AND json_extract(j.value, '$.ref') IS NOT NULL;
