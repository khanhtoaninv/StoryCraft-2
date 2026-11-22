// Mốc 11 đợt 3: đọc tệp danh sách CSV (Excel đọc bằng thư viện, kiểm ở kiểm trình duyệt).
import { describe, expect, it } from 'vitest';
import { parseCsv, staffRowsFrom, studentNamesFrom } from './rosterImport';

describe('parseCsv', () => {
  it('bỏ BOM, đoán dấu phân cách, ô trong ngoặc kép, xuống dòng Windows', () => {
    expect(parseCsv('﻿Họ tên;Email\r\n"Lê, Thu";a@b.vn\r\n')).toEqual([
      ['Họ tên', 'Email'],
      ['Lê, Thu', 'a@b.vn'],
    ]);
    expect(parseCsv('a,"b ""c"""\n1,2')).toEqual([
      ['a', 'b "c"'],
      ['1', '2'],
    ]);
  });
});

describe('studentNamesFrom', () => {
  it('tìm cột "Họ tên", bỏ dòng tiêu đề và dòng trống, giữ số dòng theo tệp', () => {
    const t = parseCsv('STT,Họ tên\n1,An\n\n2,Bình\n3,\n');
    expect(studentNamesFrom(t)).toEqual({ names: ['An', 'Bình', ''], lines: [2, 4, 5] });
  });
  it('không có tiêu đề thì lấy cột đầu có chữ', () => {
    expect(studentNamesFrom(parseCsv('An\nBình')).names).toEqual(['An', 'Bình']);
  });
});

describe('staffRowsFrom', () => {
  it('cần cột Họ tên và Email', () => {
    expect(staffRowsFrom(parseCsv('Tên\nHà')).missing).toEqual(['Email']);
    const r = staffRowsFrom(parseCsv('Họ tên,Email,Vai trò\nHà,ha@t.vn,Giáo viên'));
    expect(r.rows).toEqual([{ name: 'Hà', email: 'ha@t.vn', role: 'Giáo viên' }]);
    expect(r.lines).toEqual([2]);
  });
});
