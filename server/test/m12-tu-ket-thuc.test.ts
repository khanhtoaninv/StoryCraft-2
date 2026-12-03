// Buổi đang dạy tự sang "Đã dạy" khi hết khung giờ (giờ buổi + 30 phút đệm); bắt đầu muộn thì tính từ lúc bắt đầu.
import { describe, expect, it } from 'vitest';
import { liveEnd, liveExpired, type SessionRow } from '../src/v1/sessions';

const MIN = 60_000;
const at = Date.UTC(2026, 11, 7, 1, 0);
const row = (o: Partial<SessionRow>) =>
  ({ status: 'live', scheduled_at: at, started_at: at, minutes: 60, ...o }) as SessionRow;

describe('buổi live hết giờ', () => {
  it('chưa hết khung thì còn dạy, hết khung thì hết hiệu lực', () => {
    const s = row({});
    expect(liveEnd(s)).toBe(at + 90 * MIN);
    expect(liveExpired(s, at + 89 * MIN)).toBe(false);
    expect(liveExpired(s, at + 90 * MIN)).toBe(true);
  });
  it('bắt đầu muộn: khung tính từ lúc bắt đầu', () => {
    const s = row({ started_at: at + 5 * 60 * MIN });
    expect(liveExpired(s, at + 5 * 60 * MIN + 89 * MIN)).toBe(false);
    expect(liveExpired(s, at + 5 * 60 * MIN + 90 * MIN)).toBe(true);
  });
  it('buổi không có giờ và buổi không phải live không tự kết thúc', () => {
    expect(liveExpired(row({ scheduled_at: null }), at + 999 * MIN)).toBe(false);
    expect(liveExpired(row({ status: 'planned' }), at + 999 * MIN)).toBe(false);
  });
});
