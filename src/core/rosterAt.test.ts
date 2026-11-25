// Bản 3.2 đợt 4 (KIEN-TRUC 12.8 D3, D4): danh sách lớp theo ngày; chuyển lớp, bảo lưu, ngừng học có ngày hiệu
// lực, không xóa dòng.
import { describe, expect, it } from 'vitest';
import { activeSql, applyOps, changeAt, rosterAt, statusAt, type EnrollRow } from './rosterAt';

const D = (d: string) => new Date(`${d}T00:00:00`).getTime();

describe('rosterAt theo ngày', () => {
  it('chuyển lớp hiệu lực 20/05: buổi 19/05 em ở lớp cũ, buổi 21/05 ở lớp mới', () => {
    let rows: EnrollRow[] = [
      { student_id: 'an', class_id: 'A', status: 'active', from_at: D('2026-01-05'), to_at: null },
    ];
    rows = applyOps(rows, [
      ...changeAt(rows, 'an', 'A', null, D('2026-05-20')),
      ...changeAt(rows, 'an', 'B', 'active', D('2026-05-20')),
    ]);
    expect(rosterAt(rows, 'A', D('2026-05-19') + 9 * 3600e3)).toEqual(['an']);
    expect(rosterAt(rows, 'B', D('2026-05-19') + 9 * 3600e3)).toEqual([]);
    expect(rosterAt(rows, 'A', D('2026-05-21') + 9 * 3600e3)).toEqual([]);
    expect(rosterAt(rows, 'B', D('2026-05-21') + 9 * 3600e3)).toEqual(['an']);
    // Không dòng nào bị xóa: lịch sử còn lớp A.
    expect(rows.some((r) => r.class_id === 'A')).toBe(true);
  });

  it('một em học hai lớp; bảo lưu lớp A không ảnh hưởng lớp B', () => {
    let rows: EnrollRow[] = [
      { student_id: 'an', class_id: 'A', status: 'active', from_at: D('2026-01-05'), to_at: null },
      { student_id: 'an', class_id: 'B', status: 'active', from_at: D('2026-01-05'), to_at: null },
    ];
    rows = applyOps(rows, changeAt(rows, 'an', 'A', 'paused', D('2026-03-01'), 'Ốm'));
    const t = D('2026-03-02');
    expect(rosterAt(rows, 'A', t)).toEqual([]);
    expect(rosterAt(rows, 'B', t)).toEqual(['an']);
    expect(statusAt(rows, 'an', 'A', t)).toBe('paused');
    expect(rosterAt(rows, 'A', D('2026-02-01'))).toEqual(['an']);
    // Mở lại.
    rows = applyOps(rows, changeAt(rows, 'an', 'A', 'active', D('2026-04-01')));
    expect(rosterAt(rows, 'A', D('2026-04-02'))).toEqual(['an']);
  });

  it('đổi trạng thái cùng ngày bắt đầu: sửa tại chỗ, không sinh dòng 0 ngày; đã đúng trạng thái thì không ghi', () => {
    const rows: EnrollRow[] = [
      { student_id: 'an', class_id: 'A', status: 'active', from_at: D('2026-03-01'), to_at: null },
    ];
    expect(changeAt(rows, 'an', 'A', 'active', D('2026-03-05'))).toEqual([]);
    const ops = changeAt(rows, 'an', 'A', 'stopped', D('2026-03-01'), 'Chuyển trường');
    expect(ops).toHaveLength(1);
    expect(ops[0].kind).toBe('status');
  });

  it('điều kiện SQL cùng nghĩa với rosterAt', () => {
    expect(activeSql('k', 100)).toBe(
      "(k.status = 'active' AND k.from_at <= 100 AND (k.to_at IS NULL OR k.to_at > 100))",
    );
    expect(() => activeSql('k', Number.NaN)).toThrow();
  });
});
