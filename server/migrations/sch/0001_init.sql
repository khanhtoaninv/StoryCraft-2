-- Kho SQLite của một trường (Durable Object `SchoolDb`, KIEN-TRUC.md bản 2, mục 4.2). Mốc 11 đợt 1.
CREATE TABLE grades (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE classes (
  id TEXT PRIMARY KEY,
  grade_id TEXT,
  name TEXT NOT NULL,
  school_year TEXT NOT NULL,
  join_code TEXT NOT NULL UNIQUE
);
CREATE TABLE students (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  pin_fail INTEGER NOT NULL DEFAULT 0,
  pin_locked_until INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active'
);
CREATE INDEX students_class ON students (class_id);
CREATE TABLE class_teachers (
  class_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  PRIMARY KEY (class_id, user_id)
);
CREATE TABLE courses (
  id TEXT PRIMARY KEY,
  origin_id TEXT NOT NULL,
  rev INTEGER NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  r2_key TEXT,
  last_seq INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  from_id TEXT
);
CREATE INDEX courses_origin ON courses (origin_id);
CREATE INDEX courses_status ON courses (status);
CREATE TABLE course_packs (
  course_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  label TEXT NOT NULL,
  patches TEXT NOT NULL,
  by TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (course_id, seq)
);
CREATE TABLE curricula (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  course_id TEXT,
  rev INTEGER,
  started_at INTEGER NOT NULL,
  ended_at INTEGER,
  end_reason TEXT,
  r2_events TEXT
);
CREATE INDEX sessions_class ON sessions (class_id, started_at);
CREATE INDEX sessions_teacher ON sessions (teacher_id, started_at);
-- Học sinh đã vào buổi (mã vào chỉ lưu băm). Thêm ở bản 2 cho đăng nhập học sinh (mốc 11 đợt 4).
CREATE TABLE joins (
  token_hash TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX joins_session ON joins (session_id);
CREATE TABLE session_strokes (
  session_id TEXT NOT NULL,
  slide_id TEXT NOT NULL,
  layer_id TEXT NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (session_id, slide_id, layer_id)
);
CREATE TABLE session_points (
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  points INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (session_id, student_id)
);
CREATE TABLE session_results (
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  obj TEXT NOT NULL,
  q TEXT NOT NULL,
  attempts INTEGER NOT NULL,
  ok INTEGER,
  score REAL,
  max REAL,
  ms INTEGER,
  last_resp TEXT,
  PRIMARY KEY (session_id, student_id, obj, q)
);
CREATE INDEX session_results_student ON session_results (student_id);
CREATE TABLE assets (
  hash TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  size INTEGER NOT NULL,
  mime TEXT NOT NULL,
  scope TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  course_origin TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (hash, scope, owner_id)
);
CREATE TABLE session_resources (
  session_id TEXT NOT NULL,
  asset_hash TEXT,
  url TEXT,
  added_by TEXT NOT NULL
);
CREATE INDEX session_resources_session ON session_resources (session_id);
CREATE TABLE templates (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  version INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX templates_owner ON templates (scope, owner_id);
CREATE TABLE notes (
  user_id TEXT NOT NULL,
  course_origin TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, course_origin)
);
CREATE TABLE consents (
  id TEXT PRIMARY KEY,
  subject_kind TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  granted INTEGER NOT NULL,
  at INTEGER NOT NULL,
  recorded_by TEXT NOT NULL,
  evidence TEXT
);
CREATE INDEX consents_subject ON consents (subject_kind, subject_id, kind);
CREATE TABLE access_log (
  id TEXT PRIMARY KEY,
  at INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_kind TEXT NOT NULL,
  target_id TEXT NOT NULL,
  note TEXT
);
CREATE INDEX access_log_target ON access_log (target_kind, target_id);
CREATE INDEX access_log_at ON access_log (at);
