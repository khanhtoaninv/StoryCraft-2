-- Bộ đệm cho "Đang dùng ở" (server/src/schoolRefs.ts): mỗi trường một dòng, `refs` là mảng JSON các mã mục
-- và mã giáo trình trường đang trỏ tới (NULL = chưa biết, phải đọc kho trường). Xóa bảng này không mất dữ liệu.
CREATE TABLE school_refs (
  school_id TEXT PRIMARY KEY,
  gen INTEGER NOT NULL,
  refs TEXT,
  at INTEGER NOT NULL
);
