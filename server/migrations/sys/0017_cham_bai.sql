-- Chấm bài đọc (SPEC §11.7, bản 3.12): kết quả chấm lưu kèm mục, dạng JSON; chỉ máy chủ ghi.
ALTER TABLE library_items ADD COLUMN reading_grade TEXT;
