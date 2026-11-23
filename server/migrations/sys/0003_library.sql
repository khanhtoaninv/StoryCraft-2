-- Mốc 12 đợt 2 (KIEN-TRUC.md 12.1, 12.2, B1–B4): thư viện chung và "Của tôi" ở D1 `sys` (K11), đi theo tài
-- khoản qua các trường.
-- `library_items`: mỗi dòng một mục (một bản `rev` của một bài, hoặc một mục ngoài app). `status` ∈ `my` (Của
-- tôi), `pending` (chờ duyệt), `needs_fix` (Đề nghị sửa), `approved` (trong thư viện chung). `kind` ∈
-- `course` (bài app), `storyline` (B3), `pdf`, `video`, `audio`, `link`, `html`. Cột đồng bộ (`last_seq`…)
-- chỉ dùng cho bài app, như bảng `courses` của bản 2. `file`: JSON tệp của mục ngoài app
-- (`{ hash, mime, size, name }`) hoặc danh sách tệp Storyline; `entry`, `token`: tệp khởi chạy và mã đường
-- chiếu của Storyline; `url`: link.
CREATE TABLE library_items (
  id TEXT PRIMARY KEY,
  origin_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  rev INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  r2_key TEXT,
  review_note TEXT,
  reviewed_by TEXT,
  reviewed_at INTEGER,
  submitted_at INTEGER,
  updated_at INTEGER NOT NULL,
  last_seq INTEGER NOT NULL DEFAULT 0,
  snap_seq INTEGER NOT NULL DEFAULT 0,
  from_id TEXT,
  deleted_at INTEGER,
  ratio TEXT NOT NULL DEFAULT '16:9',
  edit_client TEXT,
  streak_from INTEGER NOT NULL DEFAULT 0,
  url TEXT,
  file TEXT,
  entry TEXT,
  token TEXT,
  size INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX library_items_owner ON library_items (owner_id);
CREATE INDEX library_items_status ON library_items (status);
CREATE INDEX library_items_origin ON library_items (origin_id, rev);
-- Gói thay đổi của bài app (B4: chuyển từ kho trường sang `sys`).
CREATE TABLE course_packs (
  course_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  label TEXT NOT NULL,
  patches TEXT NOT NULL,
  by TEXT NOT NULL,
  at INTEGER NOT NULL,
  client TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (course_id, seq)
);
-- Tài nguyên R2 của từng mục (B2): ai đọc được mục thì đọc được tài nguyên của mục, kể cả chéo trường.
-- `item_id` của Mẫu của tôi là `tpl:<mã mẫu>`.
CREATE TABLE library_assets (
  item_id TEXT NOT NULL,
  hash TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  size INTEGER NOT NULL,
  mime TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (item_id, hash)
);
CREATE INDEX library_assets_hash ON library_assets (hash);
-- Take note và "Mẫu của tôi" theo tài khoản (B1).
CREATE TABLE user_notes (
  user_id TEXT NOT NULL,
  course_origin TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, course_origin)
);
CREATE TABLE user_templates (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  version INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX user_templates_owner ON user_templates (owner_id);
