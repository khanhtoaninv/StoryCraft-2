-- Gộp loại `html` (tệp HTML lẻ) vào loại HTML (`storyline`, SPEC §16c, bản 0.12.86): mỗi mục `html` cũ thành
-- một gói một tệp: danh sách tệp có đúng tệp đó, tệp khởi chạy là chính nó, mã đường chiếu mới.
UPDATE library_items
   SET kind = 'storyline',
       entry = COALESCE(NULLIF(json_extract(file, '$.name'), ''), 'index.html'),
       token = lower(hex(randomblob(16))),
       file = json_object(
         COALESCE(NULLIF(json_extract(file, '$.name'), ''), 'index.html'),
         json_object('hash', json_extract(file, '$.hash'), 'mime', 'text/html; charset=utf-8',
                     'size', json_extract(file, '$.size')))
 WHERE kind = 'html' AND file IS NOT NULL;
