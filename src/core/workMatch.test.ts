import { describe, expect, it } from 'vitest';
import { matchStudent, okUrl, parseWorks } from './workMatch';

const roster = [
  { id: 'a', name: 'Nguyễn Minh Khang' },
  { id: 'b', name: 'Trần Gia Hân' },
  { id: 'c', name: 'Lê Bảo Châu' },
  { id: 'd', name: 'Phạm Đức Anh' },
  { id: 'e', name: 'Hoàng Thảo Nguyên' },
];

describe('khớp sản phẩm học sinh (S3)', () => {
  it('khớp họ tên, tên gọi, không dấu', () => {
    expect(matchStudent('Nguyễn Minh Khang', roster)).toBe('a');
    expect(matchStudent('khang', roster)).toBe('a');
    expect(matchStudent('Gia Han', roster)).toBe('b');
    expect(matchStudent('Bình', roster)).toBeNull();
  });
  it('tách đoạn dán', () => {
    const r = parseWorks(
      'Khang - https://padlet.com/x\n[20:01] Hân: https://canva.com/y.\nkhông có link\nBình – https://a.b/c',
      roster,
    );
    expect(r.map((x) => [x.line, x.studentId, x.url])).toEqual([
      [1, 'a', 'https://padlet.com/x'],
      [2, 'b', 'https://canva.com/y'],
      [4, null, 'https://a.b/c'],
    ]);
  });
  it('chỉ nhận http(s)', () => {
    expect(okUrl('https://x.y')).toBe(true);
    expect(okUrl('javascript:alert(1)')).toBe(false);
  });
});
