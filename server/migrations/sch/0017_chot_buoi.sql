-- Chốt buổi là dấu "Xong" duy nhất (0.13.9): buổi đã dạy theo kiểu cũ mà chưa chốt coi là xong, ghi dấu chốt
-- bằng giờ kết thúc (hoặc giờ bắt đầu, giờ buổi). Buổi `live` chưa kết thúc giữ nguyên.
UPDATE sessions SET closed_at = coalesce(ended_at, started_at, scheduled_at, 1)
  WHERE status = 'done' AND closed_at IS NULL;
