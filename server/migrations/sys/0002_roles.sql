-- Mốc 12 đợt 1 (KIEN-TRUC.md 12.2, 12.6 bước 2): vai trò bản 3.0. Học vụ là cờ trên `users` (K12); Điều
-- hành, giáo viên là thành viên theo từng trường. `school_admin` cũ thành `ops`, `author` cũ thành
-- `teacher` (người vừa là người soạn vừa là giáo viên giữ một dòng). Chạy lại không đổi gì (bảng
-- `_migrations`). `invites.extra`: lời mời của Admin gom nhiều việc vào một link (Học vụ, Điều hành nhiều
-- trường): JSON `{ academic, schools }`.
ALTER TABLE users ADD COLUMN is_academic INTEGER NOT NULL DEFAULT 0;
UPDATE OR IGNORE memberships SET role = 'ops' WHERE role = 'school_admin';
DELETE FROM memberships WHERE role = 'school_admin';
UPDATE OR IGNORE memberships SET role = 'teacher' WHERE role = 'author';
DELETE FROM memberships WHERE role = 'author';
UPDATE invites SET role = 'ops' WHERE role = 'school_admin';
UPDATE invites SET role = 'teacher' WHERE role = 'author';
ALTER TABLE invites ADD COLUMN extra TEXT;
