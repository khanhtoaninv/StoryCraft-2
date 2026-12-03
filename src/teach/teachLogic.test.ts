// Mốc 13a: sinh nhật trong tuần, điểm danh ba bước, thống kê BTVN, mục vòng quay.
import { describe, expect, it } from 'vitest';
import {
  birthdayThisWeek,
  fmtScore,
  hwStats,
  hwText,
  initials,
  isIn,
  lastWord,
  mondayOf,
  nextAtt,
  spinAngle,
  wheelItems,
  type Stu,
} from './teachLogic';

const stu = (o: Partial<Stu> = {}): Stu => ({
  id: 'x',
  name: 'An',
  birth: '',
  att: null,
  hw: null,
  hwScore: null,
  ...o,
});

describe('sinh nhật trong tuần (thứ Hai tới Chủ nhật)', () => {
  // Thứ Tư 02/12/2026: tuần 30/11 đến 06/12.
  const today = new Date(2026, 11, 2);
  it('thứ Hai của tuần', () => {
    expect(mondayOf(today).getDate()).toBe(30);
    expect(mondayOf(new Date(2026, 11, 6)).getDate()).toBe(30);
    expect(mondayOf(new Date(2026, 11, 7)).getDate()).toBe(7);
  });
  it('trúng ngày trong tuần, không phân biệt năm sinh', () => {
    expect(birthdayThisWeek('04/12/2015', today)).toBe('04/12');
    expect(birthdayThisWeek('30/11/2014', today)).toBe('30/11');
    expect(birthdayThisWeek('06/12/2016', today)).toBe('06/12');
  });
  it('ngoài tuần hoặc ngày sinh trống / sai thì không có', () => {
    expect(birthdayThisWeek('07/12/2015', today)).toBeNull();
    expect(birthdayThisWeek('29/11/2015', today)).toBeNull();
    expect(birthdayThisWeek('', today)).toBeNull();
    expect(birthdayThisWeek('abc', today)).toBeNull();
  });
  it('29/02 ở năm không nhuận tính vào 28/02', () => {
    expect(birthdayThisWeek('29/02/2016', new Date(2027, 1, 25))).toBe('28/02');
  });
});

describe('điểm danh và tên', () => {
  it('bấm lần 1 có mặt, lần 2 muộn, lần 3 về chưa đến', () => {
    expect(nextAtt(null)).toBe('present');
    expect(nextAtt('present')).toBe('late');
    expect(nextAtt('late')).toBeNull();
  });
  it('sĩ số tính cả em đến muộn, không tính vắng', () => {
    expect(isIn('present')).toBe(true);
    expect(isIn('late')).toBe(true);
    expect(isIn('absent')).toBe(false);
    expect(isIn(null)).toBe(false);
  });
  it('chữ cái đầu và tên gọi', () => {
    expect(initials('Minh Khang')).toBe('MK');
    expect(lastWord('Nguyễn Thị Diệp Chi')).toBe('Chi');
  });
});

describe('thống kê BTVN', () => {
  it('đếm nộp, đã chấm, trung bình, cột phân bố', () => {
    const list = [
      stu({ hw: 'done', hwScore: 8 }),
      stu({ hw: 'done', hwScore: 10 }),
      stu({ hw: 'partial', hwScore: null }),
      stu({ hw: 'missing' }),
      stu({}),
    ];
    const s = hwStats(list);
    expect(s.sub).toBe(3);
    expect(s.graded).toBe(2);
    expect(s.avg).toBe(9);
    expect(s.bins).toEqual([0, 0, 0, 0, 1, 1]);
  });
  it('chữ ở cột điểm: chưa nộp, chờ chấm, điểm', () => {
    expect(hwText(stu({}))).toBe('chưa nộp');
    expect(hwText(stu({ hw: 'missing' }))).toBe('chưa nộp');
    expect(hwText(stu({ hw: 'done' }))).toBe('chờ chấm');
    expect(hwText(stu({ hw: 'done', hwScore: 7.5 }))).toBe('7,5/10');
    expect(fmtScore(8)).toBe('8');
  });
});

describe('vòng quay', () => {
  const present = [
    { id: 'a', name: 'Minh Khang', i: 0 },
    { id: 'b', name: 'Bảo An', i: 1 },
  ];
  it('vòng học sinh lấy em có mặt; không quay trùng bỏ em đã trúng', () => {
    expect(wheelItems('stu', 0, true, [], present).map((x) => x.t)).toEqual(['Khang', 'An']);
    expect(wheelItems('stu', 0, true, ['a'], present).map((x) => x.id)).toEqual(['b']);
    expect(wheelItems('stu', 0, false, ['a'], present)).toHaveLength(2);
  });
  it('vòng dãy số 1–n', () => {
    expect(wheelItems('num', 5, true, [], []).map((x) => x.t)).toEqual(['1', '2', '3', '4', '5']);
    expect(wheelItems('num', 5, true, ['2', '3'], []).map((x) => x.id)).toEqual(['1', '4', '5']);
  });
  it('góc dừng đặt kim giữa múi đã chọn sau 5 vòng', () => {
    const a = 360 / 8;
    expect(spinAngle(0, 8)).toBeCloseTo(1800 - a / 2);
    const at = spinAngle(3, 8, 0.4) % 360;
    // Kim ở đỉnh: góc quay `r` trúng múi k khi (360 - r mod 360) nằm trong [k·a, (k+1)·a).
    const under = (360 - at + 360) % 360;
    expect(under).toBeGreaterThanOrEqual(3 * a);
    expect(under).toBeLessThan(4 * a);
  });
});
