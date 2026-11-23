-- Mốc 12 đợt 3 (KIEN-TRUC.md 12.1, 12.2; SPEC §11.5 bản 3.0): cây giáo trình chung ở `sys`, Học vụ quản.
-- `data` = `{ units: [{ id, name, lessons: [{ ref }] }], milestones: [{ kind: 'mid' | 'final', after }] }`;
-- `ref` là `origin_id` của mục thư viện (tham chiếu, không chép; dùng bản đã duyệt mới nhất), `after` là mã
-- unit đứng trước mốc giữa / cuối kỳ.
CREATE TABLE curricula (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
