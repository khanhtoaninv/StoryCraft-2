// Bản 3.2 đợt 5 (KIEN-TRUC 12.8 D5, D6): lịch hai giai đoạn, tiến độ theo lesson xong / dạy dở, buổi nghỉ không
// dời bài, đếm buổi theo định mức Unit, vắng 2 buổi liên tiếp.
import { describe, expect, it } from 'vitest';
import { absentStreak, nextLessons, unitTally, type LessonMark, type UnitInfo } from './progress';
import { expandSchedules, planLessons, type PlanSession } from './schedule';

const mark = (
  sessionId: string,
  at: number,
  ref: string,
  done: boolean,
  shown: string[] = [],
): LessonMark => ({
  sessionId,
  at,
  branch: 'b1',
  ref,
  role: 'main',
  done,
  shown,
});
const UNITS = new Map<string, UnitInfo>([
  ['a1', { unitId: 'u1', unitName: 'Unit 1', quota: 2 }],
  ['a2', { unitId: 'u1', unitName: 'Unit 1', quota: 2 }],
  ['a3', { unitId: 'u2', unitName: 'Unit 2', quota: 4 }],
]);

describe('nextLessons', () => {
  it('buổi 1 không tick xong: buổi 2 gợi ý lại đúng lesson, phần đã chiếu ghi lại để xếp phần chưa chiếu lên đầu', () => {
    const m = [mark('s1', 1, 'a1', false, ['x1'])];
    expect(nextLessons(['a1', 'a2', 'a3'], m, 'b1', UNITS)).toEqual([
      { ref: 'a1', partial: true, shown: ['x1'], newUnit: false },
    ]);
    const m2 = [...m, mark('s2', 2, 'a1', true, ['x2'])];
    expect(nextLessons(['a1', 'a2', 'a3'], m2, 'b1', UNITS)[0].ref).toBe('a2');
  });
  it('hết lesson của Unit thì gợi ý "Sang Unit tiếp"; lớp nhanh lấy thêm lesson kế', () => {
    const m = [mark('s1', 1, 'a1', true), mark('s2', 2, 'a2', true)];
    const n = nextLessons(['a1', 'a2', 'a3'], m, 'b1', UNITS, 2);
    expect(n[0]).toMatchObject({ ref: 'a3', newUnit: true });
    expect(nextLessons(['a1', 'a2'], m, 'b1', UNITS)).toEqual([]);
  });
});

describe('planLessons theo tiến độ (bản 3.2)', () => {
  const branches = [{ id: 'b1', isDefault: true, lessons: ['a1', 'a2', 'a3'] }];
  const s = (id: string, at: number, status: PlanSession['status'], ref?: string): PlanSession => ({
    id,
    at,
    status,
    branchIds: [],
    lessonRef: ref ? { kind: 'lesson', items: [{ branch: 'b1', ref }] } : null,
  });
  it('buổi đã dạy chưa tick xong: buổi sau dạy lại lesson đó; buổi nghỉ không dời bài', () => {
    const list = [
      s('s1', 1, 'done', 'a1'),
      s('s2', 2, 'cancelled'),
      s('s3', 3, 'planned'),
      s('s4', 4, 'planned'),
    ];
    const plan = planLessons(list, branches, (x) => (x.id === 's1' ? [] : null));
    expect(plan.get('s3')!.items[0].ref).toBe('a1');
    expect(plan.get('s4')!.items[0].ref).toBe('a2');
    expect(plan.get('s2')!.items).toEqual([]);
    const ticked = planLessons(list, branches, (x) =>
      x.id === 's1' ? [{ branch: 'b1', ref: 'a1' }] : null,
    );
    expect(ticked.get('s3')!.items[0].ref).toBe('a2');
  });
});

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
