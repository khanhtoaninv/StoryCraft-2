-- Mốc 12 bản 3.2 đợt 2 (KIEN-TRUC.md 12.8 D1): chế độ hiển thị của mục thư viện.
-- `visibility` ∈ `private` (chỉ chủ bài), `curriculum` (lớp được gán giáo trình chứa mục), `public` (mọi giáo
-- viên). `pending_public` = 1: chủ bài đã "Trình duyệt công khai", chờ Học vụ.
-- `status` giữ vai khóa / mở nội dung của luồng duyệt (`my` = nháp sửa được, `pending` = đang chờ, khóa,
-- `approved` = đã duyệt, khóa, `needs_fix` = trả sửa); chế độ hiển thị không còn suy ra từ `status`.
-- Chuyển dữ liệu (Q2, Q3): `approved` nằm trong một lesson của giáo trình → `curriculum`, còn lại → `public`;
-- `pending` → `private` + `pending_public`.
ALTER TABLE library_items ADD COLUMN visibility TEXT NOT NULL DEFAULT 'private';
ALTER TABLE library_items ADD COLUMN pending_public INTEGER NOT NULL DEFAULT 0;
UPDATE library_items SET visibility = CASE WHEN EXISTS (SELECT 1 FROM curricula k WHERE instr(k.data, '"' || library_items.origin_id || '"') > 0) THEN 'curriculum' ELSE 'public' END WHERE status = 'approved';
UPDATE library_items SET pending_public = 1 WHERE status = 'pending';
CREATE INDEX library_items_visibility ON library_items (visibility);
