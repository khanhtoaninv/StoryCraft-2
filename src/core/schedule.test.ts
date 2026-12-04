// Mốc 12 đợt 5: luật lịch lớp, buổi tự sinh, khớp lesson theo nhánh, buổi nghỉ thì bài sau dời, hạn dạy thay.
import { describe, expect, it } from 'vitest';
import {
  atLocal,
  checkScheduleRows,
  DONE_NAME,
  editUntil,
  expandLessons,
  expandSchedules,
  localDate,
  localTime,
  localWeekday,
  mondayOf,
  teachEndsAt,
  teachPhase,
  nearestSession,
  normDate,
  normMode,
  normTime,
  normWeekday,
  parseLessonRef,
  fixedLessons,
  hasResources,
  regenSessions,
  sessionState,
  type ScheduleSpec,
  type SessionStatus,
} from './schedule';

const DAY = 86_400_000;
const MON_THU: ScheduleSpec[] = [
  {
    id: 's1',
    weekday: 1,
    start: '08:00',
    minutes: 90,
    branchIds: ['b1'],
    mode: 'onsite',
    fromDate: '2026-09-07',
    toDate: '2026-11-12',
  },
  {
    id: 's2',
    weekday: 4,
    start: '17:30',
    minutes: 60,
    branchIds: ['b2'],
    mode: 'remote',
    fromDate: '2026-09-07',
    toDate: '2026-11-12',
  },
];

describe('giờ Việt Nam', () => {
  it('ngày, giờ, thứ theo UTC+7; Thứ 2 của tuần', () => {
    const at = atLocal('2026-11-24', '07:15');
    expect(new Date(at).toISOString()).toBe('2026-11-24T00:15:00.000Z');
    expect(localDate(at)).toBe('2026-11-24');
    expect(localTime(at)).toBe('07:15');
    expect(localWeekday(at)).toBe(2);
    expect(localDate(atLocal('2026-11-24', '00:30'))).toBe('2026-11-24');
    expect(mondayOf('2026-11-24')).toBe('2026-11-23');
    expect(mondayOf('2026-11-29')).toBe('2026-11-23');
  });
  it('đọc thứ, giờ, ngày, hình thức trong tệp', () => {
    expect(['2', 'Thứ 2', 'T7', 'CN', 'Chủ nhật', '9', 'x'].map(normWeekday)).toEqual([
      1,
      1,
      6,
      7,
      7,
      null,
      null,
    ]);
    expect(['8:00', '17h30', '24:00', ''].map(normTime)).toEqual(['08:00', '17:30', null, null]);
    expect(['1/9/2026', '2026-09-01', '31/02/2026'].map(normDate)).toEqual([
      '2026-09-01',
      '2026-09-01',
      null,
    ]);
    expect(['', 'Tại lớp', 'Trực tuyến', 'Kết hợp', 'lạ'].map(normMode)).toEqual([
      'onsite',
      'onsite',
      'remote',
      'hybrid',
      null,
    ]);
  });
});

describe('buổi tự sinh từ lịch', () => {
  it('lớp 2 nhánh, lịch 2 buổi / tuần, 10 tuần → 20 buổi đúng ngày, đúng giờ', () => {
    const slots = expandSchedules(MON_THU);
    expect(slots).toHaveLength(20);
    expect(localDate(slots[0].at)).toBe('2026-09-07');
    expect(localTime(slots[0].at)).toBe('08:00');
    expect(localDate(slots[1].at)).toBe('2026-09-10');
    expect(localTime(slots[1].at)).toBe('17:30');
    expect(localDate(slots[19].at)).toBe('2026-11-12');
    for (const s of slots) expect(localWeekday(s.at)).toBe(s.scheduleId === 's1' ? 1 : 4);
    expect(slots.filter((s) => s.mode === 'remote')).toHaveLength(10);
  });

  it('đổi lịch: chỉ sinh lại buổi planned chưa có dữ liệu; buổi giữ lại giữ chỗ giờ của nó', () => {
    const r = regenSessions(
      [
        { id: 'keep-done', at: 100, status: 'done', fromSchedule: true, touched: false },
        { id: 'keep-touched', at: 200, status: 'planned', fromSchedule: true, touched: true },
        { id: 'keep-cancel', at: 300, status: 'cancelled', fromSchedule: true, touched: false },
        { id: 'drop', at: 400, status: 'planned', fromSchedule: true, touched: false },
        { id: 'manual', at: 500, status: 'planned', fromSchedule: false, touched: false },
      ],
      [100, 200, 300, 400, 600].map((at) => ({
        scheduleId: 'n',
        at,
        minutes: 60,
        branchIds: [],
        mode: 'onsite' as const,
      })),
    );
    expect(r.remove).toEqual(['drop']);
    expect(r.add.map((s) => s.at)).toEqual([400, 600]);
  });

  it('hạn dạy thay: 3 ngày sau khi buổi kết thúc', () => {
    const at = atLocal('2026-11-24', '08:00');
    expect(editUntil({ at, minutes: 90 })).toBe(at + 90 * 60_000 + 3 * 86_400_000);
    expect(editUntil({ at, minutes: 90, endedAt: at + 5 * 3_600_000 })).toBe(
      at + 5 * 3_600_000 + 3 * 86_400_000,
    );
  });
});

