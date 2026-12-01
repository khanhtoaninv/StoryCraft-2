-- Cách lưu mới của tài nguyên (docs/KE-HOACH-BUOC-1-2.md, SPEC §11.8 "Vận hành: lưu, bản đang sửa và bản
-- đang dùng"). Chỉ thêm cột, dữ liệu cũ giữ nguyên.
-- `draft`: bản đang sửa (JSON: tên, tệp, phần tương tác nếu đã đổi); rỗng = không có gì chờ áp dụng.
-- `edit_rev`: số phiên bản, tăng mỗi lần ghi nội dung; máy chủ dựa vào đó để không đè bản mới.
-- `prev_files`: tệp vừa bị thay (JSON), còn đọc được tới hạn ghi kèm (24 giờ).
ALTER TABLE library_items ADD COLUMN draft TEXT;
ALTER TABLE library_items ADD COLUMN edit_rev INTEGER NOT NULL DEFAULT 0;
ALTER TABLE library_items ADD COLUMN prev_files TEXT;
