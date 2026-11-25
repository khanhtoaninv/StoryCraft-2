-- Mốc 12 bản 3.2 đợt 4 (KIEN-TRUC.md 12.8 D3): xếp lớp có trạng thái và ngày hiệu lực, chuyển lớp có duyệt.
-- `student_classes`: mỗi dòng một khoảng [from_at, to_at) (mốc 0 giờ của ngày hiệu lực) với `status` ∈ `active`
-- (đang học), `paused` (bảo lưu), `stopped` (ngừng học); `note`: lý do. Dòng cũ giữ nguyên, thành `active`
-- (chuyển dữ liệu: không xóa dòng nào). **Chỉnh tên so với D3:** giữ `from_at`, `to_at` (mili giây) thay
-- `from_date`, `to_date`; ngày hiệu lực dạng chữ ở `class_transfers.effective_date`.
-- `class_transfers`: yêu cầu chuyển lớp; `status` ∈ `pending`, `approved`, `rejected`. Vận hành đăng ký thì
-- duyệt ngay (người đăng ký là người duyệt, Q7).
-- `students.status` ∈ `active`, `stopped` (không còn đường xóa học sinh).
ALTER TABLE student_classes ADD COLUMN status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE student_classes ADD COLUMN note TEXT;
CREATE TABLE class_transfers (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'transfer',
  student_id TEXT NOT NULL,
  from_class TEXT,
  to_class TEXT,
  effective_date TEXT NOT NULL,
  note TEXT,
  requested_by TEXT NOT NULL,
  approved_by TEXT,
  status TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX class_transfers_status ON class_transfers (status, at);
CREATE INDEX class_transfers_student ON class_transfers (student_id);
UPDATE students SET status = 'stopped' WHERE status NOT IN ('active', 'stopped');