describe('nhập lịch từ tệp', () => {
  it('lỗi theo dòng; lỗi một dòng thì không trả dòng nào', () => {
    const row = {
      className: '3A',
      weekday: '2',
      start: '8:00',
      minutes: '90',
      branch: '',
      mode: 'Tại lớp',
      fromDate: '01/09/2026',
      toDate: '31/12/2026',
    };
    const ok = checkScheduleRows([row, { ...row, weekday: 'CN', mode: 'Trực tuyến' }]);
    expect(ok.errors).toEqual([]);
    expect(ok.rows[1]).toMatchObject({
      weekday: 7,
      start: '08:00',
      mode: 'remote',
      fromDate: '2026-09-01',
    });
    const bad = checkScheduleRows([
      row,
      { ...row, weekday: 'Thứ 9' },
      { ...row, minutes: '5' },
      { ...row, fromDate: '31/12/2026', toDate: '01/09/2026' },
    ]);
    expect(bad.rows).toEqual([]);
    expect(bad.errors.map((e) => e.row)).toEqual([3, 4, 5]);
  });
});

describe('màn Hôm nay', () => {
  it('buổi gần nhất: đang dạy; không có thì buổi sắp tới; hết thì buổi vừa qua; bỏ buổi nghỉ', () => {
    const s = (id: string, at: number, status: 'planned' | 'live' | 'done' | 'cancelled') => ({
      id,
      scheduledAt: at,
      minutes: 60,
      status,
    });
    const H = 3_600_000;
    const list = [s('a', 8 * H, 'done'), s('b', 10 * H, 'cancelled'), s('c', 13 * H, 'planned')];
    expect(nearestSession(list, 9 * H)!.id).toBe('c');
    expect(nearestSession([...list, s('d', 9 * H, 'live')], 9.5 * H)!.id).toBe('d');
    expect(nearestSession(list, 20 * H)!.id).toBe('c');
    expect(nearestSession([s('a', 8 * H, 'done')], 20 * H)!.id).toBe('a');
    expect(nearestSession([s('b', 10 * H, 'cancelled')], 9 * H)).toBeNull();
  });
});

