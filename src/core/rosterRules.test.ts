// Mốc 11 đợt 3, 4: luật danh sách lớp dùng chung app ↔ máy chủ; link QR trên thẻ.
import { describe, expect, it } from 'vitest';
import {
  checkStaffRows,
  checkStudentNames,
  cardLink,
  parseLearnLink,
  sessionLink,
  parseStaffRole,
  checkStudentRows,
  normBirth,
  studentKey,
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

describe('link QR (P6, mốc 12 đợt 6)', () => {
  it('thẻ học sinh: trường + mã học sinh, không có PIN, không có mã lớp', () => {
    const l = cardLink('http://localhost:4173', 'thu-a', 'st_a1');
    expect(l).toBe('http://localhost:4173/#/hoc?t=thu-a&s=st_a1');
    expect(l).not.toMatch(/pin|c=/i);
    expect(parseLearnLink(l)).toEqual({ code: null, school: 'thu-a', student: 'st_a1' });
  });
  it('màn giáo viên: mã buổi', () => {
    const l = sessionLink('http://localhost:4173', '482913');
    expect(l).toBe('http://localhost:4173/#/hoc?c=482913');
    expect(parseLearnLink(l)).toEqual({ code: '482913', school: null, student: null });
  });
  it('sai dạng thì null', () => {
    expect(parseLearnLink('https://example.com')).toBeNull();
    expect(parseLearnLink('#/hoc?c=12')).toBeNull();
    expect(parseLearnLink('#/hoc?s=st_a1')).toBeNull();
  });
});

describe('hồ sơ học sinh theo trường (mốc 12 đợt 4)', () => {
  it('ngày sinh về dd/mm/yyyy; sai thì null; trống thì rỗng', () => {
    expect(normBirth('5/7/2017')).toBe('05/07/2017');
    expect(normBirth('2017-07-05')).toBe('05/07/2017');
    expect(normBirth('31/02/2017')).toBeNull();
    expect(normBirth('hôm qua')).toBeNull();
    expect(normBirth(' ')).toBe('');
  });
  it('dòng trùng họ tên + ngày sinh thì gộp, không lỗi; lớp phải đang mở; thiếu tên thì lỗi', () => {
    const r = checkStudentRows(
      [
        { name: 'Ngô Bảo An', birth: '12/03/2017', parent: '', phone: '', className: 'Movers B2' },
        { name: '', birth: '01/01/2017', parent: '', phone: '', className: '' },
        { name: 'ngô  bảo an', birth: '12/3/2017', parent: '', phone: '', className: 'Phonics P1' },
        { name: 'Trịnh Khôi', birth: '', parent: '', phone: '', className: 'Lớp lạ' },
      ],
      ['Movers B2', 'Phonics P1'],
      [2, 3, 4, 5],
    );
    expect(r.errors.map((e) => e.row)).toEqual([3, 5]);
    expect(r.merges).toEqual([{ row: 4, into: 2 }]);
    expect(studentKey('Ngô Bảo An', '12/03/2017')).toBe(studentKey('ngô bảo an', '12/3/2017'));
  });
});
