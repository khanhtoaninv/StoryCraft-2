-- Mốc 12 đợt 8 (KIEN-TRUC.md 12.6; K13): chuyển dữ liệu mốc 11.
-- - Mã lớp cố định (dòng `join_codes` không có `session_id`) thôi dùng từ đợt 6: bỏ.
-- - `m11_moves`: dòng nào của kho trường đã chép sang `sys` và thành mã nào (lệnh chuyển chạy lại không chép
--   lần hai). `kind` ∈ `course`, `origin`, `storyline`, `curriculum`, `template`, `note`.
-- - `m11_convert`: trường đã chuyển, lúc nào, báo cáo đối chiếu số dòng (JSON).
DELETE FROM join_codes WHERE session_id IS NULL;
CREATE TABLE m11_moves (
  school_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  old_id TEXT NOT NULL,
  new_id TEXT NOT NULL,
  PRIMARY KEY (school_id, kind, old_id)
);
CREATE TABLE m11_convert (
  school_id TEXT PRIMARY KEY,
  at INTEGER NOT NULL,
  report TEXT NOT NULL
);
