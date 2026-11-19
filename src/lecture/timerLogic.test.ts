// Mốc 10 đợt 5 (0.10.8): đồng hồ của Task.
import { describe, expect, it } from 'vitest';
import { clockText, timeLeft, toggleTimer } from './timerLogic';

describe('đồng hồ Task', () => {
  it('chữ m:ss, làm tròn lên', () => {
    expect(clockText(65)).toBe('1:05');
    expect(clockText(0.4)).toBe('0:01');
    expect(clockText(-3)).toBe('0:00');
  });
  it('chạy, dừng, chạy tiếp giữ thời gian đã đếm', () => {
    let run = toggleTimer(60, { spent: 0, since: null }, 1000);
    expect(timeLeft(60, run, 11000)).toBe(50);
    run = toggleTimer(60, run, 11000);
    expect(run.since).toBeNull();
    expect(timeLeft(60, run, 99000)).toBe(50);
    run = toggleTimer(60, run, 99000);
    expect(timeLeft(60, run, 200000)).toBe(0);
  });
});
