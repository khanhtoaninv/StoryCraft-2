-- Mốc 12 bản 3.2 đợt 8 (KIEN-TRUC.md 12.8 "Di chuyển"): cờ đã chuyển dữ liệu lên bản 3.2. Mỗi phần một dòng:
-- `scope` = 'sys' (kho chung) hoặc mã trường; `report`: báo cáo đối chiếu số dòng (JSON). Có dòng của mọi phần
-- thì lần chạy sau không sao lưu lại, chỉ kiểm và báo cáo.
CREATE TABLE v32_convert (
  scope TEXT PRIMARY KEY,
  at INTEGER NOT NULL,
  report TEXT NOT NULL
);
