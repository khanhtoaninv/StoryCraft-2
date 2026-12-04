// Bản 3.2 đợt 5 (KIEN-TRUC 12.8 D5): lịch hai giai đoạn, đếm buổi theo định mức Unit, vắng 2 buổi liên tiếp.
import { describe, expect, it } from 'vitest';
import { absentStreak, unitTally, type UnitInfo } from './progress';
import { expandSchedules } from './schedule';

const UNITS = new Map<string, UnitInfo>([
  ['a1', { unitId: 'u1', unitName: 'Unit 1', quota: 2 }],
  ['a2', { unitId: 'u1', unitName: 'Unit 1', quota: 2 }],
  ['a3', { unitId: 'u2', unitName: 'Unit 2', quota: 4 }],
]);

describe('lịch hai giai đoạn', () => {
  it('giai đoạn 1 một buổi/tuần, giai đoạn 2 hai buổi/tuần: sinh đúng buổi theo ngày', () => {
    const slots = expandSchedules([
      {
        id: 'p1',
        weekday: 1,
        start: '08:00',
        minutes: 90,
        branchIds: [],
        mode: 'onsite',
        fromDate: '2026-09-07',
        toDate: '2026-09-27',
        phase: 1,
      },
      {
        id: 'p2a',
        weekday: 1,
        start: '08:00',
        minutes: 90,
        branchIds: [],
        mode: 'onsite',
        fromDate: '2026-09-28',
        toDate: '2026-10-11',
        phase: 2,
      },
      {
        id: 'p2b',
        weekday: 4,
        start: '08:00',
        minutes: 90,
        branchIds: [],
        mode: 'onsite',
        fromDate: '2026-09-28',
        toDate: '2026-10-11',
        phase: 2,
      },
    ]);
    expect(slots.filter((x) => x.scheduleId === 'p1')).toHaveLength(3);
    expect(slots.filter((x) => x.scheduleId.startsWith('p2'))).toHaveLength(4);
  });
});

describe('đếm buổi theo Unit', () => {
  it('vượt định mức thì `over`, vẫn đếm (không chặn)', () => {
    const t = unitTally(
      [
        { id: 's1', ref: 'a1' },
        { id: 's2', ref: 'a1' },
        { id: 's3', ref: 'a2' },
        { id: 's4', ref: 'a3' },
      ],
      UNITS,
    );
    expect(t.get('s2')).toMatchObject({ n: 2, quota: 2, over: false });
    expect(t.get('s3')).toMatchObject({ n: 3, over: true });
    expect(t.get('s4')).toMatchObject({ unitName: 'Unit 2', n: 1, over: false });
  });
});

describe('vắng 2 buổi liên tiếp', () => {
  it('chỉ em vắng cả hai buổi gần nhất', () => {
    const sessions = [
      { id: 's1', at: 1 },
      { id: 's2', at: 2 },
      { id: 's3', at: 3 },
    ];
    const att = [
      { sessionId: 's2', studentId: 'an', state: 'absent' },
      { sessionId: 's3', studentId: 'an', state: 'absent' },
      { sessionId: 's3', studentId: 'binh', state: 'absent' },
      { sessionId: 's2', studentId: 'binh', state: 'present' },
    ];
    expect(absentStreak(sessions, att)).toEqual(['an']);
  });
});
