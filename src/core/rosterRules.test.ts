// Mốc 11 đợt 3, 4: luật danh sách lớp dùng chung app ↔ máy chủ; link QR trên thẻ.
import { describe, expect, it } from 'vitest';
import {
  checkStaffRows,
  checkStudentNames,
  learnLink,
  parseLearnLink,
  parseStaffRole,
} from './rosterRules';

describe('checkStudentNames', () => {
  it('báo trống, quá dài, trùng trong danh sách (không phân biệt hoa thường, khoảng trắng)', () => {
    const e = checkStudentNames(['An', '', 'an ', 'x'.repeat(81), 'Bình']);
    expect(e).toEqual([
      { row: 2, message: 'Thiếu họ tên.' },
      { row: 3, message: '"an" trùng với dòng 1.' },
      { row: 4, message: 'Họ tên dài quá 80 ký tự.' },
    ]);
  });
  it('báo trùng với học sinh đã có trong lớp', () => {
    expect(checkStudentNames(['Lê  Thu'], ['lê thu'])[0].message).toBe('"Lê Thu" đã có trong lớp.');
  });
  it('danh sách đúng thì không có lỗi', () => {
    expect(checkStudentNames(['An', 'Bình'])).toEqual([]);
  });
});

describe('checkStaffRows', () => {
  it('đọc vai trò tiếng Việt (tên cũ bản 2 đổi theo 12.6), mặc định giáo viên; email chữ thường', () => {
    const r = checkStaffRows([
      { name: 'Hà', email: 'HA@Truong.vn', role: '' },
      { name: 'Minh', email: 'm@t.vn', role: 'Người soạn' },
      { name: 'Lan', email: 'l@t.vn', role: 'Quản trị trường' },
      { name: 'Thảo', email: 't@t.vn', role: 'Điều hành' },
    ]);
    expect(r.errors).toEqual([]);
    expect(r.rows.map((x) => [x.email, x.role])).toEqual([
      ['ha@truong.vn', 'teacher'],
      ['m@t.vn', 'teacher'],
      ['l@t.vn', 'ops'],
      ['t@t.vn', 'ops'],
    ]);
  });
  it('dòng lỗi thì không trả dòng nào', () => {
    const r = checkStaffRows([
      { name: 'Hà', email: 'sai', role: '' },
      { name: 'Minh', email: 'm@t.vn', role: 'Hiệu trưởng' },
      { name: '', email: 'x@t.vn', role: '' },
    ]);
    expect(r.rows).toEqual([]);
    expect(r.errors.map((x) => x.row)).toEqual([1, 2, 3]);
    expect(parseStaffRole('GV')).toBe('teacher');
  });
});

describe('link QR (Q6)', () => {
  it('đi và về; không có PIN', () => {
    const l = learnLink('http://localhost:4173', '311111', 'st_a1');
    expect(l).toBe('http://localhost:4173/#/hoc?c=311111&s=st_a1');
    expect(l).not.toMatch(/pin/i);
    expect(parseLearnLink(l)).toEqual({ code: '311111', student: 'st_a1' });
    expect(parseLearnLink('#/hoc?c=311111')).toEqual({ code: '311111', student: null });
  });
  it('sai dạng thì null', () => {
    expect(parseLearnLink('https://example.com')).toBeNull();
    expect(parseLearnLink('#/hoc?c=12')).toBeNull();
  });
});
