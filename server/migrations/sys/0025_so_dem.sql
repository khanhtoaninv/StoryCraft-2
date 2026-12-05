-- Sổ số đếm từng trường (lớp đang mở, học sinh, buổi tuần này, mục Thùng rác) để màn Admin không đánh thức mọi kho
-- trường (mỗi kho là một Durable Object). Chỉ là bộ đệm: nguồn thật là kho trường, xóa bảng này không mất dữ liệu.
-- `at` = 0 là chưa biết / đã bị bỏ; `gen` tăng mỗi lần bỏ để lượt đọc đang dở không ghi đè bằng số cũ.
CREATE TABLE school_stats (
  school_id TEXT PRIMARY KEY,
  gen INTEGER NOT NULL DEFAULT 0,
  classes INTEGER,
  students INTEGER,
  week INTEGER,
  week_at INTEGER,
  trash INTEGER,
  at INTEGER NOT NULL DEFAULT 0
);
