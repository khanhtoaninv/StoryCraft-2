// Buổi đang dạy tự sang "Đã dạy" khi hết khung giờ (giờ buổi + 30 phút đệm); bắt đầu muộn thì tính từ lúc bắt đầu.
import { describe, expect, it } from 'vitest';
import { liveEndsAt, liveOver } from '../../src/core/schedule';

const MIN = 60_000;
const at = Date.UTC(2026, 11, 7, 1, 0);
const row = (o: { scheduledAt?: number | null; startedAt?: number | null }) => ({
  scheduledAt: at,
  startedAt: at,
  minutes: 60,
  ...o,
});

describe('buổi live hết giờ', () => {
  it('chưa hết khung thì còn dạy, hết khung thì hết hiệu lực', () => {
    const end = liveEndsAt(row({}));
    expect(end).toBe(at + 90 * MIN);
    expect(liveOver(end, at + 89 * MIN)).toBe(false);
    expect(liveOver(end, at + 90 * MIN)).toBe(true);
  });
  it('bắt đầu muộn: khung tính từ lúc bắt đầu', () => {
    const late = at + 300 * MIN;
    expect(liveEndsAt(row({ startedAt: late }))).toBe(late + 90 * MIN);
  });
  it('buổi không có giờ không tự kết thúc', () => {
    expect(liveEndsAt(row({ scheduledAt: null }))).toBeNull();
    expect(liveOver(null, at + 999 * MIN)).toBe(false);
  });
});
