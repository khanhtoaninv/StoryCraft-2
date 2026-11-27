-- Audio tương tác (SPEC §11.7): phần tương tác (ảnh, script, quiz) lưu kèm mục thư viện, dạng JSON.
ALTER TABLE library_items ADD COLUMN interactive TEXT;
