import { describe, expect, it } from 'vitest';
import { GAP_MS, IDLE_MS, MAX_MS, sendAt } from './saveRhythm';

describe('nhịp tự lưu', () => {
  it('lần đầu: gửi khi ngừng sửa 3 giây', () => {
    expect(sendAt({ first: 1000, last: 2000, sent: null })).toBe(2000 + IDLE_MS);
  });
  it('hai lần gửi cách nhau ít nhất 10 giây', () => {
    expect(sendAt({ first: 1500, last: 2000, sent: 1000 })).toBe(1000 + GAP_MS);
    expect(sendAt({ first: 20_000, last: 20_000, sent: 1000 })).toBe(20_000 + IDLE_MS);
  });
  it('sửa liên tục thì 30 giây một lần', () => {
    expect(sendAt({ first: 1000, last: 60_000, sent: null })).toBe(1000 + MAX_MS);
    expect(sendAt({ first: 51_000, last: 90_000, sent: 50_000 })).toBe(51_000 + MAX_MS);
  });
});
