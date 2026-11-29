-- Thư mục trong Thư viện (docs/KE-HOACH-THU-MUC-THU-VIEN.md, SPEC §11.6 "Thư mục"): lớp sắp xếp, không đổi
-- quyền xem, khóa, chia sẻ hay luồng duyệt.
-- `scope` ∈ `mine` (của một tài khoản, `owner` = mã tài khoản) và `system` (tab Hệ thống, `owner` rỗng, Học vụ
-- và Admin quản). `parent` rỗng = ở gốc. Cây tối đa 3 cấp, kiểm ở máy chủ (`src/core/folderKit.ts`).
CREATE TABLE library_folders (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  scope TEXT NOT NULL,
  parent TEXT,
  name TEXT NOT NULL,
  pos INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX library_folders_owner ON library_folders (scope, owner);
-- Vị trí của dòng bài (`origin_id`, áp cho mọi bản). Không có dòng = ở gốc. Mục con của set không có dòng riêng.
CREATE TABLE library_placement (
  origin_id TEXT PRIMARY KEY,
  folder_id TEXT NOT NULL
);
CREATE INDEX library_placement_folder ON library_placement (folder_id);
