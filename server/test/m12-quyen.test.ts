// Mốc 12 đợt 1 (thay `m11-quyen.test.ts`: bảng 7.1 của bản 2 được thay bằng bảng 12.4): bảng quyền trong mã
// (`server/src/can.ts`) khớp từng ô bảng 12.4 của KIEN-TRUC.md, và hàm `can()` cho đúng kết quả theo phạm
// vi (H, T, L, B, M), kể cả một người giữ hai vai. Không cần chạy máy chủ.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { can, EXTRA, PERMS, ROLES, type Cell, type Principal } from '../src/can';

/** Đọc bảng 12.4 từ tài liệu: mỗi hàng là [Hành động, 5 ô theo thứ tự cột]. */
function table124(): string[][] {
  const md = readFileSync('docs/KIEN-TRUC.md', 'utf8');
  const start = md.indexOf('### 12.4 Bảng phân quyền');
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
  if (text === '—') return 'none';
  if (text === 'H' || text === 'H (thay khi cần)') return 'H';
  if (text === 'T' || text.startsWith('T (như quản trị trường')) return 'T';
  if (text === 'T (ghi nhật ký)') return 'T_log';
  if (text.startsWith('Xem trước báo cáo')) return 'preview';
  if (text === 'L') return 'L';
  if (text.startsWith('L, B') || text.startsWith('L (em mình), B')) return 'LB';
  if (text === 'M' || text.startsWith('M (bản ghi của mình)')) return 'M';
  if (text.startsWith('Buổi / phiên có tên mình')) return 'live';
  return text;
}

describe('bảng 12.4 ↔ can.ts', () => {
  const rows = table124();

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

  it('quyền thêm theo 12.6b (B7)', () => {
    for (const a of ['consent.status', 'students.read'] as const) {
      expect(EXTRA[a].ops, a).toBe('T');
      expect(EXTRA[a].teacher, a).toBe('LB');
      expect(EXTRA[a].admin, a).toBe('T');
      expect(EXTRA[a].academic, a).toBe('none');
    }
    expect(EXTRA['curriculum.edit'].academic).toBe('H');
    expect(EXTRA['curriculum.edit'].ops).toBe('none');
    expect(EXTRA['curriculum.edit'].teacher).toBe('none');
    expect('template.share' in EXTRA).toBe(false);
  });
});

describe('can() theo phạm vi', () => {
  const base: Principal = {
    userId: 'u1',
    admin: false,
    academic: false,
    roles: [],
    homeroom: [],
    subs: [],
  };
  const teacher: Principal = { ...base, roles: ['teacher'], homeroom: ['c1'], subs: ['c5'] };
  const ops: Principal = { ...base, roles: ['ops'] };
  const academic: Principal = { ...base, academic: true };
  const admin: Principal = { ...base, admin: true };
  const both: Principal = { ...base, academic: true, roles: ['ops'] };

  it('giáo viên: lớp chủ nhiệm (L) và buổi dạy thay (B)', () => {
    expect(can(teacher, 'session.teach', { classId: 'c1' })).toBe(true);
    expect(can(teacher, 'session.teach', { classId: 'c5' })).toBe(true);
    expect(can(teacher, 'session.teach', { classId: 'c2' })).toBe(false);
    expect(can(teacher, 'students.read', { classId: 'c2' })).toBe(false);
    // Bản 3.2 D11: không còn quyền PIN học sinh.
    expect('students.pin' in EXTRA).toBe(false);
    // Đề cử phụ đạo chỉ L, không B.
    expect(can(teacher, 'remedial.nominate', { classId: 'c1' })).toBe(true);
    expect(can(teacher, 'remedial.nominate', { classId: 'c5' })).toBe(false);
    expect(can(teacher, 'class.manage')).toBe(false);
    expect(can(teacher, 'people.manage')).toBe(false);
  });
  it('soạn bài: chỉ của mình (M); Vận hành không soạn, Học vụ và Admin soạn bài của mình', () => {
    expect(can(teacher, 'course.author', { ownerId: 'u1' })).toBe(true);
    expect(can(teacher, 'course.author', { ownerId: 'u2' })).toBe(false);
    expect(can(ops, 'course.author', { ownerId: 'u1' })).toBe(false);
    expect(can(academic, 'course.author', { ownerId: 'u1' })).toBe(true);
    expect(can(admin, 'course.author', { ownerId: 'u1' })).toBe(true);
  });
  it('Vận hành: cả trường, không dạy', () => {
    expect(can(ops, 'class.manage')).toBe(true);
    expect(can(ops, 'students.read', { classId: 'c9' })).toBe(true);
    expect(can(ops, 'session.teach', { classId: 'c1' })).toBe(false);
    expect(can(ops, 'note.own', { ownerId: 'u1' })).toBe(false);
    expect(can(ops, 'library.manage')).toBe(false);
  });
  it('Học vụ: thư viện và giáo trình, không xem dữ liệu học sinh (K4); Admin làm được tất (bản 3.21)', () => {
    for (const p of [academic, admin]) {
      expect(can(p, 'library.manage')).toBe(true);
      expect(can(p, 'curriculum.edit')).toBe(true);
    }
    expect(can(academic, 'students.read', { classId: 'c1' })).toBe(false);
    expect(can(academic, 'students.data', { classId: 'c1' })).toBe(false);
    expect(can(academic, 'school.read')).toBe(false);
    for (const a of [
      'students.read',
      'students.data',
      'school.read',
      'class.manage',
      'people.manage',
      'session.teach',
    ] as const)
      expect(can(admin, a, { classId: 'c1' }), a).toBe(true);
    expect(can(admin, 'school.create')).toBe(true);
    expect(can(academic, 'school.create')).toBe(false);
  });
  it('một người Học vụ + Vận hành có đủ quyền cả hai, không hơn', () => {
    expect(can(both, 'library.manage')).toBe(true);
    expect(can(both, 'class.manage')).toBe(true);
    expect(can(both, 'students.read', { classId: 'c9' })).toBe(true);
    expect(can(both, 'school.create')).toBe(false);
    expect(can(both, 'session.teach', { classId: 'c1' })).toBe(false);
    expect(can(both, 'course.author', { ownerId: 'u1' })).toBe(true);
  });
  it('giáo viên: nhật ký truy cập chỉ phần nói về mình; không ghi đồng ý', () => {
    expect(can(teacher, 'accesslog.view', { ownerId: 'u1' })).toBe(true);
    expect(can(teacher, 'accesslog.view', { ownerId: '\u0000' })).toBe(false);
    expect(can(teacher, 'consent.record')).toBe(false);
    expect(can(ops, 'consent.record')).toBe(true);
  });
  it('không có vai nào thì không có quyền gì', () => {
    for (const p of PERMS) expect(can(base, p.action), p.action).toBe(false);
    for (const a of Object.keys(EXTRA) as (keyof typeof EXTRA)[])
      expect(can(base, a), a).toBe(false);
  });
});
