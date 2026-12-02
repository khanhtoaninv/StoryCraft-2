import { describe, expect, it } from 'vitest';
import { atLocal } from '../core/schedule';
import { buildWeek, shiftWeek, type GridClass, type GridSession } from './weekGrid';

const MON = '2026-11-30';
const s = (id: string, date: string, time: string): GridSession => ({
  id,
  at: atLocal(date, time),
  status: 'planned',
  titles: [],
  had: false,
  locked: false,
});
const cls = (name: string, sessions: GridSession[]): GridClass => ({
  sid: 's',
  cid: name,
  name,
  school: 'T',
  sessions,
});

describe('lưới lịch tuần "Dùng cho buổi"', () => {
  it('lớp có buổi sớm nhất trong tuần đứng trên; lớp không có buổi xuống cuối', () => {
    const rows = buildWeek(
      [
        cls('5C', []),
        cls('3A', [s('a', '2026-11-30', '07:30')]),
        cls('4B', [s('b', '2026-11-30', '06:30')]),
      ],
      MON,
    );
    expect(rows.map((r) => r.cls.name)).toEqual(['4B', '3A', '5C']);
    expect(rows[2].empty).toBe(true);
    expect(rows[2].cells.every((c) => c === null)).toBe(true);
  });

  it('cột theo thứ: Thứ 2 là ô 0, Chủ nhật là ô 6', () => {
    const [row] = buildWeek(
      [cls('3A', [s('a', '2026-11-30', '07:30'), s('b', '2026-12-06', '08:00')])],
      MON,
    );
    expect(row.cells[0]?.id).toBe('a');
    expect(row.cells[6]?.id).toBe('b');
  });

  it('hai buổi cùng ngày tách hai dòng con, buổi sớm ở dòng đầu', () => {
    const rows = buildWeek(
      [cls('4B', [s('late', '2026-12-02', '09:30'), s('early', '2026-12-02', '06:30')])],
      MON,
    );
    expect(rows).toHaveLength(2);
    expect(rows[0].cells[2]?.id).toBe('early');
    expect(rows[1].cells[2]?.id).toBe('late');
    expect(rows[1].line).toBe(1);
  });

  it('buổi ngoài tuần không vào bảng; chuyển tuần cộng trừ 7 ngày', () => {
    const rows = buildWeek([cls('3A', [s('x', '2026-12-07', '07:30')])], MON);
    expect(rows[0].empty).toBe(true);
    expect(shiftWeek(MON, 1)).toBe('2026-12-07');
    expect(shiftWeek(MON, -1)).toBe('2026-11-23');
  });
});
