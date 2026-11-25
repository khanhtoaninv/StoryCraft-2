-- Mốc 12 bản 3.2 đợt 1 (KIEN-TRUC.md 12.8 D10): Vận hành ngừng tài khoản giáo viên của trường. Ngừng theo
-- từng dòng thành viên (một người vừa Vận hành vừa giáo viên thì chỉ ngừng vai giáo viên). `status` ∈
-- `active`, `stopped`; chỉ dòng `active` cho quyền.
ALTER TABLE memberships ADD COLUMN status TEXT NOT NULL DEFAULT 'active';