describe('dấu Xong / Chưa xong của buổi (0.13.9)', () => {
  const at = atLocal('2026-12-07', '08:00');
  const s = (o: { status?: SessionStatus; closedAt?: number | null }) => ({
    status: 'planned' as SessionStatus,
    closedAt: null,
    scheduledAt: at,
    ...o,
  });
  it('đã chốt là Xong; hết 23:59 mà chưa chốt là Chưa xong; trong ngày hoặc chưa tới thì không dấu; nghỉ là Nghỉ', () => {
    const endOfDay = atLocal('2026-12-07', '23:59');
    expect(sessionState(s({ closedAt: at + 1 }), at)).toBe('done');
    expect(sessionState(s({ closedAt: at + 1, status: 'done' }), endOfDay + DAY)).toBe('done');
    expect(sessionState(s({}), at - 5 * DAY)).toBe('open');
    expect(sessionState(s({}), endOfDay)).toBe('open');
    expect(sessionState(s({ status: 'live' }), endOfDay + 59_000)).toBe('open');
    expect(sessionState(s({}), endOfDay + 60_000)).toBe('overdue');
    expect(sessionState(s({ status: 'done' }), endOfDay + DAY)).toBe('overdue');
    expect(sessionState(s({ status: 'cancelled' }), endOfDay + DAY)).toBe('cancelled');
    expect(sessionState({ ...s({}), scheduledAt: null }, at)).toBe('open');
    expect(DONE_NAME.done).toBe('Xong');
    expect(DONE_NAME.overdue).toBe('Chưa xong');
  });
  it('buổi có bài giảng khi tab Bài giảng có tài nguyên (kể cả bị tắt)', () => {
    expect(hasResources({ items: [], lesson: { items: [] } })).toBe(false);
    expect(hasResources({ items: [{}], lesson: { items: [] } })).toBe(true);
    expect(hasResources({ lesson: { items: [{ itemId: 'x' }] } })).toBe(true);
    expect(hasResources({ lesson: { items: [{ itemId: null }] } })).toBe(false);
  });
});

describe('lesson của buổi (0.13.9: không tự gán)', () => {
  it('chỉ buổi được chọn bài mới có bài; buổi chưa chọn và buổi nghỉ không có', () => {
    const plan = fixedLessons([
      { id: 'a', at: 1, status: 'planned', branchIds: [], lessonRef: null },
      {
        id: 'b',
        at: 2,
        status: 'planned',
        branchIds: [],
        lessonRef: { kind: 'lesson', items: [{ branch: 'b1', ref: 'L2' }] },
      },
      { id: 'c', at: 3, status: 'planned', branchIds: [], lessonRef: { kind: 'review' } },
      {
        id: 'd',
        at: 4,
        status: 'cancelled',
        branchIds: [],
        lessonRef: { kind: 'lesson', items: [{ branch: 'b1', ref: 'L3' }] },
      },
    ]);
    expect(plan.get('a')).toEqual({ kind: 'auto', items: [] });
    expect(plan.get('b')).toEqual({ kind: 'lesson', items: [{ branch: 'b1', ref: 'L2' }] });
    expect(plan.get('c')).toEqual({ kind: 'review', items: [] });
    expect(plan.get('d')!.items).toEqual([]);
  });
});

describe('lesson nhiều buổi (S2b phiên 47)', () => {
  it('lesson 2 buổi chiếm hai buổi liền nhau', () => {
    expect(
      expandLessons([
        { lessons: [{ ref: 'a1' }, { ref: 'a2', sessions: 2 }] },
        { lessons: [{ ref: 'a3' }] },
      ]),
    ).toEqual(['a1', 'a2', 'a2', 'a3']);
  });
  it('đọc lesson_ref đã lưu; hỏng thì coi như chưa chọn', () => {
    expect(parseLessonRef(JSON.stringify({ kind: 'review' }))).toEqual({ kind: 'review' });
    expect(parseLessonRef('{hỏng')).toBeNull();
    expect(parseLessonRef(null)).toBeNull();
  });
});

describe('khung giờ dạy của buổi', () => {
  const at = atLocal('2026-12-07', '08:00');
  const s = { scheduledAt: at, minutes: 60 };
  const MIN = 60_000;
  it('xa giờ: xem bài; từ 30 phút trước giờ: giảng bài; quá giờ + 30 phút đệm: hết', () => {
    expect(teachPhase(s, at - 31 * MIN)).toBe('early');
    expect(teachPhase(s, at - 30 * MIN)).toBe('now');
    expect(teachPhase(s, at + 90 * MIN - 1)).toBe('now');
    expect(teachPhase(s, at + 90 * MIN)).toBe('over');
    expect(teachEndsAt(s)).toBe(at + 90 * MIN);
  });
  it('buổi không có giờ: luôn trong khung, không tự kết thúc', () => {
    const free = { scheduledAt: null, minutes: 45 };
    expect(teachPhase(free, 0)).toBe('now');
    expect(teachEndsAt(free)).toBeNull();
  });
});
