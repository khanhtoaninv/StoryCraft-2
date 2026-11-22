-- D1 `sys` (KIEN-TRUC.md bản 2, mục 4.1). Mốc 11 đợt 1.
CREATE TABLE schools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  db_name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
);
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  auth_kind TEXT NOT NULL DEFAULT 'password',
  pass_hash TEXT,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  sys_admin INTEGER NOT NULL DEFAULT 0,
  login_fail INTEGER NOT NULL DEFAULT 0,
  login_locked_until INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE memberships (
  user_id TEXT NOT NULL,
  school_id TEXT NOT NULL,
  role TEXT NOT NULL,
  PRIMARY KEY (user_id, school_id, role)
);
CREATE INDEX memberships_school ON memberships (school_id);
CREATE TABLE auth_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  shared_device INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX auth_sessions_user ON auth_sessions (user_id);
CREATE TABLE invites (
  token_hash TEXT PRIMARY KEY,
  school_id TEXT NOT NULL,
  role TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
CREATE INDEX invites_school ON invites (school_id);
-- Mã lớp 6 số dùng chung mọi trường: học sinh chỉ nhập mã, máy chủ tìm ra trường và lớp.
CREATE TABLE join_codes (
  code TEXT PRIMARY KEY,
  school_id TEXT NOT NULL,
  class_id TEXT NOT NULL
);
CREATE TABLE company_assets (
  hash TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  size INTEGER NOT NULL,
  mime TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE company_templates (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  version INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE games (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  version INTEGER NOT NULL,
  content_schema TEXT NOT NULL,
  runs_on TEXT NOT NULL
);
CREATE TABLE game_contents (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  course_origin TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX game_contents_course ON game_contents (course_origin, game_id);
