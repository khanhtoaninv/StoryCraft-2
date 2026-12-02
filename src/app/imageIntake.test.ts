import { describe, expect, it } from 'vitest';
import { matchAccept } from './imageIntake';

describe('matchAccept', () => {
  const png = { name: 'a.PNG', type: 'image/png' };
  it('nhận theo nhóm loại, đuôi và loại cụ thể', () => {
    expect(matchAccept(png, 'image/*')).toBe(true);
    expect(matchAccept(png, '.png,.jpg')).toBe(true);
    expect(matchAccept(png, 'image/png')).toBe(true);
  });
  it('từ chối loại khác', () => {
    expect(matchAccept(png, 'audio/*')).toBe(false);
    expect(matchAccept({ name: 'a.txt', type: 'text/plain' }, '.png,.jpg')).toBe(false);
  });
  it('ô không khai báo accept thì nhận mọi tệp', () => {
    expect(matchAccept(png, '')).toBe(true);
  });
});
