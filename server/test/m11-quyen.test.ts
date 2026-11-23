// Mốc 11 đợt 1: bảng quyền trong mã (`server/src/can.ts`) khớp từng ô bảng 7.1 của KIEN-TRUC.md, và hàm
// `can()` cho đúng kết quả theo phạm vi (cả trường / lớp mình / của mình). Không cần chạy máy chủ.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { can, PERMS, ROLES, type Cell, type Principal } from '../src/can';

/** Đọc bảng 7.1 từ tài liệu: mỗi hàng là [Hành động, 5 ô theo thứ tự cột]. */
function table71(): string[][] {
  const md = readFileSync('docs/KIEN-TRUC.md', 'utf8');
  const start = md.indexOf('### 7.1 Bảng phân quyền');
  const end = md.indexOf('\n### ', start + 10);
  return md
    .slice(start, end)
    .split('\n')
    .filter((l) => l.startsWith('|') && !l.startsWith('|---') && !l.includes('Hành động'))
    .map((l) =>
      l
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim()),
    );
}

/** Chữ trong ô → mã ô của `can.ts`. Chữ lạ thì trả chính chữ đó để kiểm báo đỏ. */
function cellCode(text: string): Cell | string {
  if (text === 'Có') return 'yes';
  if (text === 'Xem') return 'view';
  if (text === '—') return 'none';
  if (text === 'T') return 'T';
  if (text === 'L') return 'L';
  if (text === 'M') return 'M';
  if (text === 'T (ghi nhật ký)') return 'T_log';
  if (text.startsWith('T (kèm bằng chứng')) return 'T';
  if (text.startsWith('L (chỉ có')) return 'L';
  if (text.startsWith('T, theo quy trình trường')) return 'T_proc';
  if (text.startsWith('Chỉ số ẩn danh')) return 'anon';
  if (text.startsWith('Buổi của lớp mình')) return 'live';
  if (text === 'Phần nói về mình') return 'self';
  return text;
}

describe('bảng 7.1 ↔ can.ts', () => {
  const rows = table71();

  it('cùng số hàng, cùng thứ tự hành động', () => {
    expect(rows.map((r) => r[0])).toEqual(PERMS.map((p) => p.label));
  });

  it('từng ô khớp', () => {
    for (const [i, row] of rows.entries()) {
      const p = PERMS[i];
      ROLES.forEach((role, j) => {
        expect(cellCode(row[j + 1]), `${p.label} / ${role}`).toBe(p.cells[role]);
      });
    }
  });
});

describe('can() theo phạm vi', () => {
  const base: Principal = { userId: 'u1', sysAdmin: false, roles: [], classes: [] };
  const teacher: Principal = { ...base, roles: ['teacher'], classes: ['c1'] };
  const admin: Principal = { ...base, roles: ['school_admin'] };
  const author: Principal = { ...base, roles: ['author'] };
  const sys: Principal = { ...base, sysAdmin: true };

  it('giáo viên: chỉ lớp mình dạy (L)', () => {
    expect(can(teacher, 'session.teach', { classId: 'c1' })).toBe(true);
    expect(can(teacher, 'session.teach', { classId: 'c2' })).toBe(false);
    expect(can(teacher, 'students.pin', { classId: 'c2' })).toBe(false);
    expect(can(teacher, 'school.manage')).toBe(false);
  });
  it('của mình (M)', () => {
    expect(can(teacher, 'course.author', { ownerId: 'u1' })).toBe(true);
    expect(can(teacher, 'course.author', { ownerId: 'u2' })).toBe(false);
    expect(can(author, 'course.author', { ownerId: 'u2' })).toBe(true);
    expect(can(author, 'course.status', { ownerId: 'u2' })).toBe(false);
  });
  it('quản trị trường: cả trường, không dạy', () => {
    expect(can(admin, 'school.manage')).toBe(true);
    expect(can(admin, 'students.read', { classId: 'c9' })).toBe(true);
    expect(can(admin, 'session.teach', { classId: 'c1' })).toBe(false);
    expect(can(admin, 'note.own', { ownerId: 'u1' })).toBe(false);
  });
  it('quản trị hệ thống không xem dữ liệu trường (K4); "Xem" chỉ cho xem', () => {
    expect(can(sys, 'school.create')).toBe(true);
    expect(can(sys, 'school.read', { read: true })).toBe(false);
    expect(can(sys, 'students.read', { classId: 'c1' })).toBe(false);
    expect(can(author, 'company.content', { read: true })).toBe(true);
    expect(can(author, 'company.content', { read: false })).toBe(false);
  });
  it('không thuộc trường thì không có quyền gì', () => {
    for (const p of PERMS) expect(can(base, p.action, { read: true }), p.action).toBe(false);
  });
});
