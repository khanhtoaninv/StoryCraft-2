-- Bài mới chưa áp dụng (SPEC §11.8 "Vận hành: tạo mới, thêm vào buổi"; docs/KE-HOACH-BUOC-3.md). Chỉ thêm cột,
-- dữ liệu cũ giữ nguyên (0 = bài thường).
-- `fresh` = 1: tạo xong chưa "Thoát" / "Áp dụng" lần nào, chưa đến ai ngoài người tạo; "Bỏ" là xóa hẳn.
ALTER TABLE library_items ADD COLUMN fresh INTEGER NOT NULL DEFAULT 0;
