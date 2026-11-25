import { describe, expect, it } from 'vitest';
import { filterLog, groupLog, sentence } from './accessLogText';

const row = (at: number, extra: Partial<Parameters<typeof sentence>[0]> = {}) => ({
  id: String(at),
  at,
  userName: 'Lan',
  action: 'studentGet',
  target: { kind: 'student', id: 'st1' },
  targetName: 'Nguyễn An',
  ...extra,
});

describe('nhật ký bằng lời (S0)', () => {
  it('viết câu', () => {
    expect(sentence(row(1))).toBe('Lan xem hồ sơ em Nguyễn An');
    expect(
      sentence(
        row(1, { action: 'classDelete', target: { kind: 'class', id: 'c' }, targetName: '4A' }),
      ),
    ).toBe('Lan xóa lớp 4A');
  });
  it('gộp lượt trùng trong 10 phút', () => {
    const m = 60_000;
    const g = groupLog([row(30 * m), row(25 * m), row(21 * m), row(5 * m)]);
    expect(g.map((x) => x.times)).toEqual([3, 1]);
  });
  it('lọc theo tên em không dấu', () => {
    const g = groupLog([
      row(1),
      row(1e9, { targetName: 'Trần Bình', target: { kind: 'student', id: 'b' } }),
    ]);
    expect(filterLog(g, { q: 'nguyen' }, () => '').map((x) => x.targetName)).toEqual(['Nguyễn An']);
  });
});
